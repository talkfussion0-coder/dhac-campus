import React, { useRef, useState } from 'react';
import { Bell, Flashlight, Hand } from 'lucide-react';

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
    <div className="fixed inset-x-0 bottom-10 z-10 px-4 sm:px-6 flex items-end justify-between pointer-events-none select-none">
      {/* Left Virtual Analog Joystick */}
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
        className="pointer-events-auto relative w-28 h-28 rounded-full bg-stone-950/80 border-2 border-stone-600/80 touch-none flex items-center justify-center shadow-xl"
      >
        <div className="absolute inset-3 rounded-full border border-stone-700/50 pointer-events-none" />
        <div
          className="w-11 h-11 rounded-full bg-amber-400 shadow-lg border-2 border-amber-200 pointer-events-none"
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
        />
      </div>

      {/* Right Action Cluster (Contextual USE / Bell / Wave / Torch / Run / Jump) */}
      <div
        className="pointer-events-auto flex flex-col items-end gap-2 touch-none"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2">
          {canInteract && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onInteract();
              }}
              aria-label="Interact"
              className="w-13 h-13 rounded-full bg-emerald-500 active:scale-95 text-stone-950 font-bold text-xs shadow-xl border-2 border-emerald-200 flex items-center justify-center cursor-pointer whitespace-nowrap"
            >
              USE
            </button>
          )}

          {ridingBike && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onRingBell();
              }}
              aria-label="Ring Bicycle Bell"
              title="Ring Bicycle Bell (K)"
              className="w-11 h-11 rounded-full bg-amber-400 active:scale-95 text-stone-950 border border-amber-200 shadow-lg flex items-center justify-center cursor-pointer"
            >
              <Bell className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onWave();
            }}
            aria-label="Wave Salam"
            title="Wave Salam (G)"
            className="w-11 h-11 rounded-full bg-stone-900/90 active:scale-95 text-emerald-300 border border-stone-600 shadow-lg flex items-center justify-center cursor-pointer"
          >
            <Hand className="w-4 h-4" />
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onToggleTorch();
            }}
            aria-label="Toggle Night Torch"
            aria-pressed={torchOn}
            title="Toggle Torch (F)"
            className={`w-11 h-11 rounded-full shadow-lg border transition-transform active:scale-95 flex items-center justify-center cursor-pointer ${
              torchOn
                ? 'bg-amber-400 text-stone-950 border-amber-200'
                : 'bg-stone-900/90 text-stone-200 border-stone-600'
            }`}
          >
            <Flashlight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-end gap-2.5">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onToggleSprint();
            }}
            aria-label="Toggle Sprint"
            aria-pressed={sprinting}
            className={`w-12 h-12 rounded-full font-bold text-[11px] shadow-lg border transition-transform active:scale-95 flex items-center justify-center cursor-pointer whitespace-nowrap ${
              sprinting
                ? 'bg-amber-400 text-stone-950 border-amber-200'
                : 'bg-stone-900/90 text-stone-200 border-stone-600'
            }`}
          >
            RUN
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onJump();
            }}
            aria-label="Jump"
            className="w-16 h-16 rounded-full bg-amber-500 active:scale-95 text-stone-950 font-bold text-xs shadow-xl border-2 border-amber-200 flex items-center justify-center cursor-pointer whitespace-nowrap"
          >
            JUMP
          </button>
        </div>
      </div>
    </div>
  );
};
