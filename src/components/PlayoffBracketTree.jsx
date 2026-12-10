import React, { useMemo } from 'react';
import { Trophy, Radio } from 'lucide-react';

/**
 * Real Visual Tournament Bracket Tree with Orthogonal SVG Connecting Lines!
 * Automatically groups Upper Bracket & Lower Bracket matches by round and draws
 * crisp esports-style bracket connectors leading into Grand Final.
 */
export default function PlayoffBracketTree({
  playoffMatches = [],
  teamMap,
  activeRef = null,
  isStreaming = false,
  config = {}
}) {
  const CARD_W = 246;
  const CARD_H = 104;
  const COL_GAP = 56;
  const ROW_GAP = 22;

  const renderMatchCard = (m) => {
    const b = m.blueId ? teamMap.get(m.blueId) : null;
    const r = m.redId ? teamMap.get(m.redId) : null;
    const bWin = m.completed && Number(m.blueScore) > Number(m.redScore);
    const rWin = m.completed && Number(m.redScore) > Number(m.blueScore);
    const isLive =
      isStreaming &&
      activeRef?.source === 'playoff' &&
      activeRef?.matchId === m.id;
    const isFinal = m.bracket === 'final';
    const bo =
      Number(m.bestOf) ||
      (isFinal ? Number(config?.grandFinalBestOf) || 5 : Number(config?.playoffBestOf) || 3);

    return (
      <div
        style={{ width: `${CARD_W}px`, height: `${CARD_H}px` }}
        className={`flex flex-col justify-between overflow-hidden border transition-colors ${
          isLive
            ? 'border-[#25c471] bg-[#0e1a14] shadow-[0_0_24px_rgba(37,196,113,0.22)]'
            : isFinal
              ? 'border-[#d4b675] bg-[#14130d] shadow-[0_0_28px_rgba(212,182,117,0.18)]'
              : 'border-white/[0.11] bg-[#0f1311]'
        }`}
      >
        {/* Match Header */}
        <div
          className={`px-2.5 py-1.5 border-b flex items-center justify-between gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em] ${
            isFinal
              ? 'bg-[#d4b675]/15 border-[#d4b675]/35 text-[#f0dca4]'
              : 'bg-white/[0.03] border-white/[0.07] text-white/65'
          }`}
        >
          <span className="truncate flex items-center gap-1 min-w-0">
            {isFinal && <Trophy className="w-3 h-3 text-[#d4b675] shrink-0" />}
            <span className="truncate">{m.label}</span>
          </span>
          <span
            className={`shrink-0 px-1.5 py-[1px] border text-[9px] font-bold tracking-[0.08em] ${
              isFinal
                ? 'bg-[#d4b675]/20 border-[#d4b675]/50 text-[#f5e3b0]'
                : 'bg-[#12a859]/15 border-[#25c471]/35 text-[#4be392]'
            }`}
          >
            BO {bo}
          </span>
          <span
            className="shrink-0 inline-flex items-center gap-1"
            style={{
              color: isLive
                ? '#4be392'
                : m.completed
                  ? '#d4b675'
                  : 'rgba(255,255,255,0.38)'
            }}
          >
            {isLive && <Radio className="w-2.5 h-2.5 animate-pulse" />}
            {isLive ? 'LIVE' : m.completed ? 'SELESAI' : 'JADWAL'}
          </span>
        </div>

        {/* Blue & Red Team Rows */}
        <div className="flex-1 flex flex-col justify-center divide-y divide-white/[0.06]">
          {[
            { team: b, score: m.blueScore, win: bWin, side: 'blue' },
            { team: r, score: m.redScore, win: rWin, side: 'red' }
          ].map((row, idx) => (
            <div
              key={idx}
              className={`flex-1 px-3 flex items-center justify-between gap-2 ${
                row.win ? 'bg-[#25c471]/[0.14]' : ''
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-1 h-4 shrink-0"
                  style={{
                    backgroundColor: row.win
                      ? '#25c471'
                      : row.team
                        ? row.side === 'blue'
                          ? '#38bdf8'
                          : '#fb7185'
                        : 'rgba(255,255,255,0.12)'
                  }}
                />
                {row.team?.logo && (
                  <img
                    src={row.team.logo}
                    alt=""
                    className="w-4 h-4 object-contain shrink-0"
                  />
                )}
                <span
                  className={`text-[12px] font-semibold truncate ${
                    row.win
                      ? 'text-white font-bold'
                      : row.team
                        ? 'text-white/90'
                        : 'text-white/30'
                  }`}
                >
                  {row.team?.name || 'TBD'}
                </span>
              </div>
              <span
                className="font-mono text-[13px] font-bold tabular-nums shrink-0 px-1.5"
                style={{
                  color: row.win
                    ? '#4be392'
                    : row.team
                      ? 'rgba(255,255,255,0.7)'
                      : 'rgba(255,255,255,0.28)'
                }}
              >
                {row.score ?? 0}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // Group matches of a bracket section ('upper' or 'lower') into ordered columns by round
  const buildSectionLayout = (sectionMatches, extraFinalMatches = []) => {
    const colOrder = [];
    const colMap = new Map();
    sectionMatches.forEach((m) => {
      const rKey = m.round || 'ROUND';
      if (!colMap.has(rKey)) {
        colMap.set(rKey, []);
        colOrder.push(rKey);
      }
      colMap.get(rKey).push(m);
    });
    if (extraFinalMatches.length > 0) {
      colOrder.push('GRAND FINAL');
      colMap.set('GRAND FINAL', extraFinalMatches);
    }

    const columns = colOrder.map((title) => ({
      title,
      matches: colMap.get(title) || []
    }));

    const maxRows = Math.max(1, ...columns.map((c) => c.matches.length));
    const totalH = maxRows * CARD_H + (maxRows - 1) * ROW_GAP;
    const totalW = columns.length * CARD_W + Math.max(0, columns.length - 1) * COL_GAP;

    // Position every match centered vertically within its column slot
    const posMap = new Map();
    columns.forEach((col, cIdx) => {
      const x = cIdx * (CARD_W + COL_GAP);
      const count = col.matches.length;
      const slotH = totalH / count;
      col.matches.forEach((m, mIdx) => {
        const y = Math.round(mIdx * slotH + (slotH - CARD_H) / 2);
        posMap.set(m.id, { x, y, colIdx: cIdx, match: m });
      });
    });

    // Build SVG connector paths using m.nextWin (or fallback to adjacent column index)
    const connectors = [];
    columns.forEach((col, cIdx) => {
      if (cIdx >= columns.length - 1) return;
      const nextCol = columns[cIdx + 1];
      col.matches.forEach((m, mIdx) => {
        const from = posMap.get(m.id);
        if (!from) return;

        let targetId = m.nextWin?.matchId || null;
        if (!targetId || !posMap.has(targetId)) {
          // Fallback: pair 2->1 or 1->1 into next column
          const fallbackIdx =
            nextCol.matches.length === col.matches.length
              ? mIdx
              : Math.floor(mIdx / 2);
          targetId = nextCol.matches[fallbackIdx]?.id || null;
        }
        const to = targetId ? posMap.get(targetId) : null;
        if (!to || to.colIdx <= from.colIdx) return;

        const x1 = from.x + CARD_W;
        const y1 = from.y + CARD_H / 2;
        const x2 = to.x;
        const y2 = to.y + CARD_H / 2;
        const midX = x1 + (x2 - x1) / 2;
        const d = `M ${x1} ${y1} H ${midX} V ${y2} H ${x2}`;

        connectors.push({
          key: `${m.id}->${targetId}`,
          d,
          active: Boolean(m.completed)
        });
      });
    });

    return { columns, posMap, connectors, totalW, totalH };
  };

  const upperMatches = useMemo(
    () => playoffMatches.filter((m) => m.bracket === 'upper'),
    [playoffMatches]
  );
  const lowerMatches = useMemo(
    () => playoffMatches.filter((m) => m.bracket === 'lower'),
    [playoffMatches]
  );
  const finalMatches = useMemo(
    () => playoffMatches.filter((m) => m.bracket === 'final'),
    [playoffMatches]
  );

  const upperLayout = useMemo(
    () => (upperMatches.length > 0 ? buildSectionLayout(upperMatches, finalMatches) : null),
    [upperMatches, finalMatches]
  );
  const lowerLayout = useMemo(
    () => (lowerMatches.length > 0 ? buildSectionLayout(lowerMatches) : null),
    [lowerMatches]
  );

  if (playoffMatches.length === 0) {
    return (
      <div className="border border-white/[0.08] py-16 text-center font-mono text-xs text-white/45 bg-[#0f1311]">
        PLAYOFF BRACKET BELUM DIBUAT.
      </div>
    );
  }

  const renderTreeBlock = (title, accent, layout, badgeNote = '') => {
    if (!layout) return null;
    const HEADER_H = 34;

    return (
      <div className="bg-[#0b0e0c] border border-white/[0.08] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5" style={{ backgroundColor: accent }} />
            <h3 className="text-base font-semibold tracking-[-0.01em] text-white uppercase">
              {title}
            </h3>
          </div>
          {badgeNote && (
            <span className="font-mono text-[10.5px] uppercase tracking-wider text-white/45">
              {badgeNote}
            </span>
          )}
        </div>

        <div className="overflow-x-auto pb-2">
          <div
            className="relative"
            style={{
              width: `${layout.totalW}px`,
              height: `${layout.totalH + HEADER_H}px`
            }}
          >
            {/* Round Column Headers */}
            {layout.columns.map((col, cIdx) => (
              <div
                key={col.title}
                style={{
                  left: `${cIdx * (CARD_W + COL_GAP)}px`,
                  width: `${CARD_W}px`
                }}
                className="absolute top-0 h-[24px] flex items-center justify-between px-2 border-b border-white/[0.08] font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
              >
                <span style={{ color: col.title === 'GRAND FINAL' ? '#d4b675' : accent }}>
                  {col.title}
                </span>
                <span className="text-white/35">{col.matches.length}M</span>
              </div>
            ))}

            {/* Orthogonal SVG Bracket Connectors */}
            <svg
              width={layout.totalW}
              height={layout.totalH}
              className="absolute left-0 pointer-events-none"
              style={{ top: `${HEADER_H}px` }}
            >
              {layout.connectors.map((c) => (
                <path
                  key={c.key}
                  d={c.d}
                  fill="none"
                  stroke={c.active ? accent : 'rgba(255,255,255,0.18)'}
                  strokeWidth={c.active ? 2 : 1.5}
                  strokeLinejoin="miter"
                />
              ))}
            </svg>

            {/* Match Nodes */}
            {Array.from(layout.posMap.values()).map(({ x, y, match }) => (
              <div
                key={match.id}
                className="absolute"
                style={{
                  left: `${x}px`,
                  top: `${y + HEADER_H}px`
                }}
              >
                {renderMatchCard(match)}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {renderTreeBlock(
        'Upper Bracket → Grand Final',
        '#d4b675',
        upperLayout,
        'Pemenang Upper Final & Lower Final bertemu di Grand Final'
      )}
      {renderTreeBlock(
        'Lower Bracket',
        '#25c471',
        lowerLayout,
        'Tim kalah dari Upper Bracket turun ke Lower Bracket'
      )}
    </div>
  );
}
