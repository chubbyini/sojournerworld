import {
  geoContains,
  geoEquirectangular,
  geoGraticule10,
  geoInterpolate,
  geoPath,
  type GeoPermissibleObjects,
  type GeoProjection,
} from "d3-geo";
import type { Stop, StopId } from "@/domain/types";
import {
  FRAME_FACTOR,
  SLICE_STEP,
  TH,
  baseScale,
  projectPointToScreen,
  tall,
  unprojectScreenToFlat,
  type Camera,
} from "./projection";
import { getWorldCountries, type ClassifiedCountry } from "./world-data";

export interface ChartPalette {
  bg: string;
  ink: string;
  pan: string;
  sea: string;
  land: string;
  brassStroke: string;
  line: string;
}

export const DEFAULT_CHART_PALETTE: ChartPalette = {
  bg: "#e9e4d6",
  ink: "#17263a",
  pan: "#f8f5ec",
  sea: "#cfdbdc",
  land: "#b9ae91",
  brassStroke: "#8a5f14",
  line: "#17263a2b",
};

export function readPaletteFromDocument(): ChartPalette {
  if (typeof document === "undefined" || typeof getComputedStyle === "undefined") {
    return { ...DEFAULT_CHART_PALETTE };
  }
  const styles = getComputedStyle(document.documentElement);
  const read = (prop: string, fallback: string) =>
    styles.getPropertyValue(prop).trim() || fallback;

  return {
    bg: read("--bg", DEFAULT_CHART_PALETTE.bg),
    ink: read("--ink", DEFAULT_CHART_PALETTE.ink),
    pan: read("--pan", DEFAULT_CHART_PALETTE.pan),
    sea: read("--sea", DEFAULT_CHART_PALETTE.sea),
    land: read("--land", DEFAULT_CHART_PALETTE.land),
    brassStroke: read("--brass-stroke", DEFAULT_CHART_PALETTE.brassStroke),
    line: read("--line", DEFAULT_CHART_PALETTE.line),
  };
}

export interface RenderState {
  camera: Camera;
  stops: Stop[];
  activeStopId: StopId | null;
  hoveredStopId: StopId | null;
  stampedStopIds: ReadonlySet<StopId>;
  tick: number;
  reducedMotion: boolean;
}

const PIN_HIT_RADIUS = 24;
const ROUTE_SEGMENTS_PER_LEG = 28;
const DARK_GLYPH = "#17263a";
const LIGHT_GLYPH = "#f8f5ec";
const DARK_GLYPH_LUMINANCE = 0.02;
const LIGHT_GLYPH_LUMINANCE = 0.916;

function srgbToLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function pickPinGlyphColor(hex: string): string {
  const clean = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return DARK_GLYPH;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum =
    0.2126 * srgbToLinear(r) +
    0.7152 * srgbToLinear(g) +
    0.0722 * srgbToLinear(b);
  const contrastDark = (lum + 0.05) / (DARK_GLYPH_LUMINANCE + 0.05);
  const contrastLight = (LIGHT_GLYPH_LUMINANCE + 0.05) / (lum + 0.05);
  return contrastDark >= contrastLight ? DARK_GLYPH : LIGHT_GLYPH;
}

function palettesEqual(a: ChartPalette, b: ChartPalette): boolean {
  return (
    a.bg === b.bg &&
    a.ink === b.ink &&
    a.pan === b.pan &&
    a.sea === b.sea &&
    a.land === b.land &&
    a.brassStroke === b.brassStroke &&
    a.line === b.line
  );
}

export class ChartRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly flatCanvas: HTMLCanvasElement;
  private readonly flatCtx: CanvasRenderingContext2D | null;
  private readonly countries: ClassifiedCountry[];
  private readonly graticule: GeoPermissibleObjects;

  private width = 0;
  private height = 0;
  private dpr = 1;
  private palette: ChartPalette;

  private flatDirty = true;
  private lastCamera: Camera = { x: Number.NaN, y: Number.NaN, z: Number.NaN };
  private lastActiveStopId: StopId | null = null;
  private lastHoveredStopId: StopId | null = null;
  private lastStops: Stop[] | null = null;

  constructor(canvas: HTMLCanvasElement, palette?: ChartPalette) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.flatCanvas = document.createElement("canvas");
    this.flatCtx = this.flatCanvas.getContext("2d");
    this.countries = getWorldCountries();
    this.graticule = geoGraticule10();
    this.palette = palette ? { ...palette } : readPaletteFromDocument();
  }

  resize(w: number, h: number, dpr: number): void {
    if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
      this.width = 0;
      this.height = 0;
      this.flatDirty = true;
      return;
    }

    const safeDpr = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
    const pixelW = Math.max(1, Math.round(w * safeDpr));
    const pixelH = Math.max(1, Math.round(h * safeDpr));

    this.width = w;
    this.height = h;
    this.dpr = safeDpr;

    this.canvas.width = pixelW;
    this.canvas.height = pixelH;
    this.flatCanvas.width = pixelW;
    this.flatCanvas.height = pixelH;

    this.ctx?.setTransform(safeDpr, 0, 0, safeDpr, 0, 0);
    this.flatCtx?.setTransform(safeDpr, 0, 0, safeDpr, 0, 0);

    this.flatDirty = true;
  }

  setPalette(palette: ChartPalette): void {
    if (palettesEqual(this.palette, palette)) return;
    this.palette = { ...palette };
    this.flatDirty = true;
  }

  private createProjection(camera: Camera): GeoProjection {
    return geoEquirectangular()
      .scale(baseScale(this.width, this.height) * camera.z)
      .center([camera.x, camera.y])
      .translate([this.width / 2, this.height / 2]);
  }

  private isFlatDirty(state: RenderState): boolean {
    return (
      this.flatDirty ||
      state.camera.x !== this.lastCamera.x ||
      state.camera.y !== this.lastCamera.y ||
      state.camera.z !== this.lastCamera.z ||
      state.activeStopId !== this.lastActiveStopId ||
      state.hoveredStopId !== this.lastHoveredStopId ||
      state.stops !== this.lastStops
    );
  }

  private drawFlat(state: RenderState, projection: GeoProjection): void {
    const fctx = this.flatCtx;
    if (!fctx) return;

    fctx.globalAlpha = 1;
    fctx.fillStyle = this.palette.sea;
    fctx.fillRect(0, 0, this.width, this.height);

    const path = geoPath(projection, fctx);

    fctx.beginPath();
    path(this.graticule);
    fctx.strokeStyle = this.palette.line;
    fctx.lineWidth = 0.6;
    fctx.stroke();

    const stopColors = new Map<StopId, string>();
    for (const stop of state.stops) {
      stopColors.set(stop.id, stop.color);
    }

    for (const { feature, stopId } of this.countries) {
      const isActive = stopId === state.activeStopId;
      const isHovered = stopId === state.hoveredStopId;
      const accentColor = stopColors.get(stopId) ?? this.palette.land;

      fctx.beginPath();
      path(feature);

      if (isActive) {
        fctx.globalAlpha = 0.85;
        fctx.fillStyle = accentColor;
      } else if (isHovered) {
        fctx.globalAlpha = 0.55;
        fctx.fillStyle = accentColor;
      } else {
        fctx.globalAlpha = 1;
        fctx.fillStyle = this.palette.land;
      }
      fctx.fill();

      fctx.globalAlpha = 1;
      fctx.strokeStyle = this.palette.sea;
      fctx.lineWidth = isActive ? 0.9 : 0.45;
      fctx.stroke();
    }

    this.lastCamera = {
      x: state.camera.x,
      y: state.camera.y,
      z: state.camera.z,
    };
    this.lastActiveStopId = state.activeStopId;
    this.lastHoveredStopId = state.hoveredStopId;
    this.lastStops = state.stops;
    this.flatDirty = false;
  }

  private drawSlices(ctx: CanvasRenderingContext2D): void {
    const w = this.width;
    const h = this.height;
    const dpr = this.dpr;
    const sinTh = Math.sin(TH);

    for (let x = 0; x < w; x += SLICE_STEP) {
      const sw = Math.min(SLICE_STEP, w - x);
      const u = (x / w) * 2 - 1;
      const n = Math.sin(u * TH) / sinTh;
      const dx = ((n + 1) * w) / 2;

      const nextU = (Math.min(x + sw, w) / w) * 2 - 1;
      const nextN = Math.sin(nextU * TH) / sinTh;
      const dw = Math.max(0.5, ((nextN + 1) * w) / 2 - dx + 0.6);

      const sliceH = h * tall(n) * FRAME_FACTOR;
      const dy = (h - sliceH) / 2;

      const sx = x * dpr;
      const maxSwPx = Math.max(0, this.flatCanvas.width - sx);
      const swPx = Math.min(sw * dpr, maxSwPx);
      if (swPx <= 0) continue;

      ctx.drawImage(
        this.flatCanvas,
        sx,
        0,
        swPx,
        this.flatCanvas.height,
        dx,
        dy,
        dw,
        sliceH,
      );
    }
  }

  private drawRoute(
    ctx: CanvasRenderingContext2D,
    orderedStops: Stop[],
    projection: GeoProjection,
    state: RenderState,
  ): void {
    if (orderedStops.length < 2) return;

    const w = this.width;
    const h = this.height;

    ctx.save();
    ctx.beginPath();
    ctx.setLineDash([5, 5]);
    ctx.lineDashOffset = state.reducedMotion ? 0 : -state.tick * 0.6;
    ctx.strokeStyle = this.palette.brassStroke;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.72;

    for (let i = 0; i < orderedStops.length - 1; i++) {
      const from = orderedStops[i];
      const to = orderedStops[i + 1];
      const interp = geoInterpolate(
        [from.longitude, from.latitude],
        [to.longitude, to.latitude],
      );
      let prevFlat: [number, number] | null = null;

      for (let s = 0; s <= ROUTE_SEGMENTS_PER_LEG; s++) {
        const flat = projection(interp(s / ROUTE_SEGMENTS_PER_LEG));
        const screen = projectPointToScreen(flat, w, h);

        if (!flat || !screen) {
          prevFlat = null;
          continue;
        }

        if (!prevFlat || Math.abs(flat[0] - prevFlat[0]) > w * 0.4) {
          ctx.moveTo(screen[0], screen[1]);
        } else {
          ctx.lineTo(screen[0], screen[1]);
        }
        prevFlat = flat;
      }
    }

    ctx.stroke();
    ctx.restore();
  }

  private drawPins(
    ctx: CanvasRenderingContext2D,
    orderedStops: Stop[],
    projection: GeoProjection,
    state: RenderState,
  ): void {
    const w = this.width;
    const h = this.height;

    for (const stop of orderedStops) {
      const screen = projectPointToScreen(
        projection([stop.longitude, stop.latitude]),
        w,
        h,
      );
      if (!screen) continue;

      const [px, py] = screen;
      const isActive = stop.id === state.activeStopId;
      const isHovered = stop.id === state.hoveredStopId;
      const isStamped = state.stampedStopIds.has(stop.id);
      const radius = isActive ? 11 : isHovered ? 10 : 8.5;

      if (isActive && !state.reducedMotion) {
        const pulsePhase = (state.tick * 0.03) % 1;
        const pulseRadius = 11 + pulsePhase * 16;
        ctx.beginPath();
        ctx.arc(px, py, pulseRadius, 0, Math.PI * 2);
        ctx.strokeStyle = stop.color;
        ctx.globalAlpha = (1 - pulsePhase) * 0.65;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fillStyle = isActive || isStamped ? stop.color : this.palette.pan;
      ctx.fill();
      ctx.strokeStyle = isActive ? this.palette.pan : stop.color;
      ctx.lineWidth = isActive ? 2 : 1.75;
      ctx.stroke();

      ctx.font = "600 10px 'Instrument Sans', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle =
        isActive || isStamped
          ? pickPinGlyphColor(stop.color)
          : this.palette.ink;
      ctx.fillText(isStamped ? "✓" : String(stop.sort_order), px, py + 0.5);

      if (w > 700 || isActive || isHovered) {
        ctx.font = "400 12px 'Marcellus', Georgia, serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.lineWidth = 3;
        ctx.strokeStyle = this.palette.sea;
        ctx.strokeText(stop.region_name, px, py + radius + 5);
        ctx.fillStyle = this.palette.ink;
        ctx.fillText(stop.region_name, px, py + radius + 5);
      }
    }
  }

  renderFrame(state: RenderState): void {
    const ctx = this.ctx;
    if (!ctx || !this.flatCtx || this.width <= 0 || this.height <= 0) return;

    const projection = this.createProjection(state.camera);

    if (this.isFlatDirty(state)) {
      this.drawFlat(state, projection);
    }

    ctx.globalAlpha = 1;
    ctx.fillStyle = this.palette.bg;
    ctx.fillRect(0, 0, this.width, this.height);

    this.drawSlices(ctx);

    const orderedStops = [...state.stops].sort(
      (a, b) => a.sort_order - b.sort_order,
    );
    this.drawRoute(ctx, orderedStops, projection, state);
    this.drawPins(ctx, orderedStops, projection, state);
  }

  projectCoords(
    lngLat: [number, number],
    camera: Camera,
  ): [number, number] | null {
    if (this.width <= 0 || this.height <= 0) return null;
    const projection = this.createProjection(camera);
    return projectPointToScreen(projection(lngLat), this.width, this.height);
  }

  hitTest(
    x: number,
    y: number,
    stops: Stop[],
    camera: Camera,
  ): StopId | null {
    if (this.width <= 0 || this.height <= 0) return null;
    const projection = this.createProjection(camera);

    let bestStopId: StopId | null = null;
    let bestDistance = PIN_HIT_RADIUS;

    for (const stop of stops) {
      const screen = projectPointToScreen(
        projection([stop.longitude, stop.latitude]),
        this.width,
        this.height,
      );
      if (!screen) continue;
      const dist = Math.hypot(screen[0] - x, screen[1] - y);
      if (dist <= bestDistance) {
        bestDistance = dist;
        bestStopId = stop.id;
      }
    }

    if (bestStopId !== null) return bestStopId;

    const flat = unprojectScreenToFlat(x, y, this.width, this.height);
    if (x < 0 || x > this.width || flat[1] < 0 || flat[1] > this.height) {
      return null;
    }
    const lngLat = projection.invert?.(flat);
    if (!lngLat || !Number.isFinite(lngLat[0]) || !Number.isFinite(lngLat[1])) {
      return null;
    }

    for (const { feature, stopId } of this.countries) {
      if (geoContains(feature, lngLat)) return stopId;
    }

    return null;
  }
}
