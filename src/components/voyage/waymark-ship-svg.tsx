"use client";

import { forwardRef } from "react";

interface WaymarkShipSvgProps {
  className?: string;
}

/**
 * Standalone rotating nautical ship silhouette oriented bow-right (+X) so
 * direct DOM transform writes (`translate3d(...) rotate(angleDeg)`) point
 * the ship cleanly along its travel heading with zero React re-renders.
 */
export const WaymarkShipSvg = forwardRef<HTMLDivElement, WaymarkShipSvgProps>(
  function WaymarkShipSvg({ className = "" }, ref) {
    return (
      <div
        ref={ref}
        aria-hidden="true"
        className={`pointer-events-none absolute left-0 top-0 h-6 w-8 will-change-transform ${className}`}
        style={{
          transform: "translate3d(-9999px, -9999px, 0) rotate(0deg)",
          transformOrigin: "center center",
        }}
      >
        <svg
          width="32"
          height="24"
          viewBox="0 0 32 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="block h-full w-full drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]"
        >
          {/* Subtle wake trail behind stern */}
          <path
            d="M1 17.5H7.5M2.5 20H8"
            stroke="var(--brass-stroke)"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.7"
          />
          {/* Mast */}
          <line
            x1="15.5"
            y1="3.5"
            x2="15.5"
            y2="16.5"
            stroke="var(--ink)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          {/* Billowed mainsail */}
          <path
            d="M16.5 4.8C22 7.5 23.2 12 22.8 14.5H16.5V4.8Z"
            fill="var(--pan)"
            stroke="var(--ink)"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Smaller jib / aft sail */}
          <path
            d="M14.5 7.2C11.2 9.4 10.6 12.6 10.8 14.5H14.5V7.2Z"
            fill="var(--ink)"
            opacity="0.82"
          />
          {/* Brass ensign pennant streaming aft from masthead */}
          <path
            d="M15.5 3.5L9.5 4.9L15.5 6.3Z"
            fill="var(--brass-stroke)"
          />
          {/* Bow-forward hull */}
          <path
            d="M6.8 15.6H26.4L29.6 14.2L25.2 19.6H9.4L6.8 15.6Z"
            fill="var(--ink)"
            stroke="var(--pan)"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    );
  },
);
