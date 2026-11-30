import React, { useState } from 'react';
import {
  Award,
  Bell,
  Bike,
  Camera,
  Cloud,
  CloudRain,
  Eye,
  Film,
  Flame,
  Flag,
  Flashlight,
  Gamepad2,
  Hand,
  Image as ImageIcon,
  Music,
  Palette,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Timer,
  Umbrella,
  Video,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import {
  BADGES,
  CameraMode,
  formatGameClock,
  GraphicsQuality,
  LANDMARKS,
  PhotoFilter,
  TIME_PRESET_HOURS,
  TimePreset,
  WeatherMode,
} from '../game/types';

interface PauseVictoryModalProps {
  mode: 'PAUSED' | 'VICTORY';
  delegateName: string;
  stampedCount: number;
  quillCount: number;
  unlockedBadgesCount: number;
  challengesSolved: number;
  bestTimeTrialSec: number | null;
  score: number;
  onResume: () => void;
  onRestart: () => void;
  // Consolidated Settings Props
  lookSensitivity: number;
  onChangeLookSensitivity: (val: number) => void;
  touchControlsVisible: boolean;
  onToggleTouchControls: () => void;
  muted: boolean;
  onToggleMute: () => void;
  ambienceEnabled: boolean;
  onToggleAmbience: () => void;
  timeHours: number;
  autoCycle: boolean;
  cycleSpeed: number;
  onChangeTimeHours: (hours: number) => void;
  onToggleAutoCycle: () => void;
  onCycleTimeSpeed: () => void;
  weatherMode: WeatherMode;
  onChangeWeatherMode: (mode: WeatherMode) => void;
  cameraMode: CameraMode;
  onChangeCameraMode: (mode: CameraMode) => void;
  cameraFov: number;
  onChangeCameraFov: (fov: number) => void;
  onRecenterCamera: () => void;
  letterbox: boolean;
  onToggleLetterbox: () => void;
  cleanView: boolean;
  onToggleCleanView: () => void;
  graphicsQuality: GraphicsQuality;
  onChangeGraphicsQuality: (q: GraphicsQuality) => void;
  photoFilter: PhotoFilter;
  onChangePhotoFilter: (f: PhotoFilter) => void;
  onCapturePhoto: () => void;
  tourActive: boolean;
  onToggleTour: () => void;
  timeTrialActive: boolean;
  onToggleTimeTrial: () => void;
  onLaunchLanterns: () => void;
  umbrellaOpen: boolean;
  onToggleUmbrella: () => void;
  ridingBike: boolean;
  onToggleBike: () => void;
  onRingBell: () => void;
  torchOn: boolean;
  onToggleTorch: () => void;
  onWave: () => void;
}

const CAMERA_MODES: Array<{ id: CameraMode; label: string }> = [
  { id: 'follow', label: 'Follow' },
  { id: 'wide', label: 'Wide' },
  { id: 'overhead', label: 'Overhead' },
  { id: 'firstperson', label: '1st Person' },
  { id: 'drone', label: 'Drone' },
];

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

export const PauseVictoryModal: React.FC<PauseVictoryModalProps> = ({
  mode,
  delegateName,
  stampedCount,
  quillCount,
  unlockedBadgesCount,
  challengesSolved,
  bestTimeTrialSec,
  score,
  onResume,
  onRestart,
  lookSensitivity,
  onChangeLookSensitivity,
  touchControlsVisible,
  onToggleTouchControls,
  muted,
  onToggleMute,
  ambienceEnabled,
  onToggleAmbience,
  timeHours,
  autoCycle,
  cycleSpeed,
  onChangeTimeHours,
  onToggleAutoCycle,
  onCycleTimeSpeed,
  weatherMode,
  onChangeWeatherMode,
  cameraMode,
  onChangeCameraMode,
  cameraFov,
  onChangeCameraFov,
  onRecenterCamera,
  letterbox,
  onToggleLetterbox,
  cleanView,
  onToggleCleanView,
  graphicsQuality,
  onChangeGraphicsQuality,
  photoFilter,
  onChangePhotoFilter,
  onCapturePhoto,
  tourActive,
  onToggleTour,
  timeTrialActive,
  onToggleTimeTrial,
  onLaunchLanterns,
  umbrellaOpen,
  onToggleUmbrella,
  ridingBike,
  onToggleBike,
  onRingBell,
  torchOn,
  onToggleTorch,
  onWave,
}) => {
  const isVictory = mode === 'VICTORY';
  const [tab, setTab] = useState<'controls' | 'world' | 'activities'>('controls');
  const clockInfo = formatGameClock(timeHours);

  const runAndResume = (fn: () => void) => {
    fn();
    onResume();
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-2 sm:p-5 bg-stone-950/80 touch-pan-y">
      <div className="w-full max-w-lg rounded-2xl bg-stone-950 border border-stone-700 shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden">
        {/* Slim Sticky Header Bar (Title + Quick Resume/Close) */}
        <div className="px-4 py-2.5 sm:px-5 sm:py-3.5 border-b border-stone-800/80 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {isVictory && (
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-400 flex items-center justify-center shrink-0">
                <Award className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="text-base sm:text-xl font-semibold text-stone-100 font-display truncate">
                {isVictory ? 'Assam Campus Tour Complete' : 'Campus Settings & Pause'}
              </h2>
              <p className="text-[11px] text-stone-400 truncate">
                {isVictory
                  ? `Well done ${delegateName || 'Visitor'} — all landmarks stamped.`
                  : `${delegateName || 'Guest Visitor'} · Challenges ${challengesSolved}${
                      bestTimeTrialSec !== null ? ` · Best Trial ${bestTimeTrialSec.toFixed(1)}s` : ''
                    }`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onResume}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              {isVictory ? 'Roam' : 'Resume'}
            </button>
            <button
              type="button"
              onClick={onResume}
              aria-label="Close Settings"
              className="w-8 h-8 rounded-lg bg-stone-900 hover:bg-stone-800 text-stone-300 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Full-Height Touch-Scrollable Body (Stats + Tabs + Controls + Reset) */}
        <div className="flex-1 overflow-y-auto overscroll-contain touch-pan-y p-3 sm:p-5 space-y-3 sm:space-y-4">
          {/* Progress Summary Strip */}
          <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-stone-900 border border-stone-800 p-2 text-center">
            <div>
              <div className="text-[10px] text-stone-400">Stamps</div>
              <div className="font-mono text-xs sm:text-sm font-semibold text-emerald-400 tabular-nums">
                {stampedCount}/{LANDMARKS.length}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-stone-400">Quills</div>
              <div className="font-mono text-xs sm:text-sm font-semibold text-amber-400 tabular-nums">
                {quillCount}/12
              </div>
            </div>
            <div>
              <div className="text-[10px] text-stone-400">Badges</div>
              <div className="font-mono text-xs sm:text-sm font-semibold text-sky-400 tabular-nums">
                {unlockedBadgesCount}/{BADGES.length}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-stone-400">Merit</div>
              <div className="font-mono text-xs sm:text-sm font-semibold text-stone-100 tabular-nums">
                {score}
              </div>
            </div>
          </div>

          {/* Segmented Settings Tabs */}
          <div className="grid grid-cols-3 gap-1 bg-stone-900 border border-stone-800 rounded-xl p-1">
            <button
              type="button"
              onClick={() => setTab('controls')}
              className={`py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'controls' ? 'bg-amber-500 text-stone-950' : 'text-stone-300 hover:text-stone-100'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span>Controls</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('world')}
              className={`py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'world' ? 'bg-amber-500 text-stone-950' : 'text-stone-300 hover:text-stone-100'
              }`}
            >
              <Camera className="w-3.5 h-3.5 shrink-0" />
              <span>World &amp; Cam</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('activities')}
              className={`py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'activities' ? 'bg-amber-500 text-stone-950' : 'text-stone-300 hover:text-stone-100'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Activities</span>
            </button>
          </div>

          {tab === 'controls' && (
            <>
              {/* Look Sensitivity Slider */}
              <div className="rounded-xl bg-stone-900 border border-stone-800 p-3.5">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-semibold text-stone-100">
                    Camera Look Sensitivity
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-amber-300 tabular-nums">
                      {lookSensitivity.toFixed(1)}x
                    </span>
                    {Math.abs(lookSensitivity - 1.0) > 0.05 && (
                      <button
                        type="button"
                        onClick={() => onChangeLookSensitivity(1.0)}
                        className="text-[11px] text-stone-400 hover:text-stone-200 underline cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>
                <input
                  type="range"
                  min={0.3}
                  max={2.5}
                  step={0.1}
                  value={lookSensitivity}
                  onChange={(e) => onChangeLookSensitivity(parseFloat(e.target.value))}
                  aria-label="Camera Look Sensitivity"
                  className="w-full accent-amber-400 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-stone-400 mt-1">
                  <span>Slow (0.3x)</span>
                  <span>Normal (1.0x)</span>
                  <span>Fast (2.5x)</span>
                </div>
              </div>

              {/* Touch & Audio Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onToggleTouchControls}
                  className={`rounded-xl border px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    touchControlsVisible
                      ? 'bg-sky-500/15 border-sky-400/60 text-sky-200'
                      : 'bg-stone-900 border-stone-800 text-stone-300'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-medium">
                    <Gamepad2 className="w-4 h-4 shrink-0" />
                    <span>On-Screen Joystick</span>
                  </div>
                  <span className="text-[11px] font-mono">
                    {touchControlsVisible ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => runAndResume(onRecenterCamera)}
                  className="rounded-xl bg-stone-900 border border-stone-800 hover:border-stone-600 px-3.5 py-2.5 text-left flex items-center justify-between gap-2 text-xs font-medium text-stone-200 cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <RotateCcw className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>Recenter Camera</span>
                  </div>
                  <span className="text-[11px] font-mono text-stone-400">R</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleMute}
                  className={`rounded-xl border px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    !muted
                      ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-200'
                      : 'bg-stone-900 border-stone-800 text-stone-400'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-medium">
                    {muted ? <VolumeX className="w-4 h-4 shrink-0" /> : <Volume2 className="w-4 h-4 shrink-0" />}
                    <span>Sound Effects</span>
                  </div>
                  <span className="text-[11px] font-mono">{muted ? 'MUTED' : 'ON'}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleAmbience}
                  className={`rounded-xl border px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    ambienceEnabled
                      ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-200'
                      : 'bg-stone-900 border-stone-800 text-stone-400'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-medium">
                    <Music className="w-4 h-4 shrink-0" />
                    <span>Assam Ambience</span>
                  </div>
                  <span className="text-[11px] font-mono">
                    {ambienceEnabled ? 'ON' : 'OFF'}
                  </span>
                </button>
              </div>
            </>
          )}

          {tab === 'world' && (
            <>
              {/* Day / Night Cycle */}
              <div className="rounded-xl bg-stone-900 border border-stone-800 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-stone-100">
                    Time of Day ·{' '}
                    <span className="font-mono text-amber-300 tabular-nums">
                      {clockInfo.clockText}
                    </span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onToggleAutoCycle}
                      className={`px-2 py-1 rounded-md text-[11px] font-medium flex items-center gap-1 cursor-pointer ${
                        autoCycle
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-stone-800 text-stone-400'
                      }`}
                    >
                      {autoCycle ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                      <span>{autoCycle ? 'Auto' : 'Paused'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onCycleTimeSpeed}
                      className="px-2 py-1 rounded-md bg-stone-800 text-[11px] font-mono tabular-nums text-amber-300 cursor-pointer"
                    >
                      {cycleSpeed}x
                    </button>
                  </div>
                </div>

                <input
                  type="range"
                  min={0}
                  max={23.95}
                  step={0.05}
                  value={timeHours}
                  onChange={(e) => onChangeTimeHours(parseFloat(e.target.value))}
                  aria-label="Time of Day Slider"
                  className="w-full accent-amber-400 cursor-pointer"
                />

                <div className="grid grid-cols-5 gap-1">
                  {(['dawn', 'morning', 'noon', 'sunset', 'night'] as TimePreset[]).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onChangeTimeHours(TIME_PRESET_HOURS[preset])}
                      className={`py-1.5 rounded-lg text-[11px] font-medium capitalize cursor-pointer whitespace-nowrap ${
                        clockInfo.presetMatch === preset
                          ? 'bg-amber-500 text-stone-950'
                          : 'bg-stone-800 text-stone-300 hover:text-stone-100'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Weather */}
              <div className="rounded-xl bg-stone-900 border border-stone-800 p-3.5">
                <div className="text-xs font-semibold text-stone-100 mb-2">Assam Weather</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {WEATHER_OPTIONS.map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChangeWeatherMode(id)}
                      className={`py-1.5 px-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                        weatherMode === id
                          ? 'bg-sky-500 text-stone-950'
                          : 'bg-stone-800 text-stone-300 hover:text-stone-100'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Camera Mode & FOV */}
              <div className="rounded-xl bg-stone-900 border border-stone-800 p-3.5 space-y-2.5">
                <div className="text-xs font-semibold text-stone-100">Camera &amp; Lens</div>
                <div className="flex flex-wrap gap-1.5">
                  {CAMERA_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onChangeCameraMode(m.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
                        cameraMode === m.id
                          ? 'bg-emerald-500 text-stone-950'
                          : 'bg-stone-800 text-stone-300 hover:text-stone-100'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="text-xs text-stone-300 whitespace-nowrap">
                    FOV <span className="font-mono text-emerald-300 tabular-nums">{cameraFov}°</span>
                  </span>
                  <input
                    type="range"
                    min={35}
                    max={85}
                    step={1}
                    value={cameraFov}
                    onChange={(e) => onChangeCameraFov(parseInt(e.target.value, 10))}
                    aria-label="Camera Field of View"
                    className="flex-1 accent-emerald-400 cursor-pointer"
                  />
                </div>
              </div>

              {/* Graphics, Filters & Studio Tools */}
              <div className="rounded-xl bg-stone-900 border border-stone-800 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-stone-100">Graphics Quality</span>
                  <div className="flex items-center gap-1 bg-stone-800 rounded-lg p-0.5">
                    {(['high', 'balanced'] as GraphicsQuality[]).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => onChangeGraphicsQuality(q)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize cursor-pointer ${
                          graphicsQuality === q
                            ? 'bg-amber-500 text-stone-950'
                            : 'text-stone-300 hover:text-stone-100'
                        }`}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-stone-100 flex items-center gap-1.5 mb-1.5">
                    <Palette className="w-3.5 h-3.5 text-amber-300" />
                    <span>Photo Filter</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {FILTER_OPTIONS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => onChangePhotoFilter(f.id)}
                        className={`py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                          photoFilter === f.id
                            ? 'bg-amber-500 text-stone-950'
                            : 'bg-stone-800 text-stone-300 hover:text-stone-100'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={onToggleLetterbox}
                    className={`py-1.5 px-2 rounded-lg border text-xs font-medium flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                      letterbox
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-stone-800 border-stone-700 text-stone-300'
                    }`}
                  >
                    <Film className="w-3.5 h-3.5 shrink-0" />
                    <span>Cinema</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => runAndResume(onToggleCleanView)}
                    className={`py-1.5 px-2 rounded-lg border text-xs font-medium flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                      cleanView
                        ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                        : 'bg-stone-800 border-stone-700 text-stone-300'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5 shrink-0" />
                    <span>Clean HUD</span>
                  </button>

                  <button
                    type="button"
                    onClick={onCapturePhoto}
                    className="py-1.5 px-2 rounded-lg bg-stone-800 border border-stone-700 hover:border-amber-400 text-amber-300 text-xs font-medium flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>Snapshot</span>
                  </button>
                </div>
              </div>
            </>
          )}

          {tab === 'activities' && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => runAndResume(onToggleTour)}
                className={`rounded-xl border p-3 text-left flex items-center gap-2.5 text-xs font-medium cursor-pointer ${
                  tourActive
                    ? 'bg-amber-500 text-stone-950 border-amber-400'
                    : 'bg-stone-900 border-stone-800 text-amber-300 hover:border-amber-400/60'
                }`}
              >
                <Video className="w-4 h-4 shrink-0" />
                <span>{tourActive ? 'Stop Aerial Tour' : 'Guided Tour'}</span>
              </button>

              <button
                type="button"
                onClick={() => runAndResume(onToggleTimeTrial)}
                className={`rounded-xl border p-3 text-left flex items-center gap-2.5 text-xs font-medium cursor-pointer ${
                  timeTrialActive
                    ? 'bg-cyan-500 text-stone-950 border-cyan-400'
                    : 'bg-stone-900 border-stone-800 text-cyan-300 hover:border-cyan-400/60'
                }`}
              >
                {timeTrialActive ? <Timer className="w-4 h-4 shrink-0" /> : <Flag className="w-4 h-4 shrink-0" />}
                <span>{timeTrialActive ? 'Stop Race' : 'Time Trial Race'}</span>
              </button>

              <button
                type="button"
                onClick={() => runAndResume(onLaunchLanterns)}
                className="rounded-xl bg-stone-900 border border-stone-800 hover:border-amber-400 p-3 text-left flex items-center gap-2.5 text-xs font-medium text-amber-300 cursor-pointer"
              >
                <Flame className="w-4 h-4 shrink-0" />
                <span>Sky Lanterns</span>
              </button>

              <button
                type="button"
                onClick={() => runAndResume(onToggleUmbrella)}
                className={`rounded-xl border p-3 text-left flex items-center gap-2.5 text-xs font-medium cursor-pointer ${
                  umbrellaOpen
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : 'bg-stone-900 border-stone-800 text-stone-200'
                }`}
              >
                <Umbrella className="w-4 h-4 shrink-0" />
                <span>{umbrellaOpen ? 'Close Umbrella' : 'Glider Umbrella'}</span>
              </button>

              <button
                type="button"
                onClick={() => runAndResume(onToggleBike)}
                className={`rounded-xl border p-3 text-left flex items-center gap-2.5 text-xs font-medium cursor-pointer ${
                  ridingBike
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                    : 'bg-stone-900 border-stone-800 text-stone-200'
                }`}
              >
                <Bike className="w-4 h-4 shrink-0" />
                <span>{ridingBike ? 'Dismount Bike' : 'Ride Bicycle'}</span>
              </button>

              <button
                type="button"
                onClick={() => runAndResume(onRingBell)}
                className="rounded-xl bg-stone-900 border border-stone-800 hover:border-amber-400 p-3 text-left flex items-center gap-2.5 text-xs font-medium text-amber-300 cursor-pointer"
              >
                <Bell className="w-4 h-4 shrink-0" />
                <span>Ring Bike Bell</span>
              </button>

              <button
                type="button"
                onClick={onToggleTorch}
                className={`rounded-xl border p-3 text-left flex items-center gap-2.5 text-xs font-medium cursor-pointer ${
                  torchOn
                    ? 'bg-amber-500 text-stone-950 border-amber-300'
                    : 'bg-stone-900 border-stone-800 text-stone-200'
                }`}
              >
                <Flashlight className="w-4 h-4 shrink-0" />
                <span>{torchOn ? 'Torch On' : 'Night Torch'}</span>
              </button>

              <button
                type="button"
                onClick={() => runAndResume(onWave)}
                className="rounded-xl bg-stone-900 border border-stone-800 hover:border-emerald-400 p-3 text-left flex items-center gap-2.5 text-xs font-medium text-emerald-300 cursor-pointer"
              >
                <Hand className="w-4 h-4 shrink-0" />
                <span>Wave Salam</span>
              </button>
            </div>
          )}

          {/* Action Buttons Inside Scrollable Area so Short Mobile Landscape Viewports Never Crush Settings */}
          <div className="pt-2 border-t border-stone-800/80 flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              onClick={onResume}
              className="flex-1 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              {isVictory ? 'Continue Free Roam' : 'Resume Campus'}
            </button>

            <button
              type="button"
              onClick={onRestart}
              className="px-4 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-sm font-medium flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Progress</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
