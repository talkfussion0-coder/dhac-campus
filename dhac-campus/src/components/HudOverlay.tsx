import React from 'react';
import {
  BookOpen,
  Camera,
  Compass,
  EyeOff,
  Flashlight,
  Image as ImageIcon,
  Moon,
  Settings,
  Sun,
  Sunrise,
  Sunset,
  SwitchCamera,
  Timer,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ActivePrompt,
  CameraMode,
  CustomWaypoint,
  formatGameClock,
  LANDMARKS,
  TIME_TRIAL_GATES,
  ToastNotice,
} from '../game/types';
import { AssamMapSvg } from './AssamMapSvg';

interface HudOverlayProps {
  stampedIds: string[];
  collectedQuillIds: string[];
  zoneLabel: string;
  muted: boolean;
  onToggleMute: () => void;
  torchOn: boolean;
  onToggleTorch: () => void;
  onOpenMap: () => void;
  onOpenCodex: () => void;
  onOpenSettings: () => void;
  prompt: ActivePrompt | null;
  onTriggerInteract: () => void;
  toasts: ToastNotice[];
  timeHours: number;
  cameraMode: CameraMode;
  onCycleCameraMode: () => void;
  letterbox: boolean;
  tourActive: boolean;
  tourCaption: string | null;
  onToggleTour: () => void;
  timeTrial: {
    active: boolean;
    gateIdx: number;
    elapsedSec: number;
  };
  onToggleTimeTrial: () => void;
  customWaypoint: CustomWaypoint | null;
  onClearWaypoint: () => void;
  getLivePlayerPos: () => { x: number; z: number; yaw: number } | undefined;
  nearestLandmark: { name: string; distanceMeters: number; bearing: string } | null;
  staminaBoostActive: boolean;
  cleanView: boolean;
  onToggleCleanView: () => void;
  onCapturePhoto: () => void;
}

const CAMERA_LABELS: Record<CameraMode, string> = {
  follow: 'Follow',
  wide: 'Wide',
  overhead: 'Overhead',
  firstperson: '1st Person',
  drone: 'Drone',
};

export const HudOverlay: React.FC<HudOverlayProps> = ({
  stampedIds,
  collectedQuillIds,
  zoneLabel,
  muted,
  onToggleMute,
  torchOn,
  onToggleTorch,
  onOpenMap,
  onOpenCodex,
  onOpenSettings,
  prompt,
  onTriggerInteract,
  toasts,
  timeHours,
  cameraMode,
  onCycleCameraMode,
  letterbox,
  tourActive,
  tourCaption,
  onToggleTour,
  timeTrial,
  onToggleTimeTrial,
  customWaypoint,
  onClearWaypoint,
  getLivePlayerPos,
  nearestLandmark,
  staminaBoostActive,
  cleanView,
  onToggleCleanView,
  onCapturePhoto,
}) => {
  const clockInfo = formatGameClock(timeHours);

  const SkyIcon =
    clockInfo.skyPhase === 'dawn'
      ? Sunrise
      : clockInfo.skyPhase === 'sunset'
      ? Sunset
      : clockInfo.skyPhase === 'night'
      ? Moon
      : Sun;

  if (cleanView) {
    return (
      <>
        {letterbox && (
          <>
            <div className="fixed inset-x-0 top-0 h-8 sm:h-12 bg-black z-10 pointer-events-none" />
            <div className="fixed inset-x-0 bottom-0 h-8 sm:h-12 bg-black z-10 pointer-events-none" />
          </>
        )}
        <div className="fixed inset-0 z-20 pointer-events-none p-3 sm:p-5 flex justify-end items-start">
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={onCapturePhoto}
              title="Take Campus Snapshot (P)"
              aria-label="Take Campus Snapshot"
              className="h-9 px-3 rounded-full bg-stone-950/85 border border-stone-600/80 hover:border-amber-400 text-stone-100 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
              <span>Snap</span>
            </button>
            <button
              type="button"
              onClick={onToggleCleanView}
              title="Show HUD (U)"
              aria-label="Show HUD"
              className="h-9 px-3 rounded-full bg-stone-950/85 border border-stone-600/80 hover:border-emerald-400 text-stone-100 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <EyeOff className="w-3.5 h-3.5 text-emerald-400" />
              <span>HUD</span>
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      {letterbox && (
        <>
          <div className="fixed inset-x-0 top-0 h-7 sm:h-11 bg-black z-10 pointer-events-none" />
          <div className="fixed inset-x-0 bottom-0 h-7 sm:h-11 bg-black z-10 pointer-events-none" />
        </>
      )}

      <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4">
        {/* Top Row: Circular Mini-Map + Curved Icon Arc (Top-Left) & Status Pills + Gear + Camera (Top-Right) */}
        <div className="flex items-start justify-between gap-2">
          {/* Top-Left: Circular Map + Curved Satellite Icon Buttons */}
          <div className="pointer-events-auto relative flex items-start shrink-0">
            <button
              type="button"
              onClick={onOpenMap}
              title="Expand Campus Map (M)"
              aria-label="Expand Campus Map"
              className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden bg-stone-950/90 border-2 border-stone-100/80 hover:border-amber-400 shadow-2xl transition-colors cursor-pointer shrink-0"
            >
              <AssamMapSvg
                stampedIds={stampedIds}
                getLivePlayerPos={getLivePlayerPos}
                customWaypoint={customWaypoint}
                preserveAspectRatio="xMidYMid slice"
                className="w-full h-full block"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0.5 left-1/2 -translate-x-1/2 text-[9px] font-bold tracking-wider text-white drop-shadow"
              >
                N
              </span>
            </button>

            {/* Curved Arc of Compact Circular Action Icons Hugging the Mini-Map */}
            <div className="flex flex-col gap-1.5 -ml-1 mt-0.5">
              <button
                type="button"
                onClick={onOpenCodex}
                title="Explorer Codex & Badges (C)"
                aria-label="Open Codex & Badges"
                className="ml-1.5 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-stone-900/80 border border-stone-500/70 hover:border-amber-400 text-amber-300 flex items-center justify-center shadow-md transition-colors cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={onToggleMute}
                title={muted ? 'Unmute Audio' : 'Mute Audio'}
                aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
                className="ml-2.5 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-stone-900/80 border border-stone-500/70 hover:border-stone-300 text-stone-100 flex items-center justify-center shadow-md transition-colors cursor-pointer"
              >
                {muted ? (
                  <VolumeX className="w-3.5 h-3.5 text-stone-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-emerald-300" />
                )}
              </button>

              <button
                type="button"
                onClick={onCycleCameraMode}
                title={`Camera View: ${CAMERA_LABELS[cameraMode]} (V)`}
                aria-label={`Change Camera (${CAMERA_LABELS[cameraMode]})`}
                className="ml-0.5 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-stone-900/80 border border-stone-500/70 hover:border-emerald-400 text-emerald-300 flex items-center justify-center shadow-md transition-colors cursor-pointer"
              >
                <SwitchCamera className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={onToggleTorch}
                title="Toggle Night Torch (F)"
                aria-label="Toggle Night Torch"
                aria-pressed={torchOn}
                className={`-ml-4 w-7 h-7 sm:w-8 sm:h-8 rounded-full border flex items-center justify-center shadow-md transition-colors cursor-pointer ${
                  torchOn
                    ? 'bg-amber-400 border-amber-200 text-stone-950'
                    : 'bg-stone-900/80 border-stone-500/70 hover:border-amber-400 text-stone-200'
                }`}
              >
                <Flashlight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Top-Right: Clock Pill + Stamps/Quills Pill + Gear Icon + Floating Snapshot Camera */}
          <div className="pointer-events-auto flex flex-col items-end gap-2 shrink-0">
            <div className="flex items-center gap-1.5">
              {/* Time Pill */}
              <div className="h-8 sm:h-9 px-2.5 sm:px-3 rounded-full bg-stone-900/78 border border-stone-600/70 shadow-md flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-stone-100 whitespace-nowrap">
                <SkyIcon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span className="font-mono font-semibold tabular-nums">{clockInfo.clockText}</span>
              </div>

              {/* Passport Stamps & Quills Pill */}
              <button
                type="button"
                onClick={onOpenCodex}
                title="View Passport Stamps & Quills"
                className="h-8 sm:h-9 px-2.5 sm:px-3 rounded-full bg-stone-900/78 border border-stone-600/70 hover:border-amber-400/70 shadow-md flex items-center gap-1.5 text-[11px] sm:text-xs font-mono font-semibold tabular-nums whitespace-nowrap cursor-pointer"
              >
                <span className="text-emerald-300">
                  {stampedIds.length}/{LANDMARKS.length}
                </span>
                <span className="text-stone-500" aria-hidden="true">·</span>
                <span className="text-amber-300">{collectedQuillIds.length}/12</span>
              </button>

              {/* Settings Gear Icon Only */}
              <button
                type="button"
                onClick={onOpenSettings}
                title="Settings & Pause (Esc)"
                aria-label="Open Settings"
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-stone-900/78 border border-stone-600/70 hover:border-amber-400 text-stone-100 flex items-center justify-center shadow-md transition-colors cursor-pointer shrink-0"
              >
                <Settings className="w-4 h-4 text-amber-300" />
              </button>
            </div>

            {/* Sub-row: Compact Zone / Compass Tag + Floating Circular Photo Snapshot Button */}
            <div className="flex items-center gap-2">
              <div className="rounded-full bg-stone-900/65 border border-stone-700/60 px-2.5 py-0.5 text-[10px] sm:text-[11px] text-stone-200 flex items-center gap-1.5 max-w-[46vw] sm:max-w-xs">
                <span
                  className={`truncate ${
                    zoneLabel.startsWith('In ') ? 'text-cyan-300 font-medium' : 'text-emerald-300'
                  }`}
                >
                  {cameraMode === 'drone' ? 'Drone Aerial' : zoneLabel}
                </span>
                {staminaBoostActive && (
                  <span className="text-amber-300 font-medium whitespace-nowrap shrink-0">
                    · Chai
                  </span>
                )}
                {customWaypoint && nearestLandmark && (
                  <>
                    <span className="text-stone-600" aria-hidden="true">·</span>
                    <Compass className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span className="font-mono tabular-nums text-emerald-300 whitespace-nowrap">
                      {nearestLandmark.distanceMeters}m
                    </span>
                    <button
                      type="button"
                      onClick={onClearWaypoint}
                      title="Clear 3D Pin"
                      aria-label="Clear 3D Pin"
                      className="text-stone-400 hover:text-red-300 cursor-pointer shrink-0"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={onCapturePhoto}
                title="Take Campus Snapshot (P)"
                aria-label="Take Campus Snapshot"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-stone-900/65 border border-stone-500/70 hover:border-amber-400 text-stone-100 flex items-center justify-center shadow-lg transition-colors cursor-pointer shrink-0"
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Active Tour / Time-Trial Compact Banner */}
        {(tourActive || timeTrial.active) && (
          <div className="pointer-events-auto flex flex-col items-center gap-1.5 self-center mt-1">
            {tourActive && tourCaption && (
              <div className="rounded-full bg-stone-950/90 border border-amber-500/50 px-3.5 py-1 shadow-lg flex items-center gap-2.5">
                <Video className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="text-[11px] sm:text-xs font-medium text-stone-100 truncate max-w-[55vw]">
                  {tourCaption}
                </span>
                <button
                  type="button"
                  onClick={onToggleTour}
                  className="text-[11px] text-amber-300 hover:text-amber-200 font-medium cursor-pointer whitespace-nowrap shrink-0"
                >
                  Exit
                </button>
              </div>
            )}
            {timeTrial.active && (
              <div className="rounded-full bg-stone-950/90 border border-cyan-500/50 px-3.5 py-1 shadow-lg flex items-center gap-2.5">
                <Timer className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="text-[11px] sm:text-xs font-medium text-stone-200 whitespace-nowrap">
                  Gate{' '}
                  <span className="font-mono tabular-nums text-cyan-300">
                    {timeTrial.gateIdx + 1}/{TIME_TRIAL_GATES.length}
                  </span>
                </span>
                <span className="text-stone-600" aria-hidden="true">·</span>
                <span className="font-mono text-[11px] sm:text-xs font-semibold tabular-nums text-amber-300">
                  {timeTrial.elapsedSec.toFixed(1)}s
                </span>
                <button
                  type="button"
                  onClick={onToggleTimeTrial}
                  className="text-[11px] text-stone-400 hover:text-red-300 cursor-pointer whitespace-nowrap shrink-0"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        )}

        {/* Transient Toast Notifications */}
        <div className="fixed top-20 sm:top-18 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 pointer-events-none z-20 w-[86vw] max-w-sm">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`w-full rounded-xl px-3.5 py-2 border shadow-xl text-center transition-all ${
                t.tone === 'emerald'
                  ? 'bg-emerald-950/95 border-emerald-500/60 text-emerald-100'
                  : t.tone === 'amber'
                  ? 'bg-amber-950/95 border-amber-500/60 text-amber-100'
                  : 'bg-stone-950/95 border-stone-600 text-stone-100'
              }`}
            >
              <div className="text-xs font-semibold tracking-wide">{t.title}</div>
              <div className="text-[11px] text-stone-300 mt-0.5">{t.detail}</div>
            </div>
          ))}
        </div>

        {/* Bottom Center: Contextual Interact Prompt & Drone Hint */}
        <div className="flex flex-col items-center gap-2 mt-auto">
          {cameraMode === 'drone' && !tourActive && (
            <div className="rounded-full bg-stone-950/85 border border-stone-700 px-3 py-1 text-[11px] text-sky-300 text-center">
              Drone Mode · WASD Fly · Space/Q Rise · Ctrl/Z Descend · V Exit
            </div>
          )}

          {prompt && (
            <button
              type="button"
              onClick={onTriggerInteract}
              className="pointer-events-auto rounded-full bg-stone-950/92 border border-amber-400/80 hover:bg-stone-900 px-4 py-2 shadow-xl flex items-center gap-2.5 transition-transform active:scale-95 cursor-pointer mb-20 sm:mb-3"
            >
              <span className="w-6 h-6 rounded-full bg-amber-500 text-stone-950 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                E
              </span>
              <div className="text-left pr-1">
                <div className="text-xs font-semibold text-stone-100 leading-tight">{prompt.title}</div>
                <div className="text-[10px] text-amber-300 leading-tight">{prompt.actionLabel}</div>
              </div>
            </button>
          )}
        </div>
      </div>
    </>
  );
};
