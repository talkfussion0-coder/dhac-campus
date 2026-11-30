import React, { useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Flashlight,
  Footprints,
  Hand,
  Zap,
} from 'lucide-react';

interface TouchControlsProps {
  visible: boolean;
  sprinting: boolean;
  torchOn: boolean;
  ridingBike: boolean;
  onMove: (dx: number, dy: number) => void;
  onToggleSprint: () => void;
  onToggleTorch: () => void;
  onWave: () => void;
  onRingBell: () => void;
  onJump: () => void;
  onInteract: () => void;
  canInteract: boolean;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  visible,
  sprinting,
  torchOn,
  ridingBike,
  onMove,
  onToggleSprint,
  onToggleTorch,
  onWave,
  onRingBell,
  onJump,
  onInteract,
  canInteract,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const activePointer = useRef<number | null>(null);

  if (!visible) return null;

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });

    const normX = Math.abs(dx / maxR) < 0.08 ? 0 : dx / maxR;
    const normY = Math.abs(dy / maxR) < 0.08 ? 0 : dy / maxR;
    onMove(normX, normY);
  };

  const resetStick = () => {
    activePointer.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div className="fixed inset-x-0 bottom-4 sm:bottom-6 z-10 px-4 sm:px-7 flex items-end justify-between pointer-events-none select-none">
      {/* Bottom-Left: Sprint Button Above Circular Analog D-Pad Joystick */}
      <div className="pointer-events-auto flex flex-col items-center gap-3 touch-none">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onToggleSprint();
          }}
          aria-label="Toggle Sprint"
          aria-pressed={sprinting}
          className={`relative w-11 h-11 sm:w-12 sm:h-12 rounded-full border shadow-lg transition-transform active:scale-95 flex items-center justify-center cursor-pointer ${
            sprinting
              ? 'bg-amber-400 text-stone-950 border-amber-200'
              : 'bg-stone-900/65 text-stone-100 border-stone-400/50'
          }`}
        >
          <Zap className="w-5 h-5" />
          <span className="absolute -bottom-2 px-1.5 py-0.2 rounded bg-stone-950/90 border border-stone-600/80 text-[9px] font-semibold text-stone-100 leading-tight whitespace-nowrap">
            RUN
          </span>
        </button>

        <div
          ref={padRef}
          onPointerDown={(e) => {
            e.stopPropagation();
            activePointer.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateStick(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (activePointer.current === e.pointerId) {
              updateStick(e.clientX, e.clientY);
            }
          }}
          onPointerUp={resetStick}
          onPointerCancel={resetStick}
          aria-label="Movement Joystick"
          className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-stone-900/55 border border-stone-300/35 touch-none flex items-center justify-center shadow-xl"
        >
          {/* Subtle 4-way directional chevrons matching reference joystick */}
          <ChevronUp className="w-3.5 h-3.5 text-white/60 absolute top-1.5 left-1/2 -translate-x-1/2 pointer-events-none" />
          <ChevronDown className="w-3.5 h-3.5 text-white/60 absolute bottom-1.5 left-1/2 -translate-x-1/2 pointer-events-none" />
          <ChevronLeft className="w-3.5 h-3.5 text-white/60 absolute left-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <ChevronRight className="w-3.5 h-3.5 text-white/60 absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />

          <div
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-stone-200/85 shadow-lg border border-white/80 pointer-events-none"
            style={{
              transform: `translate(${knob.x}px, ${knob.y}px)`,
            }}
          />
        </div>
      </div>

      {/* Bottom-Right: Clustered Action Arc (Wave above Jump + Contextual Use/Bell/Torch left of Jump) */}
      <div
        className="pointer-events-auto flex flex-col items-end gap-3 touch-none"
        onPointerDown={(e) => e.stopPropagation()}
      >
        {/* Wave Salam Button Above Jump */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onWave();
          }}
          aria-label="Wave Salam"
          className="relative mr-1 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-stone-900/65 active:scale-95 text-stone-100 border border-stone-400/50 shadow-lg flex items-center justify-center cursor-pointer"
        >
          <Hand className="w-5 h-5" />
          <span className="absolute -bottom-2 px-1.5 rounded bg-stone-950/90 border border-stone-600/80 text-[9px] font-semibold text-stone-100 leading-tight whitespace-nowrap">
            Wave
          </span>
        </button>

        {/* Bottom Row: Left Action (USE / Bell / Torch) + Main Large JUMP */}
        <div className="flex items-end gap-3.5">
          {canInteract ? (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onInteract();
              }}
              aria-label="Interact"
              className="relative mb-1 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-emerald-500 active:scale-95 text-stone-950 border-2 border-emerald-200 shadow-xl flex items-center justify-center font-bold text-xs cursor-pointer whitespace-nowrap"
            >
              USE
              <span className="absolute -bottom-2 px-1.5 rounded bg-stone-950/95 border border-emerald-400/80 text-[9px] font-semibold text-emerald-300 leading-tight">
                E
              </span>
            </button>
          ) : ridingBike ? (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onRingBell();
              }}
              aria-label="Ring Bicycle Bell"
              className="relative mb-1 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-amber-400 active:scale-95 text-stone-950 border border-amber-200 shadow-lg flex items-center justify-center cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute -bottom-2 px-1.5 rounded bg-stone-950/90 border border-stone-600/80 text-[9px] font-semibold text-stone-100 leading-tight">
                Bell
              </span>
            </button>
          ) : (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onToggleTorch();
              }}
              aria-label="Toggle Night Torch"
              aria-pressed={torchOn}
              className={`relative mb-1 w-11 h-11 sm:w-12 sm:h-12 rounded-full border shadow-lg transition-transform active:scale-95 flex items-center justify-center cursor-pointer ${
                torchOn
                  ? 'bg-amber-400 text-stone-950 border-amber-200'
                  : 'bg-stone-900/65 text-stone-100 border-stone-400/50'
              }`}
            >
              <Flashlight className="w-4 h-4" />
              <span className="absolute -bottom-2 px-1.5 rounded bg-stone-950/90 border border-stone-600/80 text-[9px] font-semibold text-stone-100 leading-tight">
                Torch
              </span>
            </button>
          )}

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onJump();
            }}
            aria-label="Jump"
            className="relative w-15 h-15 sm:w-16 sm:h-16 rounded-full bg-stone-900/68 active:scale-95 text-stone-100 font-bold text-xs shadow-xl border border-stone-300/60 flex items-center justify-center cursor-pointer whitespace-nowrap"
          >
            <Footprints className="w-6 h-6" />
            <span className="absolute -bottom-2 px-2 rounded bg-stone-950/90 border border-stone-600/80 text-[9px] font-semibold text-stone-100 leading-tight whitespace-nowrap">
              JUMP
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
