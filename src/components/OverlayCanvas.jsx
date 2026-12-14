import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getActiveTarget, getSequence } from '../../shared/draftSequence.js';
import RoleIcon, { DEFAULT_PLAYER_ROLES, getRoleMeta } from './RoleIcon.jsx';
import OpeningScene from './OpeningScene.jsx';
import MatchIntroScene from './MatchIntroScene.jsx';
import InGameHudScene from './InGameHudScene.jsx';
import FullCameraScene from './FullCameraScene.jsx';
import AudienceCameraScene from './AudienceCameraScene.jsx';
import { BackgroundCameraLayer } from './LiveCameraFeed.jsx';
import {
  MatchVictoryScene,
  MatchMvpScene,
  TechnicalPauseScene,
  BreakBrbScene,
  ClosingScene,
  BrandSplashScene
} from './BroadcastExtraScenes.jsx';
import {
  GrandFinalCountdownScene,
  GrandFinalFaceOffScene,
  GrandFinalRosterScene,
  GrandFinalChampionScene
} from './GrandFinalScenes.jsx';
import StingerTransition from './StingerTransition.jsx';
import {
  StandingsOverlayScene,
  BracketOverlayScene
} from './TournamentOverlayScenes.jsx';
import DrawCeremonyScene from './DrawCeremonyScene.jsx';
import BreakScoreScene from './BreakScoreScene.jsx';
import DraftLineupScene from './DraftLineupScene.jsx';
import MatchScheduleScene from './MatchScheduleScene.jsx';
import NextMatchScene from './NextMatchScene.jsx';
import FreeFireComingSoonScene from './FreeFireComingSoonScene.jsx';
import SceneBacksoundPlayer from './SceneBacksoundPlayer.jsx';
import LivePopupsLayer from './LivePopupsLayer.jsx';
import QuickTriggersLayer from './QuickTriggersLayer.jsx';
import CustomKeyScene from './CustomKeyScene.jsx';
import {
  PostMatchStatsScene,
  HeadToHeadScene,
  WinnerInterviewScene,
  SponsorFullScene,
  ReplayFrameScene,
  MetaStatsScene,
  GiveawayFullScene,
  BrLeaderboardScene,
  BrBooyahScene
} from './ProBroadcastScenes.jsx';
import ChampionScene from './ChampionScene.jsx';
import { getActiveThemePack } from '../constants/templates.js';
import { useDraft } from '../context/DraftContext.jsx';
import { playBroadcastSfx } from '../utils/sfx.js';

function hexToRgba(hex, alpha = 1) {
  const clean = String(hex || '#110d07').replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Single crisp M-Series lightning-bolt divider between adjacent hero cards
const BOLT_HALF = 6; // 12px total horizontal jog
const BOLT_Y_LOW = 55; // % from top where straight line kicks up-right
const BOLT_Y_HIGH = 44; // % from top where lightning jog resumes straight down

function getLightningCardClip(idx) {
  const rightPts =
    idx === 4
      ? ['100% 0%', '100% 100%']
      : [
          `calc(100% - ${BOLT_HALF * 2}px) 0%`,
          `calc(100% - ${BOLT_HALF * 2}px) ${BOLT_Y_LOW}%`,
          `100% ${BOLT_Y_HIGH}%`,
          '100% 100%'
        ];
  const leftPts =
    idx === 0
      ? ['0% 100%', '0% 0%']
      : [
          `${BOLT_HALF * 2}px 100%`,
          `${BOLT_HALF * 2}px ${BOLT_Y_HIGH}%`,
          `0px ${BOLT_Y_LOW}%`,
          '0px 0%'
        ];
  return `polygon(${[...rightPts, ...leftPts].join(', ')})`;
}

// Scenes that fill the whole frame (not transparent over gameplay/camera) get extra ambient particles.
const MG_AMBIENT_SCENES = new Set([
  'opening', 'vs', 'victory', 'mvp', 'tech-pause', 'brb', 'closing', 'gf-countdown', 'gf-faceoff',
  'gf-roster-blue', 'gf-roster-red', 'gf-champion', 'standings', 'bracket', 'draw', 'schedule',
  'next-match', 'ff-soon', 'champion'
]);
const MG_PARTICLES = Array.from({ length: 16 }, (_, i) => ({
  left: `${(i * 37 + 6) % 96}%`,
  bottom: `${(i * 13) % 22}%`,
  size: 4 + (i % 4) * 2,
  delay: `${(i * 0.9) % 7}s`,
  dur: `${5.5 + (i % 5) * 0.8}s`
}));

// Wraps every stream key: staggered entrance + periodic soft replay + ambient particles/shine.
function MotionShell({ scene, enabled, accent, gold, children }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!enabled || scene === 'brand-splash') return undefined;
    const t = setInterval(() => setTick((n) => (n === 1 ? 2 : 1)), 14000);
    return () => clearInterval(t);
  }, [enabled, scene]);
  const ambient = enabled && MG_AMBIENT_SCENES.has(scene);
  return (
    <div
      className={`absolute inset-0 animate-scene-enter ${enabled ? 'mg-auto' : ''}`}
      data-mg-scene={scene}
      data-mg-tick={enabled ? tick : undefined}
    >
      {children}
      {ambient && (
        <div className="pointer-events-none absolute inset-0 z-[70] overflow-hidden opacity-60" aria-hidden="true">
          <div className="mg-ambient-shine" />
          {MG_PARTICLES.map((p, i) => (
            <span
              key={i}
              className="mg-rise absolute"
              style={{
                left: p.left,
                bottom: p.bottom,
                width: p.size,
                height: p.size,
                backgroundColor: i % 2 ? gold : accent,
                boxShadow: `0 0 10px ${i % 2 ? gold : accent}`,
                animationDelay: p.delay,
                animationDuration: p.dur
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function OverlayCanvas({
  state,
  heroMap,
  clockOffset = 0,
  previewBackdrop = false,
  overrideTemplate = null,
  overrideScene = null,
  enableSfx = false,
  gameplayAudioEnabled = false,
  gameplayVolume = 0.65
}) {
  const containerRef = useRef(null);
  const { tournament, customKeys } = useDraft();
  const [scale, setScale] = useState(1);
  const [now, setNow] = useState(() => Date.now());
  const prevPhaseRef = useRef(null);
  const [phaseBanner, setPhaseBanner] = useState(null);

  // Scene & Stinger transition state (swaps underlying scene at midpoint — NEVER flashes 'draft' on refresh!)
  const targetScene = overrideScene || state?.broadcast?.activeScene || null;
  const [displayedScene, setDisplayedScene] = useState(() => targetScene);
  const [activeStingerKey, setActiveStingerKey] = useState(null);
  const hasHydratedRef = useRef(Boolean(state || overrideScene));
  const lastTriggerIdRef = useRef(state?.broadcast?.transitionTrigger?.id || null);
  const swapTimerRef = useRef(null);
  const endTimerRef = useRef(null);
  const lastLockTsRef = useRef(state?.lastLocked?.timestamp || null);
  const lastSwapTsRef = useRef(state?.lastSwap?.timestamp || null);
  const lastTickSecRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateScale = () => {
      const w = el.clientWidth || 1920;
      const h = el.clientHeight || 1080;
      setScale(Math.min(w / 1920, h / 1080));
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    window.addEventListener('resize', updateScale);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      setNow(Date.now() + clockOffset);
    }, 150);
    return () => clearInterval(id);
  }, [clockOffset]);

  const activeTarget = useMemo(() => getActiveTarget(state), [state]);

  // Detect phase transitions (e.g. BAN PHASE 1 -> PICK PHASE 1 -> BAN PHASE 2 -> FINAL DRAFT)
  const currentPhaseKey = state
    ? !activeTarget && state.currentStepIndex >= getSequence(state.banMode).length
      ? 'FINAL DRAFT'
      : activeTarget?.phase || null
    : null;

  // Clean up pending stinger timers only on unmount
  useEffect(() => {
    return () => {
      if (swapTimerRef.current) clearTimeout(swapTimerRef.current);
      if (endTimerRef.current) clearTimeout(endTimerRef.current);
    };
  }, []);

  // Handle Broadcast Stinger Transition & midpoint scene swap
  useEffect(() => {
    if (!targetScene) return;

    const trig = state?.broadcast?.transitionTrigger;

    // FIRST HYDRATION (page load / OBS refresh):
    // Snap immediately to the real activeScene & record existing trigger ID without replaying old stinger or flashing 'draft'!
    if (!hasHydratedRef.current) {
      hasHydratedRef.current = true;
      lastTriggerIdRef.current = trig?.id || null;
      setDisplayedScene(targetScene);
      return;
    }

    const sfxOpts = {
      enabled:
        enableSfx &&
        state?.broadcast?.sfxEnabled !== false &&
        state?.broadcast?.stingerSfxEnabled !== false,
      volume: state?.broadcast?.sfxVolume ?? 0.75,
      customUrls: state?.broadcast?.sfxCustomUrls
    };

    if (!overrideScene && trig?.id && trig.id !== lastTriggerIdRef.current) {
      lastTriggerIdRef.current = trig.id;
      const isFast = trig.speed === 'fast';
      if (swapTimerRef.current) clearTimeout(swapTimerRef.current);
      if (endTimerRef.current) clearTimeout(endTimerRef.current);

      setActiveStingerKey({
        id: trig.id,
        template: trig.template || 'dual-gate',
        speed: isFast ? 'fast' : 'normal',
        badgeLabel: trig.badgeLabel || 'OFFICIAL LIVE BROADCAST'
      });
      playBroadcastSfx('stinger', sfxOpts);

      swapTimerRef.current = setTimeout(() => {
        setDisplayedScene(targetScene);
        swapTimerRef.current = null;
      }, isFast ? 340 : 520);
      endTimerRef.current = setTimeout(() => {
        setActiveStingerKey(null);
        endTimerRef.current = null;
      }, isFast ? 920 : 1380);
    } else if (!swapTimerRef.current) {
      setDisplayedScene(targetScene);
    }
  }, [targetScene, state?.broadcast?.transitionTrigger?.id, overrideScene, enableSfx]);

  // Trigger Pick / Ban SFX when a new hero is locked (controlled by draftSfxEnabled, OFF by default)
  useEffect(() => {
    const ts = state?.lastLocked?.timestamp;
    if (!ts || ts === lastLockTsRef.current) return;
    lastLockTsRef.current = ts;
    if (!enableSfx) return;
    playBroadcastSfx(state.lastLocked.type === 'ban' ? 'ban' : 'pick', {
      enabled:
        state?.broadcast?.sfxEnabled !== false &&
        state?.broadcast?.draftSfxEnabled === true,
      volume: state?.broadcast?.sfxVolume ?? 0.75,
      customUrls: state?.broadcast?.sfxCustomUrls
    });
  }, [state?.lastLocked?.timestamp, enableSfx]);

  // Trigger Swap SFX when heroes are swapped
  useEffect(() => {
    const ts = state?.lastSwap?.timestamp;
    if (!ts || ts === lastSwapTsRef.current) return;
    lastSwapTsRef.current = ts;
    if (!enableSfx) return;
    playBroadcastSfx('swap', {
      enabled:
        state?.broadcast?.sfxEnabled !== false &&
        state?.broadcast?.draftSfxEnabled === true,
      volume: state?.broadcast?.sfxVolume ?? 0.75,
      customUrls: state?.broadcast?.sfxCustomUrls
    });
  }, [state?.lastSwap?.timestamp, enableSfx]);

  useEffect(() => {
    if (!currentPhaseKey) return;
    if (prevPhaseRef.current && prevPhaseRef.current !== currentPhaseKey) {
      const side = activeTarget?.side || 'center';
      const sub =
        currentPhaseKey === 'FINAL DRAFT'
          ? 'ALL HEROES LOCKED IN • SWAP PHASE'
          : side === 'blue'
            ? `${state?.teams?.blue?.name || 'BLUE SIDE'} TURN`
            : side === 'red'
              ? `${state?.teams?.red?.name || 'RED SIDE'} TURN`
              : 'DRAFT TRANSITION';
      setPhaseBanner({
        title: currentPhaseKey,
        subtitle: sub,
        side,
        key: Date.now()
      });
      if (enableSfx && displayedScene === 'draft') {
        playBroadcastSfx('phase', {
          enabled:
            state?.broadcast?.sfxEnabled !== false &&
            state?.broadcast?.draftSfxEnabled === true,
          volume: state?.broadcast?.sfxVolume ?? 0.75,
          customUrls: state?.broadcast?.sfxCustomUrls
        });
      }
      const t = setTimeout(() => setPhaseBanner(null), 2150);
      prevPhaseRef.current = currentPhaseKey;
      return () => clearTimeout(t);
    }
    prevPhaseRef.current = currentPhaseKey;
  }, [currentPhaseKey, enableSfx, displayedScene]);

  // Final 5-seconds countdown tick SFX on Draft Pick
  useEffect(() => {
    if (!enableSfx || displayedScene !== 'draft' || !state?.timer?.enabled || state?.timer?.paused) {
      return;
    }
    if (!state?.timer?.endsAt) return;
    const rem = Math.max(0, Math.ceil((state.timer.endsAt - now) / 1000));
    if (rem >= 1 && rem <= 5 && rem !== lastTickSecRef.current) {
      lastTickSecRef.current = rem;
      playBroadcastSfx('tick', {
        enabled:
          state?.broadcast?.sfxEnabled !== false &&
          state?.broadcast?.draftSfxEnabled === true,
        volume: state?.broadcast?.sfxVolume ?? 0.75,
        customUrls: state?.broadcast?.sfxCustomUrls
      });
    } else if (rem > 5) {
      lastTickSecRef.current = null;
    }
  }, [now, enableSfx, displayedScene, state?.timer?.enabled, state?.timer?.paused, state?.timer?.endsAt]);

  if (!state) return null;

  const { teams, match, theme, timer, banMode, previewHeroId, lastLocked } = state;
  const template = overrideTemplate || theme.template || 'kg2-grid';
  const isAnimated = theme.animateOverlay !== false;
  const useZigzag = theme.zigzagCards !== false;
  const floatStyle = (side, idx) => ({
    animationDelay: `${(side === 'red' ? 0.9 : 0) + idx * 0.55}s`
  });
  const showCornerLogos = theme.showCornerLogos !== false;

  const mainLogoUrl = match.tournamentLogo || '/brand/kg2-main-logo.png';
  const organizerLogoUrl = match.organizerLogo || '/brand/kg2-emblem.png';
  const accentWheelUrl = match.accentGraphic || '/brand/kg2-accent-wheel.png';

  const maxBans = Number(banMode) === 3 ? 3 : 5;
  const winsNeeded = Math.ceil((Number(match.bestOf) || 1) / 2);
  const showSeriesDots = Number(match.bestOf) > 1;

  const bgAlpha = Math.max(0.25, Math.min(1, (theme.bgOpacity ?? 95) / 100));
  const panelBg = hexToRgba(theme.bgColor, bgAlpha);
  const cardEmptyBg = hexToRgba(theme.bgColor, Math.max(0.22, bgAlpha - 0.05));
  const centerBg = hexToRgba(theme.bgColor, Math.min(1, bgAlpha + 0.04));
  const goldHex = theme.accentColor || '#d6bd7c';

  let remainingSec = 0;
  if (timer?.enabled) {
    if (timer.paused) {
      remainingSec = Math.max(0, timer.remainingWhenPaused || 0);
    } else if (timer.endsAt) {
      remainingSec = Math.max(0, Math.ceil((timer.endsAt - now) / 1000));
    }
  }
  const timerProgress =
    timer?.enabled && timer?.duration > 0
      ? Math.max(0, Math.min(100, (remainingSec / timer.duration) * 100))
      : 0;

  const seq = getSequence(banMode);
  const isDraftComplete = !activeTarget && state.currentStepIndex >= seq.length;

  const showSpotlightNow =
    theme.showSpotlight &&
    lastLocked &&
    lastLocked.type === 'pick' &&
    now - lastLocked.timestamp < 2550 &&
    heroMap.get(lastLocked.heroId);

  const spotlightHero = showSpotlightNow ? heroMap.get(lastLocked.heroId) : null;
  const spotlightSideColor =
    lastLocked?.side === 'blue' ? theme.blueColor : theme.redColor;
  const spotlightPlayer =
    lastLocked && teams[lastLocked.side]?.players?.[lastLocked.index];

  const previewHero = previewHeroId ? heroMap.get(previewHeroId) : null;

  const activeSideColor =
    activeTarget?.side === 'blue'
      ? theme.blueColor
      : activeTarget?.side === 'red'
        ? theme.redColor
        : goldHex;

  // Top-Left & Top-Right Animated Brand Logos (exact Poster 2 framing!)
  const renderCornerBrandLogos = () => {
    if (!showCornerLogos) return null;
    return (
      <>
        {/* Top-Left: KG2 Clash Main League Lockup + Subtle Spinning Golden Wheel */}
        {mainLogoUrl && (
          <div className="absolute top-[22px] left-[36px] z-20 pointer-events-none flex items-center">
            <div className="relative flex items-center">
              {accentWheelUrl && (
                <img
                  src={accentWheelUrl}
                  alt=""
                  className={`absolute -left-5 -top-4 w-[82px] h-[82px] object-contain opacity-25 pointer-events-none ${
                    isAnimated ? 'animate-wheel-slow' : ''
                  }`}
                />
              )}
              <img
                src={mainLogoUrl}
                alt="Tournament Logo"
                className={`relative z-10 h-[52px] max-w-[190px] object-contain ${
                  isAnimated ? 'animate-logo-float' : ''
                }`}
              />
            </div>
          </div>
        )}

        {/* Top-Right: KG2 Organizer Flame-2 Emblem + Rotating Wheel Halo */}
        {organizerLogoUrl && (
          <div className="absolute top-[20px] right-[38px] z-20 pointer-events-none flex items-center justify-center">
            <div className="relative w-[78px] h-[72px] flex items-center justify-center">
              {accentWheelUrl && (
                <img
                  src={accentWheelUrl}
                  alt=""
                  className={`absolute w-[76px] h-[76px] object-contain opacity-30 pointer-events-none ${
                    isAnimated ? 'animate-wheel-reverse-slow' : ''
                  }`}
                />
              )}
              <img
                src={organizerLogoUrl}
                alt="Organizer Emblem"
                className={`relative z-10 h-[56px] w-auto object-contain ${
                  isAnimated ? 'animate-logo-float' : ''
                }`}
              />
            </div>
          </div>
        )}
      </>
    );
  };

  // Shared helper: Rotating Gold Pinwheel Accent Layer
  const renderSpinningWheel = ({
    size = 220,
    opacity = 0.22,
    reverse = false,
    fast = false,
    className = ''
  } = {}) => {
    if (!accentWheelUrl) return null;
    const animClass = !isAnimated
      ? ''
      : fast
        ? 'animate-wheel-fast'
        : reverse
          ? 'animate-wheel-reverse-slow'
          : 'animate-wheel-slow';
    return (
      <img
        src={accentWheelUrl}
        alt=""
        style={{ width: size, height: size, opacity }}
        className={`object-contain pointer-events-none select-none ${animClass} ${className}`}
      />
    );
  };

  // Shared helper: Periodic Golden Metallic Light Sweep inside bars/hubs
  const renderGoldSweep = (delayMs = 0) => {
    if (!isAnimated) return null;
    return (
      <div
        className="absolute inset-y-0 w-1/3 pointer-events-none animate-gold-sweep z-10"
        style={{
          animationDelay: `${delayMs}ms`,
          background: `linear-gradient(90deg, transparent, ${hexToRgba(goldHex, 0.16)}, transparent)`
        }}
      />
    );
  };

  const renderTeamBadge = (
    side,
    sizeClass = 'w-[40px] h-[40px]',
    sharp = false,
    onGold = false
  ) => {
    const team = teams[side];
    const sideColor = side === 'blue' ? theme.blueColor : theme.redColor;
    const radius = sharp ? 'rounded-[2px]' : 'rounded-lg';
    if (team.logo) {
      return (
        <img
          src={team.logo}
          alt={team.name}
          className={`${sizeClass} ${radius} object-contain shrink-0 relative z-10 ${
            onGold ? 'bg-black/15 p-1' : 'bg-white/5 p-1'
          }`}
        />
      );
    }
    return (
      <div
        className={`${sizeClass} ${radius} flex items-center justify-center font-display font-bold text-[14px] shrink-0 tracking-wider relative z-10`}
        style={
          onGold
            ? {
                backgroundColor: '#0c0905',
                color: goldHex
              }
            : {
                backgroundColor: hexToRgba(sideColor, 0.18),
                border: `1px solid ${hexToRgba(sideColor, 0.55)}`,
                color: '#f8f4ea'
              }
        }
      >
        {(team.shortName || team.name || (side === 'blue' ? 'BLU' : 'RED')).slice(0, 4)}
      </div>
    );
  };

  const renderSeriesDots = (side, onGold = false) => {
    if (!showSeriesDots) return null;
    const score = Number(teams[side].score) || 0;
    const sideColor = side === 'blue' ? theme.blueColor : theme.redColor;
    return (
      <div className="flex items-center gap-1.5 relative z-10">
        {Array.from({ length: winsNeeded }, (_, i) => {
          const filled = i < score;
          return (
            <span
              key={i}
              className={`w-2.5 h-2.5 ${onGold ? 'rounded-[1px]' : 'rounded-full'} transition-all duration-300`}
              style={
                onGold
                  ? {
                      backgroundColor: filled ? '#0b0804' : 'rgba(11,8,4,0.22)',
                      border: '1px solid rgba(11,8,4,0.45)'
                    }
                  : {
                      backgroundColor: filled ? sideColor : 'rgba(255,255,255,0.16)',
                      boxShadow: filled ? `0 0 8px ${hexToRgba(sideColor, 0.75)}` : 'none'
                    }
              }
            />
          );
        })}
      </div>
    );
  };

  const renderBanSlot = (side, idx, { size = 46, sharp = false } = {}) => {
    const heroId = teams[side].bans[idx];
    const hero = heroId ? heroMap.get(heroId) : null;
    const isTarget =
      activeTarget &&
      activeTarget.side === side &&
      activeTarget.type === 'ban' &&
      activeTarget.index === idx;
    const sideColor = side === 'blue' ? theme.blueColor : theme.redColor;
    const showPreviewHere = isTarget && previewHero;

    return (
      <div
        key={`${side}-ban-${idx}`}
        className={`relative z-10 overflow-hidden flex items-center justify-center transition-all duration-300 ${
          sharp ? 'rounded-[2px]' : 'rounded-lg'
        }`}
        style={{
          width: size,
          height: size,
          backgroundColor: cardEmptyBg,
          border: isTarget
            ? `2px solid ${sideColor}`
            : `1px solid ${hexToRgba(goldHex, sharp ? 0.42 : 0.22)}`,
          boxShadow: isTarget ? `0 0 16px ${hexToRgba(sideColor, 0.55)}` : 'none'
        }}
      >
        {hero ? (
          <div key={hero.id} className="relative w-full h-full animate-ban-enter">
            <img
              src={hero.icon}
              alt={hero.name}
              className="w-full h-full object-cover grayscale contrast-115 brightness-90"
            />
            <div className="absolute inset-0 bg-[#120d06]/30" />
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div
                className="w-[135%] h-[2.5px] shadow-sm animate-ban-slash"
                style={{ backgroundColor: hexToRgba(goldHex, 0.92) }}
              />
            </div>
          </div>
        ) : showPreviewHere ? (
          <div className="relative w-full h-full animate-slot-pulse">
            <img
              src={previewHero.icon}
              alt={previewHero.name}
              className="w-full h-full object-cover grayscale opacity-70"
            />
          </div>
        ) : (
          <div className="relative w-full h-full flex flex-col items-center justify-center">
            {isTarget &&
              renderSpinningWheel({
                size: size + 16,
                opacity: 0.35,
                fast: true,
                className: 'absolute'
              })}
            {isTarget ? (
              <span
                className="relative z-10 text-[10px] font-extrabold tracking-wider animate-slot-pulse"
                style={{ color: sideColor }}
              >
                BAN
              </span>
            ) : (
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: hexToRgba(goldHex, 0.28) }}
              />
            )}
          </div>
        )}
      </div>
    );
  };

  const renderVerticalPickCard = (
    side,
    idx,
    {
      height = 248,
      sharp = false,
      rimLight = false,
      compact = false,
      editorialFooter = false
    } = {}
  ) => {
    const heroId = teams[side].picks[idx];
    const hero = heroId ? heroMap.get(heroId) : null;
    const playerName = teams[side].players[idx] || `Player ${idx + 1}`;
    const slotRole = teams[side].roles?.[idx] || DEFAULT_PLAYER_ROLES[idx] || 'exp';
    const isTarget =
      activeTarget &&
      activeTarget.side === side &&
      activeTarget.type === 'pick' &&
      activeTarget.index === idx;
    const sideColor = side === 'blue' ? theme.blueColor : theme.redColor;
    const showPreviewHere = isTarget && previewHero;

    const isBolted = useZigzag;
    const isJustLocked =
      lastLocked &&
      lastLocked.side === side &&
      lastLocked.type === 'pick' &&
      lastLocked.index === idx &&
      now - lastLocked.timestamp < 1200;
    const isJustSwapped =
      state.lastSwap &&
      state.lastSwap.side === side &&
      (state.lastSwap.fromIndex === idx || state.lastSwap.toIndex === idx) &&
      now - state.lastSwap.timestamp < 900;

    return (
      <div
        key={`${side}-pick-${idx}`}
        className={`relative flex-1 transition-all duration-300 select-none ${
          isBolted ? 'overflow-visible h-full' : ''
        }`}
        style={{
          height: isBolted ? undefined : height,
          zIndex: isTarget ? 15 : 1
        }}
      >
        <div
          className={`absolute overflow-hidden ${
            isBolted ? '' : sharp ? 'rounded-[2px]' : 'rounded-xl'
          }`}
          style={{
            top: 0,
            bottom: 0,
            left: isBolted && idx > 0 ? -BOLT_HALF : 0,
            right: isBolted && idx < 4 ? -BOLT_HALF : 0,
            clipPath: isBolted ? getLightningCardClip(idx) : undefined,
            backgroundColor: cardEmptyBg,
            border: isBolted
              ? undefined
              : isTarget
                ? `2px solid ${sideColor}`
                : `1px solid ${hexToRgba(goldHex, sharp ? 0.48 : 0.24)}`,
            boxShadow: isBolted
              ? undefined
              : isTarget
                ? `0 0 26px ${hexToRgba(sideColor, 0.45)}`
                : '0 12px 28px rgba(0,0,0,0.48)'
          }}
        >
        {rimLight && (
          <div
            className="absolute inset-x-0 top-0 h-[2px] z-20 pointer-events-none"
            style={{
              background: `linear-gradient(90deg, transparent 5%, ${goldHex} 50%, transparent 95%)`,
              opacity: isTarget ? 1 : 0.78
            }}
          />
        )}

        {isTarget && (
          <>
            <div
              className="absolute inset-0 pointer-events-none animate-slot-pulse"
              style={{
                background: `linear-gradient(to top, ${hexToRgba(sideColor, 0.42)}, transparent 75%)`
              }}
            />
            {isAnimated && (
              <div
                className="absolute inset-x-0 top-0 h-[36%] pointer-events-none animate-scan-beam z-10"
                style={{
                  background: `linear-gradient(to bottom, transparent, ${hexToRgba(sideColor, 0.34)}, transparent)`
                }}
              />
            )}
          </>
        )}

        {/* Locked Hero Portrait with High-Impact Slam, Shockwave, Double Slash & Sparks */}
        {hero && !showPreviewHere && (
          <div
            key={`${hero.id}-${idx}-${isJustSwapped ? state.lastSwap.timestamp : 's'}`}
            className={`absolute inset-0 ${
              isJustSwapped ? 'animate-swap-flash' : 'animate-hero-enter'
            }`}
          >
            <img
              src={hero.portrait}
              alt={hero.name}
              className={`w-full h-full object-cover object-top ${
                isAnimated ? 'animate-hero-float' : ''
              }`}
              style={isAnimated ? floatStyle(side, idx) : undefined}
            />
            {isAnimated && (
              <>
                <div
                  className="absolute inset-0 pointer-events-none animate-lock-flash"
                  style={{
                    background: `radial-gradient(circle at 50% 45%, ${hexToRgba(goldHex, 0.72)}, transparent 70%)`
                  }}
                />
                <div
                  className="absolute left-1/2 top-[45%] w-[140px] h-[140px] rounded-full pointer-events-none animate-lock-shockwave"
                  style={{ border: `4px solid ${goldHex}` }}
                />
                <div className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-amber-100/45 to-transparent pointer-events-none animate-sheen" />
                <div className="absolute inset-y-0 w-1/4 bg-gradient-to-r from-transparent via-white/40 to-transparent pointer-events-none animate-sheen-delayed" />
                {renderGoldSweep(idx * 900 + (side === 'red' ? 450 : 0))}
                <span
                  className="absolute bottom-8 left-[22%] w-1.5 h-1.5 rounded-full pointer-events-none animate-spark"
                  style={{
                    backgroundColor: goldHex,
                    boxShadow: `0 0 8px ${goldHex}`,
                    animationDelay: `${idx * 0.55}s`
                  }}
                />
                <span
                  className="absolute bottom-6 left-[58%] w-1 h-1 rounded-full pointer-events-none animate-spark"
                  style={{
                    backgroundColor: '#fff4d2',
                    boxShadow: `0 0 6px ${goldHex}`,
                    animationDelay: `${idx * 0.55 + 1.2}s`
                  }}
                />
                <span
                  className="absolute bottom-10 left-[80%] w-1.5 h-1.5 rounded-full pointer-events-none animate-spark"
                  style={{
                    backgroundColor: sideColor,
                    boxShadow: `0 0 8px ${sideColor}`,
                    animationDelay: `${idx * 0.55 + 2.1}s`
                  }}
                />
              </>
            )}
            {isJustLocked && (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  boxShadow: `inset 0 0 28px ${hexToRgba(goldHex, 0.65)}`
                }}
              />
            )}
          </div>
        )}

        {/* Preview Hero */}
        {showPreviewHere && (
          <div className="absolute inset-0 animate-slot-pulse">
            <img
              src={previewHero.portrait}
              alt={previewHero.name}
              className="w-full h-full object-cover object-top opacity-65 scale-[1.03]"
            />
            <div className="absolute top-2 inset-x-0 flex justify-center">
              <span
                className="px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-widest shadow"
                style={{
                  backgroundColor: goldHex,
                  color: '#0b0804'
                }}
              >
                PREVIEW
              </span>
            </div>
          </div>
        )}

        {/* Empty Slot: Rotating KG2 Golden Wheel + Official MLBB Role Logo */}
        {!hero && !showPreviewHere && (
          <div
            className={`absolute inset-0 flex flex-col items-center justify-center ${
              compact ? 'pb-6' : 'pb-9'
            } pointer-events-none`}
          >
            {/* Subtle rotating golden pinwheel behind role icon */}
            {renderSpinningWheel({
              size: compact ? 96 : 138,
              opacity: isTarget ? 0.34 : 0.11,
              fast: isTarget,
              reverse: side === 'red',
              className: 'absolute'
            })}

            <RoleIcon
              role={slotRole}
              className={`relative z-10 ${
                compact ? 'w-[48px] h-[48px]' : 'w-[76px] h-[76px]'
              } transition-all duration-300 ${
                isTarget ? 'animate-slot-pulse scale-105' : ''
              }`}
              style={{
                color: isTarget ? sideColor : hexToRgba(sideColor, 0.46),
                filter: isTarget
                  ? `drop-shadow(0 0 14px ${hexToRgba(sideColor, 0.6)})`
                  : 'none'
              }}
            />
            {isTarget && (
              <span
                className="relative z-10 mt-2 text-[10px] font-extrabold tracking-[0.22em] uppercase"
                style={{ color: sideColor }}
              >
                PICKING
              </span>
            )}
          </div>
        )}

        {/* Bottom Player & Hero Label + Subtle Animated Corner Wheel Accent */}
        {editorialFooter && isTarget ? (
          <div
            className="absolute inset-x-0 bottom-0 py-1.5 px-2.5 flex flex-col justify-end pointer-events-none z-10"
            style={{ backgroundColor: sideColor }}
          >
            {theme.showHeroNames && (hero || showPreviewHere) && (
              <span className="text-[9.5px] font-extrabold uppercase tracking-[0.14em] text-black/75 truncate leading-tight">
                {(showPreviewHere ? previewHero : hero)?.name}
              </span>
            )}
            <span className="text-[14.5px] font-extrabold text-[#0b0804] tracking-wide truncate leading-snug">
              {playerName}
            </span>
          </div>
        ) : (
          <div
            className={`absolute inset-x-0 bottom-0 ${
              compact ? 'pt-7 pb-1.5 px-2.5' : 'pt-12 pb-2.5 px-3'
            } flex flex-col justify-end pointer-events-none overflow-hidden`}
            style={{
              background:
                hero || showPreviewHere
                  ? 'linear-gradient(to top, rgba(10,7,4,0.97) 0%, rgba(12,9,5,0.75) 52%, transparent 100%)'
                  : 'linear-gradient(to top, rgba(10,7,4,0.88) 0%, transparent 100%)'
            }}
          >
            {/* Subtle spinning micro-wheel accent in bottom-right of locked cards */}
            {hero &&
              renderSpinningWheel({
                size: 56,
                opacity: 0.16,
                reverse: side === 'red',
                className: 'absolute -right-4 -bottom-4'
              })}
            {theme.showHeroNames && (hero || showPreviewHere) && (
              <span
                className="relative z-10 text-[10px] font-bold uppercase tracking-[0.15em] truncate leading-tight mb-0.5"
                style={{ color: goldHex }}
              >
                {(showPreviewHere ? previewHero : hero)?.name}
              </span>
            )}
            <span
              className={`relative z-10 ${
                compact ? 'text-[13.5px]' : 'text-[15px]'
              } font-bold text-[#f8f4eb] tracking-wide truncate leading-snug`}
            >
              {playerName}
            </span>
          </div>
        )}

        <div
          className={`absolute inset-x-0 bottom-0 h-[3px] z-20 ${
            hero && isAnimated ? 'animate-border-breath' : ''
          }`}
          style={{
            backgroundColor: sideColor,
            opacity: hero || isTarget ? 1 : 0.45
          }}
        />
      </div>
      </div>
    );
  };

  // Unified 5-card wing with crisp outer gold frame + 4 M-Series lightning-bolt SVG dividers
  const renderPickWing = (
    side,
    {
      height = 248,
      sharp = false,
      rimLight = false,
      compact = false,
      editorialFooter = false,
      gap = 8
    } = {}
  ) => {
    if (!useZigzag) {
      return (
        <div className="flex items-stretch" style={{ gap }}>
          {Array.from({ length: 5 }, (_, i) =>
            renderVerticalPickCard(side, i, {
              height,
              sharp,
              rimLight,
              compact,
              editorialFooter
            })
          )}
        </div>
      );
    }

    const sideColor = side === 'blue' ? theme.blueColor : theme.redColor;
    const innerH = height - 4;
    const yLow = (innerH * BOLT_Y_LOW) / 100;
    const yHigh = (innerH * BOLT_Y_HIGH) / 100;
    const svgW = BOLT_HALF * 2 + 12; // 24px
    const xLeft = svgW / 2 - BOLT_HALF; // 6px
    const xRight = svgW / 2 + BOLT_HALF; // 18px
    const pts = `${xLeft},0 ${xLeft},${yLow} ${xRight},${yHigh} ${xRight},${innerH}`;

    return (
      <div
        className={`relative flex items-stretch overflow-hidden ${
          sharp ? 'rounded-[2px]' : 'rounded-xl'
        }`}
        style={{
          height,
          border: `2px solid ${hexToRgba(goldHex, sharp ? 0.85 : 0.65)}`,
          boxShadow: '0 12px 28px rgba(0,0,0,0.48)'
        }}
      >
        {Array.from({ length: 5 }, (_, i) =>
          renderVerticalPickCard(side, i, {
            height,
            sharp,
            rimLight,
            compact,
            editorialFooter
          })
        )}

        {/* 4 Sharp Gold Lightning-Bolt Dividers between the 5 cards */}
        {[1, 2, 3, 4].map((seam) => {
          const adjacentActive =
            activeTarget &&
            activeTarget.side === side &&
            activeTarget.type === 'pick' &&
            (activeTarget.index === seam - 1 || activeTarget.index === seam);

          return (
            <svg
              key={`${side}-bolt-${seam}`}
              width={svgW}
              height={innerH}
              viewBox={`0 0 ${svgW} ${innerH}`}
              className="absolute top-0 bottom-0 h-full pointer-events-none z-30"
              style={{
                left: `${seam * 20}%`,
                transform: 'translateX(-50%)',
                filter: adjacentActive
                  ? `drop-shadow(0 0 6px ${sideColor})`
                  : `drop-shadow(0 0 3px ${hexToRgba(goldHex, 0.45)})`
              }}
            >
              {/* Subtle dark casing so gold lightning divider pops on bright hero skins */}
              <polyline
                points={pts}
                fill="none"
                stroke="#0a0704"
                strokeWidth="5.5"
                strokeLinejoin="miter"
                strokeMiterlimit="10"
                opacity="0.75"
              />
              {/* Main metallic champagne-gold lightning line */}
              <polyline
                points={pts}
                fill="none"
                stroke={adjacentActive ? sideColor : goldHex}
                strokeWidth={adjacentActive ? '3.4' : '2.8'}
                strokeLinejoin="miter"
                strokeMiterlimit="10"
              />
            </svg>
          );
        })}
      </div>
    );
  };

  // Top Header for Bottom-Deck Templates (1, 2, 5)
  const renderStandaloneTopHeader = (sharp = false) => {
    if (!theme.showTopHeader || (!match.tournamentName && !match.matchLabel)) {
      return null;
    }
    if (sharp) {
      return (
        <div className="absolute top-[22px] inset-x-0 flex justify-center pointer-events-none z-20">
          <div
            className="relative flex items-stretch shadow-xl overflow-hidden rounded-[2px]"
            style={{
              border: `1.5px solid ${hexToRgba(goldHex, 0.78)}`,
              backgroundColor: panelBg
            }}
          >
            {renderGoldSweep(400)}
            {match.tournamentName && (
              <div
                className="px-4 py-1.5 flex items-center gap-2 text-[12.5px] font-extrabold tracking-[0.16em] uppercase relative z-10"
                style={{ backgroundColor: goldHex, color: '#0b0804' }}
              >
                <span>{match.tournamentName}</span>
              </div>
            )}
            {match.matchLabel && (
              <div
                className="px-4 py-1.5 flex items-center gap-2.5 text-[12.5px] font-bold tracking-[0.16em] uppercase relative z-10"
                style={{ color: goldHex }}
              >
                <span>{match.matchLabel}</span>
                {accentWheelUrl &&
                  renderSpinningWheel({ size: 18, opacity: 0.85 })}
              </div>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="absolute top-[22px] inset-x-0 flex justify-center pointer-events-none z-20">
        <div
          className="relative overflow-hidden px-6 py-2 rounded-full flex items-center gap-3.5 shadow-xl backdrop-blur-md"
          style={{
            backgroundColor: panelBg,
            border: `1px solid ${hexToRgba(goldHex, 0.38)}`
          }}
        >
          {renderGoldSweep(400)}
          {match.tournamentName && (
            <span className="relative z-10 text-[12.5px] font-bold tracking-[0.18em] uppercase text-[#f8f4eb]">
              {match.tournamentName}
            </span>
          )}
          {match.tournamentName && match.matchLabel && (
            <span className="relative z-10">
              {accentWheelUrl ? (
                renderSpinningWheel({ size: 16, opacity: 0.9 })
              ) : (
                <span
                  className="w-1.5 h-1.5 rounded-full block"
                  style={{ backgroundColor: goldHex }}
                />
              )}
            </span>
          )}
          {match.matchLabel && (
            <span
              className="relative z-10 text-[12.5px] font-bold tracking-[0.16em] uppercase"
              style={{ color: goldHex }}
            >
              {match.matchLabel}
            </span>
          )}
        </div>
      </div>
    );
  };

  // ============================================================================
  // TEMPLATE 1: KG2 SIGNATURE GRID
  // ============================================================================
  const renderTemplateKg2Grid = () => (
    <>
      {renderStandaloneTopHeader(true)}
      <div className="absolute bottom-[24px] inset-x-[32px] flex items-stretch gap-[12px]">
        {/* LEFT WING (BLUE) */}
        <div className="flex-1 flex flex-col gap-[8px] min-w-0">
          <div
            className="relative h-[56px] rounded-[2px] flex items-stretch justify-between overflow-hidden"
            style={{
              backgroundColor: panelBg,
              border: `1.5px solid ${hexToRgba(goldHex, 0.65)}`
            }}
          >
            {renderGoldSweep(0)}
            {renderSpinningWheel({
              size: 118,
              opacity: 0.24,
              className: 'absolute left-[295px] -top-[31px]'
            })}

            <div
              className="relative z-10 px-4 flex items-center gap-3 min-w-[270px] max-w-[420px]"
              style={{ backgroundColor: theme.blueColor }}
            >
              {renderTeamBadge('blue', 'w-[38px] h-[38px]', true, true)}
              <div className="flex flex-col min-w-0">
                <span className="text-[18px] font-extrabold text-[#0b0804] tracking-wider uppercase truncate leading-tight">
                  {teams.blue.name}
                </span>
                {renderSeriesDots('blue', true)}
              </div>
            </div>

            <div className="relative z-10 px-3 flex items-center gap-1.5 shrink-0">
              <span
                className="text-[10px] font-bold tracking-[0.2em] uppercase mr-1.5"
                style={{ color: hexToRgba(goldHex, 0.75) }}
              >
                BANS
              </span>
              {Array.from({ length: maxBans }, (_, i) =>
                renderBanSlot('blue', i, { size: 42, sharp: true })
              )}
            </div>
          </div>

          {renderPickWing('blue', {
            height: 248,
            sharp: true,
            editorialFooter: true,
            gap: 8
          })}
        </div>

        {/* CENTER HUB WITH ROTATING GOLDEN TURBINE & MAIN LOGO */}
        <div
          className="w-[218px] shrink-0 rounded-[2px] flex flex-col items-center justify-between py-3 px-3.5 relative overflow-hidden shadow-2xl"
          style={{
            backgroundColor: centerBg,
            border: `1.5px solid ${hexToRgba(goldHex, 0.78)}`
          }}
        >
          {/* Animated Rotating Golden Pinwheel Core */}
          {renderSpinningWheel({
            size: 236,
            opacity: 0.22,
            className: 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2'
          })}
          {renderGoldSweep(1200)}

          {/* Top Official KG2 League Logo */}
          <div className="relative z-10 w-full flex flex-col items-center justify-center min-h-[54px]">
            {mainLogoUrl ? (
              <img
                src={mainLogoUrl}
                alt="KG2 Clash"
                className={`max-h-[48px] max-w-[180px] object-contain ${
                  isAnimated ? 'animate-logo-float' : ''
                }`}
              />
            ) : (
              <div className="text-center">
                <div className="text-[10px] font-bold tracking-[0.28em] text-[#f8f4eb]/60 uppercase">
                  SERIES FORMAT
                </div>
                <div
                  className="font-display text-[23px] font-bold tracking-[0.14em] uppercase leading-tight"
                  style={{ color: goldHex }}
                >
                  BEST OF {match.bestOf || 3}
                </div>
              </div>
            )}
          </div>

          {/* Score + BO Badge */}
          <div
            className="relative z-10 w-full py-1.5 flex flex-col items-center justify-center border-y bg-black/25 backdrop-blur-[1px]"
            style={{ borderColor: hexToRgba(goldHex, 0.3) }}
          >
            <span
              className="text-[9.5px] font-extrabold tracking-[0.26em] uppercase"
              style={{ color: hexToRgba(goldHex, 0.85) }}
            >
              BEST OF {match.bestOf || 3}
            </span>
            <div className="flex items-center justify-center gap-3">
              <span
                className="font-display text-[48px] font-bold leading-none tabular-nums"
                style={{ color: goldHex }}
              >
                {teams.blue.score ?? 0}
              </span>
              <span
                className="font-display text-[26px] font-bold leading-none"
                style={{ color: hexToRgba(goldHex, 0.5) }}
              >
                -
              </span>
              <span
                className="font-display text-[48px] font-bold leading-none tabular-nums"
                style={{ color: goldHex }}
              >
                {teams.red.score ?? 0}
              </span>
            </div>
          </div>

          {/* Phase + Countdown */}
          <div className="relative z-10 w-full flex flex-col items-center gap-1">
            <div
              className="w-full py-1 px-2 text-center text-[11px] font-extrabold tracking-[0.16em] uppercase flex items-center justify-center gap-1.5 rounded-[2px]"
              style={{
                backgroundColor: activeSideColor,
                color: '#0b0804'
              }}
            >
              {activeTarget?.side === 'blue' && <span>◀</span>}
              <span>
                {isDraftComplete ? 'FINAL DRAFT' : activeTarget?.phase || 'READY'}
              </span>
              {activeTarget?.side === 'red' && <span>▶</span>}
            </div>

            {timer?.enabled && !isDraftComplete ? (
              <div
                className="font-display text-[46px] font-bold leading-none tabular-nums mt-0.5"
                style={{ color: remainingSec <= 8 ? '#fb7185' : '#f8f4eb' }}
              >
                {String(remainingSec).padStart(2, '0')}
              </div>
            ) : (
              <div className="h-[32px] flex items-center justify-center gap-1.5">
                {organizerLogoUrl && (
                  <img
                    src={organizerLogoUrl}
                    alt=""
                    className="h-[22px] w-auto object-contain opacity-90"
                  />
                )}
                <span
                  className="text-[11px] font-bold tracking-[0.22em] uppercase"
                  style={{ color: hexToRgba(goldHex, 0.8) }}
                >
                  {isDraftComplete ? 'LOCKED IN' : 'READY'}
                </span>
              </div>
            )}
          </div>

          {timer?.enabled && !isDraftComplete && (
            <div className="absolute inset-x-0 bottom-0 h-[4px] bg-white/10 z-20">
              <div
                className="h-full transition-all duration-200"
                style={{
                  width: `${timerProgress}%`,
                  backgroundColor: activeSideColor
                }}
              />
            </div>
          )}
        </div>

        {/* RIGHT WING (RED) */}
        <div className="flex-1 flex flex-col gap-[8px] min-w-0">
          <div
            className="relative h-[56px] rounded-[2px] flex items-stretch justify-between overflow-hidden"
            style={{
              backgroundColor: panelBg,
              border: `1.5px solid ${hexToRgba(goldHex, 0.65)}`
            }}
          >
            {renderGoldSweep(2200)}
            {renderSpinningWheel({
              size: 118,
              opacity: 0.24,
              reverse: true,
              className: 'absolute right-[295px] -top-[31px]'
            })}

            <div className="relative z-10 px-3 flex items-center gap-1.5 shrink-0">
              {Array.from({ length: maxBans }, (_, i) =>
                renderBanSlot('red', i, { size: 42, sharp: true })
              )}
              <span
                className="text-[10px] font-bold tracking-[0.2em] uppercase ml-1.5"
                style={{ color: hexToRgba(goldHex, 0.75) }}
              >
                BANS
              </span>
            </div>

            <div
              className="relative z-10 px-4 flex items-center justify-end gap-3 min-w-[270px] max-w-[420px]"
              style={{ backgroundColor: theme.redColor }}
            >
              <div className="flex flex-col items-end min-w-0">
                <span className="text-[18px] font-extrabold text-[#0b0804] tracking-wider uppercase truncate leading-tight">
                  {teams.red.name}
                </span>
                {renderSeriesDots('red', true)}
              </div>
              {renderTeamBadge('red', 'w-[38px] h-[38px]', true, true)}
            </div>
          </div>

          {renderPickWing('red', {
            height: 248,
            sharp: true,
            editorialFooter: true,
            gap: 8
          })}
        </div>
      </div>
    </>
  );

  // ============================================================================
  // TEMPLATE 2: TAHTA RIM-LIGHT
  // ============================================================================
  const renderTemplateGoldenThrone = () => (
    <>
      {renderStandaloneTopHeader(false)}
      <div className="absolute bottom-[24px] inset-x-[32px] flex items-stretch gap-[14px]">
        {/* LEFT WING */}
        <div className="flex-1 flex flex-col gap-[10px] min-w-0">
          <div
            className="relative h-[58px] rounded-xl px-4 flex items-center justify-between gap-4 backdrop-blur-md overflow-hidden"
            style={{
              backgroundColor: panelBg,
              border: `1px solid ${hexToRgba(goldHex, 0.34)}`,
              boxShadow: '0 10px 30px rgba(0,0,0,0.45)'
            }}
          >
            {renderGoldSweep(0)}
            {renderSpinningWheel({
              size: 120,
              opacity: 0.22,
              className: 'absolute left-[260px] -top-[31px]'
            })}
            <div
              className="absolute inset-x-0 top-0 h-[2px]"
              style={{
                background: `linear-gradient(90deg, ${theme.blueColor}, ${goldHex} 60%, transparent)`
              }}
            />
            <div className="relative z-10 flex items-center gap-3.5 min-w-0">
              {renderTeamBadge('blue')}
              <div className="flex flex-col min-w-0">
                <span className="text-[19px] font-extrabold text-[#f8f4eb] tracking-wider uppercase truncate leading-tight">
                  {teams.blue.name}
                </span>
                {renderSeriesDots('blue')}
              </div>
            </div>
            <div className="relative z-10 flex items-center gap-2 shrink-0">
              {Array.from({ length: maxBans }, (_, i) =>
                renderBanSlot('blue', i, { size: 44 })
              )}
            </div>
          </div>

          {renderPickWing('blue', { height: 248, rimLight: true, gap: 10 })}
        </div>

        {/* CENTER HUB */}
        <div
          className="w-[222px] shrink-0 rounded-2xl flex flex-col items-center justify-between py-3.5 px-4 relative overflow-hidden backdrop-blur-md shadow-2xl"
          style={{
            background: `radial-gradient(circle at 50% 0%, ${hexToRgba(goldHex, 0.26)} 0%, ${centerBg} 68%)`,
            border: `1px solid ${hexToRgba(goldHex, 0.45)}`
          }}
        >
          {renderSpinningWheel({
            size: 240,
            opacity: 0.22,
            className: 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2'
          })}
          {renderGoldSweep(1400)}

          <div
            className="absolute inset-x-4 top-0 h-[2px]"
            style={{
              background: `linear-gradient(90deg, transparent, #fff3cc, transparent)`
            }}
          />

          <div className="relative z-10 flex flex-col items-center justify-center min-h-[52px] w-full">
            {mainLogoUrl ? (
              <img
                src={mainLogoUrl}
                alt="Tournament"
                className={`max-h-[48px] max-w-[178px] object-contain ${
                  isAnimated ? 'animate-logo-float' : ''
                }`}
              />
            ) : (
              <span
                className="font-display text-[22px] font-bold tracking-widest uppercase leading-tight"
                style={{ color: goldHex }}
              >
                BEST OF {match.bestOf || 3}
              </span>
            )}
          </div>

          <div className="relative z-10 flex flex-col items-center my-0.5">
            <span className="text-[9.5px] font-bold tracking-[0.26em] text-white/55 uppercase">
              BEST OF {match.bestOf || 3}
            </span>
            <div className="flex items-center justify-center gap-3.5">
              <span className="font-display text-[48px] font-bold leading-none tabular-nums text-[#f8f4eb]">
                {teams.blue.score ?? 0}
              </span>
              <span
                className="font-display text-[28px] font-bold leading-none"
                style={{ color: goldHex }}
              >
                :
              </span>
              <span className="font-display text-[48px] font-bold leading-none tabular-nums text-[#f8f4eb]">
                {teams.red.score ?? 0}
              </span>
            </div>
          </div>

          <div className="relative z-10 w-full flex flex-col items-center gap-1">
            <div
              className="px-3.5 py-1 rounded-full text-[10.5px] font-extrabold tracking-[0.16em] uppercase flex items-center gap-1.5"
              style={{
                backgroundColor: hexToRgba(activeSideColor, 0.2),
                color: '#f8f4eb',
                border: `1.5px solid ${activeSideColor}`
              }}
            >
              {activeTarget?.side === 'blue' && (
                <span style={{ color: theme.blueColor }}>◀</span>
              )}
              <span>
                {isDraftComplete ? 'FINAL DRAFT' : activeTarget?.phase || 'READY'}
              </span>
              {activeTarget?.side === 'red' && (
                <span style={{ color: theme.redColor }}>▶</span>
              )}
            </div>

            {timer?.enabled && !isDraftComplete ? (
              <div
                className="font-display text-[46px] font-bold leading-none tabular-nums mt-0.5"
                style={{ color: remainingSec <= 8 ? '#fb7185' : goldHex }}
              >
                {String(remainingSec).padStart(2, '0')}
              </div>
            ) : (
              <div className="h-[32px] flex items-center justify-center gap-1.5">
                {organizerLogoUrl && (
                  <img
                    src={organizerLogoUrl}
                    alt=""
                    className="h-[22px] w-auto object-contain opacity-90"
                  />
                )}
                <span className="text-[11px] font-semibold tracking-[0.22em] text-white/65 uppercase">
                  {isDraftComplete ? 'LOCKED IN' : `BO${match.bestOf || 3}`}
                </span>
              </div>
            )}
          </div>

          {timer?.enabled && !isDraftComplete && (
            <div className="absolute inset-x-0 bottom-0 h-[4px] bg-white/10 z-20">
              <div
                className="h-full transition-all duration-200"
                style={{
                  width: `${timerProgress}%`,
                  backgroundColor: activeSideColor
                }}
              />
            </div>
          )}
        </div>

        {/* RIGHT WING */}
        <div className="flex-1 flex flex-col gap-[10px] min-w-0">
          <div
            className="relative h-[58px] rounded-xl px-4 flex items-center justify-between gap-4 backdrop-blur-md overflow-hidden"
            style={{
              backgroundColor: panelBg,
              border: `1px solid ${hexToRgba(goldHex, 0.34)}`,
              boxShadow: '0 10px 30px rgba(0,0,0,0.45)'
            }}
          >
            {renderGoldSweep(2200)}
            {renderSpinningWheel({
              size: 120,
              opacity: 0.22,
              reverse: true,
              className: 'absolute right-[260px] -top-[31px]'
            })}
            <div
              className="absolute inset-x-0 top-0 h-[2px]"
              style={{
                background: `linear-gradient(270deg, ${theme.redColor}, ${goldHex} 60%, transparent)`
              }}
            />
            <div className="relative z-10 flex items-center gap-2 shrink-0">
              {Array.from({ length: maxBans }, (_, i) =>
                renderBanSlot('red', i, { size: 44 })
              )}
            </div>
            <div className="relative z-10 flex items-center gap-3.5 min-w-0">
              <div className="flex flex-col items-end min-w-0">
                <span className="text-[19px] font-extrabold text-[#f8f4eb] tracking-wider uppercase truncate leading-tight">
                  {teams.red.name}
                </span>
                {renderSeriesDots('red')}
              </div>
              {renderTeamBadge('red')}
            </div>
          </div>

          {renderPickWing('red', { height: 248, rimLight: true, gap: 10 })}
        </div>
      </div>
    </>
  );

  // Shared Top Broadcast Scoreboard for Templates 3 & 4 (sized cleanly between corner logos!)
  const renderTopBroadcastScoreboard = () => (
    <div className="absolute top-[20px] inset-x-[255px] flex flex-col items-center z-20">
      {theme.showTopHeader && (match.tournamentName || match.matchLabel) && (
        <div
          className="px-5 py-1 rounded-t-lg text-[11px] font-extrabold tracking-[0.2em] uppercase flex items-center gap-3"
          style={{
            backgroundColor: goldHex,
            color: '#0b0804'
          }}
        >
          <span>{match.tournamentName}</span>
          {match.tournamentName && match.matchLabel && <span>•</span>}
          <span>{match.matchLabel}</span>
        </div>
      )}

      <div
        className="w-full max-w-[1390px] h-[74px] rounded-xl px-4 flex items-center justify-between gap-3 shadow-2xl backdrop-blur-md relative overflow-hidden"
        style={{
          backgroundColor: centerBg,
          border: `1.5px solid ${hexToRgba(goldHex, 0.55)}`
        }}
      >
        {renderGoldSweep(500)}
        {renderSpinningWheel({
          size: 135,
          opacity: 0.18,
          className: 'absolute left-[265px] -top-[30px]'
        })}
        {renderSpinningWheel({
          size: 135,
          opacity: 0.18,
          reverse: true,
          className: 'absolute right-[265px] -top-[30px]'
        })}

        {/* Blue Bans + Blue Team + Blue Score */}
        <div className="relative z-10 flex-1 flex items-center justify-between gap-3 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0">
            {Array.from({ length: maxBans }, (_, i) =>
              renderBanSlot('blue', i, { size: 40 })
            )}
          </div>
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex flex-col items-end min-w-0">
              <span className="text-[17px] font-extrabold text-[#f8f4eb] uppercase tracking-wider truncate">
                {teams.blue.name}
              </span>
              {renderSeriesDots('blue')}
            </div>
            {renderTeamBadge('blue', 'w-[40px] h-[40px]')}
            <span
              className="font-display text-[42px] font-bold leading-none tabular-nums pl-1"
              style={{ color: goldHex }}
            >
              {teams.blue.score ?? 0}
            </span>
          </div>
        </div>

        {/* Center Phase & Timer Module with Rotating Gold Wheel */}
        <div
          className="w-[216px] h-full flex flex-col items-center justify-center px-3 border-x relative overflow-hidden shrink-0"
          style={{
            borderColor: hexToRgba(goldHex, 0.25),
            backgroundColor: hexToRgba('#000000', 0.3)
          }}
        >
          {renderSpinningWheel({
            size: 130,
            opacity: 0.24,
            className: 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2'
          })}
          <span
            className="relative z-10 text-[11px] font-extrabold tracking-[0.16em] uppercase"
            style={{ color: activeSideColor }}
          >
            {activeTarget?.side === 'blue' && '◀ '}
            {isDraftComplete ? 'FINAL DRAFT' : activeTarget?.phase || `BO${match.bestOf}`}
            {activeTarget?.side === 'red' && ' ▶'}
          </span>

          {timer?.enabled && !isDraftComplete ? (
            <span
              className="relative z-10 font-display text-[36px] font-bold leading-none tabular-nums mt-0.5"
              style={{ color: remainingSec <= 8 ? '#fb7185' : '#f8f4eb' }}
            >
              :{String(remainingSec).padStart(2, '0')}
            </span>
          ) : (
            <span className="relative z-10 text-[11px] font-bold tracking-[0.22em] text-white/60 uppercase mt-0.5">
              BEST OF {match.bestOf || 3}
            </span>
          )}

          {timer?.enabled && !isDraftComplete && (
            <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/10 z-20">
              <div
                className="h-full transition-all duration-200"
                style={{
                  width: `${timerProgress}%`,
                  backgroundColor: activeSideColor
                }}
              />
            </div>
          )}
        </div>

        {/* Red Score + Red Team + Red Bans */}
        <div className="relative z-10 flex-1 flex items-center justify-between gap-3 min-w-0">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="font-display text-[42px] font-bold leading-none tabular-nums pr-1"
              style={{ color: goldHex }}
            >
              {teams.red.score ?? 0}
            </span>
            {renderTeamBadge('red', 'w-[40px] h-[40px]')}
            <div className="flex flex-col items-start min-w-0">
              <span className="text-[17px] font-extrabold text-[#f8f4eb] uppercase tracking-wider truncate">
                {teams.red.name}
              </span>
              {renderSeriesDots('red')}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {Array.from({ length: maxBans }, (_, i) =>
              renderBanSlot('red', i, { size: 40 })
            )}
          </div>
        </div>
      </div>
    </div>
  );

  // ============================================================================
  // TEMPLATE 3: PRO SPLIT WINGS
  // ============================================================================
  const renderTemplateSplitWings = () => (
    <>
      {renderTopBroadcastScoreboard()}

      <div className="absolute bottom-[24px] inset-x-[36px] flex items-end justify-between gap-[44px]">
        <div
          className="flex-1 p-2.5 rounded-2xl backdrop-blur-md"
          style={{
            backgroundColor: hexToRgba(theme.bgColor, bgAlpha * 0.78),
            border: `1px solid ${hexToRgba(goldHex, 0.35)}`
          }}
        >
          {renderPickWing('blue', { height: 232, rimLight: true, gap: 9 })}
        </div>

        {/* Center Floating Animated KG2 Emblem Crest between Wings */}
        <div className="w-[106px] h-[232px] shrink-0 flex flex-col items-center justify-center relative pointer-events-none">
          {renderSpinningWheel({
            size: 104,
            opacity: 0.32,
            className: 'absolute'
          })}
          {organizerLogoUrl && (
            <img
              src={organizerLogoUrl}
              alt="KG2"
              className={`relative z-10 h-[72px] w-auto object-contain ${
                isAnimated ? 'animate-logo-float' : ''
              }`}
            />
          )}
        </div>

        <div
          className="flex-1 p-2.5 rounded-2xl backdrop-blur-md"
          style={{
            backgroundColor: hexToRgba(theme.bgColor, bgAlpha * 0.78),
            border: `1px solid ${hexToRgba(goldHex, 0.35)}`
          }}
        >
          {renderPickWing('red', { height: 232, rimLight: true, gap: 9 })}
        </div>
      </div>
    </>
  );

  // ============================================================================
  // TEMPLATE 4: SIDE PILLARS VERTICAL
  // ============================================================================
  const renderVerticalPillarSlot = (side, idx) => {
    const isBlue = side === 'blue';
    const heroId = teams[side].picks[idx];
    const hero = heroId ? heroMap.get(heroId) : null;
    const playerName = teams[side].players[idx] || `Player ${idx + 1}`;
    const slotRole = teams[side].roles?.[idx] || DEFAULT_PLAYER_ROLES[idx] || 'exp';
    const roleMeta = getRoleMeta(slotRole);
    const isTarget =
      activeTarget &&
      activeTarget.side === side &&
      activeTarget.type === 'pick' &&
      activeTarget.index === idx;
    const sideColor = isBlue ? theme.blueColor : theme.redColor;
    const showPreviewHere = isTarget && previewHero;
    const displayHero = showPreviewHere ? previewHero : hero;

    return (
      <div
        key={`${side}-pillar-${idx}`}
        className="relative flex-1 rounded-xl overflow-hidden flex items-stretch transition-all duration-300"
        style={{
          backgroundColor: panelBg,
          border: isTarget
            ? `2px solid ${sideColor}`
            : `1px solid ${hexToRgba(goldHex, 0.35)}`,
          boxShadow: isTarget
            ? `0 0 24px ${hexToRgba(sideColor, 0.45)}`
            : '0 8px 24px rgba(0,0,0,0.45)'
        }}
      >
        {/* Subtle spinning wheel accent in outer corner */}
        {renderSpinningWheel({
          size: 110,
          opacity: isTarget ? 0.3 : 0.12,
          fast: isTarget,
          reverse: !isBlue,
          className: `absolute -bottom-8 ${isBlue ? '-left-8' : '-right-8'}`
        })}

        {!displayHero && (
          <div
            className={`absolute inset-y-0 ${
              isBlue ? 'right-5' : 'left-5'
            } flex items-center justify-center pointer-events-none`}
          >
            <RoleIcon
              role={slotRole}
              className={`w-[74px] h-[74px] transition-all duration-300 ${
                isTarget ? 'animate-slot-pulse scale-105' : ''
              }`}
              style={{
                color: isTarget ? sideColor : hexToRgba(sideColor, 0.42)
              }}
            />
          </div>
        )}

        {displayHero && (
          <div
            key={`${displayHero.id}-${idx}`}
            className={`absolute inset-y-0 ${
              isBlue ? 'right-0' : 'left-0'
            } w-[62%] overflow-hidden ${
              showPreviewHere ? 'opacity-55 animate-slot-pulse' : 'animate-hero-enter'
            }`}
          >
            <img
              src={displayHero.portrait}
              alt={displayHero.name}
              className={`w-full h-full object-cover object-top ${
                isAnimated && !showPreviewHere ? 'animate-hero-float' : 'scale-105'
              }`}
              style={isAnimated ? floatStyle(side, idx) : undefined}
            />
            <div
              className="absolute inset-0"
              style={{
                background: isBlue
                  ? `linear-gradient(to right, ${hexToRgba(theme.bgColor, 0.98)} 4%, ${hexToRgba(theme.bgColor, 0.35)} 55%, transparent 100%)`
                  : `linear-gradient(to left, ${hexToRgba(theme.bgColor, 0.98)} 4%, ${hexToRgba(theme.bgColor, 0.35)} 55%, transparent 100%)`
              }}
            />
          </div>
        )}

        <div
          className={`relative z-10 w-full px-4 py-3 flex flex-col justify-between ${
            isBlue ? 'items-start text-left' : 'items-end text-right'
          }`}
        >
          <div className="flex items-center gap-2">
            <span
              className="font-display text-[13px] font-bold tracking-widest px-2 py-0.5 rounded-[2px] inline-flex items-center gap-1.5"
              style={{
                backgroundColor: isTarget ? sideColor : hexToRgba(goldHex, 0.16),
                color: isTarget ? '#0b0804' : goldHex
              }}
            >
              <RoleIcon role={slotRole} className="w-3.5 h-3.5" />
              <span>
                {isTarget
                  ? showPreviewHere
                    ? 'PREVIEW'
                    : 'PICKING'
                  : roleMeta.short}
              </span>
            </span>
          </div>

          <div className="max-w-[78%]">
            {theme.showHeroNames && displayHero && (
              <div
                className="text-[11px] font-bold uppercase tracking-[0.16em] truncate"
                style={{ color: goldHex }}
              >
                {displayHero.name}
              </div>
            )}
            <div className="text-[18px] font-extrabold text-[#f8f4eb] tracking-wide truncate leading-tight">
              {playerName}
            </div>
          </div>
        </div>

        <div
          className={`absolute inset-y-0 ${isBlue ? 'left-0' : 'right-0'} w-[4px] ${
            displayHero && isAnimated ? 'animate-border-breath' : ''
          }`}
          style={{ backgroundColor: sideColor }}
        />
      </div>
    );
  };

  const renderTemplateSidePillars = () => (
    <>
      {renderTopBroadcastScoreboard()}
      <div className="absolute left-[32px] top-[146px] bottom-[32px] w-[292px] flex flex-col gap-[12px]">
        {Array.from({ length: 5 }, (_, i) => renderVerticalPillarSlot('blue', i))}
      </div>
      <div className="absolute right-[32px] top-[146px] bottom-[32px] w-[292px] flex flex-col gap-[12px]">
        {Array.from({ length: 5 }, (_, i) => renderVerticalPillarSlot('red', i))}
      </div>
    </>
  );

  // ============================================================================
  // TEMPLATE 5: ULTRA-CLEAN SLIM STRIP
  // ============================================================================
  const renderTemplateMinimalSlim = () => (
    <>
      {renderStandaloneTopHeader(true)}
      <div
        className="absolute bottom-[18px] inset-x-[36px] rounded-xl p-2.5 flex items-stretch gap-[12px] shadow-2xl backdrop-blur-md overflow-hidden"
        style={{
          backgroundColor: panelBg,
          border: `1.5px solid ${hexToRgba(goldHex, 0.52)}`
        }}
      >
        {renderGoldSweep(600)}

        {/* LEFT COMPACT WING */}
        <div className="relative z-10 flex-1 flex flex-col gap-2 min-w-0">
          <div className="h-[38px] px-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {renderTeamBadge('blue', 'w-[30px] h-[30px]', true)}
              <span className="text-[16px] font-extrabold text-[#f8f4eb] uppercase tracking-wider truncate">
                {teams.blue.name}
              </span>
              {renderSeriesDots('blue')}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {Array.from({ length: maxBans }, (_, i) =>
                renderBanSlot('blue', i, { size: 34, sharp: true })
              )}
            </div>
          </div>

          {renderPickWing('blue', {
            height: 156,
            sharp: true,
            compact: true,
            editorialFooter: true,
            gap: 8
          })}
        </div>

        {/* COMPACT CENTER SCORE & TIMER WITH ROTATING GOLD TURBINE */}
        <div
          className="w-[196px] shrink-0 rounded-lg flex flex-col items-center justify-between py-2.5 px-3 relative overflow-hidden"
          style={{
            backgroundColor: hexToRgba('#000000', 0.4),
            border: `1px solid ${hexToRgba(goldHex, 0.4)}`
          }}
        >
          {renderSpinningWheel({
            size: 185,
            opacity: 0.24,
            className: 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2'
          })}

          {mainLogoUrl ? (
            <img
              src={mainLogoUrl}
              alt="Logo"
              className={`relative z-10 max-h-[36px] max-w-[155px] object-contain ${
                isAnimated ? 'animate-logo-float' : ''
              }`}
            />
          ) : (
            <span
              className="relative z-10 text-[11px] font-extrabold tracking-[0.22em] uppercase"
              style={{ color: goldHex }}
            >
              BEST OF {match.bestOf || 3}
            </span>
          )}

          <div className="relative z-10 flex items-center justify-center gap-2.5">
            <span
              className="font-display text-[42px] font-bold leading-none tabular-nums"
              style={{ color: goldHex }}
            >
              {teams.blue.score ?? 0}
            </span>
            <span className="text-white/30 font-display text-[24px] font-bold">:</span>
            <span
              className="font-display text-[42px] font-bold leading-none tabular-nums"
              style={{ color: goldHex }}
            >
              {teams.red.score ?? 0}
            </span>
          </div>

          <div className="relative z-10 w-full flex flex-col items-center gap-0.5">
            <div
              className="w-full py-0.5 text-center text-[10px] font-extrabold tracking-[0.15em] uppercase rounded-[2px]"
              style={{ backgroundColor: activeSideColor, color: '#0b0804' }}
            >
              {activeTarget?.side === 'blue' && '◀ '}
              {isDraftComplete ? 'FINAL DRAFT' : activeTarget?.phase || 'READY'}
              {activeTarget?.side === 'red' && ' ▶'}
            </div>
            {timer?.enabled && !isDraftComplete && (
              <span
                className="font-display text-[32px] font-bold leading-none tabular-nums mt-0.5"
                style={{ color: remainingSec <= 8 ? '#fb7185' : '#f8f4eb' }}
              >
                {String(remainingSec).padStart(2, '0')}
              </span>
            )}
          </div>
        </div>

        {/* RIGHT COMPACT WING */}
        <div className="relative z-10 flex-1 flex flex-col gap-2 min-w-0">
          <div className="h-[38px] px-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 shrink-0">
              {Array.from({ length: maxBans }, (_, i) =>
                renderBanSlot('red', i, { size: 34, sharp: true })
              )}
            </div>
            <div className="flex items-center gap-2.5 min-w-0">
              {renderSeriesDots('red')}
              <span className="text-[16px] font-extrabold text-[#f8f4eb] uppercase tracking-wider truncate">
                {teams.red.name}
              </span>
              {renderTeamBadge('red', 'w-[30px] h-[30px]', true)}
            </div>
          </div>

          {renderPickWing('red', {
            height: 156,
            sharp: true,
            compact: true,
            editorialFooter: true,
            gap: 8
          })}
        </div>
      </div>
    </>
  );

  // Animated directional energy chevrons for active turn indicator
  const renderFlowChevrons = (direction) => {
    const char = direction === 'left' ? '◀' : '▶';
    return (
      <span className="inline-flex items-center gap-[1px] text-[9px]">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={isAnimated ? 'animate-chevron' : ''}
            style={{
              animationDelay: `${(direction === 'left' ? 2 - i : i) * 180}ms`
            }}
          >
            {char}
          </span>
        ))}
      </span>
    );
  };

  // ============================================================================
  // TEMPLATE 6: KG2 GRAND ARENA (Elevated Championship Crest + Bottom Ban Tray)
  // ============================================================================
  const renderTemplateKg2Arena = () => (
    <>
      {renderStandaloneTopHeader(true)}
      <div className="absolute bottom-[18px] inset-x-[28px] flex items-end gap-[12px]">
        {/* LEFT ARENA WING (BLUE) */}
        <div className="flex-1 flex flex-col gap-[6px] min-w-0">
          <div
            className="relative h-[46px] px-4 flex items-center justify-between overflow-hidden"
            style={{
              background: `linear-gradient(90deg, ${theme.blueColor} 0%, ${hexToRgba(theme.blueColor, 0.85)} 34%, ${panelBg} 34.5%, ${panelBg} 100%)`,
              border: `1.5px solid ${hexToRgba(goldHex, 0.72)}`,
              clipPath: 'polygon(14px 0%, 100% 0%, 100% 100%, 0% 100%, 0% 14px)'
            }}
          >
            {renderGoldSweep(200)}
            <div className="relative z-10 flex items-center gap-3 min-w-0">
              {renderTeamBadge('blue', 'w-[32px] h-[32px]', true, true)}
              <span className="text-[18px] font-extrabold text-[#0b0804] tracking-wider uppercase truncate">
                {teams.blue.name}
              </span>
            </div>
            <div className="relative z-10 flex items-center gap-3 shrink-0">
              {renderSeriesDots('blue')}
              <span
                className="text-[10px] font-extrabold tracking-[0.22em] uppercase"
                style={{ color: hexToRgba(goldHex, 0.78) }}
              >
                BLUE SIDE
              </span>
            </div>
          </div>

          {renderPickWing('blue', {
            height: 258,
            sharp: true,
            rimLight: true,
            editorialFooter: true,
            gap: 8
          })}

          <div
            className="relative h-[44px] px-3.5 flex items-center justify-between overflow-hidden rounded-[2px]"
            style={{
              backgroundColor: panelBg,
              border: `1px solid ${hexToRgba(goldHex, 0.45)}`
            }}
          >
            {renderSpinningWheel({
              size: 96,
              opacity: 0.2,
              className: 'absolute -left-6 -bottom-7'
            })}
            <span
              className="relative z-10 text-[10px] font-extrabold tracking-[0.24em] uppercase"
              style={{ color: hexToRgba(goldHex, 0.8) }}
            >
              BANNED HEROES
            </span>
            <div className="relative z-10 flex items-center gap-2">
              {Array.from({ length: maxBans }, (_, i) =>
                renderBanSlot('blue', i, { size: 34, sharp: true })
              )}
            </div>
          </div>
        </div>

        {/* ELEVATED CENTER GRAND ARENA TOWER */}
        <div
          className="w-[238px] h-[382px] shrink-0 flex flex-col items-center justify-between pt-5 pb-4 px-4 relative overflow-hidden shadow-2xl"
          style={{
            background: `radial-gradient(circle at 50% 18%, ${hexToRgba(goldHex, 0.28)} 0%, ${centerBg} 64%)`,
            border: `2px solid ${goldHex}`,
            clipPath:
              'polygon(22px 0%, calc(100% - 22px) 0%, 100% 22px, 100% 100%, 0% 100%, 0% 22px)'
          }}
        >
          {renderSpinningWheel({
            size: 270,
            opacity: 0.22,
            className: 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2'
          })}
          {renderGoldSweep(1000)}

          <div
            className="absolute inset-x-0 top-0 h-[5px]"
            style={{ backgroundColor: goldHex }}
          />

          <div className="relative z-10 w-full flex flex-col items-center justify-center min-h-[60px]">
            {mainLogoUrl ? (
              <img
                src={mainLogoUrl}
                alt="KG2 Clash"
                className={`max-h-[54px] max-w-[196px] object-contain ${
                  isAnimated ? 'animate-logo-float' : ''
                }`}
              />
            ) : (
              <span
                className="font-display text-[24px] font-bold tracking-widest uppercase"
                style={{ color: goldHex }}
              >
                GRAND ARENA
              </span>
            )}
          </div>

          <div
            className="relative z-10 w-full py-2.5 flex flex-col items-center border-y bg-black/35 backdrop-blur-sm"
            style={{ borderColor: hexToRgba(goldHex, 0.38) }}
          >
            <span
              className="text-[10px] font-extrabold tracking-[0.28em] uppercase"
              style={{ color: hexToRgba(goldHex, 0.85) }}
            >
              BEST OF {match.bestOf || 3}
            </span>
            <div className="flex items-center justify-center gap-4 mt-0.5">
              <span
                className="font-display text-[56px] font-bold leading-none tabular-nums"
                style={{ color: goldHex }}
              >
                {teams.blue.score ?? 0}
              </span>
              <span
                className="font-display text-[30px] font-bold leading-none"
                style={{ color: hexToRgba(goldHex, 0.5) }}
              >
                :
              </span>
              <span
                className="font-display text-[56px] font-bold leading-none tabular-nums"
                style={{ color: goldHex }}
              >
                {teams.red.score ?? 0}
              </span>
            </div>
          </div>

          <div className="relative z-10 w-full flex flex-col items-center gap-1.5">
            <div
              className="w-full py-1.5 px-2 text-center text-[11px] font-extrabold tracking-[0.16em] uppercase flex items-center justify-center gap-2 rounded-[2px]"
              style={{
                backgroundColor: activeSideColor,
                color: '#0b0804'
              }}
            >
              {activeTarget?.side === 'blue' && renderFlowChevrons('left')}
              <span>
                {isDraftComplete ? 'FINAL DRAFT' : activeTarget?.phase || 'READY'}
              </span>
              {activeTarget?.side === 'red' && renderFlowChevrons('right')}
            </div>

            {timer?.enabled && !isDraftComplete ? (
              <div
                className="font-display text-[54px] font-bold leading-none tabular-nums mt-0.5"
                style={{ color: remainingSec <= 8 ? '#fb7185' : '#f8f4eb' }}
              >
                {String(remainingSec).padStart(2, '0')}
              </div>
            ) : (
              <div className="h-[40px] flex items-center justify-center gap-2">
                {organizerLogoUrl && (
                  <img
                    src={organizerLogoUrl}
                    alt=""
                    className={`h-[28px] w-auto object-contain ${
                      isAnimated ? 'animate-logo-float' : ''
                    }`}
                  />
                )}
                <span
                  className="text-[11px] font-extrabold tracking-[0.24em] uppercase"
                  style={{ color: goldHex }}
                >
                  {isDraftComplete ? 'LOCKED IN' : 'READY'}
                </span>
              </div>
            )}
          </div>

          {timer?.enabled && !isDraftComplete && (
            <div className="absolute inset-x-0 bottom-0 h-[5px] bg-white/10 z-20">
              <div
                className="h-full transition-all duration-200"
                style={{
                  width: `${timerProgress}%`,
                  backgroundColor: activeSideColor
                }}
              />
            </div>
          )}
        </div>

        {/* RIGHT ARENA WING (RED) */}
        <div className="flex-1 flex flex-col gap-[6px] min-w-0">
          <div
            className="relative h-[46px] px-4 flex items-center justify-between overflow-hidden"
            style={{
              background: `linear-gradient(270deg, ${theme.redColor} 0%, ${hexToRgba(theme.redColor, 0.85)} 34%, ${panelBg} 34.5%, ${panelBg} 100%)`,
              border: `1.5px solid ${hexToRgba(goldHex, 0.72)}`,
              clipPath:
                'polygon(0% 0%, calc(100% - 14px) 0%, 100% 14px, 100% 100%, 0% 100%)'
            }}
          >
            {renderGoldSweep(1800)}
            <div className="relative z-10 flex items-center gap-3 shrink-0">
              <span
                className="text-[10px] font-extrabold tracking-[0.22em] uppercase"
                style={{ color: hexToRgba(goldHex, 0.78) }}
              >
                RED SIDE
              </span>
              {renderSeriesDots('red')}
            </div>
            <div className="relative z-10 flex items-center justify-end gap-3 min-w-0">
              <span className="text-[18px] font-extrabold text-[#0b0804] tracking-wider uppercase truncate">
                {teams.red.name}
              </span>
              {renderTeamBadge('red', 'w-[32px] h-[32px]', true, true)}
            </div>
          </div>

          {renderPickWing('red', {
            height: 258,
            sharp: true,
            rimLight: true,
            editorialFooter: true,
            gap: 8
          })}

          <div
            className="relative h-[44px] px-3.5 flex items-center justify-between overflow-hidden rounded-[2px]"
            style={{
              backgroundColor: panelBg,
              border: `1px solid ${hexToRgba(goldHex, 0.45)}`
            }}
          >
            {renderSpinningWheel({
              size: 96,
              opacity: 0.2,
              reverse: true,
              className: 'absolute -right-6 -bottom-7'
            })}
            <div className="relative z-10 flex items-center gap-2">
              {Array.from({ length: maxBans }, (_, i) =>
                renderBanSlot('red', i, { size: 34, sharp: true })
              )}
            </div>
            <span
              className="relative z-10 text-[10px] font-extrabold tracking-[0.24em] uppercase"
              style={{ color: hexToRgba(goldHex, 0.8) }}
            >
              BANNED HEROES
            </span>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <div
      ref={containerRef}
      className="obs-preview-frame relative w-full h-full overflow-hidden select-none flex items-center justify-center"
      style={{
        background: previewBackdrop
          ? 'radial-gradient(circle at 50% 35%, #241c10 0%, #0b0804 76%)'
          : 'transparent'
      }}
    >
      <div
        style={{
          width: 1920,
          height: 1080,
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
          flexShrink: 0
        }}
        className="relative"
      >
        {previewBackdrop &&
          displayedScene !== 'opening' &&
          displayedScene !== 'vs' &&
          displayedScene !== 'fullcam' &&
          displayedScene !== 'audience' &&
          displayedScene !== 'victory' &&
          displayedScene !== 'mvp' &&
          displayedScene !== 'tech-pause' &&
          displayedScene !== 'brb' &&
          displayedScene !== 'closing' &&
          displayedScene !== 'standings' &&
          displayedScene !== 'bracket' &&
          displayedScene !== 'next-match' &&
          displayedScene !== 'ff-soon' &&
          displayedScene !== 'schedule' && (
          <div className="absolute inset-x-0 top-[42%] flex flex-col items-center justify-center pointer-events-none opacity-20">
            <span
              className="text-xl font-bold tracking-[0.3em] uppercase"
              style={{ color: goldHex }}
            >
              {displayedScene === 'ingame' ||
              displayedScene === 'ingame-clean' ||
              displayedScene === 'ingame-caster'
                ? 'AREA GAMEPLAY MOBILE LEGENDS (100% TRANSPARAN DI OBS)'
                : displayedScene === 'hidden'
                  ? 'OVERLAY DISEMBUNYIKAN (LAYAR BERSIH)'
                  : 'AREA TRANSPARAN OBS (KAMERA CASTER / GAMEPLAY)'}
            </span>
          </div>
        )}

        {/* Persistent Scene Backsound Player — mounted OUTSIDE MotionShell so shared backsound NEVER drops on Stream Key switch! */}
        <SceneBacksoundPlayer
          state={state}
          displayedScene={displayedScene}
          previewBackdrop={previewBackdrop}
        />

        {/* Render Active Broadcast Scene with Smooth GPU Entrance */}
        <MotionShell key={displayedScene} scene={displayedScene} enabled={isAnimated} accent="#25c471" gold={goldHex}>
          {displayedScene === 'opening' && (
            <OpeningScene state={state} now={now} previewBackdrop={previewBackdrop} />
          )}
          {displayedScene === 'brand-splash' && <BrandSplashScene state={state} />}
          {displayedScene === 'vs' && <MatchIntroScene state={state} />}
          {displayedScene === 'fullcam' && (
            <FullCameraScene state={state} previewBackdrop={previewBackdrop} />
          )}
          {displayedScene === 'audience' && (
            <AudienceCameraScene state={state} previewBackdrop={previewBackdrop} />
          )}
          {displayedScene === 'victory' && (
            <MatchVictoryScene state={state} heroMap={heroMap} />
          )}
          {displayedScene === 'mvp' && (
            <MatchMvpScene state={state} heroMap={heroMap} />
          )}
          {displayedScene === 'tech-pause' && (
            <TechnicalPauseScene state={state} />
          )}
          {displayedScene === 'brb' && (
            <BreakBrbScene state={state} now={now} />
          )}
          {displayedScene === 'closing' && (
            <ClosingScene state={state} />
          )}
          {displayedScene === 'gf-countdown' && (
            <GrandFinalCountdownScene state={state} now={now} />
          )}
          {displayedScene === 'gf-faceoff' && (
            <GrandFinalFaceOffScene state={state} />
          )}
          {displayedScene === 'gf-roster-blue' && (
            <GrandFinalRosterScene state={state} side="blue" />
          )}
          {displayedScene === 'gf-roster-red' && (
            <GrandFinalRosterScene state={state} side="red" />
          )}
          {displayedScene === 'gf-champion' && (
            <GrandFinalChampionScene state={state} />
          )}
          {displayedScene === 'standings' && (
            <StandingsOverlayScene state={state} tournament={tournament} />
          )}
          {displayedScene === 'bracket' && (
            <BracketOverlayScene state={state} tournament={tournament} />
          )}
          {displayedScene === 'draw' && (
            <DrawCeremonyScene state={state} tournament={tournament} />
          )}
          {displayedScene === 'break-score' && (
            <BreakScoreScene state={state} previewBackdrop={previewBackdrop} />
          )}
          {displayedScene === 'lineup' && (
            <DraftLineupScene state={state} heroMap={heroMap} />
          )}
          {displayedScene === 'schedule' && (
            <MatchScheduleScene state={state} tournament={tournament} />
          )}
          {displayedScene === 'next-match' && (
            <NextMatchScene state={state} tournament={tournament} now={now} />
          )}
          {displayedScene === 'ff-soon' && (
            <FreeFireComingSoonScene state={state} />
          )}
          {displayedScene === 'post-match-stats' && (
            <PostMatchStatsScene state={state} heroMap={heroMap} />
          )}
          {displayedScene === 'head-to-head' && (
            <HeadToHeadScene state={state} />
          )}
          {displayedScene === 'winner-interview' && (
            <WinnerInterviewScene state={state} previewBackdrop={previewBackdrop} />
          )}
          {displayedScene === 'sponsor-full' && (
            <SponsorFullScene state={state} previewBackdrop={previewBackdrop} />
          )}
          {displayedScene === 'replay-frame' && (
            <ReplayFrameScene state={state} />
          )}
          {displayedScene === 'meta-stats' && (
            <MetaStatsScene state={state} heroMap={heroMap} />
          )}
          {displayedScene === 'giveaway-full' && (
            <GiveawayFullScene state={state} />
          )}
          {displayedScene === 'br-leaderboard' && (
            <BrLeaderboardScene state={state} tournament={tournament} />
          )}
          {displayedScene === 'br-booyah' && (
            <BrBooyahScene state={state} />
          )}
          {displayedScene === 'custom-key' && (
            <CustomKeyScene state={state} customKeys={customKeys} previewBackdrop={previewBackdrop} />
          )}
          {displayedScene === 'champion' && (
            <ChampionScene state={state} tournament={tournament} heroMap={heroMap} />
          )}
          {(displayedScene === 'ingame' ||
            displayedScene === 'ingame-clean' ||
            displayedScene === 'ingame-caster') && (
            <InGameHudScene
              state={state}
              heroMap={heroMap}
              previewBackdrop={previewBackdrop}
              gameplayAudioEnabled={gameplayAudioEnabled}
              gameplayVolume={gameplayVolume}
              forceHideCameras={displayedScene === 'ingame-clean'}
              cameraMode={
                displayedScene === 'ingame-clean'
                  ? 'none'
                  : displayedScene === 'ingame-caster'
                    ? 'caster'
                    : 'teams'
              }
            />
          )}
        </MotionShell>

        {displayedScene === 'draft' && (
          <>
            {/* Optional Live Camera Background behind Draft Pick Overlay (Blue / Red / Dual / Caster / Penonton) */}
            <BackgroundCameraLayer
              slot={state.broadcast?.draftBgCamSlot || 'none'}
              broadcast={state.broadcast}
              previewBackdrop={previewBackdrop}
            />

            {/* Top-Left & Top-Right Animated KG2 Logos */}
            {renderCornerBrandLogos()}

            {/* Optional Center Hero Lock-in Spotlight */}
            {spotlightHero && (
              <div
                key={`${spotlightHero.id}-${lastLocked.timestamp}`}
                className="absolute left-1/2 top-[42%] z-30 pointer-events-none animate-spotlight"
              >
                <div
                  className="w-[260px] h-[360px] rounded-xl overflow-hidden relative shadow-2xl"
                  style={{
                    backgroundColor: centerBg,
                    border: `2px solid ${goldHex}`,
                    boxShadow: `0 20px 60px ${hexToRgba(goldHex, 0.42)}`
                  }}
                >
                  <img
                    src={spotlightHero.portrait}
                    alt={spotlightHero.name}
                    className="w-full h-full object-cover object-top"
                  />
                  <div className="absolute inset-x-0 bottom-0 pt-16 pb-4 px-5 bg-gradient-to-t from-black/95 via-black/70 to-transparent text-center">
                    <div
                      className="text-[11px] font-bold tracking-[0.22em] uppercase mb-0.5"
                      style={{ color: spotlightSideColor }}
                    >
                      {spotlightPlayer || 'LOCKED IN'}
                    </div>
                    <div className="font-display text-[30px] font-bold text-[#f8f4eb] uppercase tracking-wider leading-none">
                      {spotlightHero.name}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Dramatic Phase Transition Broadcast Banner */}
            {isAnimated && phaseBanner && (
              <div
                key={phaseBanner.key}
                className="absolute left-1/2 top-[118px] z-40 pointer-events-none animate-phase-banner flex flex-col items-center"
              >
                <div
                  className="w-[520px] h-[2px] animate-phase-rail mb-2"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${goldHex}, transparent)`
                  }}
                />
                <div
                  className="relative px-10 py-2.5 flex items-center gap-4 shadow-2xl overflow-hidden"
                  style={{
                    backgroundColor: hexToRgba(theme.bgColor, 0.96),
                    border: `1.5px solid ${goldHex}`,
                    boxShadow: `0 12px 45px ${hexToRgba(goldHex, 0.35)}`
                  }}
                >
                  {renderSpinningWheel({
                    size: 86,
                    opacity: 0.28,
                    fast: true,
                    className: 'absolute -left-5'
                  })}
                  {renderSpinningWheel({
                    size: 86,
                    opacity: 0.28,
                    fast: true,
                    reverse: true,
                    className: 'absolute -right-5'
                  })}
                  <div className="relative z-10 text-center">
                    <div
                      className="font-display text-[32px] font-bold tracking-[0.22em] uppercase leading-none"
                      style={{ color: goldHex }}
                    >
                      {phaseBanner.title}
                    </div>
                    <div className="text-[11px] font-extrabold tracking-[0.26em] uppercase text-[#f8f4eb]/80 mt-1">
                      {phaseBanner.subtitle}
                    </div>
                  </div>
                </div>
                <div
                  className="w-[520px] h-[2px] animate-phase-rail mt-2"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${goldHex}, transparent)`
                  }}
                />
              </div>
            )}

            {/* Render Active Draft Template */}
            {template === 'kg2-arena'
              ? renderTemplateKg2Arena()
              : template === 'golden-throne'
                ? renderTemplateGoldenThrone()
                : template === 'split-wings'
                  ? renderTemplateSplitWings()
                  : template === 'side-pillars'
                    ? renderTemplateSidePillars()
                    : template === 'minimal-slim'
                      ? renderTemplateMinimalSlim()
                      : renderTemplateKg2Grid()}
          </>
        )}

        {/* Quick Triggers (Lower-Third, Ticker, QR Mini Card, MLBB Hype Banner) + Soundboard SFX Listener */}
        <QuickTriggersLayer state={state} enableSfx={enableSfx} />

        {/* Global 60fps Floating Popups Layer (Pinned YouTube Comment, Live Fan Vote, Sponsor Banner) */}
        <LivePopupsLayer state={state} />

        {/* Full-Screen MLBB Multi-Template Stinger Transition */}
        <StingerTransition
          triggerKey={activeStingerKey?.id || null}
          template={activeStingerKey?.template || 'dual-gate'}
          speed={activeStingerKey?.speed || 'normal'}
          badgeLabel={activeStingerKey?.badgeLabel || 'OFFICIAL LIVE BROADCAST'}
          goldHex={goldHex}
          secHex={theme.secondaryColor || getActiveThemePack(theme).secondaryColor}
          bgHex={theme.bgColor || getActiveThemePack(theme).bgColor}
          bgMid={getActiveThemePack(theme).bgMid}
          mainLogoUrl={mainLogoUrl}
        />
      </div>
    </div>
  );
}
