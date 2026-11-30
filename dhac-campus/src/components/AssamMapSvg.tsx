import React, { useEffect, useRef } from 'react';
import { CustomWaypoint, LANDMARKS, LandmarkDef } from '../game/types';

export const toSvgX = (wx: number) => ((wx + 92) / 196) * 280;
export const toSvgY = (wz: number) => ((wz + 80) / 160) * 240;

const BOUNDARY_POINTS = [
  [-84, 38],
  [-84, -22],
  [-48, -22],
  [-44, -72],
  [96, -68],
  [96, -34],
  [46, -36],
  [46, -12],
  [96, -10],
  [96, 62],
  [78, 62],
  [78, 72],
  [-18, 72],
  [-18, 48],
  [-84, 47],
]
  .map(([x, z]) => `${toSvgX(x).toFixed(1)},${toSvgY(z).toFixed(1)}`)
  .join(' ');

interface AssamMapSvgProps {
  stampedIds: string[];
  playerPos?: { x: number; z: number; yaw?: number };
  getLivePlayerPos?: () => { x: number; z: number; yaw: number } | undefined;
  interactive?: boolean;
  onSelectLandmark?: (landmark: LandmarkDef) => void;
  customWaypoint?: CustomWaypoint | null;
  onMapClick?: (worldX: number, worldZ: number) => void;
  preserveAspectRatio?: string;
  className?: string;
}

export const AssamMapSvg: React.FC<AssamMapSvgProps> = ({
  stampedIds,
  playerPos,
  getLivePlayerPos,
  interactive = false,
  onSelectLandmark,
  customWaypoint = null,
  onMapClick,
  preserveAspectRatio = 'xMidYMid meet',
  className = 'w-full h-auto',
}) => {
  const playerMarkerRef = useRef<SVGGElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!getLivePlayerPos) return;
    let rafId = 0;
    const sync = () => {
      const state = getLivePlayerPos();
      if (state && playerMarkerRef.current) {
        const px = (state.x * 280).toFixed(1);
        const py = (state.z * 240).toFixed(1);
        const deg = ((-state.yaw * 180) / Math.PI + 180).toFixed(1);
        playerMarkerRef.current.setAttribute(
          'transform',
          `translate(${px}, ${py}) rotate(${deg})`,
        );
      }
      rafId = requestAnimationFrame(sync);
    };
    rafId = requestAnimationFrame(sync);
    return () => cancelAnimationFrame(rafId);
  }, [getLivePlayerPos]);

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!interactive || !onMapClick || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const normX = (e.clientX - rect.left) / rect.width;
    const normY = (e.clientY - rect.top) / rect.height;
    const worldX = Math.max(-88, Math.min(96, normX * 196 - 92));
    const worldZ = Math.max(-72, Math.min(72, normY * 160 - 80));
    onMapClick(Math.round(worldX * 10) / 10, Math.round(worldZ * 10) / 10);
  };

  const initialX = (playerPos?.x ?? 0.066) * 280;
  const initialY = (playerPos?.z ?? 0.766) * 240;
  const initialDeg = (-(playerPos?.yaw ?? Math.PI / 2) * 180) / Math.PI + 180;

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 280 240"
      preserveAspectRatio={preserveAspectRatio}
      onClick={handleSvgClick}
      className={`${className} ${interactive && onMapClick ? 'cursor-crosshair' : ''}`}
    >
      {/* Assam Ground Backdrop */}
      <rect x="0" y="0" width="280" height="240" rx={interactive ? '8' : '0'} fill="#1e3520" />

      {/* External Ponds (North, East, SW) */}
      <rect x={toSvgX(-5)} y={toSvgY(-92)} width={76} height={22} rx="4" fill="#0f4c5c" />
      <rect x={toSvgX(95)} y={toSvgY(-31)} width={36} height={32} rx="4" fill="#0f4c5c" />
      <rect x={toSvgX(-73)} y={toSvgY(54)} width={54} height={24} rx="4" fill="#0f4c5c" />

      {/* Red Boundary Perimeter */}
      <polyline
        points={BOUNDARY_POINTS}
        fill="rgba(53, 89, 51, 0.5)"
        stroke="#ef4444"
        strokeWidth={interactive ? '2.2' : '2.8'}
        strokeLinejoin="round"
      />

      {/* Grey Main Roads from Gate */}
      <path
        d={`M ${toSvgX(-86)} ${toSvgY(42.5)} L ${toSvgX(-58)} ${toSvgY(42.5)} L ${toSvgX(-20)} ${toSvgY(38)} L ${toSvgX(-12)} ${toSvgY(30)}`}
        fill="none"
        stroke="#a8a29e"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d={`M ${toSvgX(-68)} ${toSvgY(42.5)} L ${toSvgX(-68)} ${toSvgY(-18)}`}
        fill="none"
        stroke="#a8a29e"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d={`M ${toSvgX(-68)} ${toSvgY(14)} L ${toSvgX(-48)} ${toSvgY(10.5)} L ${toSvgX(-12)} ${toSvgY(11.5)} L ${toSvgX(11)} ${toSvgY(10)}`}
        fill="none"
        stroke="#a8a29e"
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      <path
        d={`M ${toSvgX(-48)} ${toSvgY(10.5)} L ${toSvgX(-42)} ${toSvgY(-10.5)} L ${toSvgX(-34)} ${toSvgY(-10.5)}`}
        fill="none"
        stroke="#a8a29e"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <path
        d={`M ${toSvgX(-12)} ${toSvgY(30)} L ${toSvgX(0)} ${toSvgY(40)} L ${toSvgX(28)} ${toSvgY(44)}`}
        fill="none"
        stroke="#a8a29e"
        strokeWidth="4.5"
        strokeLinecap="round"
      />

      {/* Gate-Side Golden Sand Plaza & Volleyball Court (-37, 25) */}
      <rect
        x={toSvgX(-56)}
        y={toSvgY(16)}
        width={(38 / 196) * 280}
        height={(18 / 160) * 240}
        rx="3"
        fill="#c29b59"
        stroke="#e7dcc8"
        strokeWidth="1"
      />
      <rect
        x={toSvgX(-46)}
        y={toSvgY(20.5)}
        width={(18 / 196) * 280}
        height={(9 / 160) * 240}
        fill="none"
        stroke="#ffffff"
        strokeWidth="0.9"
      />
      <line
        x1={toSvgX(-37)}
        y1={toSvgY(20)}
        x2={toSvgX(-37)}
        y2={toSvgY(30)}
        stroke="#f8fafc"
        strokeWidth="1.2"
      />
      {interactive && (
        <text x={toSvgX(-37)} y={toSvgY(25)} fill="#1c1917" fontSize="6.5" fontWeight="700" textAnchor="middle">
          Sand Volley
        </text>
      )}

      {/* Remaining Internal Sunken Ponds (East Field Pond & Masjid Sanctuary Pond) */}
      <rect
        x={toSvgX(70)}
        y={toSvgY(-1)}
        width={(18 / 196) * 280}
        height={(22 / 160) * 240}
        rx="3"
        fill="#0e7490"
        stroke="#78716c"
        strokeWidth="1.1"
      />
      <rect
        x={toSvgX(68)}
        y={toSvgY(37)}
        width={(16 / 196) * 280}
        height={(18 / 160) * 240}
        rx="3"
        fill="#0e7490"
        stroke="#78716c"
        strokeWidth="1.1"
      />

      {/* Big Football Field (38, 10 · 50m x 34m) */}
      <rect
        x={toSvgX(13)}
        y={toSvgY(-7)}
        width={(50 / 196) * 280}
        height={(34 / 160) * 240}
        rx="2.5"
        fill="#366f34"
        stroke="#f8fafc"
        strokeWidth="1"
      />
      <line
        x1={toSvgX(38)}
        y1={toSvgY(-5)}
        x2={toSvgX(38)}
        y2={toSvgY(25)}
        stroke="#f8fafc"
        strokeWidth="0.8"
      />
      <circle cx={toSvgX(38)} cy={toSvgY(10)} r="5.5" fill="none" stroke="#f8fafc" strokeWidth="0.8" />
      {interactive && (
        <text x={toSvgX(38)} y={toSvgY(11.5)} fill="#fef08a" fontSize="6.5" fontWeight="700" textAnchor="middle">
          Football Field
        </text>
      )}

      {/* South Park */}
      <rect x={toSvgX(-12)} y={toSvgY(43)} width={(24 / 196) * 280} height={(18 / 160) * 240} rx="3" fill="#2f6e38" />
      {interactive && (
        <text x={toSvgX(0)} y={toSvgY(53)} fill="#dcfce7" fontSize="6.5" textAnchor="middle">
          Park
        </text>
      )}

      {/* Darul Huda Model School */}
      <rect x={toSvgX(-62)} y={toSvgY(-6.5)} width={(12 / 196) * 280} height={(17 / 160) * 240} rx="2" fill="#2e7d5b" />

      {/* Connected 3-Floor Academic + Courtyard + Hostel */}
      <rect x={toSvgX(-34)} y={toSvgY(-10)} width={(40 / 196) * 280} height={(18 / 160) * 240} rx="2" fill="#e7dcc8" />
      <rect x={toSvgX(-30)} y={toSvgY(-4.8)} width={(32 / 196) * 280} height={(9.6 / 160) * 240} rx="1" fill="#475569" />

      {/* Canteen & Washblock & Cottage */}
      <rect x={toSvgX(-27.5)} y={toSvgY(-26)} width={(15 / 196) * 280} height={(10 / 160) * 240} rx="2" fill="#2d6b66" />
      <rect x={toSvgX(-4)} y={toSvgY(-23)} width={(12 / 196) * 280} height={(8 / 160) * 240} rx="2" fill="#d6d3d1" />
      <rect x={toSvgX(-28)} y={toSvgY(-56)} width={(8 / 196) * 280} height={(16 / 160) * 240} rx="2" fill="#d6c7ad" />

      {/* Grand Masjid */}
      <rect x={toSvgX(35)} y={toSvgY(39)} width={(18 / 196) * 280} height={(18 / 160) * 240} rx="3" fill="#fef3c7" />

      {/* Landmark Pins */}
      {LANDMARKS.map((lm) => {
        const px = toSvgX(lm.x);
        const pz = toSvgY(lm.z);
        const stamped = stampedIds.includes(lm.id);
        return (
          <g
            key={lm.id}
            className={interactive ? 'cursor-pointer' : undefined}
            onClick={
              interactive && onSelectLandmark
                ? (e) => {
                    e.stopPropagation();
                    onSelectLandmark(lm);
                  }
                : undefined
            }
          >
            <circle
              cx={px}
              cy={pz}
              r={interactive ? '7.5' : '5.5'}
              fill={stamped ? '#10b981' : '#f59e0b'}
              stroke="#1c1917"
              strokeWidth="1.6"
            />
          </g>
        );
      })}

      {/* Custom 3D Waypoint Pin */}
      {customWaypoint && (
        <g transform={`translate(${toSvgX(customWaypoint.x).toFixed(1)}, ${toSvgY(customWaypoint.z).toFixed(1)})`}>
          <circle r={interactive ? '9' : '6.5'} fill="none" stroke="#34d399" strokeWidth="1.8" />
          <circle r={interactive ? '4.5' : '3.5'} fill="#10b981" stroke="#0c0a09" strokeWidth="1.4" />
        </g>
      )}

      {/* Live Directional Player Marker */}
      <g
        ref={playerMarkerRef}
        transform={`translate(${initialX.toFixed(1)}, ${initialY.toFixed(1)}) rotate(${initialDeg.toFixed(1)})`}
      >
        <circle r={interactive ? '7' : '8.5'} fill="#38bdf8" stroke="#0c0a09" strokeWidth="2" />
        <path d="M 0 -10 L 4.5 -3 L -4.5 -3 Z" fill="#ffffff" stroke="#0c0a09" strokeWidth="1" />
      </g>
    </svg>
  );
};
