import React, { useEffect, useRef, useState } from 'react';
import { Mic, Video } from 'lucide-react';
import LiveCameraFeed from './LiveCameraFeed.jsx';
import { useDraft } from '../context/DraftContext.jsx';
import { getCameraSlotConfig } from '../constants/cameras.js';
import { resolveThemePalette, resolveBrandLogos } from '../constants/templates.js';

// Authentic MLBB Spectator HUD Icons (matching exact MLBB Spectator Top Bar silhouettes)
function LordIcon({ color = '#e2e8f0', className = 'w-[18px] h-[18px]' }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} fill={color}>
      <path d="M12 2L9.5 6.5L4 5L7.5 10.5L10.5 11.5V18.5L9 21H15L13.5 18.5V11.5L16.5 10.5L20 5L14.5 6.5L12 2Z" />
    </svg>
  );
}

function TurretIcon({ color = '#e2e8f0', className = 'w-[18px] h-[18px]' }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} fill={color}>
      <path d="M5 4H8.5V7H10.5V4H13.5V7H15.5V4H19V8.5L16.5 11V17.5L19 20.5V21.5H5V20.5L7.5 17.5V11L5 8.5V4Z" />
    </svg>
  );
}

function GoldIcon({ color = '#facc15', className = 'w-[18px] h-[18px]' }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} fill={color}>
      <path d="M13.2 2H10.8V4.2C8.3 4.6 6.7 6.1 6.7 8.2C6.7 10.7 8.7 11.9 11.5 12.6C13.7 13.1 14.5 13.8 14.5 15C14.5 16.2 13.4 17 11.8 17C10.1 17 9 16.1 8.7 14.7L6.2 15.3C6.7 17.5 8.3 19 10.8 19.4V22H13.2V19.4C15.8 19 17.4 17.3 17.4 15C17.4 12.3 15.4 11.1 12.4 10.4C10.3 9.9 9.5 9.3 9.5 8.2C9.5 7.1 10.4 6.4 11.9 6.4C13.3 6.4 14.3 7.2 14.6 8.4L17 7.8C16.5 5.8 15.2 4.5 13.2 4.2V2Z" />
    </svg>
  );
}

// Sharp M7-Style Diagonal Lightning Bolt Divider separating Header Zones
function M7BoltSlash({ color = '#d6bd7c', flip = false }) {
  const pts = flip ? '22,0 13,34 22,34 5,78' : '5,0 14,34 5,34 22,78';
  return (
    <svg
      width="27"
      height="78"
      viewBox="0 0 27 78"
      className="shrink-0 -mx-[12px] z-30 pointer-events-none"
      style={{ filter: `drop-shadow(0 0 6px ${color}88)` }}
    >
      <polyline
        points={pts}
        fill="none"
        stroke="#040806"
        strokeWidth="7.5"
        strokeLinejoin="miter"
      />
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth="3.2"
        strokeLinejoin="miter"
      />
    </svg>
  );
}

// Parse "12.4K" or "1576" -> numeric thousands (e.g. 12.4 or 1.576)
function parseGoldK(val) {
  const s = String(val || '0').trim().toUpperCase();
  const mK = s.match(/(\d+(?:\.\d+)?)\s*K/);
  if (mK) return parseFloat(mK[1]) || 0;
  const num = parseFloat(s.replace(/[^0-9.]/g, ''));
  if (Number.isNaN(num)) return 0;
  return num >= 100 ? num / 1000 : num;
}

export const HEADER_STYLES = [
  { id: 'm7-lightning', name: '1. KIL Pro Tactical', desc: 'Angled wings + perisai tengah + Gold Lead Bar + animasi live' },
  { id: 'mpl-slim', name: '2. MPL Ultra-Slim', desc: '1 baris tipis 58px + animasi gold & kill live' },
  { id: 'kg2-editorial', name: '3. KG2 Editorial Gold', desc: 'Blok nama tim solid tema + statistik MLBB lengkap' },
  { id: 'arena-crest', name: '4. Grand Arena Crest', desc: 'Sayap chamfered + roda aksen berputar + Gold Lead Bar' }
];

export default function InGameHudScene({
  state,
  previewBackdrop = false,
  forceHideCameras = false,
  cameraMode = null, // 'none' | 'teams' | 'caster'
  gameplayAudioEnabled = false,
  gameplayVolume = 0.65
}) {
  const { camStatus } = useDraft();
  const hasSharedGameplay = Boolean(previewBackdrop && camStatus?.gameplay);
  const { teams, match, theme, broadcast } = state;
  const pal = resolveThemePalette(theme);
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match);

  const bgHex = pal.bg;
  const bgMid = pal.bgMid;
  const primaryHex = pal.primary;
  const accentHex = pal.accent;
  const blueHex = '#38bdf8';
  const redHex = '#fb7185';
  const goldCoinHex = '#facc15';

  const isAnimated = theme.animateOverlay !== false;
  const ingame = broadcast?.ingame || {};
  const mode = ingame.mode || 'custom';
  const headerStyle = ingame.headerStyle || 'm7-lightning';
  const resolvedCamMode =
    cameraMode || (forceHideCameras ? 'none' : ingame.showCameras === false ? 'none' : 'teams');
  const casterCamSlot = ingame.casterCamSlot || 'casterFull'; // 'casterFull' | 'dual' | 'caster1' | 'caster2'
  const accentWheelUrl = match.accentGraphic || '/brand/kg2-accent-wheel.png';

  const winsNeeded = Math.ceil((Number(match.bestOf) || 1) / 2);

  // ================= LIVE REACTIVE STAT CHANGE DETECTOR (Gold, Kill, Turret, Lord!) =================
  const prevStatsRef = useRef(null);
  const [fx, setFx] = useState({
    blueGold: null,
    redGold: null,
    blueKills: null,
    redKills: null,
    blueTurrets: null,
    redTurrets: null,
    blueLords: null,
    redLords: null,
    alert: null // { side: 'blue'|'red', text: 'TURRET DESTROYED!' | 'LORD SECURED!', key }
  });

  useEffect(() => {
    const cur = {
      blueGold: parseGoldK(ingame.blueGold),
      redGold: parseGoldK(ingame.redGold),
      blueKills: Number(ingame.blueKills) || 0,
      redKills: Number(ingame.redKills) || 0,
      blueTurrets: Number(ingame.blueTurrets) || 0,
      redTurrets: Number(ingame.redTurrets) || 0,
      blueLords: Number(ingame.blueLords) || 0,
      redLords: Number(ingame.redLords) || 0
    };

    const prev = prevStatsRef.current;
    prevStatsRef.current = cur;
    if (!prev) return;

    const nowKey = Date.now();
    const nextPatch = {};
    let changed = false;

    const checkGold = (key) => {
      const diff = Number((cur[key] - prev[key]).toFixed(1));
      if (diff > 0.05) {
        nextPatch[key] = { key: nowKey + Math.random(), label: `+${diff.toFixed(1)}K` };
        changed = true;
      }
    };
    const checkInt = (key, alertLabel = null, side = 'blue') => {
      const diff = cur[key] - prev[key];
      if (diff > 0) {
        nextPatch[key] = { key: nowKey + Math.random(), label: `+${diff}` };
        if (alertLabel) {
          nextPatch.alert = { key: nowKey + Math.random(), side, text: alertLabel };
        }
        changed = true;
      }
    };

    checkGold('blueGold');
    checkGold('redGold');
    checkInt('blueKills');
    checkInt('redKills');
    checkInt('blueTurrets', 'TURRET DESTROYED', 'blue');
    checkInt('redTurrets', 'TURRET DESTROYED', 'red');
    checkInt('blueLords', 'LORD SECURED', 'blue');
    checkInt('redLords', 'LORD SECURED', 'red');

    if (changed) {
      setFx((old) => ({ ...old, ...nextPatch }));
    }
  }, [
    ingame.blueGold,
    ingame.redGold,
    ingame.blueKills,
    ingame.redKills,
    ingame.blueTurrets,
    ingame.redTurrets,
    ingame.blueLords,
    ingame.redLords
  ]);

  // Live Gold Difference Calculation for the Gold Advantage Bar
  const blueGoldNum = parseGoldK(ingame.blueGold);
  const redGoldNum = parseGoldK(ingame.redGold);
  const goldDiff = Number((blueGoldNum - redGoldNum).toFixed(1));
  const absGoldDiff = Math.abs(goldDiff);
  const goldLeadSide = goldDiff > 0.1 ? 'blue' : goldDiff < -0.1 ? 'red' : 'even';
  const leadBarPct = Math.min(50, Math.round((absGoldDiff / 8) * 50));

  // Reactive Inline MLBB Stat Module: Solid Armored Plate + Micro Label + [Icon] [Value] + Floating Popup!
  const renderReactiveStat = ({
    label,
    icon,
    value,
    fxObj,
    color = '#f8f4eb',
    deltaColor = goldCoinHex,
    borderAccent = 'rgba(255,255,255,0.12)',
    animClass = 'animate-stat-gold'
  }) => (
    <div
      className="relative flex flex-col items-center justify-center shrink-0 px-3 py-1.5 min-w-[68px] shadow-inner"
      style={{
        backgroundColor: '#050907',
        border: `1px solid ${borderAccent}`,
        borderTop: `2px solid ${deltaColor}`
      }}
    >
      {label && (
        <span className="font-mono text-[8px] font-extrabold uppercase tracking-[0.2em] text-white/45 leading-none mb-1">
          {label}
        </span>
      )}
      <div
        key={fxObj?.key || 'idle'}
        className={`inline-flex items-center gap-1.5 ${fxObj ? animClass : ''}`}
      >
        {icon}
        <span
          className="font-display text-[22px] font-black leading-none tabular-nums tracking-[0.02em]"
          style={{ color }}
        >
          {value}
        </span>
      </div>

      {/* Floating "+0.2K" or "+1" Particle Popup when stat increases! */}
      {fxObj && (
        <span
          key={`pop-${fxObj.key}`}
          className="pointer-events-none absolute left-1/2 top-full mt-1.5 z-50 px-2 py-0.5 font-mono text-[11px] font-black whitespace-nowrap animate-hud-delta shadow-2xl"
          style={{
            backgroundColor: '#050907',
            color: deltaColor,
            border: `1.5px solid ${deltaColor}`,
            textShadow: `0 0 10px ${deltaColor}`
          }}
        >
          {fxObj.label}
        </span>
      )}
    </div>
  );

  // Series Win Bars (BO3 / BO5)
  const renderSeriesDots = (side) => {
    if ((Number(match.bestOf) || 1) <= 1) return null;
    const score = Number(teams[side].score) || 0;
    const isBlue = side === 'blue';
    const barColor = isBlue ? blueHex : redHex;
    return (
      <div
        className={`flex items-center gap-[5px] ${
          isBlue ? 'flex-row-reverse' : 'flex-row'
        }`}
      >
        {Array.from({ length: winsNeeded }, (_, i) => {
          const won = i < score;
          return (
            <span
              key={i}
              className="w-[14px] h-[6px] block transition-all duration-300"
              style={{
                transform: isBlue ? 'skewX(20deg)' : 'skewX(-20deg)',
                backgroundColor: won ? barColor : 'rgba(255,255,255,0.16)',
                boxShadow: won ? `0 0 10px ${barColor}` : 'none'
              }}
            />
          );
        })}
      </div>
    );
  };

  // Live Gold Advantage Micro-Bar (100% Solid Opaque) + Objective Alert Ribbon
  const renderGoldAdvantageBar = () => (
    <div className="relative w-[580px] flex flex-col items-center">
      <div
        className="w-full h-[26px] px-4 border-x-2 border-b-2 flex items-center justify-between gap-3 shadow-2xl"
        style={{
          backgroundColor: bgHex,
          borderColor: accentHex
        }}
      >
        {/* Left Blue Gold Lead Gauge */}
        <div className="flex-1 h-[6px] bg-[#131d19] relative overflow-hidden">
          {goldLeadSide === 'blue' && (
            <div
              className="absolute inset-y-0 right-0 transition-all duration-500"
              style={{
                width: `${Math.max(14, leadBarPct * 2)}%`,
                background: `linear-gradient(270deg, ${blueHex}, ${primaryHex})`,
                boxShadow: `0 0 10px ${blueHex}`
              }}
            />
          )}
        </div>

        {/* Center Gold Diff Label */}
        <div className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-black uppercase tracking-[0.2em] shrink-0">
          <GoldIcon color={goldCoinHex} className="w-[13px] h-[13px]" />
          <span
            style={{
              color:
                goldLeadSide === 'blue'
                  ? blueHex
                  : goldLeadSide === 'red'
                    ? redHex
                    : '#f8f4eb'
            }}
          >
            {goldLeadSide === 'even'
              ? 'GOLD EVEN'
              : `${goldLeadSide === 'blue' ? 'BLUE' : 'RED'} LEAD +${absGoldDiff.toFixed(1)}K`}
          </span>
        </div>

        {/* Right Red Gold Lead Gauge */}
        <div className="flex-1 h-[6px] bg-[#131d19] relative overflow-hidden">
          {goldLeadSide === 'red' && (
            <div
              className="absolute inset-y-0 left-0 transition-all duration-500"
              style={{
                width: `${Math.max(14, leadBarPct * 2)}%`,
                background: `linear-gradient(90deg, ${redHex}, ${accentHex})`,
                boxShadow: `0 0 10px ${redHex}`
              }}
            />
          )}
        </div>
      </div>

      {/* Live Objective Callout Toast (TURRET DESTROYED / LORD SECURED) */}
      {fx.alert && (
        <div
          key={fx.alert.key}
          className="mt-2 px-6 py-1.5 font-mono text-[12px] font-black uppercase tracking-[0.26em] shadow-2xl animate-hud-alert flex items-center gap-2.5"
          style={{
            backgroundColor: '#050907',
            border: `2px solid ${fx.alert.side === 'blue' ? blueHex : redHex}`,
            color: fx.alert.side === 'blue' ? blueHex : redHex,
            boxShadow: `0 0 26px ${fx.alert.side === 'blue' ? blueHex : redHex}66`
          }}
        >
          <span>{fx.alert.side === 'blue' ? teams.blue.name : teams.red.name}</span>
          <span className="text-white/40">·</span>
          <span className="text-white">{fx.alert.text}!</span>
        </div>
      )}
    </div>
  );

  // Top-Right Stage Wing (x: 1580..1920, Exact M7 3-Tier Right Wing: Match/BO + Casters + Season Tag)
  const renderRightStageWing = () => (
    <div className="absolute top-0 right-0 w-[340px] flex flex-col items-end z-20">
      <div
        className="w-full h-[78px] pl-7 pr-5 flex items-center justify-end gap-3.5 shadow-2xl relative overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${bgHex} 0%, ${bgMid} 100%)`,
          borderBottom: `2.5px solid ${accentHex}`,
          clipPath: 'polygon(18px 0%, 100% 0%, 100% 100%, 0% 100%)'
        }}
      >
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[3px]"
          style={{ background: `linear-gradient(90deg, ${primaryHex}, ${accentHex})` }}
        />
        {tournamentLogo && (
          <img
            src={tournamentLogo}
            alt="KIL S1"
            className="h-[40px] max-w-[112px] object-contain shrink-0"
          />
        )}
        <div className="h-[42px] w-[1.5px] bg-white/20 shrink-0" />
        <div className="flex flex-col items-end leading-none min-w-0">
          <span
            className="font-display text-[24px] font-black tracking-[0.06em] uppercase leading-none truncate max-w-full"
            style={{ color: accentHex }}
          >
            {(match.matchLabel || 'GRAND FINALS').split(/[•·]/)[0].trim()}
          </span>
          <span className="font-mono text-[9.5px] font-bold tracking-[0.16em] uppercase text-white/70 mt-0.5 truncate max-w-full">
            {(match.matchLabel || '').includes('·') || (match.matchLabel || '').includes('•')
              ? match.matchLabel.split(/[•·]/).slice(1).join(' · ').trim()
              : 'KG2 CLASH LEAGUE'}
          </span>
          <span className="font-display text-[17px] font-black tracking-[0.12em] uppercase text-white mt-0.5">
            BEST OF {match.bestOf || 3}
          </span>
        </div>
      </div>

      {/* Tier 2: Slanted Caster Bar (Like "🎤 RANGER EMAS | AWL | PAK PULUNG") */}
      <div
        className="mt-[2px] pl-7 pr-5 py-1 flex items-center gap-2 text-[11px] font-mono font-extrabold tracking-[0.16em] uppercase shadow-xl"
        style={{
          backgroundColor: bgHex,
          borderBottom: `1.5px solid ${primaryHex}`,
          clipPath: 'polygon(12px 0%, 100% 0%, 100% 100%, 0% 100%)',
          color: '#f8f4eb'
        }}
      >
        <Mic className="w-3 h-3 shrink-0" style={{ color: accentHex }} />
        <span className="truncate max-w-[270px]">
          {ingame.casters && String(ingame.casters).trim()
            ? ingame.casters
            : 'ESPORT SMK KARYA GUNA 2 BEKASI'}
        </span>
      </div>

      {/* Tier 3: Micro Season Tag (Like "MAP: BROKEN WALLS | PATCH") */}
      <div
        className="mt-[2px] pl-5 pr-5 py-0.5 flex items-center gap-2 text-[9.5px] font-mono font-bold tracking-[0.2em] uppercase"
        style={{
          backgroundColor: '#040806',
          borderBottom: `1px solid ${accentHex}55`,
          clipPath: 'polygon(8px 0%, 100% 0%, 100% 100%, 0% 100%)',
          color: accentHex
        }}
      >
        <span>KIL SEASON 1</span>
        <span className="text-white/30">|</span>
        <span className="text-white/70">MLBB LIVE</span>
      </div>
    </div>
  );

  // Picture-in-Picture Live Caster Camera Frame for "Header + Caster" Key (K11B)
  const renderCasterPipFrame = (slotKey, position = 'right', labelOverride = null) => {
    const isLeft = position === 'left';
    const camConfig = getCameraSlotConfig(broadcast, slotKey);
    const frameAccent = isLeft ? primaryHex : accentHex;
    const defaultLabel =
      slotKey === 'caster1'
        ? broadcast?.caster1 || 'CASTER 1'
        : slotKey === 'caster2'
          ? broadcast?.caster2 || 'CASTER 2'
          : ingame.casters && String(ingame.casters).trim()
            ? ingame.casters
            : 'LIVE CASTER DESK';
    const titleLabel = labelOverride || defaultLabel;

    return (
      <div
        className={`absolute bottom-0 ${
          isLeft ? 'left-0' : 'right-0'
        } ${
          slotKey === 'casterFull' ? 'w-[438px] h-[282px]' : 'w-[404px] h-[270px]'
        } flex flex-col shadow-2xl z-20 overflow-hidden animate-cam-switch`}
        style={{
          borderTop: `2px solid ${frameAccent}`,
          borderRight: isLeft ? `2px solid ${frameAccent}` : 'none',
          borderLeft: !isLeft ? `2px solid ${frameAccent}` : 'none'
        }}
      >
        <div
          className="flex-1 relative flex flex-col items-center justify-center overflow-hidden"
          style={{
            backgroundColor: previewBackdrop ? `${bgHex}99` : 'transparent'
          }}
        >
          <LiveCameraFeed
            slot={slotKey}
            mode={camConfig.mode}
            externalUrl={camConfig.url}
            audioEnabled={camConfig.audioEnabled}
            volume={camConfig.volume}
            forceMuted={previewBackdrop}
          />

          <div
            className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 z-20 pointer-events-none"
            style={{ borderColor: frameAccent }}
          />
          <div
            className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 z-20 pointer-events-none"
            style={{ borderColor: frameAccent }}
          />

          {previewBackdrop && (
            <div className="flex flex-col items-center gap-1 opacity-60 pointer-events-none">
              <Mic className="w-7 h-7" style={{ color: frameAccent }} />
              <span
                className="font-mono text-[11px] font-bold tracking-[0.2em] uppercase"
                style={{ color: frameAccent }}
              >
                KAMERA {slotKey === 'casterFull' ? 'CASTER FULL' : slotKey.toUpperCase()}
              </span>
            </div>
          )}
        </div>

        <div
          className="h-[42px] px-4 flex items-center justify-between overflow-hidden shrink-0"
          style={{
            background: `linear-gradient(90deg, ${bgHex} 0%, ${bgMid} 100%)`,
            borderTop: `2px solid ${frameAccent}`
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Mic className="w-4 h-4 shrink-0" style={{ color: frameAccent }} />
            <span className="font-display text-[22px] font-black uppercase tracking-[0.06em] text-white truncate leading-none">
              {titleLabel}
            </span>
          </div>
          <span
            className="font-mono text-[10px] font-black uppercase tracking-[0.18em] px-2 py-0.5 shrink-0"
            style={{ backgroundColor: frameAccent, color: bgHex }}
          >
            CASTER
          </span>
        </div>
      </div>
    );
  };

  // Bottom-Left & Bottom-Right Live Player Camera Frames
  const renderCameraFrame = (side) => {
    const isBlue = side === 'blue';
    const team = teams[side];
    const sideAccent = isBlue ? primaryHex : accentHex;
    const camConfig = getCameraSlotConfig(broadcast, side);

    return (
      <div
        className={`absolute bottom-0 ${
          isBlue ? 'left-0' : 'right-0'
        } w-[404px] h-[270px] flex flex-col shadow-2xl z-20 overflow-hidden`}
        style={{
          borderTop: `2px solid ${sideAccent}`,
          borderRight: isBlue ? `2px solid ${sideAccent}` : 'none',
          borderLeft: !isBlue ? `2px solid ${sideAccent}` : 'none'
        }}
      >
        <div
          className="flex-1 relative flex flex-col items-center justify-center overflow-hidden"
          style={{
            backgroundColor: previewBackdrop ? `${bgHex}88` : 'transparent'
          }}
        >
          <LiveCameraFeed
            slot={side}
            mode={camConfig.mode}
            externalUrl={camConfig.url}
            audioEnabled={camConfig.audioEnabled}
            volume={camConfig.volume}
            forceMuted={previewBackdrop}
          />

          <div
            className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 z-20 pointer-events-none"
            style={{ borderColor: sideAccent }}
          />
          <div
            className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 z-20 pointer-events-none"
            style={{ borderColor: sideAccent }}
          />

          {previewBackdrop && (
            <div className="flex flex-col items-center gap-1 opacity-55 pointer-events-none">
              <Video className="w-7 h-7" style={{ color: sideAccent }} />
              <span
                className="font-mono text-[11px] font-bold tracking-[0.2em] uppercase"
                style={{ color: sideAccent }}
              >
                KAMERA {isBlue ? 'BLUE' : 'RED'} ({team.shortName || team.name})
              </span>
            </div>
          )}
        </div>

        <div
          className={`h-[42px] px-4 flex items-center justify-between overflow-hidden shrink-0 ${
            isBlue ? 'flex-row' : 'flex-row-reverse'
          }`}
          style={{
            background: `linear-gradient(90deg, ${bgHex} 0%, ${bgMid} 100%)`,
            borderTop: `2px solid ${sideAccent}`
          }}
        >
          <span className="font-display text-[24px] font-black uppercase tracking-[0.06em] text-white truncate leading-none">
            {team.name}
          </span>
          <span
            className="font-mono text-[11px] font-black uppercase tracking-[0.18em] px-2 py-0.5 shrink-0"
            style={{ backgroundColor: sideAccent, color: bgHex }}
          >
            {isBlue ? 'BLUE' : 'RED'}
          </span>
        </div>
      </div>
    );
  };

  /* ============================================================================
     STYLE 1 (DEFAULT): EXACT M7 GRAND FINALS 2-TIER CHAMPIONSHIP HEADER
     - 100% Solid Opaque, Theme-Synced (KIL S1 Emerald + Champagne Gold)
     - Outer Logo Wings + Glowing Lightning Bolt Dividers (⚡)
     - Top Tier: Centered [Lord] [Turret] [$ Gold] with Icon-over-Number + Live Reactive Popups!
     - Bottom Tier: Solid Metallic Team Nameplate Ribbon (Blue & Red)
     - Center Core: Giant Kills + Slanted Series Bars (///) + Clock + Protruding Diamond KG2 Shield!
     - Floating Gold Lead Indicator (+1.4K $) directly under the leading team's wing!
     ============================================================================ */
  const renderM7StatCell = ({ icon, value, fxObj, color = '#ffffff', deltaColor = goldCoinHex }) => (
    <div className="relative flex flex-col items-center justify-center min-w-[66px]">
      <div
        key={fxObj?.key || 'm7-idle'}
        className={`flex flex-col items-center justify-center ${fxObj ? 'animate-stat-gold' : ''}`}
      >
        {icon}
        <span
          className="font-display text-[22px] font-black leading-none tabular-nums mt-[2px]"
          style={{ color }}
        >
          {value}
        </span>
      </div>
      {fxObj && (
        <span
          key={`m7-pop-${fxObj.key}`}
          className="pointer-events-none absolute left-1/2 top-full mt-2 z-50 px-1.5 py-0.5 font-mono text-[10.5px] font-black whitespace-nowrap animate-hud-delta shadow-2xl"
          style={{
            backgroundColor: '#040806',
            color: deltaColor,
            border: `1.5px solid ${deltaColor}`,
            textShadow: `0 0 8px ${deltaColor}`
          }}
        >
          {fxObj.label}
        </span>
      )}
    </div>
  );

  const renderM7TeamCrest = (side) => {
    const team = teams[side];
    const isBlue = side === 'blue';
    const sideAccent = isBlue ? blueHex : redHex;
    return (
      <div
        className={`relative h-[78px] w-[108px] shrink-0 flex items-center justify-center shadow-2xl ${
          isBlue ? 'pl-3 pr-4' : 'pl-4 pr-3'
        }`}
        style={{
          background: `linear-gradient(180deg, ${bgMid} 0%, ${bgHex} 100%)`,
          borderBottom: `3px solid ${sideAccent}`,
          clipPath: isBlue
            ? 'polygon(0% 0%, 100% 0%, 100% 100%, 20px 100%)'
            : 'polygon(0% 0%, 100% 0%, calc(100% - 20px) 100%, 0% 100%)'
        }}
      >
        {/* Side Flag / Color Bar (like ID/PH flag accent on outer edge of M7 header) */}
        <span
          className={`absolute top-1/2 -translate-y-1/2 w-[5px] h-[34px] ${
            isBlue ? 'left-3' : 'right-3'
          }`}
          style={{ backgroundColor: sideAccent, boxShadow: `0 0 10px ${sideAccent}` }}
        />
        {team.logo ? (
          <img
            src={team.logo}
            alt={team.name}
            className="w-[46px] h-[46px] object-contain drop-shadow-[0_3px_10px_rgba(0,0,0,0.85)]"
          />
        ) : (
          <span
            className="font-display text-[22px] font-black uppercase tracking-wider"
            style={{ color: accentHex }}
          >
            {(team.shortName || team.name).slice(0, 4)}
          </span>
        )}
      </div>
    );
  };

  const renderProTacticalHeader = () => (
    <div className="absolute top-0 left-[340px] w-[1240px] flex flex-col items-center z-20">
      <div className="relative w-full h-[78px] flex items-start justify-center">
        {/* 1. BLUE LOGO WING */}
        {renderM7TeamCrest('blue')}

        <M7BoltSlash color={accentHex} />

        {/* 2. BLUE 2-TIER WING: Top = [Lord | Turret | Gold], Bottom = Solid Metallic Nameplate */}
        <div
          className="relative h-[78px] flex-1 flex flex-col justify-between shadow-2xl min-w-0"
          style={{ backgroundColor: bgHex }}
        >
          {/* Subtle Sheen & Top Rail */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div
              className="absolute inset-x-0 top-0 h-[2.5px]"
              style={{ background: `linear-gradient(90deg, ${blueHex}, ${primaryHex}, ${accentHex})` }}
            />
            {isAnimated && (
              <div
                className="absolute inset-y-0 left-0 w-[140px] animate-hud-sheen"
                style={{
                  background: `linear-gradient(90deg, transparent, ${accentHex}35, transparent)`
                }}
              />
            )}
          </div>

          {/* Top Stats Row */}
          <div className="relative z-10 flex-1 px-6 flex items-center justify-around">
            {renderM7StatCell({
              icon: <LordIcon color={accentHex} className="w-[15px] h-[15px]" />,
              value: ingame.blueLords ?? 0,
              fxObj: fx.blueLords,
              deltaColor: blueHex
            })}
            {renderM7StatCell({
              icon: <TurretIcon color={accentHex} className="w-[15px] h-[15px]" />,
              value: ingame.blueTurrets ?? 0,
              fxObj: fx.blueTurrets,
              deltaColor: blueHex
            })}
            {renderM7StatCell({
              icon: <GoldIcon color={goldCoinHex} className="w-[15px] h-[15px]" />,
              value: ingame.blueGold || '0.0K',
              fxObj: fx.blueGold,
              color: '#fef3c7',
              deltaColor: goldCoinHex
            })}
          </div>

          {/* Bottom Solid Metallic Team Nameplate (Exact M7 Gold Ribbon!) */}
          <div
            className="relative z-10 h-[28px] px-5 flex items-center justify-end text-right overflow-hidden"
            style={{
              background: `linear-gradient(90deg, ${primaryHex} 0%, ${accentHex} 55%, #f2e2b6 100%)`,
              color: '#060c09'
            }}
          >
            <span className="font-display text-[20px] font-black uppercase tracking-[0.08em] leading-none truncate">
              {teams.blue.name}
            </span>
          </div>
        </div>

        <M7BoltSlash color={accentHex} />

        {/* 3. CENTER KILLS + CLOCK + PROTRUDING DIAMOND KG2 CHAMPIONSHIP SHIELD (286px) */}
        <div className="relative h-[78px] w-[286px] shrink-0 flex items-stretch justify-between shadow-2xl">
          {/* Solid Dark Core Backdrop */}
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(180deg, #040806 0%, ${bgMid} 100%)`,
              borderTop: `2.5px solid ${accentHex}`,
              borderBottom: `2.5px solid ${accentHex}`
            }}
          />

          {/* Blue Kill + Slanted Series Win Bars */}
          <div className="relative z-10 w-[96px] flex flex-col items-center justify-center pl-2">
            <span
              key={fx.blueKills?.key || 'm7bk'}
              className={`font-display text-[44px] font-black leading-none tabular-nums text-white ${
                fx.blueKills ? 'animate-stat-kill' : ''
              }`}
              style={{ textShadow: `0 0 18px ${blueHex}88` }}
            >
              {ingame.blueKills ?? 0}
            </span>
            <div className="mt-1">{renderSeriesDots('blue')}</div>
            {fx.blueKills && (
              <span
                key={`m7bk-pop-${fx.blueKills.key}`}
                className="pointer-events-none absolute left-1/2 top-full mt-2 z-50 px-2 py-0.5 font-mono text-[10px] font-black whitespace-nowrap animate-hud-delta"
                style={{ backgroundColor: '#040806', color: blueHex, border: `1.5px solid ${blueHex}` }}
              >
                {fx.blueKills.label} KILL
              </span>
            )}
          </div>

          {/* Center Clock + Protruding Diamond Championship Shield */}
          <div className="relative z-30 w-[94px] flex flex-col items-center pt-1.5">
            <span className="font-display text-[21px] font-black text-white tracking-[0.12em] tabular-nums leading-none">
              {ingame.gameTime || '00:00'}
            </span>
            <div
              className="mt-1.5 w-[78px] h-[68px] flex flex-col items-center justify-center relative shadow-2xl"
              style={{
                background: `radial-gradient(circle at 50% 35%, ${bgMid} 0%, #040806 88%)`,
                border: `2.5px solid ${accentHex}`,
                clipPath: 'polygon(50% 0%, 100% 22%, 86% 78%, 50% 100%, 14% 78%, 0% 22%)',
                filter: `drop-shadow(0 8px 18px rgba(0,0,0,0.9))`
              }}
            >
              {esportsLogo && (
                <img
                  src={esportsLogo}
                  alt="KG2"
                  className="h-[34px] w-auto object-contain"
                />
              )}
              <span
                className="font-mono text-[8.5px] font-black uppercase tracking-[0.2em] leading-none mt-0.5"
                style={{ color: accentHex }}
              >
                KIL S1
              </span>
            </div>
          </div>

          {/* Red Kill + Slanted Series Win Bars */}
          <div className="relative z-10 w-[96px] flex flex-col items-center justify-center pr-2">
            <span
              key={fx.redKills?.key || 'm7rk'}
              className={`font-display text-[44px] font-black leading-none tabular-nums text-white ${
                fx.redKills ? 'animate-stat-kill' : ''
              }`}
              style={{ textShadow: `0 0 18px ${redHex}88` }}
            >
              {ingame.redKills ?? 0}
            </span>
            <div className="mt-1">{renderSeriesDots('red')}</div>
            {fx.redKills && (
              <span
                key={`m7rk-pop-${fx.redKills.key}`}
                className="pointer-events-none absolute left-1/2 top-full mt-2 z-50 px-2 py-0.5 font-mono text-[10px] font-black whitespace-nowrap animate-hud-delta"
                style={{ backgroundColor: '#040806', color: redHex, border: `1.5px solid ${redHex}` }}
              >
                {fx.redKills.label} KILL
              </span>
            )}
          </div>
        </div>

        <M7BoltSlash color={accentHex} flip />

        {/* 4. RED 2-TIER WING: Top = [Gold | Turret | Lord], Bottom = Solid Metallic Nameplate */}
        <div
          className="relative h-[78px] flex-1 flex flex-col justify-between shadow-2xl min-w-0"
          style={{ backgroundColor: bgHex }}
        >
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div
              className="absolute inset-x-0 top-0 h-[2.5px]"
              style={{ background: `linear-gradient(270deg, ${redHex}, ${accentHex}, ${primaryHex})` }}
            />
            {isAnimated && (
              <div
                className="absolute inset-y-0 left-0 w-[140px] animate-hud-sheen"
                style={{
                  animationDelay: '1.2s',
                  background: `linear-gradient(90deg, transparent, ${accentHex}35, transparent)`
                }}
              />
            )}
          </div>

          {/* Top Stats Row */}
          <div className="relative z-10 flex-1 px-6 flex items-center justify-around">
            {renderM7StatCell({
              icon: <GoldIcon color={goldCoinHex} className="w-[15px] h-[15px]" />,
              value: ingame.redGold || '0.0K',
              fxObj: fx.redGold,
              color: '#fef3c7',
              deltaColor: goldCoinHex
            })}
            {renderM7StatCell({
              icon: <TurretIcon color={accentHex} className="w-[15px] h-[15px]" />,
              value: ingame.redTurrets ?? 0,
              fxObj: fx.redTurrets,
              deltaColor: redHex
            })}
            {renderM7StatCell({
              icon: <LordIcon color={accentHex} className="w-[15px] h-[15px]" />,
              value: ingame.redLords ?? 0,
              fxObj: fx.redLords,
              deltaColor: redHex
            })}
          </div>

          {/* Bottom Solid Metallic Team Nameplate */}
          <div
            className="relative z-10 h-[28px] px-5 flex items-center justify-start text-left overflow-hidden"
            style={{
              background: `linear-gradient(270deg, ${primaryHex} 0%, ${accentHex} 55%, #f2e2b6 100%)`,
              color: '#060c09'
            }}
          >
            <span className="font-display text-[20px] font-black uppercase tracking-[0.08em] leading-none truncate">
              {teams.red.name}
            </span>
          </div>
        </div>

        <M7BoltSlash color={accentHex} flip />

        {/* 5. RED LOGO WING */}
        {renderM7TeamCrest('red')}
      </div>

      {/* FLOATING M7-STYLE GOLD LEAD INDICATOR UNDER LEADING TEAM (Like "+713 $" under Alter Ego!) */}
      <div className="relative w-full h-[32px] pointer-events-none">
        {goldLeadSide === 'blue' && (
          <div
            className="absolute top-[4px] left-[390px] inline-flex items-center gap-1.5 px-3 py-0.5 shadow-xl"
            style={{
              backgroundColor: bgHex,
              border: `1.5px solid ${accentHex}`
            }}
          >
            <span className="font-display text-[17px] font-black tabular-nums text-[#fef3c7] leading-none">
              +{absGoldDiff.toFixed(1)}K
            </span>
            <GoldIcon color={goldCoinHex} className="w-[14px] h-[14px]" />
          </div>
        )}

        {goldLeadSide === 'red' && (
          <div
            className="absolute top-[4px] right-[390px] inline-flex items-center gap-1.5 px-3 py-0.5 shadow-xl"
            style={{
              backgroundColor: bgHex,
              border: `1.5px solid ${accentHex}`
            }}
          >
            <GoldIcon color={goldCoinHex} className="w-[14px] h-[14px]" />
            <span className="font-display text-[17px] font-black tabular-nums text-[#fef3c7] leading-none">
              +{absGoldDiff.toFixed(1)}K
            </span>
          </div>
        )}

        {/* Objective Callout Toast (TURRET DESTROYED / LORD SECURED) */}
        {fx.alert && (
          <div
            key={fx.alert.key}
            className="absolute top-[28px] left-1/2 -translate-x-1/2 px-6 py-1.5 font-mono text-[12px] font-black uppercase tracking-[0.26em] shadow-2xl animate-hud-alert flex items-center gap-2.5"
            style={{
              backgroundColor: '#040806',
              border: `2px solid ${fx.alert.side === 'blue' ? blueHex : redHex}`,
              color: fx.alert.side === 'blue' ? blueHex : redHex
            }}
          >
            <span>{fx.alert.side === 'blue' ? teams.blue.name : teams.red.name}</span>
            <span className="text-white/40">·</span>
            <span className="text-white">{fx.alert.text}!</span>
          </div>
        )}
      </div>
    </div>
  );

  /* ============================================================================
     STYLE 2: MPL ULTRA-SLIM (58px Height + Reactive Popups)
     ============================================================================ */
  const renderSlimHeader = () => (
    <div className="absolute top-0 left-[340px] w-[1240px] flex flex-col items-center z-20">
      <div
        className="w-[1190px] h-[58px] flex items-stretch shadow-2xl relative"
        style={{
          backgroundColor: `${bgHex}f5`,
          borderBottom: `2px solid ${primaryHex}`,
          borderLeft: `3px solid ${blueHex}`,
          borderRight: `3px solid ${redHex}`
        }}
      >
        <div className="flex-1 px-4 flex items-center justify-between gap-3 min-w-0">
          <span className="font-display text-[22px] font-black uppercase text-white truncate">
            {teams.blue.name}
          </span>
          <div className="flex items-center gap-2.5 shrink-0">
            {renderReactiveStat({ icon: <LordIcon color={blueHex} className="w-[15px] h-[15px]" />, value: ingame.blueLords ?? 0, fxObj: fx.blueLords, deltaColor: blueHex })}
            {renderReactiveStat({ icon: <TurretIcon color={blueHex} className="w-[15px] h-[15px]" />, value: ingame.blueTurrets ?? 0, fxObj: fx.blueTurrets, deltaColor: blueHex })}
            {renderReactiveStat({ icon: <GoldIcon color={goldCoinHex} className="w-[15px] h-[15px]" />, value: ingame.blueGold || '0.0K', fxObj: fx.blueGold, color: '#fef3c7', deltaColor: goldCoinHex })}
            <span
              key={fx.blueKills?.key || 'sbk'}
              className={`font-display text-[36px] font-black leading-none tabular-nums pl-2 ${fx.blueKills ? 'animate-stat-kill' : ''}`}
              style={{ color: blueHex }}
            >
              {ingame.blueKills ?? 0}
            </span>
          </div>
        </div>

        <div
          className="w-[136px] shrink-0 flex flex-col items-center justify-center border-x bg-black/55"
          style={{ borderColor: `${accentHex}55` }}
        >
          <span className="font-display text-[26px] font-black text-white leading-none tabular-nums">
            {ingame.gameTime || '00:00'}
          </span>
          <span className="font-mono text-[9.5px] font-extrabold tracking-[0.2em] uppercase mt-0.5" style={{ color: accentHex }}>
            {teams.blue.score ?? 0}-{teams.red.score ?? 0} · BO{match.bestOf || 3}
          </span>
        </div>

        <div className="flex-1 px-4 flex items-center justify-between gap-3 min-w-0">
          <div className="flex items-center gap-2.5 shrink-0">
            <span
              key={fx.redKills?.key || 'srk'}
              className={`font-display text-[36px] font-black leading-none tabular-nums pr-2 ${fx.redKills ? 'animate-stat-kill' : ''}`}
              style={{ color: redHex }}
            >
              {ingame.redKills ?? 0}
            </span>
            {renderReactiveStat({ icon: <GoldIcon color={goldCoinHex} className="w-[15px] h-[15px]" />, value: ingame.redGold || '0.0K', fxObj: fx.redGold, color: '#fef3c7', deltaColor: goldCoinHex })}
            {renderReactiveStat({ icon: <TurretIcon color={redHex} className="w-[15px] h-[15px]" />, value: ingame.redTurrets ?? 0, fxObj: fx.redTurrets, deltaColor: redHex })}
            {renderReactiveStat({ icon: <LordIcon color={redHex} className="w-[15px] h-[15px]" />, value: ingame.redLords ?? 0, fxObj: fx.redLords, deltaColor: redHex })}
          </div>
          <span className="font-display text-[22px] font-black uppercase text-white truncate text-right">
            {teams.red.name}
          </span>
        </div>
      </div>
      {renderGoldAdvantageBar()}
    </div>
  );

  /* ============================================================================
     STYLE 3: KG2 EDITORIAL GOLD (Solid Accent Team Blocks + Reactive Popups)
     ============================================================================ */
  const renderEditorialHeader = () => (
    <div className="absolute top-0 left-[340px] w-[1240px] flex flex-col items-center z-20">
      <div
        className="w-[1220px] h-[70px] flex items-stretch shadow-2xl relative"
        style={{
          backgroundColor: `${bgHex}fa`,
          borderBottom: `2.5px solid ${accentHex}`
        }}
      >
        <div
          className="w-[224px] px-4 flex flex-col justify-center shrink-0"
          style={{ backgroundColor: primaryHex, color: bgHex }}
        >
          <div className="font-display text-[23px] font-black uppercase leading-none truncate">
            {teams.blue.name}
          </div>
          <div className="font-mono text-[10px] font-black tracking-[0.18em] uppercase opacity-80 mt-1">
            BLUE · SCORE {teams.blue.score ?? 0}
          </div>
        </div>

        <div className="flex-1 px-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {renderReactiveStat({ icon: <LordIcon color={blueHex} />, value: ingame.blueLords ?? 0, fxObj: fx.blueLords, deltaColor: blueHex })}
            {renderReactiveStat({ icon: <TurretIcon color={blueHex} />, value: ingame.blueTurrets ?? 0, fxObj: fx.blueTurrets, deltaColor: blueHex })}
            {renderReactiveStat({ icon: <GoldIcon color={goldCoinHex} />, value: ingame.blueGold || '0.0K', fxObj: fx.blueGold, color: '#fef3c7', deltaColor: goldCoinHex })}
          </div>
          <span
            key={fx.blueKills?.key || 'ebk'}
            className={`font-display text-[44px] font-black leading-none tabular-nums ${fx.blueKills ? 'animate-stat-kill' : ''}`}
            style={{ color: blueHex }}
          >
            {ingame.blueKills ?? 0}
          </span>
        </div>

        <div
          className="w-[130px] shrink-0 flex flex-col items-center justify-center border-x bg-black/55"
          style={{ borderColor: `${accentHex}66` }}
        >
          <span className="font-display text-[28px] font-black text-white leading-none tabular-nums">
            {ingame.gameTime || '00:00'}
          </span>
          <span className="font-mono text-[9.5px] font-extrabold uppercase tracking-[0.2em] mt-1" style={{ color: accentHex }}>
            BO{match.bestOf || 3}
          </span>
        </div>

        <div className="flex-1 px-3 flex items-center justify-between">
          <span
            key={fx.redKills?.key || 'erk'}
            className={`font-display text-[44px] font-black leading-none tabular-nums ${fx.redKills ? 'animate-stat-kill' : ''}`}
            style={{ color: redHex }}
          >
            {ingame.redKills ?? 0}
          </span>
          <div className="flex items-center gap-2.5">
            {renderReactiveStat({ icon: <GoldIcon color={goldCoinHex} />, value: ingame.redGold || '0.0K', fxObj: fx.redGold, color: '#fef3c7', deltaColor: goldCoinHex })}
            {renderReactiveStat({ icon: <TurretIcon color={redHex} />, value: ingame.redTurrets ?? 0, fxObj: fx.redTurrets, deltaColor: redHex })}
            {renderReactiveStat({ icon: <LordIcon color={redHex} />, value: ingame.redLords ?? 0, fxObj: fx.redLords, deltaColor: redHex })}
          </div>
        </div>

        <div
          className="w-[224px] px-4 flex flex-col justify-center text-right shrink-0"
          style={{ backgroundColor: accentHex, color: bgHex }}
        >
          <div className="font-display text-[23px] font-black uppercase leading-none truncate">
            {teams.red.name}
          </div>
          <div className="font-mono text-[10px] font-black tracking-[0.18em] uppercase opacity-80 mt-1">
            SCORE {teams.red.score ?? 0} · RED
          </div>
        </div>
      </div>
      {renderGoldAdvantageBar()}
    </div>
  );

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {/* Live Shared Mobile Legends Gameplay Feed (ONLY in Caster/Admin Preview — NEVER on OBS /overlay!) */}
      {hasSharedGameplay && (
        <div className="absolute inset-0 z-0 bg-black">
          <LiveCameraFeed
            slot="gameplay"
            mode="webrtc"
            audioEnabled={gameplayAudioEnabled}
            volume={gameplayVolume}
            forceMuted={!gameplayAudioEnabled}
          />
        </div>
      )}

      {/* Preview-only MLBB Minimap Safe Zone indicator (hidden when live gameplay is visible!) */}
      {previewBackdrop && !hasSharedGameplay && (
        <div
          className="absolute top-0 left-0 w-[340px] h-[340px] border-r border-b border-dashed flex flex-col items-center justify-center opacity-35"
          style={{
            borderColor: accentHex,
            backgroundColor: `${bgHex}55`
          }}
        >
          <span
            className="font-mono text-[12px] font-extrabold tracking-[0.24em] uppercase"
            style={{ color: accentHex }}
          >
            AREA MINIMAP MLBB
          </span>
          <span className="text-[10px] text-white/60 mt-1">
            (100% Transparan &amp; Tidak Tertutup)
          </span>
        </div>
      )}

      {/* TOP-RIGHT STAGE & CASTER WING (x: 1580..1920) */}
      {renderRightStageWing()}

      {/* MAIN SCOREBOARD HEADER (x: 340..1580 — FLUSH NEXT TO MINIMAP!) */}
      {mode === 'frame' ? (
        <div className="absolute top-0 left-[340px] w-[1240px] flex items-start justify-center z-20">
          <div
            className="w-[240px] h-[56px] px-4 flex flex-col justify-center shadow-2xl"
            style={{
              backgroundColor: `${bgHex}f2`,
              borderBottom: `2px solid ${blueHex}`,
              borderLeft: `4px solid ${blueHex}`
            }}
          >
            <div className="font-display text-[22px] font-black uppercase text-white truncate leading-none">
              {teams.blue.name}
            </div>
            <div className="flex items-center justify-between mt-1">
              <span className="font-mono text-[10px] font-bold" style={{ color: blueHex }}>
                SCORE {teams.blue.score ?? 0}
              </span>
              {renderSeriesDots('blue')}
            </div>
          </div>

          <div className="w-[740px] h-[56px] flex flex-col items-center justify-start">
            <div
              className="w-full h-[3px]"
              style={{ background: `linear-gradient(90deg, ${blueHex}, ${accentHex}, ${redHex})` }}
            />
          </div>

          <div
            className="w-[240px] h-[56px] px-4 flex flex-col justify-center text-right shadow-2xl"
            style={{
              backgroundColor: `${bgHex}f2`,
              borderBottom: `2px solid ${redHex}`,
              borderRight: `4px solid ${redHex}`
            }}
          >
            <div className="font-display text-[22px] font-black uppercase text-white truncate leading-none">
              {teams.red.name}
            </div>
            <div className="flex items-center justify-between mt-1">
              {renderSeriesDots('red')}
              <span className="font-mono text-[10px] font-bold" style={{ color: redHex }}>
                {teams.red.score ?? 0} SCORE
              </span>
            </div>
          </div>
        </div>
      ) : headerStyle === 'mpl-slim' ? (
        renderSlimHeader()
      ) : headerStyle === 'kg2-editorial' ? (
        renderEditorialHeader()
      ) : (
        renderProTacticalHeader()
      )}

      {/* BOTTOM LIVE CAMERA FRAMES: TEAM CAMS OR CASTER CAM(S) */}
      {resolvedCamMode === 'teams' && (
        <>
          {renderCameraFrame('blue')}
          {renderCameraFrame('red')}
        </>
      )}
      {resolvedCamMode === 'caster' && (
        <>
          {casterCamSlot === 'dual' ? (
            <>
              {renderCasterPipFrame('caster1', 'left')}
              {renderCasterPipFrame('caster2', 'right')}
            </>
          ) : (
            renderCasterPipFrame(casterCamSlot, 'right')
          )}
        </>
      )}
    </div>
  );
}
