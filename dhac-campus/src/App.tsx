import { useCallback, useEffect, useRef, useState } from 'react';
import { CampusMapModal } from './components/CampusMapModal';
import { CodexBadgesModal } from './components/CodexBadgesModal';
import { HudOverlay } from './components/HudOverlay';
import { InteractionModal } from './components/InteractionModal';
import { PauseVictoryModal } from './components/PauseVictoryModal';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls } from './components/TouchControls';
import { campusAudio } from './game/audio';
import { CampusEngine } from './game/CampusEngine';
import {
  ActivePrompt,
  AvatarConfig,
  BADGES,
  BadgeId,
  CameraMode,
  CustomWaypoint,
  GamePhase,
  GraphicsQuality,
  LANDMARKS,
  LandmarkDef,
  NPCS,
  PhotoFilter,
  ROBE_PRESETS,
  ToastNotice,
  WeatherMode,
} from './game/types';

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(pointer: coarse)').matches ||
    navigator.maxTouchPoints > 0
  );
}

const STORAGE_KEY = 'dhac_explorer_v1';

interface SavedProgress {
  avatar: AvatarConfig;
  stampedIds: string[];
  collectedQuillIds: string[];
  solvedChallengeIds: string[];
  unlockedBadges: BadgeId[];
  score: number;
  goalsScored: number;
  bestTimeTrialSec: number | null;
  ambienceEnabled: boolean;
  graphicsQuality: GraphicsQuality;
  lookSensitivity?: number;
}

function loadSavedProgress(): SavedProgress | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SavedProgress;
  } catch {
    return null;
  }
}

const CAMERA_ORDER: CameraMode[] = ['follow', 'wide', 'overhead', 'firstperson', 'drone'];
const SPEED_ORDER = [1, 4, 12];

export default function App() {
  const savedInit = useRef<SavedProgress | null>(null);
  if (savedInit.current === null && typeof window !== 'undefined') {
    savedInit.current = loadSavedProgress();
  }
  const initial = savedInit.current;

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CampusEngine | null>(null);

  const [isTouchDevice] = useState<boolean>(() => detectTouchDevice());
  const [touchControlsVisible, setTouchControlsVisible] = useState<boolean>(true);
  const [touchSprinting, setTouchSprinting] = useState(false);

  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [avatar, setAvatar] = useState<AvatarConfig>(
    () =>
      initial?.avatar ?? {
        name: 'Guest Visitor',
        robeColor: ROBE_PRESETS[0].hex,
        robeName: ROBE_PRESETS[0].name,
      },
  );

  const [stampedIds, setStampedIds] = useState<string[]>(() =>
    (initial?.stampedIds ?? []).filter((id) => LANDMARKS.some((l) => l.id === id)),
  );
  const [collectedQuillIds, setCollectedQuillIds] = useState<string[]>(
    () => initial?.collectedQuillIds ?? [],
  );
  const [solvedChallengeIds, setSolvedChallengeIds] = useState<string[]>(
    () => initial?.solvedChallengeIds ?? [],
  );
  const [unlockedBadges, setUnlockedBadges] = useState<BadgeId[]>(
    () => initial?.unlockedBadges ?? [],
  );
  const [score, setScore] = useState<number>(() => initial?.score ?? 0);
  const [goalsScored, setGoalsScored] = useState<number>(() => initial?.goalsScored ?? 0);
  const [bestTimeTrialSec, setBestTimeTrialSec] = useState<number | null>(
    () => initial?.bestTimeTrialSec ?? null,
  );
  const [zoneLabel, setZoneLabel] = useState('Campus Ground');
  const [staminaBoostActive, setStaminaBoostActive] = useState(false);

  const [muted, setMuted] = useState(false);
  const [ambienceEnabled, setAmbienceEnabled] = useState<boolean>(
    () => initial?.ambienceEnabled ?? true,
  );
  const [lookSensitivity, setLookSensitivity] = useState<number>(
    () => initial?.lookSensitivity ?? 1.0,
  );
  const [timeHours, setTimeHours] = useState<number>(7.5);
  const [autoCycle, setAutoCycle] = useState<boolean>(true);
  const [cycleSpeed, setCycleSpeed] = useState<number>(1);
  const [torchOn, setTorchOn] = useState<boolean>(false);
  const [cameraMode, setCameraMode] = useState<CameraMode>('follow');
  const [cameraFov, setCameraFov] = useState<number>(54);
  const [letterbox, setLetterbox] = useState<boolean>(false);
  const [weatherMode, setWeatherMode] = useState<WeatherMode>('clear');
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(
    () => initial?.graphicsQuality ?? 'high',
  );
  const [photoFilter, setPhotoFilter] = useState<PhotoFilter>('natural');
  const [cleanView, setCleanView] = useState<boolean>(false);
  const [ridingBike, setRidingBike] = useState<boolean>(false);
  const [umbrellaOpen, setUmbrellaOpen] = useState<boolean>(false);
  const [tourActive, setTourActive] = useState<boolean>(false);
  const [tourCaption, setTourCaption] = useState<string | null>(null);
  const [timeTrial, setTimeTrial] = useState<{
    active: boolean;
    gateIdx: number;
    elapsedSec: number;
  }>({ active: false, gateIdx: 0, elapsedSec: 0 });
  const [customWaypoint, setCustomWaypoint] = useState<CustomWaypoint | null>(null);

  const [nearestLandmark, setNearestLandmark] = useState<{
    name: string;
    distanceMeters: number;
    bearing: string;
  } | null>(null);

  const [prompt, setPrompt] = useState<ActivePrompt | null>(null);
  const [activeInteraction, setActiveInteraction] = useState<ActivePrompt | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [codexOpen, setCodexOpen] = useState(false);
  const [playerMapPos, setPlayerMapPos] = useState({ x: 0.066, z: 0.766, yaw: Math.PI / 2 });
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [victoryShown, setVictoryShown] = useState<boolean>(
    () =>
      (initial?.stampedIds ?? []).filter((id) => LANDMARKS.some((l) => l.id === id)).length >=
      LANDMARKS.length,
  );

  const pushToast = useCallback(
    (title: string, detail: string, tone: ToastNotice['tone'] = 'amber') => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev.slice(-2), { id, title, detail, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    [],
  );

  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const mapOpenRef = useRef(mapOpen);
  mapOpenRef.current = mapOpen;
  const codexOpenRef = useRef(codexOpen);
  codexOpenRef.current = codexOpen;
  const activeInteractionRef = useRef(activeInteraction);
  activeInteractionRef.current = activeInteraction;
  const unlockedBadgesRef = useRef<BadgeId[]>(unlockedBadges);
  unlockedBadgesRef.current = unlockedBadges;
  const bestTimeTrialRef = useRef<number | null>(bestTimeTrialSec);
  bestTimeTrialRef.current = bestTimeTrialSec;

  const unlockBadge = useCallback(
    (badgeId: BadgeId) => {
      if (unlockedBadgesRef.current.includes(badgeId)) return;
      const def = BADGES.find((b) => b.id === badgeId);
      if (!def) return;
      const next = [...unlockedBadgesRef.current, badgeId];
      unlockedBadgesRef.current = next;
      setUnlockedBadges(next);
      setScore((s) => s + def.merit);
      campusAudio.playBadgeUnlock();
      pushToast(`Badge Unlocked: ${def.title}`, `+${def.merit} Bonus Merit Points`, 'amber');
    },
    [pushToast],
  );

  // Persist explorer progress locally
  useEffect(() => {
    try {
      const payload: SavedProgress = {
        avatar,
        stampedIds,
        collectedQuillIds,
        solvedChallengeIds,
        unlockedBadges,
        score,
        goalsScored,
        bestTimeTrialSec,
        ambienceEnabled,
        graphicsQuality,
        lookSensitivity,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    avatar,
    stampedIds,
    collectedQuillIds,
    solvedChallengeIds,
    unlockedBadges,
    score,
    goalsScored,
    bestTimeTrialSec,
    ambienceEnabled,
    graphicsQuality,
    lookSensitivity,
  ]);

  const handleCapturePhoto = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const dataUrl = engine.captureScreenshot();
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `darul-huda-assam-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    campusAudio.playStamp();
    pushToast('Campus Snapshot Saved', 'PNG screenshot downloaded.', 'emerald');
  }, [pushToast]);

  const handleToggleTorch = useCallback(() => {
    setTorchOn((prev) => {
      const next = !prev;
      engineRef.current?.setTorchEnabled(next);
      return next;
    });
  }, []);

  const handleCycleCameraMode = useCallback(() => {
    setCameraMode((prev) => {
      const next = CAMERA_ORDER[(CAMERA_ORDER.indexOf(prev) + 1) % CAMERA_ORDER.length];
      engineRef.current?.setCameraMode(next);
      return next;
    });
  }, []);

  const handleToggleAutoCycle = useCallback(() => {
    setAutoCycle((prev) => {
      const next = !prev;
      engineRef.current?.setAutoCycle(next);
      pushToast(
        next ? 'Day/Night Cycle Active' : 'Day/Night Cycle Paused',
        next ? 'Sun and sky lighting advance automatically.' : 'Use the slider or presets to set time.',
        'sky',
      );
      return next;
    });
  }, [pushToast]);

  const handleStartGame = useCallback(() => {
    campusAudio.unlock();
    campusAudio.setAmbienceEnabled(ambienceEnabled);
    setPhase('PLAYING');
    engineRef.current?.setPhase('PLAYING');
    pushToast(
      'Welcome to Darul Huda Assam',
      'Explore the Sand Volleyball Court, Big Football Field, East Ponds & Academic Courtyard — press C for Codex!',
      'sky',
    );
  }, [ambienceEnabled, pushToast]);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    let engine: CampusEngine;
    try {
      engine = new CampusEngine(mount, {
      onPromptChange: (nextPrompt) => setPrompt(nextPrompt),
      onQuillCollect: (id, label) => {
        setCollectedQuillIds((prev) => {
          if (prev.includes(id)) return prev;
          const next = [...prev, id];
          if (next.length >= 6) {
            unlockBadge('quill_hunter');
          }
          return next;
        });
        setScore((s) => s + 50);
        pushToast(`Collected ${label}`, '+50 Merit Points', 'amber');
      },
      onChallengeRingCollect: (_id, label) => {
        setScore((s) => s + 75);
        pushToast(`Aerial Ring: ${label}`, '+75 Bonus Merit Points', 'sky');
      },
      onInteract: (item) => {
        setActiveInteraction(item);
        engine.setPhase('PAUSED');
      },
      onActivityNotice: (title, detail, tone = 'sky') => {
        pushToast(title, detail, tone);
      },
      onBikeStateChange: (riding) => setRidingBike(riding),
      onTelemetryUpdate: (zone) => {
        setZoneLabel(zone);
      },
      onToggleMap: () => {
        if (phaseRef.current !== 'PLAYING' && !mapOpenRef.current) return;
        if (activeInteractionRef.current || codexOpenRef.current) return;
        setMapOpen((prev) => {
          const next = !prev;
          if (next) {
            setPlayerMapPos(engine.getPlayerNormalizedPos());
            engine.setPhase('PAUSED');
          } else if (phaseRef.current === 'PLAYING') {
            engine.setPhase('PLAYING');
          }
          return next;
        });
      },
      onToggleCodexShortcut: () => {
        if (phaseRef.current !== 'PLAYING' && !codexOpenRef.current) return;
        if (activeInteractionRef.current || mapOpenRef.current) return;
        setCodexOpen((prev) => {
          const next = !prev;
          if (next) {
            engine.setPhase('PAUSED');
          } else if (phaseRef.current === 'PLAYING') {
            engine.setPhase('PLAYING');
          }
          return next;
        });
      },
      onTogglePause: () => {
        if (activeInteractionRef.current) {
          setActiveInteraction(null);
          if (phaseRef.current === 'PLAYING') engine.setPhase('PLAYING');
          return;
        }
        if (codexOpenRef.current) {
          setCodexOpen(false);
          if (phaseRef.current === 'PLAYING') engine.setPhase('PLAYING');
          return;
        }
        if (mapOpenRef.current) {
          setMapOpen(false);
          if (phaseRef.current === 'PLAYING') engine.setPhase('PLAYING');
          return;
        }
        setPhase((prev) => {
          if (prev === 'PLAYING') {
            engine.setPhase('PAUSED');
            return 'PAUSED';
          }
          if (prev === 'PAUSED') {
            engine.setPhase('PLAYING');
            return 'PLAYING';
          }
          return prev;
        });
      },
      onToggleDock: () => {
        if (activeInteractionRef.current || codexOpenRef.current || mapOpenRef.current) return;
        setPhase((prev) => {
          if (prev === 'PLAYING') {
            engine.setPhase('PAUSED');
            return 'PAUSED';
          }
          if (prev === 'PAUSED') {
            engine.setPhase('PLAYING');
            return 'PLAYING';
          }
          return prev;
        });
      },
      onPhaseStartShortcut: () => {
        campusAudio.unlock();
        setPhase('PLAYING');
        engine.setPhase('PLAYING');
      },
      onTimeUpdate: (hours) => setTimeHours(hours),
      onGoalScored: () => {
        setGoalsScored((g) => g + 1);
        setScore((s) => s + 50);
      },
      onGoalStreakBonus: (goals, streak, bullseye) => {
        if (goals >= 3) {
          unlockBadge('striker_hattrick');
        }
        if (bullseye) {
          setScore((s) => s + 50);
          pushToast(
            `Bullseye Goal! (${streak}x Streak)`,
            '+100 Total Merit Points on the pitch scoreboard!',
            'emerald',
          );
        } else {
          pushToast(
            `Field Goal! (${streak}x Streak)`,
            '+50 Merit Points at the Sports Field',
            'emerald',
          );
        }
      },
      onUnlockBadge: unlockBadge,
      onTimeTrialUpdate: (active, gateIdx, elapsedSec, finishedSec) => {
        setTimeTrial({ active, gateIdx, elapsedSec });
        if (finishedSec !== undefined) {
          setScore((s) => s + 150);
          const prevBest = bestTimeTrialRef.current;
          const isNewBest = prevBest === null || finishedSec < prevBest;
          if (isNewBest) {
            setBestTimeTrialSec(finishedSec);
          }
          pushToast(
            `Time Trial Complete: ${finishedSec.toFixed(1)}s`,
            isNewBest ? 'New Personal Best! +150 Merit Points' : '+150 Merit Points earned!',
            'emerald',
          );
        }
      },
      onTourCaptionChange: (caption) => setTourCaption(caption),
      onUmbrellaStateChange: (open) => setUmbrellaOpen(open),
      onCatFollowChange: () => {
        // Toast handled directly in engine activity notice
      },
      onScheduleTransition: (title, activity) => {
        pushToast(`Campus Bell: ${title}`, activity, 'amber');
      },
      onToggleTorchShortcut: () => {
        setTorchOn((prev) => {
          const next = !prev;
          engine.setTorchEnabled(next);
          return next;
        });
      },
      onCycleCameraShortcut: () => {
        setCameraMode((prev) => {
          const next = CAMERA_ORDER[(CAMERA_ORDER.indexOf(prev) + 1) % CAMERA_ORDER.length];
          engine.setCameraMode(next);
          return next;
        });
      },
      onToggleAutoTimeShortcut: () => {
        setAutoCycle((prev) => {
          const next = !prev;
          engine.setAutoCycle(next);
          return next;
        });
      },
      onToggleCleanViewShortcut: () => setCleanView((v) => !v),
      onCapturePhotoShortcut: handleCapturePhoto,
    });

    // Hydrate saved visuals & settings on mount
    if (savedInit.current) {
      const s = savedInit.current;
      const preset = ROBE_PRESETS.find((p) => p.hex === s.avatar.robeColor);
      engine.setAvatarRobeColor(s.avatar.robeColor, preset?.accent ?? '#f59e0b');
      const validStamps = (s.stampedIds ?? []).filter((id) => LANDMARKS.some((l) => l.id === id));
      engine.hydrateProgress(validStamps, s.collectedQuillIds ?? [], s.goalsScored ?? 0);
      engine.setGraphicsQuality(s.graphicsQuality ?? 'high');
      engine.setAmbienceEnabled(s.ambienceEnabled ?? true);
      engine.setLookSensitivity(s.lookSensitivity ?? 1.0);
    }

    engineRef.current = engine;
    setWebglError(null);
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to initialize 3D WebGL context.';
      setWebglError(msg);
      return undefined;
    }
  }, [pushToast, handleCapturePhoto, unlockBadge]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const updateCompass = () => {
      const info = engineRef.current?.getNearestLandmarkInfo(stampedIds) ?? null;
      setNearestLandmark(info);
    };
    updateCompass();
    const id = window.setInterval(updateCompass, 350);
    return () => window.clearInterval(id);
  }, [phase, stampedIds, customWaypoint]);

  const handleAvatarChange = (next: AvatarConfig) => {
    setAvatar(next);
    const preset = ROBE_PRESETS.find((p) => p.hex === next.robeColor);
    engineRef.current?.setAvatarRobeColor(next.robeColor, preset?.accent ?? '#f59e0b');
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    campusAudio.setMuted(next);
  };

  const handleToggleAmbience = () => {
    const next = !ambienceEnabled;
    setAmbienceEnabled(next);
    engineRef.current?.setAmbienceEnabled(next);
    pushToast(
      next ? 'Assam Soundscape Active' : 'Soundscape Muted',
      next ? 'Birdsong, pond water & monsoon audio enabled.' : 'Ambient nature audio paused.',
      'sky',
    );
  };

  const handleChangeTimeHours = (hours: number) => {
    setTimeHours(hours);
    engineRef.current?.setTimeHours(hours);
  };

  const handleCycleTimeSpeed = () => {
    const next = SPEED_ORDER[(SPEED_ORDER.indexOf(cycleSpeed) + 1) % SPEED_ORDER.length];
    setCycleSpeed(next);
    engineRef.current?.setCycleSpeed(next);
  };

  const handleCameraModeChange = (mode: CameraMode) => {
    setCameraMode(mode);
    engineRef.current?.setCameraMode(mode);
  };

  const handleChangeCameraFov = (fov: number) => {
    setCameraFov(fov);
    engineRef.current?.setCameraFov(fov);
  };

  const handleChangeLookSensitivity = (val: number) => {
    setLookSensitivity(val);
    engineRef.current?.setLookSensitivity(val);
  };

  const handleToggleTour = () => {
    const next = !tourActive;
    setTourActive(next);
    engineRef.current?.setGuidedTour(next);
    if (next) {
      pushToast('Guided Aerial Tour', 'Cinema spline flight over all Assam landmarks.', 'amber');
    }
  };

  const handleToggleTimeTrial = () => {
    if (timeTrial.active) {
      engineRef.current?.stopTimeTrial();
    } else {
      engineRef.current?.startTimeTrial();
    }
  };

  const handleSetWaypoint = (wp: CustomWaypoint | null) => {
    setCustomWaypoint(wp);
    engineRef.current?.setCustomWaypoint(wp);
    if (wp) {
      pushToast('3D Compass Pin Set', wp.label, 'emerald');
    }
  };

  const handleWeatherModeChange = (mode: WeatherMode) => {
    setWeatherMode(mode);
    engineRef.current?.setWeatherMode(mode);
    pushToast(
      `Weather: ${mode.charAt(0).toUpperCase() + mode.slice(1)}`,
      mode === 'rain'
        ? 'Assam monsoon rain, lightning & umbrella active.'
        : mode === 'mist'
        ? 'Cool morning valley mist drifts over the ponds.'
        : mode === 'breeze'
        ? 'Brisk breeze ripples the flags, kites & treetops.'
        : 'Clear Assam sky restored.',
      'sky',
    );
  };

  const handleGraphicsQualityChange = (q: GraphicsQuality) => {
    setGraphicsQuality(q);
    engineRef.current?.setGraphicsQuality(q);
    pushToast(
      `Graphics: ${q === 'high' ? 'High Fidelity' : 'Balanced'}`,
      q === 'high' ? '2048px shadows & full resolution active.' : 'Optimized shadow resolution for smooth FPS.',
      'amber',
    );
  };

  const handlePhotoFilterChange = (f: PhotoFilter) => {
    setPhotoFilter(f);
    engineRef.current?.setPhotoFilter(f);
  };

  const getLivePlayerPos = useCallback(() => {
    return engineRef.current?.getPlayerNormalizedPos();
  }, []);

  const handleToggleTouchControls = () => {
    setTouchControlsVisible((prev) => {
      const next = !prev;
      if (!next) {
        engineRef.current?.setTouchMove(0, 0);
        engineRef.current?.setTouchSprint(false);
        setTouchSprinting(false);
      }
      return next;
    });
  };

  const handleToggleTouchSprint = () => {
    setTouchSprinting((prev) => {
      const next = !prev;
      engineRef.current?.setTouchSprint(next);
      return next;
    });
  };

  const handleStampLandmark = (landmark: LandmarkDef) => {
    if (stampedIds.includes(landmark.id)) return;
    const nextStamped = [...stampedIds, landmark.id];
    setStampedIds(nextStamped);
    setScore((s) => s + 100);
    engineRef.current?.markLandmarkStamped(landmark.id);
    campusAudio.playStamp();

    if (nextStamped.length === 1) {
      unlockBadge('first_stamp');
    }

    if (landmark.rewardType === 'stamina') {
      engineRef.current?.applyStaminaBoost();
      setStaminaBoostActive(true);
      window.setTimeout(() => setStaminaBoostActive(false), 18000);
      pushToast(`${landmark.stampLabel} Earned`, 'Chai Sprint Boost activated! +100 Merit', 'emerald');
    } else if (landmark.rewardType === 'cheer') {
      engineRef.current?.triggerCelebrationBurst();
      pushToast(`${landmark.stampLabel} Earned`, 'Campus landmark celebration! +100 Merit', 'emerald');
    } else {
      pushToast(`${landmark.stampLabel} Earned`, '+100 Merit Points added to your Passport', 'emerald');
    }

    if (nextStamped.length === LANDMARKS.length && !victoryShown) {
      unlockBadge('all_stamps');
      setVictoryShown(true);
      campusAudio.playVictory();
      window.setTimeout(() => {
        setActiveInteraction(null);
        setPhase('VICTORY');
        engineRef.current?.setPhase('VICTORY');
      }, 650);
    }
  };

  const handleCompleteChallenge = (landmark: LandmarkDef, isCorrect: boolean) => {
    if (!landmark.challenge) return;
    if (isCorrect) {
      campusAudio.playStamp();
      if (!solvedChallengeIds.includes(landmark.id)) {
        setSolvedChallengeIds((prev) => [...prev, landmark.id]);
        setScore((s) => s + landmark.challenge!.bonusPoints);
        pushToast(
          'Challenge Mastered',
          `+${landmark.challenge.bonusPoints} Bonus Merit Points`,
          'amber',
        );
      }
    } else {
      campusAudio.playWrong();
    }
  };

  const handleCloseInteraction = () => {
    setActiveInteraction(null);
    if (phase === 'PLAYING') {
      engineRef.current?.setPhase('PLAYING');
    }
  };

  const handleFastTravel = (landmark: LandmarkDef) => {
    engineRef.current?.teleportToLandmark(landmark.id);
    setMapOpen(false);
    setCodexOpen(false);
    setPhase('PLAYING');
    engineRef.current?.setPhase('PLAYING');
    pushToast(`Arrived at ${landmark.name}`, landmark.subtitle, 'sky');
  };

  const handleResume = () => {
    setPhase('PLAYING');
    engineRef.current?.setPhase('PLAYING');
  };

  const handleRestart = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    engineRef.current?.resetWorld();
    setStampedIds([]);
    setCollectedQuillIds([]);
    setSolvedChallengeIds([]);
    setUnlockedBadges([]);
    unlockedBadgesRef.current = [];
    setBestTimeTrialSec(null);
    setScore(0);
    setGoalsScored(0);
    setZoneLabel('Campus Ground');
    setStaminaBoostActive(false);
    setTouchSprinting(false);
    setRidingBike(false);
    setUmbrellaOpen(false);
    setTourActive(false);
    setTourCaption(null);
    setTimeTrial({ active: false, gateIdx: 0, elapsedSec: 0 });
    setCustomWaypoint(null);
    engineRef.current?.setTouchSprint(false);
    setActiveInteraction(null);
    setMapOpen(false);
    setCodexOpen(false);
    setVictoryShown(false);
    setPhase('PLAYING');
    engineRef.current?.setPhase('PLAYING');
    pushToast('Campus Reset', 'Saved progress cleared — fresh Darul Huda Assam tour started!', 'sky');
  };

  const activeLandmark =
    activeInteraction?.kind === 'landmark'
      ? LANDMARKS.find((l) => l.id === activeInteraction.id)
      : undefined;
  const activeNpc =
    activeInteraction?.kind === 'npc'
      ? NPCS.find((n) => n.id === activeInteraction.id)
      : undefined;

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-stone-950 touch-none">
      {/* Isolated WebGL Canvas Container */}
      <div ref={canvasMountRef} className="fixed inset-0 w-full h-full" />

      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/95">
          <div className="w-full max-w-md rounded-2xl bg-stone-900 border border-stone-700 p-6 text-center shadow-2xl">
            <h2 className="text-lg font-semibold text-amber-300 font-display">
              3D Graphics Temporarily Paused
            </h2>
            <p className="text-xs sm:text-sm text-stone-300 mt-2 leading-relaxed">
              Your browser temporarily paused WebGL graphics for this tab ({webglError}). Reloading or opening in a fresh tab restores full 3D rendering.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-sm font-semibold cursor-pointer"
            >
              Reload 3D Campus
            </button>
          </div>
        </div>
      )}

      {!webglError && phase === 'TITLE' && (
        <TitleScreen
          avatar={avatar}
          isTouchDevice={isTouchDevice}
          onChangeAvatar={handleAvatarChange}
          onStart={handleStartGame}
        />
      )}

      {phase === 'PLAYING' && !activeInteraction && !mapOpen && !codexOpen && (
        <>
          <HudOverlay
            stampedIds={stampedIds}
            collectedQuillIds={collectedQuillIds}
            zoneLabel={zoneLabel}
            muted={muted}
            onToggleMute={handleToggleMute}
            torchOn={torchOn}
            onToggleTorch={handleToggleTorch}
            onOpenMap={() => {
              if (engineRef.current) {
                setPlayerMapPos(engineRef.current.getPlayerNormalizedPos());
                engineRef.current.setPhase('PAUSED');
              }
              setMapOpen(true);
            }}
            onOpenCodex={() => {
              engineRef.current?.setPhase('PAUSED');
              setCodexOpen(true);
            }}
            onOpenSettings={() => {
              setPhase('PAUSED');
              engineRef.current?.setPhase('PAUSED');
            }}
            prompt={prompt}
            onTriggerInteract={() => engineRef.current?.triggerInteract()}
            toasts={toasts}
            timeHours={timeHours}
            cameraMode={cameraMode}
            onCycleCameraMode={handleCycleCameraMode}
            letterbox={letterbox}
            tourActive={tourActive}
            tourCaption={tourCaption}
            onToggleTour={handleToggleTour}
            timeTrial={timeTrial}
            onToggleTimeTrial={handleToggleTimeTrial}
            customWaypoint={customWaypoint}
            onClearWaypoint={() => handleSetWaypoint(null)}
            getLivePlayerPos={getLivePlayerPos}
            nearestLandmark={nearestLandmark}
            staminaBoostActive={staminaBoostActive}
            cleanView={cleanView}
            onToggleCleanView={() => setCleanView((v) => !v)}
            onCapturePhoto={handleCapturePhoto}
          />
          {!cleanView && (
            <TouchControls
              visible={touchControlsVisible}
              sprinting={touchSprinting}
              torchOn={torchOn}
              ridingBike={ridingBike}
              onMove={(dx, dy) => engineRef.current?.setTouchMove(dx, dy)}
              onToggleSprint={handleToggleTouchSprint}
              onToggleTorch={handleToggleTorch}
              onWave={() => engineRef.current?.triggerWave()}
              onRingBell={() => engineRef.current?.ringBicycleBell()}
              onJump={() => engineRef.current?.triggerJump()}
              onInteract={() => engineRef.current?.triggerInteract()}
              canInteract={Boolean(prompt)}
            />
          )}
        </>
      )}

      {activeInteraction && (activeLandmark || activeNpc) && (
        <InteractionModal
          landmark={activeLandmark}
          npc={activeNpc}
          alreadyStamped={activeLandmark ? stampedIds.includes(activeLandmark.id) : false}
          challengeCompleted={
            activeLandmark ? solvedChallengeIds.includes(activeLandmark.id) : false
          }
          onStampLandmark={handleStampLandmark}
          onCompleteChallenge={handleCompleteChallenge}
          onClose={handleCloseInteraction}
        />
      )}

      {mapOpen && (
        <CampusMapModal
          playerNormPos={playerMapPos}
          stampedIds={stampedIds}
          customWaypoint={customWaypoint}
          onSetWaypoint={handleSetWaypoint}
          onFastTravel={handleFastTravel}
          onClose={() => {
            setMapOpen(false);
            if (phase === 'PLAYING') {
              engineRef.current?.setPhase('PLAYING');
            }
          }}
        />
      )}

      {codexOpen && (
        <CodexBadgesModal
          unlockedBadges={unlockedBadges}
          stampedIds={stampedIds}
          timeHours={timeHours}
          bestTimeTrialSec={bestTimeTrialSec}
          onFastTravelLandmark={(id) => {
            const lm = LANDMARKS.find((l) => l.id === id);
            if (lm) handleFastTravel(lm);
          }}
          onClose={() => {
            setCodexOpen(false);
            if (phase === 'PLAYING') {
              engineRef.current?.setPhase('PLAYING');
            }
          }}
        />
      )}

      {(phase === 'PAUSED' || phase === 'VICTORY') && !activeInteraction && !mapOpen && !codexOpen && (
        <PauseVictoryModal
          mode={phase}
          delegateName={avatar.name}
          stampedCount={stampedIds.length}
          quillCount={collectedQuillIds.length}
          unlockedBadgesCount={unlockedBadges.length}
          challengesSolved={solvedChallengeIds.length}
          bestTimeTrialSec={bestTimeTrialSec}
          score={score}
          onResume={handleResume}
          onRestart={handleRestart}
          lookSensitivity={lookSensitivity}
          onChangeLookSensitivity={handleChangeLookSensitivity}
          touchControlsVisible={touchControlsVisible}
          onToggleTouchControls={handleToggleTouchControls}
          muted={muted}
          onToggleMute={handleToggleMute}
          ambienceEnabled={ambienceEnabled}
          onToggleAmbience={handleToggleAmbience}
          timeHours={timeHours}
          autoCycle={autoCycle}
          cycleSpeed={cycleSpeed}
          onChangeTimeHours={handleChangeTimeHours}
          onToggleAutoCycle={handleToggleAutoCycle}
          onCycleTimeSpeed={handleCycleTimeSpeed}
          weatherMode={weatherMode}
          onChangeWeatherMode={handleWeatherModeChange}
          cameraMode={cameraMode}
          onChangeCameraMode={handleCameraModeChange}
          cameraFov={cameraFov}
          onChangeCameraFov={handleChangeCameraFov}
          onRecenterCamera={() => engineRef.current?.recenterCamera()}
          letterbox={letterbox}
          onToggleLetterbox={() => setLetterbox((v) => !v)}
          cleanView={cleanView}
          onToggleCleanView={() => setCleanView((v) => !v)}
          graphicsQuality={graphicsQuality}
          onChangeGraphicsQuality={handleGraphicsQualityChange}
          photoFilter={photoFilter}
          onChangePhotoFilter={handlePhotoFilterChange}
          onCapturePhoto={handleCapturePhoto}
          tourActive={tourActive}
          onToggleTour={handleToggleTour}
          timeTrialActive={timeTrial.active}
          onToggleTimeTrial={handleToggleTimeTrial}
          onLaunchLanterns={() => engineRef.current?.launchSkyLanterns()}
          umbrellaOpen={umbrellaOpen}
          onToggleUmbrella={() => engineRef.current?.toggleUmbrella()}
          ridingBike={ridingBike}
          onToggleBike={() => engineRef.current?.toggleBicycle()}
          onRingBell={() => engineRef.current?.ringBicycleBell()}
          torchOn={torchOn}
          onToggleTorch={handleToggleTorch}
          onWave={() => engineRef.current?.triggerWave()}
        />
      )}
    </div>
  );
}
