import type { Feature, Polygon } from "geojson";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Stop, StopId } from "@/domain/types";
import {
  BEND,
  DEFAULT_CAMERA,
  DEFAULT_SHIP_COORDS,
  FRAME_FACTOR,
  SLICE_STEP,
  TH,
  baseScale,
  bend,
  cameraForStop,
  clamp,
  classifyCountry,
  easeCamera,
  projectPointToScreen,
  tall,
  unbend,
  unprojectScreenToFlat,
} from "./projection";
import {
  ChartRenderer,
  DEFAULT_CHART_PALETTE,
  readPaletteFromDocument,
  type ChartPalette,
} from "./chart-renderer";
import { getWorldCountries } from "./world-data";

function makePointPolygon(lon: number, lat: number, name = "Testland"): Feature<Polygon, { name: string }> {
  const d = 1;
  return {
    type: "Feature",
    properties: { name },
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [lon - d, lat - d],
          [lon - d, lat + d],
          [lon + d, lat + d],
          [lon + d, lat - d],
          [lon - d, lat - d],
        ],
      ],
    },
  };
}

function makeStop(overrides: Partial<Stop> = {}): Stop {
  return {
    id: "africa",
    sort_order: 1,
    title: "Home projects",
    region_name: "Africa",
    headline: "Home ground",
    narration: "Every voyage has a home port.",
    color: "#e0a526",
    longitude: 10,
    latitude: 6,
    ...overrides,
  };
}

function createMockContext2D(): CanvasRenderingContext2D {
  const ctx = {
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    fillRect: vi.fn(),
    clearRect: vi.fn(),
    fillText: vi.fn(),
    strokeText: vi.fn(),
    drawImage: vi.fn(),
    setLineDash: vi.fn(),
    setTransform: vi.fn(),
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    lineDashOffset: 0,
    globalAlpha: 1,
    font: "",
    textAlign: "left" as CanvasTextAlign,
    textBaseline: "alphabetic" as CanvasTextBaseline,
  };
  return ctx as unknown as CanvasRenderingContext2D;
}

describe("cartography projection constants and math", () => {
  it("exports exact projection constants", () => {
    expect(BEND).toBe(0.22);
    expect(TH).toBe(1.1);
    expect(SLICE_STEP).toBe(3);
    expect(FRAME_FACTOR).toBe(0.94);
    expect(DEFAULT_CAMERA).toEqual({ x: 10, y: 5, z: 1 });
    expect(DEFAULT_SHIP_COORDS).toEqual([7, 4.8]);
  });

  it("clamps numbers and computes vertical ribbon factor tall(n)", () => {
    expect(clamp(-5, 0, 10)).toBe(0);
    expect(clamp(15, 0, 10)).toBe(10);
    expect(clamp(4, 0, 10)).toBe(4);

    expect(tall(0)).toBeCloseTo(1 / 1.22, 6);
    expect(tall(1)).toBeCloseTo(1, 6);
    expect(tall(-1)).toBeCloseTo(1, 6);
  });

  it("round-trips bend and unbend accurately across desktop and mobile viewports", () => {
    const viewports: Array<[number, number]> = [
      [1280, 720],
      [390, 844],
    ];
    const fractions: Array<[number, number]> = [
      [0.05, 0.15],
      [0.25, 0.35],
      [0.5, 0.5],
      [0.75, 0.65],
      [0.95, 0.85],
    ];

    for (const [w, h] of viewports) {
      for (const [fx, fy] of fractions) {
        const px = fx * w;
        const py = fy * h;
        const warped = bend([px, py], w, h);
        const restored = unbend(warped[0], warped[1], w, h);
        expect(restored[0]).toBeCloseTo(px, 6);
        expect(restored[1]).toBeCloseTo(py, 6);
      }
    }
  });

  it("round-trips projectPointToScreen and unprojectScreenToFlat", () => {
    const w = 1200;
    const h = 700;
    const flat: [number, number] = [410, 290];
    const screen = projectPointToScreen(flat, w, h);
    expect(screen).not.toBeNull();

    const restored = unprojectScreenToFlat(screen![0], screen![1], w, h);
    expect(restored[0]).toBeCloseTo(flat[0], 6);
    expect(restored[1]).toBeCloseTo(flat[1], 6);
  });

  it("returns null from projectPointToScreen for null or horizontally out-of-bounds points", () => {
    expect(projectPointToScreen(null, 1000, 600)).toBeNull();
    expect(projectPointToScreen([-1, 300], 1000, 600)).toBeNull();
    expect(projectPointToScreen([1001, 300], 1000, 600)).toBeNull();
    expect(projectPointToScreen([0, 300], 1000, 600)).not.toBeNull();
    expect(projectPointToScreen([1000, 300], 1000, 600)).not.toBeNull();
  });

  it("guards zero and negative viewport dimensions with finite safe outputs", () => {
    const badDims: Array<[number, number]> = [
      [0, 0],
      [0, 600],
      [800, 0],
      [-100, -50],
    ];

    for (const [w, h] of badDims) {
      expect(bend([10, 20], w, h)).toEqual([0, 0]);
      expect(unbend(10, 20, w, h)).toEqual([0, 0]);
      expect(unprojectScreenToFlat(10, 20, w, h)).toEqual([0, 0]);
      expect(projectPointToScreen([10, 20], w, h)).toBeNull();
      const s = baseScale(w, h);
      expect(Number.isFinite(s)).toBe(true);
      expect(s).toBe(0);

      const cam = cameraForStop(makeStop(), w, h);
      expect(Number.isFinite(cam.x)).toBe(true);
      expect(Number.isFinite(cam.y)).toBe(true);
      expect(Number.isFinite(cam.z)).toBe(true);
    }
  });

  it("computes baseScale with desktop and mobile factors", () => {
    expect(baseScale(1260, 700)).toBeCloseTo(Math.max(1260 / 6.3, 700 * 0.3), 6);
    expect(baseScale(699, 700)).toBeCloseTo(Math.max(699 / 6.3, 700 * 0.3) * 1.5, 6);
    expect(baseScale(700, 700)).toBeCloseTo(Math.max(700 / 6.3, 700 * 0.3), 6);
  });

  it("classifies countries into the seven Stop regions including edge cases", () => {
    expect(classifyCountry(makePointPolygon(20, -75, "Antarctica"))).toBe("antarctica");
    expect(classifyCountry(makePointPolygon(35, 39, "Turkey"))).toBe("asia");
    expect(classifyCountry(makePointPolygon(-100, 40, "United States"))).toBe("namerica");
    expect(classifyCountry(makePointPolygon(-60, -15, "Brazil"))).toBe("samerica");
    expect(classifyCountry(makePointPolygon(135, -25, "Australia"))).toBe("oceania");
    expect(classifyCountry(makePointPolygon(170, 5, "Pacific Atoll"))).toBe("oceania");
    expect(classifyCountry(makePointPolygon(45, 25, "Saudi Arabia"))).toBe("asia");
    expect(classifyCountry(makePointPolygon(10, 6, "Nigeria"))).toBe("africa");
    expect(classifyCountry(makePointPolygon(15, 50, "Germany"))).toBe("europe");
    expect(classifyCountry(makePointPolygon(105, 35, "China"))).toBe("asia");
  });

  it("eases camera linearly toward target", () => {
    const start = { x: 0, y: 0, z: 1 };
    const target = { x: 20, y: -10, z: 2 };
    expect(easeCamera(start, target, 0)).toEqual(start);
    expect(easeCamera(start, target, 1)).toEqual(target);
    expect(easeCamera(start, target, 0.25)).toEqual({ x: 5, y: -2.5, z: 1.25 });
  });

  it("computes cameraForStop for desktop and mobile with clamped latitude", () => {
    const nigeria = makeStop({ longitude: 10, latitude: 6 });
    const desktop = cameraForStop(nigeria, 1200, 700);
    expect(desktop.z).toBe(1.9);
    expect(desktop.x).toBeCloseTo(10 + (360 / 1200) * 25, 6);
    expect(desktop.y).toBe(6);

    const mobile = cameraForStop(nigeria, 390, 844);
    expect(mobile.z).toBe(1.4);
    expect(mobile.x).toBe(10);
    expect(mobile.y).toBe(-12);

    const antarctica = makeStop({ id: "antarctica", longitude: 20, latitude: -72 });
    expect(cameraForStop(antarctica, 1200, 700).y).toBe(-60);
    expect(cameraForStop(makeStop({ latitude: 70 }), 1200, 700).y).toBe(55);
  });
});

describe("getWorldCountries bundled map data", () => {
  it("statically decodes all 177 countries and caches the result across calls", () => {
    const first = getWorldCountries();
    const second = getWorldCountries();

    expect(first).toBe(second);
    expect(first.length).toBe(177);

    const stopIds = new Set<StopId>(first.map((c) => c.stopId));
    expect(stopIds).toEqual(
      new Set<StopId>([
        "africa",
        "namerica",
        "europe",
        "asia",
        "oceania",
        "samerica",
        "antarctica",
      ]),
    );

    const turkey = first.find((c) => c.feature.properties?.name === "Turkey");
    expect(turkey?.stopId).toBe("asia");
  });
});

describe("ChartRenderer and palette caching", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("reads CSS variables via readPaletteFromDocument with parchment fallbacks", () => {
    const fallback = readPaletteFromDocument();
    expect(fallback.bg).toBe(DEFAULT_CHART_PALETTE.bg);
    expect(fallback.sea).toBe(DEFAULT_CHART_PALETTE.sea);

    const custom: ChartPalette = {
      bg: "#070d18",
      ink: "#eee6d2",
      pan: "#111b2c",
      sea: "#0e1f36",
      land: "#33445f",
      brassStroke: "#d9ab55",
      line: "#eee6d226",
    };

    const getStyleSpy = vi.spyOn(window, "getComputedStyle").mockReturnValue({
      getPropertyValue: (prop: string) => {
        const map: Record<string, string> = {
          "--bg": custom.bg,
          "--ink": custom.ink,
          "--pan": custom.pan,
          "--sea": custom.sea,
          "--land": custom.land,
          "--brass-stroke": custom.brassStroke,
          "--line": custom.line,
        };
        return map[prop] ?? "";
      },
    } as CSSStyleDeclaration);

    expect(readPaletteFromDocument()).toEqual(custom);
    expect(getStyleSpy).toHaveBeenCalledTimes(1);
  });

  it("dirty-flags offscreen flat redraws and never calls getComputedStyle inside renderFrame", () => {
    const visibleCtx = createMockContext2D();
    const flatCtx = createMockContext2D();
    const visibleCanvas = document.createElement("canvas");
    const flatCanvas = document.createElement("canvas");

    vi.spyOn(visibleCanvas, "getContext").mockReturnValue(visibleCtx);
    vi.spyOn(flatCanvas, "getContext").mockReturnValue(flatCtx);
    vi.spyOn(document, "createElement").mockImplementation((tag: string) => {
      if (tag === "canvas") return flatCanvas;
      return document.createElementNS("http://www.w3.org/1999/xhtml", tag);
    });

    const getStyleSpy = vi.spyOn(window, "getComputedStyle");
    const renderer = new ChartRenderer(visibleCanvas, DEFAULT_CHART_PALETTE);
    renderer.resize(900, 500, 2);

    const stops = [
      makeStop({ id: "africa", sort_order: 1, longitude: 10, latitude: 6 }),
      makeStop({ id: "europe", sort_order: 2, longitude: 15, latitude: 50, color: "#8e7cc3" }),
    ];

    const state = {
      camera: DEFAULT_CAMERA,
      stops,
      activeStopId: "africa" as StopId,
      hoveredStopId: null as StopId | null,
      stampedStopIds: new Set<StopId>(),
      tick: 1,
      reducedMotion: false,
    };

    renderer.renderFrame(state);
    const flatFillsAfterFirst = (flatCtx.fillRect as ReturnType<typeof vi.fn>).mock.calls.length;
    expect(flatFillsAfterFirst).toBe(1);
    expect(getStyleSpy).not.toHaveBeenCalled();

    // Idle frame (only tick changed) must NOT redraw offscreen flat canvas
    renderer.renderFrame({ ...state, tick: 2 });
    expect((flatCtx.fillRect as ReturnType<typeof vi.fn>).mock.calls.length).toBe(1);

    // Changing hover must mark flat canvas dirty
    renderer.renderFrame({ ...state, hoveredStopId: "europe", tick: 3 });
    expect((flatCtx.fillRect as ReturnType<typeof vi.fn>).mock.calls.length).toBe(2);

    // Changing camera must mark flat canvas dirty
    renderer.renderFrame({
      ...state,
      hoveredStopId: "europe",
      camera: { x: 12, y: 8, z: 1.2 },
      tick: 4,
    });
    expect((flatCtx.fillRect as ReturnType<typeof vi.fn>).mock.calls.length).toBe(3);

    // Changing palette must mark flat canvas dirty
    renderer.setPalette({ ...DEFAULT_CHART_PALETTE, sea: "#0e1f36" });
    renderer.renderFrame({
      ...state,
      hoveredStopId: "europe",
      camera: { x: 12, y: 8, z: 1.2 },
      tick: 5,
    });
    expect((flatCtx.fillRect as ReturnType<typeof vi.fn>).mock.calls.length).toBe(4);
    expect(getStyleSpy).not.toHaveBeenCalled();
  });

  it("handles zero-size resize safely and supports projectCoords + hitTest", () => {
    const visibleCtx = createMockContext2D();
    const flatCtx = createMockContext2D();
    const visibleCanvas = document.createElement("canvas");
    const flatCanvas = document.createElement("canvas");
    vi.spyOn(visibleCanvas, "getContext").mockReturnValue(visibleCtx);
    vi.spyOn(flatCanvas, "getContext").mockReturnValue(flatCtx);
    vi.spyOn(document, "createElement").mockReturnValue(flatCanvas);

    const renderer = new ChartRenderer(visibleCanvas, DEFAULT_CHART_PALETTE);
    renderer.resize(0, 0, 2);
    expect(renderer.projectCoords([10, 6], DEFAULT_CAMERA)).toBeNull();
    expect(renderer.hitTest(100, 100, [makeStop()], DEFAULT_CAMERA)).toBeNull();

    renderer.resize(1000, 600, 1);
    const africa = makeStop({ id: "africa", longitude: 10, latitude: 6 });
    const projected = renderer.projectCoords([africa.longitude, africa.latitude], DEFAULT_CAMERA);
    expect(projected).not.toBeNull();

    // Direct pin hit
    expect(renderer.hitTest(projected![0], projected![1], [africa], DEFAULT_CAMERA)).toBe("africa");
    // Hit within 24px pin radius
    expect(renderer.hitTest(projected![0] + 18, projected![1], [africa], DEFAULT_CAMERA)).toBe("africa");

    // Landmass hit far from pin (Australia)
    const aus = renderer.projectCoords([135, -25], DEFAULT_CAMERA);
    expect(aus).not.toBeNull();
    expect(renderer.hitTest(aus![0], aus![1], [africa], DEFAULT_CAMERA)).toBe("oceania");
  });
});
