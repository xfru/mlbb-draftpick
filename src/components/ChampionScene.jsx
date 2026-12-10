import React, { useMemo } from 'react';
import { Trophy, Crown } from 'lucide-react';
import RoleIcon, { DEFAULT_PLAYER_ROLES } from './RoleIcon.jsx';
import { getActiveThemePack, resolveBrandLogos } from '../constants/templates.js';

export default function ChampionScene({ state, tournament, heroMap }) {
  const { teams, match, theme, broadcast } = state;
  const pack = getActiveThemePack(theme);

  const isKg2 = (theme?.packId || 'kg2-mythic-emerald') === 'kg2-mythic-emerald';
  const goldHex = theme?.accentColor || pack.accentColor || '#d6bd7c';
  const secHex = isKg2 ? '#20c474' : theme?.secondaryColor || pack.secondaryColor || '#20c474';

  const champMode = broadcast?.championSide || 'auto'; // 'auto' | 'blue' | 'red'

  const teamMap = useMemo(() => {
    const m = new Map();
    (tournament?.participants || []).forEach((t) => m.set(t.id, t));
    return m;
  }, [tournament?.participants]);

  // Resolve Winning Team & their 5 Roster + Picked Heroes
  const winner = useMemo(() => {
    if (champMode === 'blue') return { ...teams.blue, side: 'blue' };
    if (champMode === 'red') return { ...teams.red, side: 'red' };

    // Auto: check Grand Final in tournament first, otherwise compare live series score
    const gf = (tournament?.playoffMatches || []).find((m) => m.id === 'gf');
    if (gf?.completed && gf.blueScore !== gf.redScore) {
      const winId = Number(gf.blueScore) > Number(gf.redScore) ? gf.blueId : gf.redId;
      const found = teamMap.get(winId);
      if (found) {
        return {
          name: found.name,
          shortName: found.shortName,
          logo: found.logo || '/brand/kg2-esports-logo.png',
          players: found.players || ['PLAYER 1', 'PLAYER 2', 'PLAYER 3', 'PLAYER 4', 'PLAYER 5'],
          roles: found.roles || DEFAULT_PLAYER_ROLES,
          picks: teams.blue.teamId === found.id ? teams.blue.picks : teams.red.picks
        };
      }
    }

    const bScore = Number(teams?.blue?.score) || 0;
    const rScore = Number(teams?.red?.score) || 0;
    return rScore > bScore
      ? { ...teams.red, side: 'red' }
      : { ...teams.blue, side: 'blue' };
  }, [champMode, teams, tournament, teamMap]);

  const winnerLogo = winner?.logo || '/brand/kg2-esports-logo.png';
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match, tournament);

  return (
    <div className="w-[1920px] h-[1080px] relative overflow-hidden flex flex-col justify-between px-[96px] py-[68px] select-none bg-[#070a09]">
      {/* Atmospheric Golden & Emerald Championship Glow */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 38%, ${goldHex}34 0%, ${secHex}16 38%, #070a09 74%)`
        }}
      />

      {/* Bold Diagonal Golden Championship Sash on Right */}
      <div
        className="pointer-events-none absolute inset-y-0 right-0 w-[34%] opacity-90"
        style={{
          background: `linear-gradient(165deg, ${goldHex} 0%, #9e7f3e 100%)`,
          clipPath: 'polygon(36% 0%, 100% 0%, 100% 100%, 8% 100%)'
        }}
      >
        <div className="absolute -bottom-10 -right-6 font-display text-[260px] font-black italic uppercase leading-none text-[#070a09]/25">
          #1
        </div>
      </div>

      {/* Giant Outlined Watermark Typography Bottom-Left */}
      <div
        className="pointer-events-none absolute -left-6 top-1/3 font-display text-[290px] font-black italic uppercase leading-none opacity-20"
        style={{
          color: 'transparent',
          WebkitTextStroke: `2px ${goldHex}`
        }}
      >
        CHAMPION
      </div>

      {/* 1. TOP TACTICAL HEADER */}
      <div className="relative z-10 flex items-center justify-between animate-hud-drop">
        <div className="flex items-center gap-5">
          <img
            src={tournamentLogo}
            alt="Tournament"
            className="h-14 w-auto object-contain"
          />
          <img
            src={esportsLogo}
            alt="KG2 Esports"
            className="h-11 w-auto object-contain opacity-90"
          />
          <span className="w-[1.5px] h-10 bg-white/25" />
          <div>
            <div
              className="font-mono text-xs font-bold uppercase tracking-[0.28em]"
              style={{ color: secHex }}
            >
              MOBILE LEGENDS · GRAND VICTORY
            </div>
            <div className="font-display text-[36px] font-black uppercase tracking-[0.06em] text-white leading-none mt-1">
              {match?.tournamentName || 'KG2 CLASH INTERNAL LEAGUE'}
            </div>
          </div>
        </div>

        <div className="px-6 py-2 bg-[#0b0f0d] border-2 border-white flex items-center gap-3">
          <Crown className="w-6 h-6" style={{ color: goldHex }} />
          <span className="font-mono text-sm font-black uppercase tracking-[0.2em] text-white">
            SEASON 1 · OFFICIAL CHAMPION
          </span>
        </div>
      </div>

      {/* 2. CENTER HEROIC CHAMPION TEAM DISPLAY WITH TACTICAL RETICLES [⌜ ⌝ ⌞ ⌟] */}
      <div className="relative z-10 my-auto flex items-center justify-between gap-12">
        {/* Left: Massive Champion Typography + Team Name */}
        <div className="max-w-[1120px] animate-opening-2">
          <div className="inline-flex items-center gap-3 px-4 py-1 mb-4 font-mono text-sm font-black uppercase tracking-[0.24em]" style={{ backgroundColor: secHex, color: '#050a08' }}>
            <Trophy className="w-4 h-4" />
            1ST PLACE · TAHTA TERTINGGI
          </div>

          <div
            className="font-display text-[138px] font-black italic uppercase tracking-[0.02em] leading-[0.84]"
            style={{ color: goldHex }}
          >
            CHAMPIONS
          </div>

          <h1 className="font-sans text-[82px] font-black uppercase tracking-[0.03em] text-white leading-[0.96] mt-2 drop-shadow-[0_8px_28px_rgba(0,0,0,0.85)] truncate">
            {winner?.name || 'KG2 CHAMPION'}
          </h1>
        </div>

        {/* Right: Framed Champion Crest Shield inside Tactical Reticles */}
        <div className="relative p-6 mr-12 animate-opening-3">
          <span className="absolute top-0 left-0 w-7 h-7 border-t-[3.5px] border-l-[3.5px] border-white" />
          <span className="absolute top-0 right-0 w-7 h-7 border-t-[3.5px] border-r-[3.5px] border-white" />
          <span className="absolute bottom-0 left-0 w-7 h-7 border-b-[3.5px] border-l-[3.5px] border-white" />
          <span className="absolute bottom-0 right-0 w-7 h-7 border-b-[3.5px] border-r-[3.5px] border-white" />

          <div
            className="w-[310px] h-[310px] bg-[#0b100e]/95 flex flex-col items-center justify-center p-8 shadow-2xl"
            style={{ border: `4px solid ${goldHex}` }}
          >
            <img
              src={winnerLogo}
              alt={winner?.name}
              className="w-[190px] h-[190px] object-contain animate-logo-float"
            />
            <span
              className="mt-3 px-4 py-0.5 font-mono text-xs font-black uppercase tracking-[0.22em]"
              style={{ backgroundColor: goldHex, color: '#070a09' }}
            >
              {winner?.shortName || 'CHAMPION'}
            </span>
          </div>
        </div>
      </div>

      {/* 3. BOTTOM 5 CHAMPION ROSTER CARDS WITH TACTICAL RETICLES [⌜ ⌝ ⌞ ⌟] */}
      <div className="relative z-10 grid grid-cols-5 gap-5 animate-hud-rise">
        {Array.from({ length: 5 }, (_, idx) => {
          const playerName = winner?.players?.[idx] || `PLAYER ${idx + 1}`;
          const roleId = winner?.roles?.[idx] || DEFAULT_PLAYER_ROLES[idx] || 'exp';
          const hid = winner?.picks?.[idx];
          const hero = hid ? heroMap?.get(hid) : null;

          return (
            <div key={idx} className="relative p-2.5 bg-[#0a0f0d]/92 border border-white/15">
              <span className="absolute top-0 left-0 w-3.5 h-3.5 border-t-2 border-l-2 border-white" />
              <span className="absolute top-0 right-0 w-3.5 h-3.5 border-t-2 border-r-2 border-white" />
              <span className="absolute bottom-0 left-0 w-3.5 h-3.5 border-b-2 border-l-2 border-white" />
              <span className="absolute bottom-0 right-0 w-3.5 h-3.5 border-b-2 border-r-2 border-white" />

              <div className="flex items-center gap-3.5">
                <div
                  className="w-16 h-16 shrink-0 overflow-hidden bg-black flex items-center justify-center"
                  style={{ border: `2px solid ${goldHex}` }}
                >
                  {hero?.icon || hero?.portrait ? (
                    <img
                      src={hero.icon || hero.portrait}
                      alt={hero.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <RoleIcon role={roleId} className="w-7 h-7" style={{ color: goldHex }} />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <RoleIcon role={roleId} className="w-3.5 h-3.5 text-white/65" />
                    <span
                      className="font-mono text-[10px] font-bold uppercase tracking-widest"
                      style={{ color: secHex }}
                    >
                      {roleId.toUpperCase()}
                    </span>
                  </div>
                  <div className="font-sans text-[20px] font-black uppercase tracking-wider text-white truncate mt-0.5">
                    {playerName}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

