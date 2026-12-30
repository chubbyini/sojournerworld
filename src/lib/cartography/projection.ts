import { geoCentroid, type GeoPermissibleObjects } from "d3-geo";
import type { Stop, StopId } from "@/domain/types";

export const BEND = 0.22;
export const TH = 1.1;
export const SLICE_STEP = 3;
export const FRAME_FACTOR = 0.94;

export interface Camera {
  x: number;
  y: number;
  z: number;
}

export const DEFAULT_CAMERA: Camera = { x: 10, y: 5, z: 1 };
export const DEFAULT_SHIP_COORDS: [number, number] = [7, 4.8];

export function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

export function tall(n: number): number {
  return (1 + BEND * n * n) / (1 + BEND);
}

export function bend(
  point: [number, number],
  w: number,
  h: number,
): [number, number] {
  if (w <= 0 || h <= 0) return [0, 0];
  const [x, y] = point;
  const u = clamp((x / w) * 2 - 1, -1, 1);
  const n = Math.sin(u * TH) / Math.sin(TH);
  return [((n + 1) * w) / 2, h / 2 + (y - h / 2) * tall(n)];
}

export function unbend(
  x: number,
  y: number,
  w: number,
  h: number,
): [number, number] {
  if (w <= 0 || h <= 0) return [0, 0];
  const n = clamp((x / w) * 2 - 1, -1, 1);
  const u = Math.asin(n * Math.sin(TH)) / TH;
  return [((u + 1) * w) / 2, h / 2 + (y - h / 2) / tall(n)];
}

export function baseScale(w: number, h: number): number {
  if (w <= 0 || h <= 0) return 0;
  return Math.max(w / 6.3, h * 0.3) * (w < 700 ? 1.5 : 1);
}

export function projectPointToScreen(
  projectedFlat: [number, number] | null,
  w: number,
  h: number,
): [number, number] | null {
  if (!projectedFlat || w <= 0 || h <= 0) return null;
  if (!Number.isFinite(projectedFlat[0]) || !Number.isFinite(projectedFlat[1])) {
    return null;
  }
  if (projectedFlat[0] < 0 || projectedFlat[0] > w) return null;
  const [bx, by] = bend(projectedFlat, w, h);
  return [bx, h / 2 + (by - h / 2) * FRAME_FACTOR];
}

export function unprojectScreenToFlat(
  x: number,
  y: number,
  w: number,
  h: number,
): [number, number] {
  if (w <= 0 || h <= 0) return [0, 0];
  return unbend(x, h / 2 + (y - h / 2) / FRAME_FACTOR, w, h);
}

export function classifyCountry(
  feature: GeoPermissibleObjects & {
    properties?: Record<string, unknown> | null;
  },
): StopId {
  const [x, y] = geoCentroid(feature);
  const name = String(feature.properties?.name ?? "");
  if (y < -60) return "antarctica";
  if (name === "Turkey") return "asia";
  if (x < -30) return y > 7 ? "namerica" : "samerica";
  if ((x > 110 && y < -10) || (x > 130 && y < 0) || x > 155) return "oceania";
  if (x > 34 && x < 60 && y > 12 && y < 42) return "asia";
  if (x > -20 && x < 52 && y < 36) return "africa";
  if (x > -30 && x < 45 && y > 36) return "europe";
  return "asia";
}

export function easeCamera(
  current: Camera,
  target: Camera,
  factor: number,
): Camera {
  const t = clamp(factor, 0, 1);
  return {
    x: current.x + (target.x - current.x) * t,
    y: current.y + (target.y - current.y) * t,
    z: current.z + (target.z - current.z) * t,
  };
}

export function cameraForStop(stop: Stop, w: number, h: number): Camera {
  void h;
  const mobile = w < 700;
  const z = mobile ? 1.4 : 1.9;
  const x = stop.longitude + (w > 700 ? (360 / w) * 25 : 0);
  const y = clamp(stop.latitude - (mobile ? 18 : 0), -60, 55);
  return { x, y, z };
}
