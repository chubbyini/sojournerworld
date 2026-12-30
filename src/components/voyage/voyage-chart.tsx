"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import type { Stop, StopId } from "@/domain/types";
import {
  ChartRenderer,
  readPaletteFromDocument,
} from "@/lib/cartography/chart-renderer";
import {
  DEFAULT_CAMERA,
  DEFAULT_SHIP_COORDS,
  cameraForStop,
  clamp,
  easeCamera,
  type Camera,
} from "@/lib/cartography/projection";
import { WaymarkShipSvg } from "./waymark-ship-svg";

export interface VoyageChartHandle {
  zoomBy: (factor: number) => void;
  resetView: () => void;
}

interface VoyageChartProps {
  stops: Stop[];
  activeStopId: StopId | null;
  stampedStopIds: ReadonlySet<StopId>;
  reducedMotion: boolean;
  onSelectStop: (stopId: StopId) => void;
}

interface TooltipState {
  stop: Stop;
  x: number;
  y: number;
}

const MIN_ZOOM = 0.8;
const MAX_ZOOM = 4;
const DRAG_THRESHOLD_PX = 6;
const CAMERA_EASE = 0.085;
const SHIP_EASE = 0.055;

function normalizeLongitude(lng: number): number {
  let out = lng;
  while (out > 180) out -= 360;
  while (out < -180) out += 360;
  return out;
}

function shortestLngDelta(from: number, to: number): number {
  let delta = to - from;
  if (delta > 180) delta -= 360;
  if (delta < -180) delta += 360;
  return delta;
}

export const VoyageChart = forwardRef<VoyageChartHandle, VoyageChartProps>(
  function VoyageChart(
    { stops, activeStopId, stampedStopIds, reducedMotion, onSelectStop },
    ref,
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const shipRef = useRef<HTMLDivElement | null>(null);
    const rendererRef = useRef<ChartRenderer | null>(null);

    const sizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
    const cameraRef = useRef<Camera>({ ...DEFAULT_CAMERA });
    const targetCameraRef = useRef<Camera>({ ...DEFAULT_CAMERA });
    const shipCoordsRef = useRef<[number, number]>([...DEFAULT_SHIP_COORDS]);
    const shipAngleRef = useRef<number>(0);
    const tickRef = useRef<number>(0);
    const rafIdRef = useRef<number | null>(null);
    const hoveredStopIdRef = useRef<StopId | null>(null);

    const stopsRef = useRef(stops);
    const activeStopIdRef = useRef(activeStopId);
    const stampedStopIdsRef = useRef(stampedStopIds);
    const reducedMotionRef = useRef(reducedMotion);
    const onSelectStopRef = useRef(onSelectStop);

    stopsRef.current = stops;
    activeStopIdRef.current = activeStopId;
    stampedStopIdsRef.current = stampedStopIds;
    reducedMotionRef.current = reducedMotion;
    onSelectStopRef.current = onSelectStop;

    const dragRef = useRef<{
      pointerId: number;
      startX: number;
      startY: number;
      lastX: number;
      lastY: number;
      moved: boolean;
    } | null>(null);

    const [tooltip, setTooltip] = useState<TooltipState | null>(null);
    const [cursorMode, setCursorMode] = useState<"grab" | "grabbing" | "pointer">(
      "grab",
    );

    const updateShipTransform = useCallback(
      (
        renderer: ChartRenderer,
        camera: Camera,
        targetLngLat: [number, number],
        isReduced: boolean,
        tick: number,
      ) => {
        const shipEl = shipRef.current;
        if (!shipEl) return;

        const shipScreen = renderer.projectCoords(shipCoordsRef.current, camera);
        if (!shipScreen) {
          shipEl.style.transform =
            "translate3d(-9999px, -9999px, 0) rotate(0deg)";
          return;
        }

        const targetScreen = renderer.projectCoords(targetLngLat, camera);
        if (targetScreen) {
          const dx = targetScreen[0] - shipScreen[0];
          const dy = targetScreen[1] - shipScreen[1];
          if (Math.hypot(dx, dy) > 2) {
            shipAngleRef.current = (Math.atan2(dy, dx) * 180) / Math.PI;
          }
        }

        const bob = isReduced ? 0 : Math.sin(tick / 20) * 3;
        const x = shipScreen[0] - 16;
        const y = shipScreen[1] - 12 + bob;
        shipEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${shipAngleRef.current.toFixed(1)}deg)`;
      },
      [],
    );

    const scheduleFrameRef = useRef<() => void>(() => {});

    const drawStep = useCallback(() => {
      rafIdRef.current = null;
      const renderer = rendererRef.current;
      if (!renderer) return;
      if (typeof document !== "undefined" && document.hidden) return;

      const currentStops = stopsRef.current;
      const currentActiveId = activeStopIdRef.current;
      const isReduced = reducedMotionRef.current;
      const targetCamera = targetCameraRef.current;
      const activeStop = currentActiveId
        ? currentStops.find((s) => s.id === currentActiveId) ?? null
        : null;
      const shipTarget: [number, number] = activeStop
        ? [activeStop.longitude, activeStop.latitude]
        : DEFAULT_SHIP_COORDS;

      let cameraSettled = true;
      let shipSettled = true;

      if (isReduced) {
        cameraRef.current = { ...targetCamera };
        shipCoordsRef.current = [shipTarget[0], shipTarget[1]];
      } else {
        const nextCam = easeCamera(cameraRef.current, targetCamera, CAMERA_EASE);
        cameraRef.current = nextCam;
        cameraSettled =
          Math.abs(nextCam.x - targetCamera.x) < 0.02 &&
          Math.abs(nextCam.y - targetCamera.y) < 0.02 &&
          Math.abs(nextCam.z - targetCamera.z) < 0.002;

        const dLng = shortestLngDelta(shipCoordsRef.current[0], shipTarget[0]);
        const dLat = shipTarget[1] - shipCoordsRef.current[1];
        shipCoordsRef.current = [
          normalizeLongitude(shipCoordsRef.current[0] + dLng * SHIP_EASE),
          shipCoordsRef.current[1] + dLat * SHIP_EASE,
        ];
        shipSettled = Math.abs(dLng) < 0.05 && Math.abs(dLat) < 0.05;
        tickRef.current += 1;
      }

      renderer.renderFrame({
        camera: cameraRef.current,
        stops: currentStops,
        activeStopId: currentActiveId,
        hoveredStopId: hoveredStopIdRef.current,
        stampedStopIds: stampedStopIdsRef.current,
        tick: tickRef.current,
        reducedMotion: isReduced,
      });

      updateShipTransform(
        renderer,
        cameraRef.current,
        shipTarget,
        isReduced,
        tickRef.current,
      );

      // Under reduced motion pause once settled; under normal motion animate
      // subtle wake/route dashes, active pulse, and gentle sea bobbing.
      if (!isReduced || !cameraSettled || !shipSettled) {
        rafIdRef.current = window.requestAnimationFrame(drawStep);
      }
    }, [updateShipTransform]);

    const scheduleFrame = useCallback(() => {
      if (rafIdRef.current !== null) return;
      if (typeof document !== "undefined" && document.hidden) return;
      rafIdRef.current = window.requestAnimationFrame(drawStep);
    }, [drawStep]);

    scheduleFrameRef.current = scheduleFrame;

    useImperativeHandle(
      ref,
      () => ({
        zoomBy(factor: number) {
          targetCameraRef.current = {
            ...targetCameraRef.current,
            z: clamp(targetCameraRef.current.z * factor, MIN_ZOOM, MAX_ZOOM),
          };
          scheduleFrame();
        },
        resetView() {
          targetCameraRef.current = { ...DEFAULT_CAMERA };
          scheduleFrame();
        },
      }),
      [scheduleFrame],
    );

    // Mount renderer, ResizeObserver, theme observers, and visibility pause.
    useEffect(() => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const renderer = new ChartRenderer(canvas, readPaletteFromDocument());
      rendererRef.current = renderer;

      const ro = new ResizeObserver((entries) => {
        const rect = entries[0]?.contentRect;
        if (!rect) return;
        const w = Math.round(rect.width);
        const h = Math.round(rect.height);
        if (w <= 0 || h <= 0) return;
        sizeRef.current = { w, h };
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        renderer.resize(w, h, dpr);

        const activeId = activeStopIdRef.current;
        if (activeId) {
          const stop = stopsRef.current.find((s) => s.id === activeId);
          if (stop) {
            targetCameraRef.current = cameraForStop(stop, w, h);
          }
        }
        scheduleFrameRef.current();
      });
      ro.observe(container);

      const syncPalette = () => {
        renderer.setPalette(readPaletteFromDocument());
        scheduleFrameRef.current();
      };

      const mo = new MutationObserver(syncPalette);
      mo.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme"],
      });

      const darkMq =
        typeof window.matchMedia === "function"
          ? window.matchMedia("(prefers-color-scheme: dark)")
          : null;
      darkMq?.addEventListener?.("change", syncPalette);

      const onVisibilityChange = () => {
        if (document.hidden) {
          if (rafIdRef.current !== null) {
            window.cancelAnimationFrame(rafIdRef.current);
            rafIdRef.current = null;
          }
        } else {
          scheduleFrameRef.current();
        }
      };
      document.addEventListener("visibilitychange", onVisibilityChange);

      scheduleFrameRef.current();

      return () => {
        ro.disconnect();
        mo.disconnect();
        darkMq?.removeEventListener?.("change", syncPalette);
        document.removeEventListener("visibilitychange", onVisibilityChange);
        if (rafIdRef.current !== null) {
          window.cancelAnimationFrame(rafIdRef.current);
          rafIdRef.current = null;
        }
        rendererRef.current = null;
      };
    }, []);

    // Ease camera toward active Stop (or Whole Map when null).
    useEffect(() => {
      const { w, h } = sizeRef.current;
      if (activeStopId) {
        const stop = stops.find((s) => s.id === activeStopId);
        if (stop) {
          targetCameraRef.current = cameraForStop(
            stop,
            w || 1200,
            h || 720,
          );
        }
      } else {
        targetCameraRef.current = { ...DEFAULT_CAMERA };
      }
      scheduleFrame();
    }, [activeStopId, stops, scheduleFrame]);

    // Trigger redraw when stamps or reduced-motion setting changes.
    useEffect(() => {
      scheduleFrame();
    }, [stampedStopIds, reducedMotion, scheduleFrame]);

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      dragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        moved: false,
      };
      setCursorMode("grabbing");
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      const renderer = rendererRef.current;
      if (!canvas || !renderer) return;

      const drag = dragRef.current;
      if (drag && drag.pointerId === e.pointerId) {
        const dx = e.clientX - drag.lastX;
        const dy = e.clientY - drag.lastY;
        drag.lastX = e.clientX;
        drag.lastY = e.clientY;
        if (
          !drag.moved &&
          Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) >
            DRAG_THRESHOLD_PX
        ) {
          drag.moved = true;
        }
        if (drag.moved) {
          const z = Math.max(0.8, targetCameraRef.current.z);
          const nextCam: Camera = {
            x: normalizeLongitude(targetCameraRef.current.x - dx / (3.2 * z)),
            y: clamp(targetCameraRef.current.y + dy / (3.2 * z), -65, 65),
            z: targetCameraRef.current.z,
          };
          targetCameraRef.current = nextCam;
          if (reducedMotionRef.current) {
            cameraRef.current = nextCam;
          }
          setTooltip(null);
          scheduleFrame();
        }
        return;
      }

      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const hitId = renderer.hitTest(x, y, stopsRef.current, cameraRef.current);

      if (hitId !== hoveredStopIdRef.current) {
        hoveredStopIdRef.current = hitId;
        scheduleFrame();
      }

      if (hitId) {
        const hitStop = stopsRef.current.find((s) => s.id === hitId) ?? null;
        if (hitStop) {
          setTooltip({ stop: hitStop, x, y });
          setCursorMode("pointer");
          return;
        }
      }

      setTooltip(null);
      setCursorMode("grab");
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;
      dragRef.current = null;
      e.currentTarget.releasePointerCapture?.(e.pointerId);

      if (!drag.moved && rendererRef.current && canvasRef.current) {
        const rect = canvasRef.current.getBoundingClientRect();
        const hitId = rendererRef.current.hitTest(
          e.clientX - rect.left,
          e.clientY - rect.top,
          stopsRef.current,
          cameraRef.current,
        );
        if (hitId) {
          onSelectStopRef.current(hitId);
        }
      }
      setCursorMode(hoveredStopIdRef.current ? "pointer" : "grab");
    };

    const handlePointerLeave = () => {
      if (hoveredStopIdRef.current !== null) {
        hoveredStopIdRef.current = null;
        scheduleFrame();
      }
      setTooltip(null);
      if (!dragRef.current) {
        setCursorMode("grab");
      }
    };

    const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
      const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
      targetCameraRef.current = {
        ...targetCameraRef.current,
        z: clamp(targetCameraRef.current.z * factor, MIN_ZOOM, MAX_ZOOM),
      };
      scheduleFrame();
    };

    const cursorClass =
      cursorMode === "grabbing"
        ? "cursor-grabbing"
        : cursorMode === "pointer"
          ? "cursor-pointer"
          : "cursor-grab";

    return (
      <div
        ref={containerRef}
        className="relative h-full w-full overflow-hidden bg-[var(--bg)] touch-none select-none"
      >
        <canvas
          ref={canvasRef}
          aria-label="Interactive curved world chart with seven voyage stops"
          className={`block h-full w-full ${cursorClass}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerLeave}
          onWheel={handleWheel}
        />

        <WaymarkShipSvg ref={shipRef} />

        {tooltip ? (
          <div
            role="presentation"
            className="pointer-events-none absolute z-10 rounded-md border border-[var(--line)] bg-[var(--pan)] px-2.5 py-1.5 text-xs text-[var(--ink)] shadow-sm"
            style={{
              transform: `translate3d(${Math.round(tooltip.x + 14)}px, ${Math.round(tooltip.y - 36)}px, 0)`,
              top: 0,
              left: 0,
            }}
          >
            <span
              className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle"
              style={{ backgroundColor: tooltip.stop.color }}
            />
            <span className="font-semibold">{tooltip.stop.region_name}</span>
            <span className="ml-1.5 text-[var(--mut)]">
              {tooltip.stop.title}
            </span>
          </div>
        ) : null}
      </div>
    );
  },
);
