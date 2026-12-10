import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Link2,
  Copy,
  Check,
  ExternalLink,
  ArrowLeft,
  LogOut,
  Globe
} from 'lucide-react';
import { useDraft } from '../context/DraftContext.jsx';
import AdminLoginGate from '../components/AdminLoginGate.jsx';
import TournamentHubView from '../components/TournamentHubView.jsx';
import TournamentWizardView from '../components/TournamentWizardView.jsx';
import TournamentManageView from '../components/TournamentManageView.jsx';
import GlobalSettingsView from '../components/GlobalSettingsView.jsx';
import LiveModeView from '../components/LiveModeView.jsx';
import { adminFetch, clearAdminToken } from '../utils/adminAuth.js';

export default function AdminPage() {
  const {
    connected,
    state,
    heroes,
    heroMap,
    tournament,
    clockOffset,
    camStatus,
    emit,
    logoutSocket
  } = useDraft();

  const VALID_VIEWS = ['hub', 'wizard', 'manage', 'stream', 'settings'];
  const [view, setView] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromUrl = params.get('view');
      if (fromUrl && VALID_VIEWS.includes(fromUrl)) return fromUrl;
      const saved = window.localStorage.getItem('kg2_admin_view');
      if (saved && VALID_VIEWS.includes(saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return 'hub';
  }); // 'hub' | 'wizard' | 'manage' | 'stream' | 'settings'
  const [authEnabled, setAuthEnabled] = useState(false);
  const [isAdminReady, setIsAdminReady] = useState(false);
  const [showLinks, setShowLinks] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');
  const [networkInfo, setNetworkInfo] = useState({ port: 3000, httpsPort: 3443, ips: [] });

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

  const handleCreateTournament = () => {
    emit(
      'tournaments:create',
      {
        name: 'KG2 NEW TOURNAMENT',
        visibility: 'private',
        status: 'setup',
        wizardStep: 1,
        teamCount: 8,
        config: {
          enableGroupStage: true,
          groupCount: 2,
          enableRunnerUpQual: false,
          playoffSize: 4,
          playoffFormat: 'double'
        }
      },
      (res) => {
        if (res?.ok) setView('wizard');
      }
    );
  };

  const handleOpenTournament = (summary) => {
    const nextView =
      summary.status === 'setup' || summary.status === 'draw' ? 'wizard' : 'manage';
    emit('tournaments:select', { id: summary.id });
    setView(nextView);
  };

  const baseOrigin =
    window.location.port === '5173'
      ? `http://localhost:${networkInfo.port || 3000}`
      : window.location.origin;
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
      label: 'OBS Browser Source (1920×1080)',
      url: `${baseOrigin}/overlay`,
      href: '/overlay'
    },
    {
      key: 'draft',
      label: 'Operator Draft Ke-2 (/draft-only)',
      url: `${baseOrigin}/draft-only`,
      href: '/draft-only'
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
      onAuthenticated={({ enabled }) => {
        setAuthEnabled(enabled);
        setIsAdminReady(true);
      }}
    >
      {!state ? (
        <div className="min-h-screen bg-[#080a09] text-white/50 flex items-center justify-center font-mono text-xs uppercase tracking-widest">
          MENGHUBUNGKAN KE KG2 STUDIO...
        </div>
      ) : (
        <div className="relative min-h-screen w-full bg-[#080a09] text-[#f3f3f1] flex flex-col overflow-x-clip">
          {/* Subtle Top Ambient Emerald + Gold Mist */}
          <div
            className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[360px] rounded-full opacity-25 blur-3xl"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(22,168,92,0.3) 0%, rgba(202,171,104,0.16) 50%, transparent 75%)'
            }}
          />

          {/* Top Navigation Bar (100% Unified with Landing Page) */}
          <header className="sticky top-0 z-40 h-16 bg-[#080a09]/85 backdrop-blur-md border-b border-white/[0.07] px-6 sm:px-10">
            <div className="max-w-[1440px] h-full mx-auto flex items-center justify-between gap-4">
              {/* Left: KG2 esports Wordmark */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setView('hub')}
                  className="flex items-baseline gap-1 text-left"
                >
                  <span className="text-[19px] font-semibold tracking-[-0.03em] text-white">
                    KG2
                  </span>
                  <span className="font-editorial italic text-[21px] text-[#c8ab6a]">
                    esports
                  </span>
                </button>
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/[0.04] border border-white/10 text-[10.5px] text-white/65">
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: connected ? '#25c471' : '#d4b675' }}
                  />
                  Studio
                </span>
              </div>

              {/* Center: Pill Menu (Matching Landing Page Pill Bar) */}
              <nav className="flex items-center gap-1 sm:gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setView('hub')}
                  className={`px-3.5 py-1.5 rounded-full transition-colors ${isTournamentSection
                      ? 'border border-white/20 bg-white/[0.06] text-white font-medium'
                      : 'text-white/60 hover:text-white'
                    }`}
                >
                  Kompetisi
                </button>

                <button
                  type="button"
                  onClick={() => setView('stream')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full transition-colors ${view === 'stream'
                      ? 'border border-[#25c471]/45 bg-[#12a859]/20 text-[#4be392] font-medium'
                      : 'text-white/60 hover:text-white'
                    }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#25c471]" />
                  Stream Deck
                </button>

                <button
                  type="button"
                  onClick={() => setView('settings')}
                  className={`px-3.5 py-1.5 rounded-full transition-colors ${view === 'settings'
                      ? 'border border-white/20 bg-white/[0.06] text-white font-medium'
                      : 'text-white/60 hover:text-white'
                    }`}
                >
                  Pengaturan
                </button>
              </nav>

              {/* Right: Public Landing + Links Popover + Logout */}
              <div className="flex items-center gap-2 relative">
                <Link
                  to="/"
                  target="_blank"
                  className="hidden md:inline-flex items-center gap-1.5 text-xs text-white/65 hover:text-white mr-2 transition-colors"
                >
                  <Globe className="w-3.5 h-3.5 text-[#c8ab6a]" />
                  Portal Publik
                </Link>

                <button
                  type="button"
                  onClick={() => setShowLinks((v) => !v)}
                  className="f-btn-dark inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs"
                >
                  <Link2 className="w-3.5 h-3.5 text-[#d4b675]" />
                  <span className="hidden sm:inline">Links</span>
                </button>

                {authEnabled && (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-8 h-8 rounded-full bg-white/[0.04] hover:bg-white/[0.1] border border-white/15 flex items-center justify-center text-white/65 hover:text-white transition-colors"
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
                    <div className="absolute right-0 top-12 z-50 w-80 bg-[#0f1311] border border-white/[0.12] rounded-[20px] p-4 space-y-2.5">
                      <div className="f-eyebrow px-1">TAUTAN SIARAN &amp; PUBLIK</div>
                      {links.map((item) => (
                        <div
                          key={item.key}
                          className="p-3 rounded-[14px] bg-black/40 border border-white/[0.07] space-y-1"
                        >
                          <div className="text-[11px] font-medium text-white/85">
                            {item.label}
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] text-white/45 truncate">
                              {item.url}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => copyText(item.url, item.key)}
                                className="w-7 h-7 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 flex items-center justify-center text-white"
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
                                className="w-7 h-7 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 flex items-center justify-center text-white"
                              >
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </header>

          {/* Main Workspace */}
          <main className="relative z-10 flex-1">
            {view === 'hub' && (
              <TournamentHubView
                onCreateNew={handleCreateTournament}
                onOpenTournament={handleOpenTournament}
                onOpenStreamDeck={() => setView('stream')}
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
                emit={emit}
                onBackToHub={() => setView('hub')}
                onOpenWizard={(targetStep) => {
                  if (targetStep) {
                    emit('tournaments:update', { id: tournament.id, wizardStep: targetStep });
                  }
                  setView('wizard');
                }}
                onStreamMatch={() => setView('stream')}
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
                {tournament && (
                  <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-4 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setView('manage')}
                      className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-xs text-white/75 hover:text-white transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 text-[#d4b675]" />
                      Kembali ke Bagan ({tournament.name})
                    </button>
                  </div>
                )}
                <LiveModeView
                  state={state}
                  tournament={tournament}
                  heroes={heroes}
                  heroMap={heroMap}
                  clockOffset={clockOffset}
                  camStatus={camStatus}
                  emit={emit}
                />
              </div>
            )}
          </main>
        </div>
      )}
    </AdminLoginGate>
  );
}
