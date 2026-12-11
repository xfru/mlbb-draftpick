import React, { useMemo } from 'react';
import { Trophy, Crown } from 'lucide-react';
import RoleIcon, { DEFAULT_PLAYER_ROLES, getRoleMeta } from './RoleIcon.jsx';
import { resolveThemePalette, resolveBrandLogos } from '../constants/templates.js';

const CHAMP_EMBERS = [
  { left: '8%', bottom: '12%', size: 8, delay: '0s', dur: '4.6s' },
  { left: '22%', bottom: '20%', size: 6, delay: '1.1s', dur: '5.5s' },
  { left: '38%', bottom: '8%', size: 9, delay: '2.1s', dur: '4.9s' },
  { left: '54%', bottom: '18%', size: 7, delay: '0.6s', dur: '5.3s' },
  { left: '72%', bottom: '10%', size: 9, delay: '1.8s', dur: '4.8s' },
  { left: '88%', bottom: '22%', size: 7, delay: '2.6s', dur: '5.4s' }
];

/**
 * K25: CHAMPION #1 — KINETIC MOTION GRAPHIC CORONATION SCENE (1920x1080)
 */
export default function ChampionScene({ state, tournament }) {
  const { teams, match, theme, broadcast } = state;
  const { bgMid, primary, accent } = resolveThemePalette(theme);
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match, tournament);
  const isAnimated = theme?.animateOverlay !== false;

  const champMode = broadcast?.championSide || 'auto';

  const teamMap = useMemo(() => {
    const m = new Map();
    (tournament?.participants || []).forEach((t) => m.set(t.id, t));
    return m;
  }, [tournament?.participants]);

  const winner = useMemo(() => {
    if (champMode === 'blue') return { ...teams.blue, side: 'blue' };
    if (champMode === 'red') return { ...teams.red, side: 'red' };

    const gf = (tournament?.playoffMatches || []).find((m) => m.id === 'gf');
    if (gf?.completed && gf.blueScore !== gf.redScore) {
      const winId = Number(gf.blueScore) > Number(gf.redScore) ? gf.blueId : gf.redId;
      const found = teamMap.get(winId);
      if (found) {
        return {
          name: found.name,
          shortName: found.shortName,
          logo: found.logo || esportsLogo,
          players: found.players || ['PLAYER 1', 'PLAYER 2', 'PLAYER 3', 'PLAYER 4', 'PLAYER 5'],
          roles: found.roles || DEFAULT_PLAYER_ROLES
        };
      }
    }

    const bScore = Number(teams?.blue?.score) || 0;
    const rScore = Number(teams?.red?.score) || 0;
    return rScore > bScore
      ? { ...teams.red, side: 'red' }
      : { ...teams.blue, side: 'blue' };
  }, [champMode, teams, tournament, teamMap, esportsLogo]);

  const winnerLogo = winner?.logo || esportsLogo;
  const winnerName = (winner?.name || 'KG2 CHAMPION').toUpperCase();
  const tournamentName = (match?.tournamentName || tournament?.name || 'KG2 CLASH INTERNAL LEAGUE').toUpperCase();
  const yearStr = String(new Date().getFullYear());

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden select-none flex flex-col justify-between animate-scene-enter"
      style={{ backgroundColor: '#030605' }}
    >
      {/* VOLUMETRIC GOLDEN + EMERALD CORONATION STAGE */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background: `radial-gradient(ellipse 68% 64% at 50% 34%, ${accent}48 0%, ${primary}28 42%, ${bgMid} 68%, #030605 100%)`
        }}
      />

      {/* GIANT KINETIC "CHAMPION" TYPOGRAPHY WALL */}
      <div className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center overflow-hidden">
        <div
          className={`font-display font-black uppercase whitespace-nowrap leading-[0.72] tracking-[-0.04em] select-none ${
            isAnimated ? 'animate-ambient-breath' : ''
          }`}
          style={{
            fontSize: '620px',
            transform: 'scaleY(1.42)',
            backgroundImage: `linear-gradient(125deg, ${accent}65 0%, ${accent}18 30%, ${primary}55 55%, ${accent}22 78%, ${accent}65 100%)`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}
        >
          CHAMPION
        </div>
      </div>

      {/* CENTER RADIAL DARKENING FOR RAZOR-SHARP CONTRAST */}
      <div
        className="pointer-events-none absolute inset-0 z-[2]"
        style={{
          background:
            'radial-gradient(ellipse 58% 58% at 50% 50%, rgba(3,7,5,0.82) 0%, rgba(3,7,5,0.48) 58%, rgba(3,7,5,0.9) 100%)'
        }}
      />

      {/* RISING GOLDEN EMBERS */}
      {isAnimated &&
        CHAMP_EMBERS.map((e, i) => (
          <span
            key={i}
            className="pointer-events-none absolute z-[8] animate-mlbb-ember"
            style={{
              left: e.left,
              bottom: e.bottom,
              width: `${e.size}px`,
              height: `${e.size}px`,
              backgroundColor: i % 2 === 0 ? accent : primary,
              boxShadow: `0 0 16px ${i % 2 === 0 ? accent : primary}`,
              animationDelay: e.delay,
              animationDuration: e.dur
            }}
          />
        ))}

      {/* TOP MOTION GRAPHIC CHEVRON BAR */}
      <div className="relative z-20 h-[52px] w-full flex items-center justify-between px-[36px] bg-black/75 border-b border-white/10">
        <div className="flex-1 h-[10px]" style={{ backgroundColor: accent }} />
        <div className="px-6 flex items-center gap-4 font-mono text-[15px] font-black uppercase tracking-[0.28em]">
          <span style={{ color: accent }}>««««</span>
          <span className="text-white">OFFICIAL CHAMPION · {tournamentName}</span>
          <span style={{ color: primary }}>»»»»</span>
        </div>
        <div className="flex-1 h-[10px]" style={{ backgroundColor: primary }} />
      </div>

      {/* MAIN CORONATION CENTERPIECE */}
      <div className="relative z-20 flex-1 flex flex-col items-center justify-between px-[80px] py-[38px]">
        {/* Top Logos Row */}
        <div className="w-full flex items-center justify-between">
          <div className="flex items-center gap-4">
            <img src={tournamentLogo} alt="Tournament" className="h-[58px] max-w-[210px] w-auto object-contain" />
            <span className="w-[1px] h-8 bg-white/20" />
            <span className="font-mono text-[12px] font-bold uppercase tracking-[0.26em] text-white/75">
              {yearStr} · 1ST PLACE
            </span>
          </div>
          <img src={esportsLogo} alt="KG2 Esports" className="h-[50px] w-auto object-contain" />
        </div>

        {/* Center Crown + Giant CHAMPION + Team Logo & Name */}
        <div className="my-auto flex flex-col items-center text-center">
          <div className="relative mb-4 flex items-center justify-center">
            <div
              className={`pointer-events-none absolute w-[260px] h-[260px] rounded-full blur-[80px] opacity-45 ${
                isAnimated ? 'animate-ambient-breath' : ''
              }`}
              style={{ backgroundColor: accent }}
            />
            <div
              className="relative z-10 w-[168px] h-[168px] bg-black/80 border p-5 flex items-center justify-center shadow-2xl"
              style={{ borderColor: `${accent}88` }}
            >
              <img
                src={winnerLogo}
                alt={winnerName}
                className={`w-full h-full object-contain ${isAnimated ? 'animate-logo-float' : ''}`}
              />
            </div>
          </div>

          <div className="inline-flex items-center gap-3 mb-1">
            <Crown className="w-5 h-5" style={{ color: accent }} />
            <span
              className="font-mono text-[16px] font-black uppercase tracking-[0.36em]"
              style={{ color: primary }}
            >
              TAHTA TERTINGGI · #1 CHAMPION
            </span>
            <Crown className="w-5 h-5" style={{ color: accent }} />
          </div>

          <h1
            className="font-display text-[176px] font-black uppercase tracking-[0.04em] leading-[0.8]"
            style={{
              backgroundImage: `linear-gradient(180deg, #ffffff 0%, #fff4d6 45%, ${accent} 100%)`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: `drop-shadow(0 18px 44px rgba(0,0,0,0.96))`
            }}
          >
            {winnerName}
          </h1>

          {/* 5-Player Champion Roster Strip */}
          <div className="mt-7 grid grid-cols-5 gap-3 w-[1240px]">
            {Array.from({ length: 5 }, (_, idx) => {
              const roleId = winner?.roles?.[idx] || DEFAULT_PLAYER_ROLES[idx] || 'exp';
              const roleMeta = getRoleMeta(roleId);
              const pName = winner?.players?.[idx] || `PLAYER ${idx + 1}`;
              return (
                <div
                  key={idx}
                  className="bg-black/80 border border-white/15 px-4 py-3.5 flex flex-col items-center gap-1.5"
                >
                  <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-black uppercase tracking-[0.2em]" style={{ color: idx === 2 ? accent : primary }}>
                    <RoleIcon role={roleId} className="w-3.5 h-3.5" />
                    <span>{roleMeta.short}</span>
                  </div>
                  <div className="font-display text-[28px] font-black uppercase text-white leading-none truncate w-full text-center">
                    {pName}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Identity Line */}
        <div className="w-full flex items-center justify-between font-mono text-[12px] font-bold uppercase tracking-[0.24em] text-white/55">
          <span className="inline-flex items-center gap-2">
            <Trophy className="w-4 h-4" style={{ color: accent }} />
            CONGRATULATIONS {winnerName}
          </span>
          <span style={{ color: primary }}>ESPORT.SMKKG2.SCH.ID</span>
        </div>
      </div>

      {/* BOTTOM ANIMATED CHEVRON MARQUEE BAR */}
      <div className="relative z-30 h-[48px] w-full bg-black/85 border-t border-white/10 flex items-center overflow-hidden">
        <div
          className={`flex items-center gap-6 whitespace-nowrap font-mono text-[15px] font-black uppercase tracking-[0.28em] ${
            isAnimated ? 'animate-broadcast-ticker' : ''
          }`}
        >
          {Array.from({ length: 8 }, (_, idx) => (
            <React.Fragment key={idx}>
              <span style={{ color: accent }}>»»»»»»</span>
              <span className="text-white">CHAMPION · {winnerName}</span>
              <span style={{ color: primary }}>««««««</span>
              <span className="text-white/85">{tournamentName}</span>
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
