import React from 'react';
import {
  Bell,
  Bike,
  Camera,
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudRain,
  Compass,
  Eye,
  EyeOff,
  Flashlight,
  Gamepad2,
  Hand,
  Image as ImageIcon,
  Maximize2,
  Moon,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import {
  ActivePrompt,
  CameraMode,
  formatGameClock,
  GraphicsQuality,
  LANDMARKS,
  PhotoFilter,
  TIME_PRESET_HOURS,
  TimePreset,
  ToastNotice,
  WeatherMode,
} from '../game/types';
import { AssamMapSvg } from './AssamMapSvg';

interface HudOverlayProps {
  delegateName: string;
  stampedIds: string[];
  collectedQuillIds: string[];
  score: number;
  goalsScored: number;
  zoneLabel: string;
  speedKmh: number;
  muted: boolean;
  onToggleMute: () => void;
  onOpenMap: () => void;
  onPause: () => void;
  prompt: ActivePrompt | null;
  onTriggerInteract: () => void;
  toasts: ToastNotice[];
  timeHours: number;
  autoCycle: boolean;
  cycleSpeed: number;
  onChangeTimeHours: (hours: number) => void;
  onToggleAutoCycle: () => void;
  onCycleTimeSpeed: () => void;
  cameraMode: CameraMode;
  onChangeCameraMode: (mode: CameraMode) => void;
  onCycleCameraMode: () => void;
  onRecenterCamera: () => void;
  torchOn: boolean;
  onToggleTorch: () => void;
  onWave: () => void;
  getLivePlayerPos: () => { x: number; z: number; yaw: number } | undefined;
  nearestLandmark: { name: string; distanceMeters: number; bearing: string } | null;
  dockCollapsed: boolean;
  onToggleDock: () => void;
  touchControlsVisible: boolean;
  onToggleTouchControls: () => void;
  staminaBoostActive: boolean;
  cleanView: boolean;
  onToggleCleanView: () => void;
  weatherMode: WeatherMode;
  onChangeWeatherMode: (mode: WeatherMode) => void;
  graphicsQuality: GraphicsQuality;
  onChangeGraphicsQuality: (q: GraphicsQuality) => void;
  photoFilter: PhotoFilter;
  onChangePhotoFilter: (f: PhotoFilter) => void;
  onCapturePhoto: () => void;
  ridingBike: boolean;
  onToggleBike: () => void;
  onRingBell: () => void;
}

const CAMERA_LABELS: Record<CameraMode, string> = {
  follow: 'Follow',
  wide: 'Wide',
  overhead: 'Overhead',
  firstperson: '1st Person',
};

const WEATHER_OPTIONS: Array<{ id: WeatherMode; label: string; Icon: React.FC<{ className?: string }> }> = [
  { id: 'clear', label: 'Clear', Icon: Sun },
  { id: 'breeze', label: 'Breeze', Icon: Wind },
  { id: 'rain', label: 'Rain', Icon: CloudRain },
  { id: 'mist', label: 'Mist', Icon: Cloud },
];

const FILTER_OPTIONS: Array<{ id: PhotoFilter; label: string }> = [
  { id: 'natural', label: 'Natural' },
  { id: 'golden', label: 'Golden' },
  { id: 'crisp', label: 'Crisp' },
  { id: 'vintage', label: 'Vintage' },
];

export const HudOverlay: React.FC<HudOverlayProps> = ({
  delegateName,
  stampedIds,
  collectedQuillIds,
  score,
  goalsScored,
  zoneLabel,
  speedKmh,
  muted,
  onToggleMute,
  onOpenMap,
  onPause,
  prompt,
  onTriggerInteract,
  toasts,
  timeHours,
  autoCycle,
  cycleSpeed,
  onChangeTimeHours,
  onToggleAutoCycle,
  onCycleTimeSpeed,
  cameraMode,
  onChangeCameraMode,
  onCycleCameraMode,
  onRecenterCamera,
  torchOn,
  onToggleTorch,
  onWave,
  getLivePlayerPos,
  nearestLandmark,
  dockCollapsed,
  onToggleDock,
  touchControlsVisible,
  onToggleTouchControls,
  staminaBoostActive,
  cleanView,
  onToggleCleanView,
  weatherMode,
  onChangeWeatherMode,
  graphicsQuality,
  onChangeGraphicsQuality,
  photoFilter,
  onChangePhotoFilter,
  onCapturePhoto,
  ridingBike,
  onToggleBike,
  onRingBell,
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
      <div className="fixed inset-0 z-10 pointer-events-none p-3 sm:p-5 flex justify-end items-start">
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={onCapturePhoto}
            title="Take Campus Snapshot (P)"
            aria-label="Take Campus Snapshot"
            className="h-9 px-3 rounded-xl bg-stone-950/85 border border-stone-700/80 hover:border-amber-400 text-stone-100 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
            <span>Snap</span>
          </button>
          <button
            type="button"
            onClick={onToggleCleanView}
            title="Show HUD (U)"
            aria-label="Show HUD"
            className="h-9 px-3 rounded-xl bg-stone-950/85 border border-stone-700/80 hover:border-emerald-400 text-stone-100 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <EyeOff className="w-3.5 h-3.5 text-emerald-400" />
            <span>HUD</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* Top Perimeter Clusters */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left: Streamlined Passport, Clock, Zone & Speedometer */}
        <div className="pointer-events-auto rounded-xl bg-stone-950/92 border border-stone-700/80 px-3 sm:px-4 py-2 shadow-lg max-w-[56vw] sm:max-w-none">
          <div className="flex items-center gap-2.5 sm:gap-3.5 text-xs sm:text-sm text-stone-200">
            <div className="flex items-center gap-1.5">
              <svg viewBox="0 0 20 20" className="w-4 h-4 text-emerald-400 shrink-0" fill="none">
                <rect x="3" y="2" width="14" height="16" rx="2" stroke="currentColor" strokeWidth="1.6" />
                <circle cx="10" cy="9" r="3" stroke="currentColor" strokeWidth="1.4" />
                <line x1="6" y1="14.5" x2="14" y2="14.5" stroke="currentColor" strokeWidth="1.4" />
              </svg>
              <span className="text-stone-400 hidden sm:inline">Passport</span>
              <span className="font-mono font-semibold tabular-nums text-emerald-300">
                {stampedIds.length}/{LANDMARKS.length}
              </span>
            </div>

            <span className="text-stone-600" aria-hidden="true">·</span>

            <div className="flex items-center gap-1.5">
              <svg viewBox="0 0 20 20" className="w-4 h-4 text-amber-400 shrink-0" fill="currentColor">
                <path d="M10 2 L12.8 7.5 L18 10 L12.8 12.5 L10 18 L7.2 12.5 L2 10 L7.2 7.5 Z" />
              </svg>
              <span className="text-stone-400 hidden sm:inline">Quills</span>
              <span className="font-mono font-semibold tabular-nums text-amber-300">
                {collectedQuillIds.length}/12
              </span>
            </div>

            <span className="text-stone-600 hidden md:inline" aria-hidden="true">·</span>

            <div className="hidden md:flex items-center gap-1.5">
              <span className="text-stone-400">Merit</span>
              <span className="font-mono font-semibold tabular-nums text-stone-100">
                {score}
              </span>
            </div>

            {goalsScored > 0 && (
              <>
                <span className="text-stone-600 hidden lg:inline" aria-hidden="true">·</span>
                <div className="hidden lg:flex items-center gap-1 text-emerald-300 font-mono text-xs tabular-nums">
                  Goals {goalsScored}
                </div>
              </>
            )}
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-stone-300">
            <span className="inline-flex items-center gap-1 text-amber-300 font-mono font-semibold tabular-nums whitespace-nowrap">
              <SkyIcon className="w-3.5 h-3.5 shrink-0" />
              {clockInfo.clockText}
            </span>
            <span className="text-stone-400">{clockInfo.period}</span>
            <span className="text-stone-600" aria-hidden="true">·</span>
            <span className={zoneLabel.startsWith('In ') ? 'text-cyan-300 font-medium' : 'text-emerald-300'}>
              {zoneLabel}
            </span>
            {speedKmh > 0 && (
              <>
                <span className="text-stone-600 hidden sm:inline" aria-hidden="true">·</span>
                <span className="hidden sm:inline font-mono tabular-nums text-stone-300">
                  {speedKmh} km/h
                </span>
              </>
            )}
            <span className="text-stone-600 hidden md:inline" aria-hidden="true">·</span>
            <span className="hidden md:inline truncate max-w-[120px] text-stone-400">
              {delegateName || 'Guest Visitor'}
            </span>
            {staminaBoostActive && (
              <>
                <span className="text-stone-600" aria-hidden="true">·</span>
                <span className="text-amber-300 font-medium whitespace-nowrap">Chai Sprint</span>
              </>
            )}
          </div>

          {nearestLandmark && (
            <div className="mt-0.5 hidden sm:flex items-center gap-1.5 text-[11px] text-stone-400">
              <Compass className="w-3 h-3 text-sky-400 shrink-0" />
              <span className="truncate max-w-[230px]">
                Nearest: <span className="text-stone-200">{nearestLandmark.name}</span>
              </span>
              <span className="font-mono tabular-nums text-sky-300">
                {nearestLandmark.distanceMeters}m {nearestLandmark.bearing}
              </span>
            </div>
          )}
        </div>

        {/* Top-Right: Camera + Clean View + Torch + Audio + Pause + Live Mini-Map */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onCycleCameraMode}
              title="Switch Camera View (V)"
              aria-label={`Change Camera (${CAMERA_LABELS[cameraMode]})`}
              className="h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl bg-stone-950/92 border border-stone-700/80 hover:border-emerald-400/70 text-stone-100 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Camera className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="hidden xs:inline sm:inline">{CAMERA_LABELS[cameraMode]}</span>
            </button>

            <button
              type="button"
              onClick={onToggleCleanView}
              title="Clean Cinema View (U)"
              aria-label="Clean Cinema View"
              className="h-9 sm:h-10 w-9 sm:w-10 rounded-xl bg-stone-950/92 border border-stone-700/80 hover:border-emerald-400 text-stone-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <Eye className="w-4 h-4 text-sky-300" />
            </button>

            <button
              type="button"
              onClick={onToggleTorch}
              title="Toggle Night Torch (F)"
              aria-label="Toggle Night Torch"
              aria-pressed={torchOn}
              className={`h-9 sm:h-10 w-9 sm:w-10 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                torchOn
                  ? 'bg-amber-500 border-amber-300 text-stone-950'
                  : 'bg-stone-950/92 border-stone-700/80 hover:border-stone-500 text-stone-200'
              }`}
            >
              <Flashlight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              title={muted ? 'Unmute Audio' : 'Mute Audio'}
              aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
              className="h-9 sm:h-10 w-9 sm:w-10 rounded-xl bg-stone-950/92 border border-stone-700/80 hover:border-stone-500 text-stone-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              {muted ? <VolumeX className="w-4 h-4 text-stone-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            </button>

            <button
              type="button"
              onClick={onPause}
              title="Pause (Esc)"
              aria-label="Pause Game"
              className="h-9 sm:h-10 w-9 sm:w-10 rounded-xl bg-stone-950/92 border border-stone-700/80 hover:border-stone-500 text-stone-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenMap}
            title="Expand Campus Map (M)"
            aria-label="Expand Campus Map"
            className="group relative w-32 sm:w-44 rounded-xl bg-stone-950/92 border border-stone-700/85 hover:border-amber-400 p-1.5 shadow-xl transition-colors cursor-pointer"
          >
            <AssamMapSvg
              stampedIds={stampedIds}
              getLivePlayerPos={getLivePlayerPos}
              className="w-full h-auto rounded-lg"
            />
            <span className="absolute bottom-2 right-2 w-6 h-6 rounded-md bg-stone-950/85 border border-stone-700 text-amber-300 flex items-center justify-center group-hover:bg-amber-500 group-hover:text-stone-950 transition-colors">
              <Maximize2 className="w-3 h-3" />
            </span>
          </button>
        </div>
      </div>

      {/* Transient Toast Notifications */}
      <div className="fixed top-22 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 pointer-events-none z-20 w-[88vw] max-w-sm">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`w-full rounded-xl px-4 py-2 border shadow-xl text-center transition-all ${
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

      {/* Bottom Center: Context Prompt + Collapsible Control Dock */}
      <div className="flex flex-col items-center gap-2">
        {prompt && (
          <button
            type="button"
            onClick={onTriggerInteract}
            className="pointer-events-auto rounded-xl bg-stone-950/95 border border-amber-400/75 hover:bg-stone-900 px-4 py-2 shadow-xl flex items-center gap-3 transition-transform active:scale-95 cursor-pointer mb-20 sm:mb-2"
          >
            <span className="w-7 h-7 rounded-md bg-amber-500 text-stone-950 font-mono text-xs font-bold flex items-center justify-center shrink-0">
              E
            </span>
            <div className="text-left">
              <div className="text-xs font-semibold text-stone-100 leading-tight">{prompt.title}</div>
              <div className="text-[11px] text-amber-300 leading-tight mt-0.5">{prompt.actionLabel}</div>
            </div>
          </button>
        )}

        <div className="pointer-events-auto flex flex-col items-center z-20 max-w-full">
          <button
            type="button"
            onClick={onToggleDock}
            className="px-3.5 py-1 rounded-t-lg bg-stone-950/92 border border-b-0 border-stone-700/80 text-[11px] font-medium text-stone-300 hover:text-stone-100 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Controls, Weather & Time (H)</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Hide Controls (H)</span>
              </>
            )}
          </button>

          {!dockCollapsed && (
            <div className="rounded-xl rounded-t-none bg-stone-950/95 border border-stone-700/80 px-3 py-2.5 shadow-xl flex flex-col gap-2 max-w-[94vw]">
              {/* Row 1: Dynamic Day/Night Cycle Controls */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                <div className="flex items-center gap-1 bg-stone-900 rounded-lg p-0.5 border border-stone-800">
                  <button
                    type="button"
                    onClick={onToggleAutoCycle}
                    title="Pause or Resume Auto Day/Night Cycle (T)"
                    className={`px-2 py-1 rounded-md text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                      autoCycle
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    {autoCycle ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    <span>{autoCycle ? 'Auto' : 'Paused'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onCycleTimeSpeed}
                    title="Change Day/Night Cycle Speed"
                    className="px-2 py-1 rounded-md text-xs font-mono tabular-nums text-amber-300 hover:bg-stone-800 cursor-pointer whitespace-nowrap"
                  >
                    {cycleSpeed}x
                  </button>
                </div>

                <input
                  type="range"
                  min={0}
                  max={23.95}
                  step={0.05}
                  value={timeHours}
                  onChange={(e) => onChangeTimeHours(parseFloat(e.target.value))}
                  aria-label="Time of Day Slider"
                  className="w-28 sm:w-36 accent-amber-400 cursor-pointer"
                />

                <div className="flex items-center bg-stone-900 rounded-lg p-0.5 border border-stone-800">
                  {(['dawn', 'morning', 'noon', 'sunset', 'night'] as TimePreset[]).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onChangeTimeHours(TIME_PRESET_HOURS[preset])}
                      className={`px-2 py-1 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                        clockInfo.presetMatch === preset
                          ? 'bg-amber-500 text-stone-950'
                          : 'text-stone-300 hover:text-stone-100'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Row 2: Weather, Graphics Quality, Color Filters & Photo Snapshot */}
              <div className="flex flex-wrap items-center justify-center gap-2 border-t border-stone-800/80 pt-2">
                <div className="flex items-center bg-stone-900 rounded-lg p-0.5 border border-stone-800">
                  {WEATHER_OPTIONS.map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChangeWeatherMode(id)}
                      className={`px-2 py-1 rounded-md text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                        weatherMode === id
                          ? 'bg-sky-500 text-stone-950'
                          : 'text-stone-300 hover:text-stone-100'
                      }`}
                    >
                      <Icon className="w-3 h-3 shrink-0" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center bg-stone-900 rounded-lg p-0.5 border border-stone-800">
                  {(['high', 'balanced'] as GraphicsQuality[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => onChangeGraphicsQuality(q)}
                      className={`px-2 py-1 rounded-md text-xs font-medium capitalize flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                        graphicsQuality === q
                          ? 'bg-amber-500 text-stone-950'
                          : 'text-stone-300 hover:text-stone-100'
                      }`}
                    >
                      <Sparkles className="w-3 h-3 shrink-0" />
                      <span>{q}</span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center bg-stone-900 rounded-lg p-0.5 border border-stone-800">
                  <Palette className="w-3 h-3 text-amber-300 mx-1.5 shrink-0" />
                  {FILTER_OPTIONS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onChangePhotoFilter(f.id)}
                      className={`px-2 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        photoFilter === f.id
                          ? 'bg-amber-500 text-stone-950'
                          : 'text-stone-300 hover:text-stone-100'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={onCapturePhoto}
                  title="Download PNG Snapshot (P)"
                  className="px-2.5 py-1 rounded-lg bg-stone-900 border border-stone-800 hover:border-amber-400 text-amber-300 text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <ImageIcon className="w-3 h-3" />
                  <span>Photo (P)</span>
                </button>
              </div>

              {/* Row 3: Camera Modes, Bicycle, Bell, Wave, Torch & Joystick */}
              <div className="flex flex-wrap items-center justify-center gap-1.5 border-t border-stone-800/80 pt-2">
                <div className="flex items-center bg-stone-900 rounded-lg p-0.5 border border-stone-800">
                  {(['follow', 'wide', 'overhead', 'firstperson'] as CameraMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onChangeCameraMode(mode)}
                      className={`px-2 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        cameraMode === mode
                          ? 'bg-emerald-500 text-stone-950'
                          : 'text-stone-300 hover:text-stone-100'
                      }`}
                    >
                      {CAMERA_LABELS[mode]}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={onRecenterCamera}
                  title="Recenter Camera Behind You (R)"
                  className="px-2.5 py-1 rounded-lg bg-stone-900 border border-stone-800 hover:border-stone-600 text-stone-200 text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3 text-stone-400" />
                  <span>Center</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleBike}
                  title="Mount / Dismount Campus Bicycle (B)"
                  className={`px-2.5 py-1 rounded-lg border text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                    ridingBike
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                      : 'bg-stone-900 border-stone-800 text-stone-300 hover:text-stone-100'
                  }`}
                >
                  <Bike className="w-3 h-3" />
                  <span>{ridingBike ? 'Dismount' : 'Bike (B)'}</span>
                </button>

                <button
                  type="button"
                  onClick={onRingBell}
                  title="Ring Bicycle Bell (K)"
                  className="px-2.5 py-1 rounded-lg bg-stone-900 border border-stone-800 hover:border-amber-400 text-amber-300 text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Bell className="w-3 h-3" />
                  <span>Bell</span>
                </button>

                <button
                  type="button"
                  onClick={onWave}
                  title="Wave Salam Emote (G)"
                  className="px-2.5 py-1 rounded-lg bg-stone-900 border border-stone-800 hover:border-emerald-500/60 text-emerald-300 text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Hand className="w-3 h-3" />
                  <span>Wave</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleTorch}
                  title="Toggle Night Torch (F)"
                  className={`px-2.5 py-1 rounded-lg border text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                    torchOn
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-stone-900 border-stone-800 text-stone-300 hover:text-stone-100'
                  }`}
                >
                  <Flashlight className="w-3 h-3" />
                  <span>Torch</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleTouchControls}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                    touchControlsVisible
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                      : 'bg-stone-900 border-stone-800 text-stone-300 hover:text-stone-100'
                  }`}
                >
                  <Gamepad2 className="w-3.5 h-3.5" />
                  <span>Joystick</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
