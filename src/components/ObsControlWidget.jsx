import React, { useEffect, useRef, useState } from 'react';
import { Radio, Circle, Square, Settings2, Activity, Unlink, CheckCircle2, X } from 'lucide-react';
import { ObsWebSocketClient } from '../utils/obsWebSocket.js';
import { useConfirm } from './ConfirmDialog.jsx';

const getStorageKey = () => {
  const params = new URLSearchParams(window.location.search);
  const tournamentId = params.get('tournamentId');
  const matchId = params.get('matchId');
  return tournamentId && matchId
    ? `kg2_obs_ws_cfg:${tournamentId}:${matchId}`
    : 'kg2_obs_ws_cfg';
};

function formatMs(ms = 0) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

export default function ObsControlWidget({ onToast }) {
  const confirm = useConfirm();
  const clientRef = useRef(null);
  if (!clientRef.current) {
    clientRef.current = new ObsWebSocketClient();
  }

  const [open, setOpen] = useState(false);
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  const [url, setUrl] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(getStorageKey()) || '{}').url || 'ws://127.0.0.1:4455';
    } catch {
      return 'ws://127.0.0.1:4455';
    }
  });
  const [password, setPassword] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(getStorageKey()) || '{}').password || '';
    } catch {
      return '';
    }
  });

  const [streamStatus, setStreamStatus] = useState({ active: false, duration: 0, skipped: 0, total: 0 });
  const [recordStatus, setRecordStatus] = useState({ active: false, duration: 0 });
  const [stats, setStats] = useState({ fps: 0, cpu: 0 });
  const [scenes, setScenes] = useState([]);
  const [currentScene, setCurrentScene] = useState('');

  useEffect(() => {
    const client = clientRef.current;
    client.onStateChange = (isConn) => {
      setConnected(isConn);
      if (!isConn) {
        setStreamStatus({ active: false, duration: 0, skipped: 0, total: 0 });
        setRecordStatus({ active: false, duration: 0 });
      }
    };
    return () => {
      client.disconnect();
    };
  }, []);

  const refreshObsData = async () => {
    const c = clientRef.current;
    if (!c?.connected) return;
    try {
      const [st, rec, sys, sc] = await Promise.all([
        c.call('GetStreamStatus'),
        c.call('GetRecordStatus'),
        c.call('GetStats'),
        c.call('GetSceneList')
      ]);
      setStreamStatus({
        active: Boolean(st.outputActive),
        duration: Number(st.outputDuration) || 0,
        skipped: Number(st.outputSkippedFrames) || 0,
        total: Number(st.outputTotalFrames) || 0
      });
      setRecordStatus({
        active: Boolean(rec.outputActive),
        duration: Number(rec.outputDuration) || 0
      });
      setStats({
        fps: Math.round(Number(sys.activeFps) || 0),
        cpu: Number(sys.cpuUsage || 0).toFixed(1)
      });
      if (Array.isArray(sc.scenes)) {
        setScenes(sc.scenes.map((x) => x.sceneName).reverse());
        setCurrentScene(sc.currentProgramSceneName || '');
      }
    } catch {}
  };

  useEffect(() => {
    if (!connected) return;
    refreshObsData();
    const id = setInterval(refreshObsData, 2000);
    return () => clearInterval(id);
  }, [connected]);

  const handleConnect = async (e) => {
    e?.preventDefault();
    setConnecting(true);
    setErrMsg('');
    try {
      localStorage.setItem(getStorageKey(), JSON.stringify({ url: url.trim(), password }));
    } catch {}
    try {
      await clientRef.current.connect(url.trim(), password);
      setConnected(true);
      onToast?.('Terhubung ke OBS Studio WebSocket!');
    } catch (err) {
      setErrMsg(err?.message || 'Gagal terhubung ke OBS.');
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnect = () => {
    clientRef.current.disconnect();
    setConnected(false);
    onToast?.('Koneksi OBS WebSocket diputus.');
  };

  const handleToggleStream = async () => {
    if (!connected) return;
    if (streamStatus.active) {
      const ok = await confirm({
        title: 'Hentikan Live Stream OBS?',
        message: 'Siaran langsung ke YouTube/platform aktif di OBS akan dihentikan sekarang.',
        confirmText: 'Ya, Stop Live',
        variant: 'danger'
      });
      if (!ok) return;
      await clientRef.current.call('StopStream').catch(() => {});
      onToast?.('Live Stream OBS dihentikan.');
    } else {
      await clientRef.current.call('StartStream').catch(() => {});
      onToast?.('Live Stream OBS dimulai — ON AIR!');
    }
    setTimeout(refreshObsData, 500);
  };

  const handleToggleRecord = async () => {
    if (!connected) return;
    if (recordStatus.active) {
      await clientRef.current.call('StopRecord').catch(() => {});
      onToast?.('Rekaman OBS disimpan.');
    } else {
      await clientRef.current.call('StartRecord').catch(() => {});
      onToast?.('Rekaman OBS dimulai.');
    }
    setTimeout(refreshObsData, 500);
  };

  const handleSwitchObsScene = async (sceneName) => {
    if (!connected) return;
    await clientRef.current.call('SetCurrentProgramScene', { sceneName }).catch(() => {});
    setCurrentScene(sceneName);
    onToast?.(`Scene OBS berpindah ke "${sceneName}"`);
  };

  const dropPct =
    streamStatus.total > 0 ? ((streamStatus.skipped / streamStatus.total) * 100).toFixed(1) : '0.0';

  return (
    <div className="relative">
      {/* Compact Top-Bar Pill */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center gap-1.5 border text-xs font-mono font-bold px-3 py-2 transition ${
          connected && streamStatus.active
            ? 'bg-rose-600/25 border-rose-500 text-rose-100'
            : connected
              ? 'bg-[#12a859]/20 border-[#25c471]/55 text-[#4be392]'
              : 'bg-white/[0.04] hover:bg-white/[0.09] border-white/15 text-white/75'
        }`}
        title="Kontrol Start/Stop Live YouTube, Record & Kesehatan FPS langsung dari OBS WebSocket"
      >
        {connected && streamStatus.active ? (
          <>
            <Radio className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
            <span>OBS LIVE · {formatMs(streamStatus.duration)}</span>
            <span className="text-[10px] text-white/70 hidden sm:inline">({stats.fps}fps)</span>
          </>
        ) : connected ? (
          <>
            <CheckCircle2 className="w-3.5 h-3.5 text-[#4be392]" />
            <span>OBS READY ({stats.fps}fps)</span>
          </>
        ) : (
          <>
            <Settings2 className="w-3.5 h-3.5 text-[#d4b675]" />
            <span>OBS Control</span>
          </>
        )}
      </button>

      {/* Popover Deck */}
      {open && (
        <div className="absolute right-0 top-full mt-2 z-50 w-[340px] admin-bg-surface border border-white/20 shadow-[0_24px_60px_rgba(0,0,0,0.9)] p-4 space-y-3.5">
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2 font-mono text-[11px] font-black uppercase tracking-wider text-white">
              <Activity className="w-4 h-4 text-[#4be392]" />
              OBS WebSocket Control
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-white/50 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {!connected ? (
            <form onSubmit={handleConnect} className="space-y-2.5 text-xs">
              <div className="space-y-1">
                <label className="font-mono text-[10px] uppercase text-white/50">
                  Alamat WebSocket OBS
                </label>
                <input
                  type="text"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="ws://127.0.0.1:4455"
                  className="w-full admin-bg-canvas border border-white/15 px-2.5 py-1.5 font-mono text-xs text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="font-mono text-[10px] uppercase text-white/50">
                  Password WebSocket (Opsional)
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Kosongkan jika auth dimatikan di OBS"
                  className="w-full admin-bg-canvas border border-white/15 px-2.5 py-1.5 font-mono text-xs text-white"
                />
              </div>
              {errMsg && (
                <div className="p-2 bg-rose-500/15 border border-rose-400/40 text-[11px] text-rose-200 leading-snug">
                  {errMsg}
                </div>
              )}
              <button
                type="submit"
                disabled={connecting}
                className="w-full py-2 bg-[#25c471] hover:bg-[#34d982] disabled:opacity-45 text-[#060807] font-mono text-xs font-black uppercase"
              >
                {connecting ? 'Menghubungkan...' : 'Hubungkan ke OBS Studio'}
              </button>
              <p className="text-[10.5px] text-white/45 leading-relaxed pt-1">
                Cara aktifkan di OBS: menu <b>Tools → WebSocket Server Settings</b> → centang <b>Enable WebSocket server</b> (Port 4455).
              </p>
            </form>
          ) : (
            <div className="space-y-3">
              {/* Telemetry Strip */}
              <div className="grid grid-cols-3 gap-1.5 font-mono text-center">
                <div className="p-2 admin-bg-canvas border border-white/10">
                  <div className="text-[9px] text-white/45">FPS</div>
                  <div className="text-sm font-black text-[#4be392]">{stats.fps}</div>
                </div>
                <div className="p-2 admin-bg-canvas border border-white/10">
                  <div className="text-[9px] text-white/45">CPU</div>
                  <div className="text-sm font-black text-white">{stats.cpu}%</div>
                </div>
                <div className="p-2 admin-bg-canvas border border-white/10">
                  <div className="text-[9px] text-white/45">DROP</div>
                  <div
                    className={`text-sm font-black ${
                      Number(dropPct) > 2 ? 'text-rose-400' : 'text-[#d4b675]'
                    }`}
                  >
                    {dropPct}%
                  </div>
                </div>
              </div>

              {/* Start/Stop Stream & Record Buttons */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleToggleStream}
                  className={`py-2.5 px-3 font-mono text-[11px] font-black uppercase inline-flex items-center justify-center gap-1.5 border transition ${
                    streamStatus.active
                      ? 'bg-rose-600 hover:bg-rose-500 border-rose-400 text-white'
                      : 'bg-[#25c471] hover:bg-[#34d982] border-[#25c471] text-[#060807]'
                  }`}
                >
                  {streamStatus.active ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" />
                      Stop Live
                    </>
                  ) : (
                    <>
                      <Radio className="w-3.5 h-3.5" />
                      Go Live YT
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleToggleRecord}
                  className={`py-2.5 px-3 font-mono text-[11px] font-bold uppercase inline-flex items-center justify-center gap-1.5 border transition ${
                    recordStatus.active
                      ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                      : 'bg-white/[0.05] hover:bg-white/[0.12] border-white/15 text-white'
                  }`}
                >
                  <Circle
                    className={`w-3.5 h-3.5 ${
                      recordStatus.active ? 'fill-rose-500 text-rose-500 animate-pulse' : ''
                    }`}
                  />
                  {recordStatus.active ? formatMs(recordStatus.duration) : 'Record'}
                </button>
              </div>

              {/* OBS Native Scene Switcher */}
              {scenes.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-white/10">
                  <div className="font-mono text-[9.5px] uppercase text-white/45">
                    Scene OBS ({scenes.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {scenes.map((sc) => (
                      <button
                        key={sc}
                        type="button"
                        onClick={() => handleSwitchObsScene(sc)}
                        className={`px-2 py-1 font-mono text-[10px] border transition ${
                          currentScene === sc
                            ? 'bg-[#25c471]/20 border-[#25c471]/60 text-[#4be392] font-bold'
                            : 'admin-bg-canvas border-white/12 text-white/65 hover:text-white'
                        }`}
                      >
                        {sc}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleDisconnect}
                className="w-full py-1.5 bg-white/[0.04] hover:bg-rose-500/20 border border-white/10 text-white/60 hover:text-rose-200 font-mono text-[10px] uppercase inline-flex items-center justify-center gap-1.5"
              >
                <Unlink className="w-3 h-3" />
                Putuskan OBS WebSocket
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
