import React, { useEffect, useRef } from 'react';
import { LANDMARKS, LandmarkDef } from '../game/types';

export const toSvgX = (wx: number) => ((wx + 70) / 140) * 280;
export const toSvgY = (wz: number) => ((wz + 60) / 120) * 240;

const BOUNDARY_POINTS = [
  [-59, 34],
  [-59, -14],
  [-36, -14],
  [-30, -58],
  [68, -53],
  [68, -30],
  [24, -33],
  [23, -10],
  [68, -6],
  [68, 44],
  [59, 44],
  [59, 55],
  [-12, 55],
  [-12, 38],
  [-62, 39],
]
  .map(([x, z]) => `${toSvgX(x).toFixed(1)},${toSvgY(z).toFixed(1)}`)
  .join(' ');

interface AssamMapSvgProps {
  stampedIds: string[];
  playerPos?: { x: number; z: number; yaw?: number };
  getLivePlayerPos?: () => { x: number; z: number; yaw: number } | undefined;
  interactive?: boolean;
  onSelectLandmark?: (landmark: LandmarkDef) => void;
  className?: string;
}

export const AssamMapSvg: React.FC<AssamMapSvgProps> = ({
  stampedIds,
  playerPos,
  getLivePlayerPos,
  interactive = false,
  onSelectLandmark,
  className = 'w-full h-auto',
}) => {
  const playerMarkerRef = useRef<SVGGElement | null>(null);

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

  const initialX = (playerPos?.x ?? 0.11) * 280;
  const initialY = (playerPos?.z ?? 0.8) * 240;
  const initialDeg = (-(playerPos?.yaw ?? Math.PI / 2) * 180) / Math.PI + 180;

  return (
    <svg viewBox="0 0 280 240" className={className}>
      {/* Assam Ground Backdrop */}
      <rect x="0" y="0" width="280" height="240" rx="8" fill="#1e3520" />

      {/* External Ponds (North, East, SW) */}
      <rect x={toSvgX(0)} y={toSvgY(-50.5)} width={88} height={30} rx="4" fill="#0f4c5c" />
      <rect x={toSvgX(27)} y={toSvgY(-28.5)} width={72} height={34} rx="4" fill="#0f4c5c" />
      <rect x={toSvgX(-59)} y={toSvgY(42)} width={68} height={28} rx="4" fill="#0f4c5c" />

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
        d={`M ${toSvgX(-68)} ${toSvgY(36.2)} L ${toSvgX(-22)} ${toSvgY(36.2)} L ${toSvgX(-12)} ${toSvgY(30)}`}
        fill="none"
        stroke="#a8a29e"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d={`M ${toSvgX(-61.5)} ${toSvgY(36.2)} L ${toSvgX(-61.5)} ${toSvgY(-12)}`}
        fill="none"
        stroke="#a8a29e"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d={`M ${toSvgX(-60)} ${toSvgY(14.5)} L ${toSvgX(-44)} ${toSvgY(10.5)} L ${toSvgX(-12)} ${toSvgY(11.5)}`}
        fill="none"
        stroke="#a8a29e"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <path
        d={`M ${toSvgX(-44)} ${toSvgY(10.5)} L ${toSvgX(-44)} ${toSvgY(-10.5)} L ${toSvgX(-34)} ${toSvgY(-10.5)}`}
        fill="none"
        stroke="#a8a29e"
        strokeWidth="5.5"
        strokeLinecap="round"
      />

      {/* Internal Sunken Campus Ponds (Main Pond, East Field Pond, Masjid Back Pond) */}
      <rect
        x={toSvgX(-44.5)}
        y={toSvgY(18.25)}
        width={54}
        height={23}
        rx="3"
        fill="#0e7490"
        stroke="#78716c"
        strokeWidth="1.2"
      />
      <rect
        x={toSvgX(44)}
        y={toSvgY(4)}
        width={36}
        height={36}
        rx="3"
        fill="#0e7490"
        stroke="#78716c"
        strokeWidth="1.2"
      />
      <rect
        x={toSvgX(51.5)}
        y={toSvgY(27)}
        width={26}
        height={28}
        rx="3"
        fill="#0e7490"
        stroke="#78716c"
        strokeWidth="1.2"
      />

      {/* Sports Field & Park */}
      <rect
        x={toSvgX(7)}
        y={toSvgY(2)}
        width={60}
        height={48}
        rx="3"
        fill="#786649"
        fillOpacity="0.65"
      />
      {interactive && (
        <text x={toSvgX(22)} y={toSvgY(15)} fill="#fde68a" fontSize="7" textAnchor="middle">
          Field
        </text>
      )}
      <rect x={toSvgX(-8)} y={toSvgY(38)} width={32} height={24} rx="3" fill="#2f6e38" />
      {interactive && (
        <text x={toSvgX(0)} y={toSvgY(45)} fill="#dcfce7" fontSize="7" textAnchor="middle">
          Park
        </text>
      )}

      {/* Darul Huda Model School */}
      <rect x={toSvgX(-55.4)} y={toSvgY(-5.9)} width={21.6} height={31.6} rx="2" fill="#2e7d5b" />

      {/* Connected 2-Floor Academic + Courtyard + Hostel */}
      <rect x={toSvgX(-34)} y={toSvgY(-10)} width={80} height={36} rx="2" fill="#e7dcc8" />
      <rect x={toSvgX(-30)} y={toSvgY(-4.8)} width={64} height={19.2} rx="1" fill="#475569" />

      {/* Canteen & Washblock & Cottage */}
      <rect x={toSvgX(-27.5)} y={toSvgY(-26)} width={30} height={18} rx="2" fill="#2d6b66" />
      <rect x={toSvgX(-4)} y={toSvgY(-23)} width={22} height={14} rx="2" fill="#d6d3d1" />
      <rect x={toSvgX(-27.5)} y={toSvgY(-52)} width={14} height={31.6} rx="2" fill="#d6c7ad" />

      {/* Grand Masjid */}
      <rect x={toSvgX(29)} y={toSvgY(30)} width={36} height={36} rx="3" fill="#fef3c7" />

      {/* Landmark Pins */}
      {LANDMARKS.map((lm) => {
        const px = toSvgX(lm.x);
        const pz = toSvgY(lm.z);
        const stamped = stampedIds.includes(lm.id);
        return (
          <g
            key={lm.id}
            className={interactive ? 'cursor-pointer' : undefined}
            onClick={interactive && onSelectLandmark ? () => onSelectLandmark(lm) : undefined}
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
