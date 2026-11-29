import { useCallback, useEffect, useRef, useState } from 'react';
import { CampusMapModal } from './components/CampusMapModal';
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
  CameraMode,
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

const CAMERA_ORDER: CameraMode[] = ['follow', 'wide', 'overhead', 'firstperson'];
const SPEED_ORDER = [1, 4, 12];

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CampusEngine | null>(null);

  const [isTouchDevice] = useState<boolean>(() => detectTouchDevice());
  const [touchControlsVisible, setTouchControlsVisible] = useState<boolean>(true);
  const [touchSprinting, setTouchSprinting] = useState(false);

  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [avatar, setAvatar] = useState<AvatarConfig>({
    name: 'Guest Visitor',
    robeColor: ROBE_PRESETS[0].hex,
    robeName: ROBE_PRESETS[0].name,
  });

  const [stampedIds, setStampedIds] = useState<string[]>([]);
  const [collectedQuillIds, setCollectedQuillIds] = useState<string[]>([]);
  const [solvedChallengeIds, setSolvedChallengeIds] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [goalsScored, setGoalsScored] = useState(0);
  const [zoneLabel, setZoneLabel] = useState('Campus Ground');
  const [speedKmh, setSpeedKmh] = useState(0);
  const [staminaBoostActive, setStaminaBoostActive] = useState(false);

  const [muted, setMuted] = useState(false);
  const [timeHours, setTimeHours] = useState<number>(7.5);
  const [autoCycle, setAutoCycle] = useState<boolean>(true);
  const [cycleSpeed, setCycleSpeed] = useState<number>(1);
  const [torchOn, setTorchOn] = useState<boolean>(false);
  const [cameraMode, setCameraMode] = useState<CameraMode>('follow');
  const [weatherMode, setWeatherMode] = useState<WeatherMode>('clear');
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>('high');
  const [photoFilter, setPhotoFilter] = useState<PhotoFilter>('natural');
  const [cleanView, setCleanView] = useState<boolean>(false);
  const [ridingBike, setRidingBike] = useState<boolean>(false);

  const [nearestLandmark, setNearestLandmark] = useState<{
    name: string;
    distanceMeters: number;
    bearing: string;
  } | null>(null);

  const [dockCollapsed, setDockCollapsed] = useState<boolean>(true);

  const [prompt, setPrompt] = useState<ActivePrompt | null>(null);
  const [activeInteraction, setActiveInteraction] = useState<ActivePrompt | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [playerMapPos, setPlayerMapPos] = useState({ x: 0.11, z: 0.8, yaw: Math.PI / 2 });
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [victoryShown, setVictoryShown] = useState(false);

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
  const activeInteractionRef = useRef(activeInteraction);
  activeInteractionRef.current = activeInteraction;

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
    setPhase('PLAYING');
    engineRef.current?.setPhase('PLAYING');
    pushToast(
      'Welcome to Darul Huda Assam',
      'Follow the roads, wade into the 3 campus ponds, or climb to the Rooftop Terrace!',
      'sky',
    );
  }, [pushToast]);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new CampusEngine(mount, {
      onPromptChange: (nextPrompt) => setPrompt(nextPrompt),
      onQuillCollect: (id, label) => {
        setCollectedQuillIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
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
      onTelemetryUpdate: (zone, spd) => {
        setZoneLabel(zone);
        setSpeedKmh(spd);
      },
      onToggleMap: () => {
        if (phaseRef.current !== 'PLAYING' && !mapOpenRef.current) return;
        if (activeInteractionRef.current) return;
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
      onTogglePause: () => {
        if (activeInteractionRef.current) {
          setActiveInteraction(null);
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
      onToggleDock: () => setDockCollapsed((c) => !c),
      onPhaseStartShortcut: () => {
        campusAudio.unlock();
        setPhase('PLAYING');
        engine.setPhase('PLAYING');
      },
      onTimeUpdate: (hours) => setTimeHours(hours),
      onGoalScored: () => {
        setGoalsScored((g) => g + 1);
        setScore((s) => s + 50);
        pushToast('Field Goal!', '+50 Merit Points at the Sports Field', 'emerald');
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

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [pushToast, handleCapturePhoto]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const updateCompass = () => {
      const info = engineRef.current?.getNearestLandmarkInfo(stampedIds) ?? null;
      setNearestLandmark(info);
    };
    updateCompass();
    const id = window.setInterval(updateCompass, 350);
    return () => window.clearInterval(id);
  }, [phase, stampedIds]);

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

  const handleWeatherModeChange = (mode: WeatherMode) => {
    setWeatherMode(mode);
    engineRef.current?.setWeatherMode(mode);
    pushToast(
      `Weather: ${mode.charAt(0).toUpperCase() + mode.slice(1)}`,
      mode === 'rain'
        ? 'Assam monsoon rain sweeps across the campus.'
        : mode === 'mist'
        ? 'Cool morning valley mist drifts over the ponds.'
        : mode === 'breeze'
        ? 'Brisk breeze ripples the flags and treetops.'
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
    setPhase('PLAYING');
    engineRef.current?.setPhase('PLAYING');
    pushToast(`Arrived at ${landmark.name}`, landmark.subtitle, 'sky');
  };

  const handleResume = () => {
    setPhase('PLAYING');
    engineRef.current?.setPhase('PLAYING');
  };

  const handleRestart = () => {
    engineRef.current?.resetWorld();
    setStampedIds([]);
    setCollectedQuillIds([]);
    setSolvedChallengeIds([]);
    setScore(0);
    setGoalsScored(0);
    setZoneLabel('Campus Ground');
    setSpeedKmh(0);
    setStaminaBoostActive(false);
    setTouchSprinting(false);
    setRidingBike(false);
    engineRef.current?.setTouchSprint(false);
    setActiveInteraction(null);
    setMapOpen(false);
    setVictoryShown(false);
    setPhase('PLAYING');
    engineRef.current?.setPhase('PLAYING');
    pushToast('Campus Reset', 'Begin a fresh Darul Huda Assam campus tour!', 'sky');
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

      {phase === 'TITLE' && (
        <TitleScreen
          avatar={avatar}
          isTouchDevice={isTouchDevice}
          onChangeAvatar={handleAvatarChange}
          onStart={handleStartGame}
        />
      )}

      {phase === 'PLAYING' && !activeInteraction && !mapOpen && (
        <>
          <HudOverlay
            delegateName={avatar.name}
            stampedIds={stampedIds}
            collectedQuillIds={collectedQuillIds}
            score={score}
            goalsScored={goalsScored}
            zoneLabel={zoneLabel}
            speedKmh={speedKmh}
            muted={muted}
            onToggleMute={handleToggleMute}
            onOpenMap={() => {
              if (engineRef.current) {
                setPlayerMapPos(engineRef.current.getPlayerNormalizedPos());
                engineRef.current.setPhase('PAUSED');
              }
              setMapOpen(true);
            }}
            onPause={() => {
              setPhase('PAUSED');
              engineRef.current?.setPhase('PAUSED');
            }}
            prompt={prompt}
            onTriggerInteract={() => engineRef.current?.triggerInteract()}
            toasts={toasts}
            timeHours={timeHours}
            autoCycle={autoCycle}
            cycleSpeed={cycleSpeed}
            onChangeTimeHours={handleChangeTimeHours}
            onToggleAutoCycle={handleToggleAutoCycle}
            onCycleTimeSpeed={handleCycleTimeSpeed}
            cameraMode={cameraMode}
            onChangeCameraMode={handleCameraModeChange}
            onCycleCameraMode={handleCycleCameraMode}
            onRecenterCamera={() => engineRef.current?.recenterCamera()}
            torchOn={torchOn}
            onToggleTorch={handleToggleTorch}
            onWave={() => engineRef.current?.triggerWave()}
            getLivePlayerPos={getLivePlayerPos}
            nearestLandmark={nearestLandmark}
            dockCollapsed={dockCollapsed}
            onToggleDock={() => setDockCollapsed((c) => !c)}
            touchControlsVisible={touchControlsVisible}
            onToggleTouchControls={handleToggleTouchControls}
            staminaBoostActive={staminaBoostActive}
            cleanView={cleanView}
            onToggleCleanView={() => setCleanView((v) => !v)}
            weatherMode={weatherMode}
            onChangeWeatherMode={handleWeatherModeChange}
            graphicsQuality={graphicsQuality}
            onChangeGraphicsQuality={handleGraphicsQualityChange}
            photoFilter={photoFilter}
            onChangePhotoFilter={handlePhotoFilterChange}
            onCapturePhoto={handleCapturePhoto}
            ridingBike={ridingBike}
            onToggleBike={() => engineRef.current?.toggleBicycle()}
            onRingBell={() => engineRef.current?.ringBicycleBell()}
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
          onFastTravel={handleFastTravel}
          onClose={() => {
            setMapOpen(false);
            if (phase === 'PLAYING') {
              engineRef.current?.setPhase('PLAYING');
            }
          }}
        />
      )}

      {(phase === 'PAUSED' || phase === 'VICTORY') && !activeInteraction && !mapOpen && (
        <PauseVictoryModal
          mode={phase}
          delegateName={avatar.name}
          stampedCount={stampedIds.length}
          quillCount={collectedQuillIds.length}
          challengesSolved={solvedChallengeIds.length}
          score={score}
          onResume={handleResume}
          onRestart={handleRestart}
        />
      )}
    </div>
  );
}
