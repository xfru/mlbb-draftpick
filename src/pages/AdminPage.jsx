import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Link2,
  Copy,
  Check,
  ExternalLink,
  ArrowLeft,
  LogOut,
  Globe,
  QrCode
} from 'lucide-react';
import { useDraft } from '../context/DraftContext.jsx';
import { ConfirmProvider } from '../components/ConfirmDialog.jsx';
import ThemeButton from '../components/ThemeButton.jsx';
import AdminLoginGate from '../components/AdminLoginGate.jsx';
import TournamentHubView from '../components/TournamentHubView.jsx';
import TournamentWizardView from '../components/TournamentWizardView.jsx';
import TournamentManageView from '../components/TournamentManageView.jsx';
import GlobalSettingsView from '../components/GlobalSettingsView.jsx';
import LiveModeView from '../components/LiveModeView.jsx';
import CameraQrCode from '../components/CameraQrCode.jsx';
import { adminFetch, clearAdminToken } from '../utils/adminAuth.js';
import { CAMERA_SLOTS } from '../constants/cameras.js';
import { cameraSessionQuery } from '../utils/cameraLinks.js';

export default function AdminPage() {
  const {
    connected,
    state,
    heroes,
    heroMap,
    tournament,
    liveSessions,
    clockOffset,
    camStatus,
    emit,
    selectTournament,
    logoutSocket
  } = useDraft();

  const VALID_VIEWS = ['hub', 'wizard', 'manage', 'stream', 'settings'];
  const [view, setView] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromUrl = params.get('view');
      if (fromUrl && VALID_VIEWS.includes(fromUrl))
        return fromUrl === 'stream' && !(params.has('tournamentId') && params.has('matchId')) ? 'manage' : fromUrl;
      const saved = window.localStorage.getItem('kg2_admin_view');
      if (saved && VALID_VIEWS.includes(saved)) return saved === 'stream' ? 'manage' : saved;
    } catch {
      // ignore storage errors
    }
    return 'hub';
  }); // 'hub' | 'wizard' | 'manage' | 'stream' | 'settings'
  const [authEnabled, setAuthEnabled] = useState(false);
  const [isAdminReady, setIsAdminReady] = useState(false);
  const [showLinks, setShowLinks] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');
  const [qrCamera, setQrCamera] = useState(null);
  const [networkInfo, setNetworkInfo] = useState({ port: 3000, httpsPort: 3443, ips: [] });
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [isViewportFullscreen, setIsViewportFullscreen] = useState(false);
  const [adminTheme, setAdminTheme] = useState(() => {
    try {
      return window.localStorage.getItem('kg2_admin_theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const toggleAdminTheme = useCallback(() => {
    setAdminTheme((current) => current === 'dark' ? 'light' : 'dark');
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem('kg2_admin_theme', adminTheme);
    } catch {
      // The theme still works when browser storage is unavailable.
    }
  }, [adminTheme]);

  const isAutoFsEnabled = () => {
    try {
      return window.localStorage.getItem('kg2_streamdeck_autofullscreen') !== 'false';
    } catch {
      return true;
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      setIsNativeFullscreen(Boolean(fsEl));
      if (!fsEl) {
        setIsViewportFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
  }, []);

  const enterStreamFullscreen = useCallback(() => {
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (req) {
      try {
        const res = req.call(el, { navigationUI: 'hide' });
        if (res && typeof res.catch === 'function') {
          res.catch(() => {
            setIsViewportFullscreen(true);
          });
        }
        return;
      } catch {
        // fallback below
      }
    }
    setIsViewportFullscreen(true);
  }, []);

  const exitStreamFullscreen = useCallback(() => {
    setIsViewportFullscreen(false);
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (fsEl) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) {
        try {
          const res = exit.call(document);
          if (res && typeof res.catch === 'function') res.catch(() => {});
        } catch {
          // ignore
        }
      }
    }
  }, []);

  const toggleStreamFullscreen = useCallback(() => {
    if (isNativeFullscreen || isViewportFullscreen) {
      exitStreamFullscreen();
    } else {
      enterStreamFullscreen();
    }
  }, [isNativeFullscreen, isViewportFullscreen, enterStreamFullscreen, exitStreamFullscreen]);

  const openStreamDeckView = useCallback(() => {
    setView('stream');
    if (isAutoFsEnabled()) {
      enterStreamFullscreen();
    }
  }, [enterStreamFullscreen]);

  // Exit fullscreen automatically if user switches away from Live Studio
  useEffect(() => {
    if (view !== 'stream' && (isNativeFullscreen || isViewportFullscreen)) {
      exitStreamFullscreen();
    }
  }, [view, isNativeFullscreen, isViewportFullscreen, exitStreamFullscreen]);

  const isStudioFullscreen = view === 'stream' && (isNativeFullscreen || isViewportFullscreen);

  useEffect(() => {
    try {
      window.localStorage.setItem('kg2_admin_view', view);
      const url = new URL(window.location.href);
      if (url.searchParams.get('view') !== view) {
        url.searchParams.set('view', view);
        window.history.replaceState(null, '', url.toString());
      }
    } catch {
      // ignore storage/history errors
    }
  }, [view]);

  useEffect(() => {
    document.title = 'KG2 Esports — Admin & Stream Deck Studio';
  }, []);

  useEffect(() => {
    if (!isAdminReady) return;
    adminFetch('/api/network')
      .then((r) => (r.ok ? r.json() : null))
      .then((info) => {
        if (info) setNetworkInfo(info);
      })
      .catch(() => {});
  }, [isAdminReady]);

  const copyText = (text, key) => {
    navigator.clipboard?.writeText(text).catch(() => { });
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1800);
  };

  const handleLogout = async () => {
    logoutSocket?.();
    await adminFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    clearAdminToken();
    window.location.reload();
  };

  const handleCreateTournament = (gameId = 'mlbb') => {
    const isFF = gameId === 'freefire';
    const isPubg = gameId === 'pubgm';
    const isBr = isFF || isPubg;
    emit(
      'tournaments:create',
      {
        name: isFF
          ? 'KG2 FREE FIRE CUP'
          : isPubg
            ? 'KG2 PUBG MOBILE CUP'
            : 'KG2 NEW MLBB TOURNAMENT',
        game: isFF ? 'freefire' : isPubg ? 'pubgm' : 'mlbb',
        format: isBr ? 'battle-royale' : 'versus',
        brPreset: isPubg ? 'pubgm' : 'ff',
        subtitle: isFF
          ? 'FREE FIRE BATTLE ROYALE'
          : isPubg
            ? 'PUBG MOBILE TOURNAMENT'
            : 'MOBILE LEGENDS: BANG BANG',
        visibility: 'private',
        status: 'setup',
        wizardStep: 1,
        teamCount: isFF ? 12 : isPubg ? 16 : 8,
        brRoundCount: isBr ? 4 : 0,
        config: {
          enableGroupStage: !isBr,
          groupCount: 2,
          enableRunnerUpQual: false,
          playoffSize: 4,
          playoffFormat: 'double'
        }
      },
      (res) => {
        if (res?.ok) {
          selectTournament(res.tournament.id);
          try {
            window.localStorage.setItem('kg2_manage_tab', 'setup');
          } catch {}
          setView('manage');
        }
      }
    );
  };

  const handleOpenTournament = (summary) => {
    selectTournament(summary.id);
    emit('tournaments:select', { id: summary.id });
    const url = new URL(window.location.href);
    url.searchParams.set('tournamentId', summary.id);
    url.searchParams.delete('matchId');
    window.history.replaceState(null, '', url.toString());
    try {
      const isBr =
        summary.format === 'battle-royale' ||
        summary.game === 'freefire' ||
        summary.game === 'pubgm';
      const targetTab = isBr
        ? summary.status === 'setup'
          ? 'setup'
          : 'br'
        : summary.status === 'setup'
          ? 'setup'
          : summary.status === 'draw'
            ? 'draw'
            : summary.status === 'completed'
              ? 'bracket'
              : 'groups';
      window.localStorage.setItem('kg2_manage_tab', targetTab);
    } catch {}
    setView('manage');
  };

  const baseOrigin =
    window.location.port === '5173'
      ? `http://localhost:${networkInfo.port || 3000}`
      : window.location.origin;
  const liveParams = new URLSearchParams(window.location.search);
  const liveQuery = liveParams.has('tournamentId') && liveParams.has('matchId')
    ? `?${new URLSearchParams({ tournamentId: liveParams.get('tournamentId'), matchId: liveParams.get('matchId') })}`
    : '';
  const returnToTournament = () => {
    if (liveQuery) window.location.assign(`/admin?view=manage&tournamentId=${encodeURIComponent(liveParams.get('tournamentId'))}`);
    else setView('manage');
  };
  const leaveLiveScope = (targetView) => {
    if (liveQuery) window.location.assign(`/admin?view=${targetView}`);
    else setView(targetView);
  };
  const lanOrigin =
    networkInfo.ips?.length > 0
      ? `http://${networkInfo.ips[0]}:${networkInfo.port || 3000}`
      : baseOrigin;
  const httpsLanOrigin =
    networkInfo.ips?.length > 0 && networkInfo.httpsPort
      ? `https://${networkInfo.ips[0]}:${networkInfo.httpsPort}`
      : '';

  const links = [
    {
      key: 'landing',
      label: 'Landing Page Publik (Semua Kompetisi)',
      url: `${baseOrigin}/`,
      href: '/'
    },
    ...(tournament?.slug
      ? [
        {
          key: 'trn',
          label: `Bracket Aktif (${tournament.visibility === 'public' ? 'Public' : 'Private'})`,
          url: `${baseOrigin}/t/${tournament.slug}`,
          href: `/t/${tournament.slug}`
        }
      ]
      : []),
    {
      key: 'obs',
      label: 'OBS Output Utama (link tetap, 1920×1080)',
      url: `${baseOrigin}/overlay`,
      href: '/overlay'
    },
    ...(liveQuery ? [{
      key: 'obs-match',
      label: 'OBS Match Ini (siaran paralel)',
      url: `${baseOrigin}/overlay${liveQuery}`,
      href: `/overlay${liveQuery}`
    }] : []),
    {
      key: 'tiktok',
      label: 'TikTok / Shorts Vertical (1080×1920)',
      url: `${baseOrigin}/overlay-vertical${liveQuery}`,
      href: `/overlay-vertical${liveQuery}${liveQuery ? '&' : '?'}preview=1`
    },
    {
      key: 'draft',
      label: 'Operator Draft Ke-2 (/draft-only)',
      url: `${baseOrigin}/draft-only${liveQuery}`,
      href: `/draft-only${liveQuery}`
    },
    {
      key: 'multiview',
      label: 'OBS Multiview Monitor 2 (/multiview)',
      url: `${baseOrigin}/multiview${liveQuery}`,
      href: `/multiview${liveQuery}`
    },
    ...(httpsLanOrigin
      ? [
        {
          key: 'lan-https',
          label: 'Kamera & Admin WiFi LAN (HTTPS)',
          url: `${httpsLanOrigin}/admin`,
          href: `${httpsLanOrigin}/admin`
        }
      ]
      : []),
    ...(lanOrigin !== baseOrigin
      ? [
        {
          key: 'lan',
          label: 'Akses WiFi LAN (HP / Laptop Lain)',
          url: `${lanOrigin}/`,
          href: `${lanOrigin}/`
        }
      ]
      : [])
  ];

  const isTournamentSection = view === 'hub' || view === 'wizard' || view === 'manage';

  return (
    <AdminLoginGate
      theme={adminTheme}
      onToggleTheme={toggleAdminTheme}
      title="KG2"
      accentTitle="Studio"
      subtitle="Masuk untuk mengelola turnamen, kamera, audio, dan siaran."
      onAuthenticated={({ enabled }) => {
        setAuthEnabled(enabled);
        setIsAdminReady(true);
      }}
    >
      {!state ? (
        <div data-theme={adminTheme} className="admin-login-shell min-h-screen flex items-center justify-center text-sm">
          Menghubungkan ke KG2 Studio...
        </div>
      ) : (
        <div data-theme={adminTheme} className="admin-studio-ui relative min-h-screen w-full admin-bg-canvas text-[#f1f3f5] flex flex-col overflow-x-clip">

          {/* Operator navigation; it stays usable at narrow laptop and phone widths. */}
          {!isStudioFullscreen && (
          <header className="admin-header sticky top-0 z-40 bg-[#0b0d0e]/90 backdrop-blur-xl border-b border-white/[0.07] px-4 sm:px-6">
            <div className="max-w-[1520px] min-h-14 mx-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2">
              {/* Left: Clean Brand + Live Sync Dot */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => leaveLiveScope('hub')}
                  className="flex items-baseline gap-1 text-left"
                >
                  <span className="text-[16px] font-semibold tracking-[-0.03em] text-white">KG2 Studio</span>
                </button>
                <span className="admin-caption hidden md:inline-flex items-center gap-1.5">
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: connected ? '#38bdf8' : '#f97316' }}
                  />
                  {connected ? 'Terhubung' : 'Menghubungkan...'}
                </span>
              </div>

              {/* Center: 3-Step Linear Navigation */}
              <nav aria-label="Navigasi admin" className="admin-nav order-3 w-full sm:order-none sm:w-auto flex items-center gap-1 p-1 rounded-lg bg-white/[0.03] border border-white/[0.08] text-xs overflow-x-auto">
                <button
                  type="button"
                  onClick={() => leaveLiveScope('hub')}
                  aria-current={isTournamentSection ? 'page' : undefined}
                  className={`whitespace-nowrap flex-1 sm:flex-none px-3.5 py-1.5 rounded-md transition-all ${
                    isTournamentSection
                      ? 'bg-white/[0.1] text-white font-medium shadow-sm'
                      : 'text-white/55 hover:text-white'
                  }`}
                >
                  Turnamen
                </button>

                <button
                  type="button"
                  onClick={() => liveQuery ? openStreamDeckView() : setView('manage')}
                  aria-current={view === 'stream' ? 'page' : undefined}
                  className={`whitespace-nowrap flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-md transition-all ${
                    view === 'stream'
                      ? 'bg-white/[0.1] text-white font-medium border border-white/[0.14]'
                      : 'text-white/55 hover:text-white'
                  }`}
                >
                  {liveQuery ? 'Live Studio' : 'Pilih Match untuk Studio'}
                </button>

                <button
                  type="button"
                  onClick={() => leaveLiveScope('settings')}
                  aria-current={view === 'settings' ? 'page' : undefined}
                  className={`whitespace-nowrap flex-1 sm:flex-none px-3.5 py-1.5 rounded-md transition-all ${
                    view === 'settings'
                      ? 'bg-white/[0.1] text-white font-medium shadow-sm'
                      : 'text-white/55 hover:text-white'
                  }`}
                >
                  Pengaturan
                </button>
              </nav>

              {/* Right: Unified Perangkat & Link Menu */}
              <div className="flex items-center gap-2 relative">
                <ThemeButton theme={adminTheme} onToggle={toggleAdminTheme} />
                <Link
                  to="/"
                  target="_blank"
                  className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-white/60 hover:text-white hover:bg-white/[0.05] transition-colors"
                >
                  <Globe className="w-3.5 h-3.5 text-[#d4b675]" />
                  Portal
                </Link>

                <button
                  type="button"
                  aria-label="Perangkat dan link"
                  aria-expanded={showLinks}
                  onClick={() => setShowLinks((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.09] text-xs text-white/80 transition-colors"
                >
                  <Link2 className="w-3.5 h-3.5 text-[#d4b675]" />
                  <span className="hidden sm:inline">Perangkat &amp; Link</span>
                </button>

                {authEnabled && (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-8 h-8 rounded-lg bg-white/[0.04] hover:bg-rose-500/15 border border-white/[0.09] hover:border-rose-400/35 flex items-center justify-center text-white/60 hover:text-rose-200 transition-colors"
                    title="Kunci Sesi Admin"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                )}

                {showLinks && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowLinks(false)}
                    />
                    <div className="admin-popover absolute right-0 top-11 z-50 w-80 admin-bg-surface border border-white/[0.12] rounded-xl p-3.5 space-y-2">
                      <div className="text-[10.5px] font-medium uppercase tracking-wider text-white/45 px-1">
                        Tautan Siaran &amp; Publik
                      </div>
                      {links.map((item) => (
                        <div
                          key={item.key}
                          className="p-2.5 rounded-lg bg-white/[0.025] border border-white/[0.07] space-y-1"
                        >
                          <div className="text-[11px] font-medium text-white/85">
                            {item.label}
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10.5px] text-white/45 truncate">
                              {item.url}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => copyText(item.url, item.key)}
                                className="w-7 h-7 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 flex items-center justify-center text-white"
                              >
                                {copiedKey === item.key ? (
                                  <Check className="w-3 h-3 text-[#4be392]" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                              <a
                                href={item.href}
                                target="_blank"
                                rel="noreferrer"
                                className="w-7 h-7 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 flex items-center justify-center text-white"
                              >
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                          </div>
                        </div>
                      ))}

                      <div className="pt-1.5 border-t border-white/[0.08] space-y-1.5">
                        <div className="text-[10px] font-medium uppercase tracking-wider text-white/45 px-1">
                          Kamera Output Utama (/cam/:slot) · ikuti /overlay
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {CAMERA_SLOTS.map((slot) => {
                            const online = Boolean(camStatus?.[slot.id]);
                            const camUrl = `${httpsLanOrigin || lanOrigin}/cam/${slot.id}`;
                            const scopedQuery = cameraSessionQuery(slot.id);
                            const matchCamUrl = scopedQuery ? `${httpsLanOrigin || lanOrigin}/cam/${slot.id}${scopedQuery}` : '';
                            return (
                              <div
                                key={slot.id}
                                className="flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg bg-white/[0.025] border border-white/[0.07]"
                              >
                                <span className="inline-flex items-center gap-1.5 text-[10.5px] text-white/80 truncate">
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                      online ? 'bg-[#25c471]' : 'bg-rose-500'
                                    }`}
                                  />
                                  <span className="truncate">{slot.shortLabel}</span>
                                </span>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => copyText(camUrl, `cam-${slot.id}`)}
                                    className="p-1 rounded bg-white/[0.05] hover:bg-white/[0.12] text-white/75"
                                    title={`Salin link ${slot.label}`}
                                  >
                                    {copiedKey === `cam-${slot.id}` ? (
                                      <Check className="w-2.5 h-2.5 text-[#4be392]" />
                                    ) : (
                                      <Copy className="w-2.5 h-2.5" />
                                    )}
                                  </button>
                                  <a
                                    href={`/cam/${slot.id}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="p-1 rounded bg-white/[0.05] hover:bg-white/[0.12] text-white/75"
                                    title={`Buka ${slot.label}`}
                                  >
                                    <ExternalLink className="w-2.5 h-2.5" />
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => setQrCamera({ label: slot.label, url: camUrl })}
                                    className="p-1 rounded bg-white/[0.05] hover:bg-white/[0.12] text-white/75"
                                    title={`QR kamera ${slot.label}`}
                                  >
                                    <QrCode className="w-2.5 h-2.5" />
                                  </button>
                                  {matchCamUrl && (
                                    <button type="button" onClick={() => setQrCamera({ label: `${slot.label} · match ini`, url: matchCamUrl })} className="px-1 rounded bg-sky-500/10 hover:bg-sky-500/20 text-sky-200 text-[9px]" title={`QR khusus match ${slot.label}`}>
                                      M
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </header>
          )}

          <CameraQrCode label={qrCamera?.label} url={qrCamera?.url} onClose={() => setQrCamera(null)} />

          {/* Main Workspace */}
          <ConfirmProvider>
          <main className="relative z-10 flex-1">
            {view === 'hub' && (
              <TournamentHubView
                onCreateNew={handleCreateTournament}
                onOpenTournament={handleOpenTournament}
                onOpenStreamDeck={openStreamDeckView}
                onOpenGlobalSettings={() => setView('settings')}
              />
            )}

            {view === 'wizard' && (
              <TournamentWizardView
                tournament={tournament}
                state={state}
                emit={emit}
                onBackToHub={() => setView('hub')}
                onFinishWizard={() => setView('manage')}
              />
            )}

            {view === 'manage' && (
              <TournamentManageView
                tournament={tournament}
                state={state}
                liveSessions={liveSessions}
                emit={emit}
                onBackToHub={() => setView('hub')}
                onOpenWizard={(targetStep) => {
                  if (targetStep) {
                    emit('tournaments:update', { id: tournament.id, wizardStep: targetStep });
                  }
                  setView('wizard');
                }}
                onStreamMatch={openStreamDeckView}
              />
            )}

            {view === 'settings' && (
              <GlobalSettingsView
                state={state}
                heroes={heroes}
                heroMap={heroMap}
                clockOffset={clockOffset}
                emit={emit}
                onBack={() => setView('hub')}
              />
            )}

            {view === 'stream' && (
              <div>
                {tournament && !isStudioFullscreen && (
                  <div className="w-full px-4 sm:px-6 pt-3.5 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={returnToTournament}
                      className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-xs text-white/75 hover:text-white transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 text-[#d4b675]" />
                      Kembali ke Bagan ({tournament.name})
                    </button>
                  </div>
                )}
                <LiveModeView
                  adminTheme={adminTheme}
                  onToggleAdminTheme={toggleAdminTheme}
                  state={state}
                  tournament={tournament}
                  heroes={heroes}
                  heroMap={heroMap}
                  clockOffset={clockOffset}
                  camStatus={camStatus}
                  emit={emit}
                  isStudioFullscreen={isStudioFullscreen}
                  onEnterFullscreen={enterStreamFullscreen}
                  onExitFullscreen={exitStreamFullscreen}
                  onToggleFullscreen={toggleStreamFullscreen}
                  onBackToManage={
                    tournament
                      ? () => {
                          exitStreamFullscreen();
                          returnToTournament();
                        }
                      : () => {
                          exitStreamFullscreen();
                          setView('hub');
                        }
                  }
                />
              </div>
            )}
          </main>
          </ConfirmProvider>
        </div>
      )}
    </AdminLoginGate>
  );
}
