import React, { useEffect, useState } from 'react';
import ThemeButton from './ThemeButton.jsx';
import { Link } from 'react-router-dom';
import { Lock, ArrowRight, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { useDraft } from '../context/DraftContext.jsx';
import { getAdminToken, setAdminToken, clearAdminToken } from '../utils/adminAuth.js';

export default function AdminLoginGate({
  onAuthenticated,
  title = 'Admin',
  accentTitle = 'Control',
  subtitle = 'Masukkan PIN Admin untuk mengelola kompetisi, Draft Pick, Kamera & Stream Deck OBS.',
  theme,
  onToggleTheme,
  children
}) {
  const { authenticateSocket } = useDraft() || {};
  const [status, setStatus] = useState('checking');
  const [authEnabled, setAuthEnabled] = useState(true);
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const verifySession = () => {
      const token = getAdminToken();
      fetch('/api/auth/status', {
        headers: token ? { 'x-admin-token': token } : {}
      })
        .then((r) => {
          if (!r.ok) throw new Error('Auth check failed');
          return r.json();
        })
        .then(async (data) => {
          setAuthEnabled(Boolean(data.enabled));
          if (!data.enabled || data.authenticated) {
            if (token && authenticateSocket) {
              await authenticateSocket(token);
            }
            setError('');
            setStatus('open');
            onAuthenticated?.({ enabled: Boolean(data.enabled) });
          } else {
            if (token) clearAdminToken();
            setStatus('locked');
          }
        })
        .catch(() => {
          // Fail-closed without erasing saved token on transient network error
          setError('Gagal memeriksa sesi admin. Pastikan server aktif lalu coba lagi.');
          setStatus('locked');
        });
    };

    verifySession();

    // Sync login & logout across all open admin/camera/draft tabs immediately
    const onStorage = (e) => {
      if (e.key !== 'kg2_admin_token') return;
      if (!e.newValue) {
        setStatus('locked');
      } else {
        verifySession();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!pin.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: pin.trim() })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'PIN / Password Admin salah.');
        return;
      }
      if (data.token) {
        setAdminToken(data.token);
        if (authenticateSocket) {
          await authenticateSocket(data.token);
        }
      }
      setStatus('open');
      onAuthenticated?.({ enabled: authEnabled });
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setSubmitting(false);
    }
  };

  if (status === 'checking') {
    return (
      <div data-theme={theme} className={`${theme ? 'admin-login-shell ' : ''}min-h-screen admin-bg-canvas text-white/50 flex items-center justify-center font-mono text-xs uppercase tracking-widest`}>
        MEMERIKSA AKSES ADMIN...
      </div>
    );
  }

  if (status === 'open') {
    return children;
  }

  return (
    <div data-theme={theme} className={`${theme ? 'admin-login-shell ' : ''}relative min-h-screen admin-bg-canvas text-[#f1f3f5] flex items-center justify-center p-6 overflow-hidden`}>
      <div
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[640px] h-[300px] rounded-full opacity-20 blur-3xl"
        style={{
          background:
            theme
              ? 'radial-gradient(ellipse at center, rgba(148,163,184,0.16) 0%, transparent 75%)'
              : 'radial-gradient(ellipse at center, rgba(37,196,113,0.3) 0%, rgba(212,182,117,0.14) 55%, transparent 75%)'
        }}
      />

      <div className={`${theme ? 'admin-login-card ' : ''}relative z-10 w-full max-w-sm rounded-2xl admin-bg-surface border border-white/[0.09] shadow-[0_24px_80px_rgba(0,0,0,0.65)] p-7 space-y-6`}>
        <div className="text-center space-y-2.5">
          {!theme && <div className="inline-flex items-baseline gap-1">
            <span className="text-lg font-semibold tracking-[-0.03em] text-white">KG2</span>
            <span className="font-editorial italic text-xl text-[#d4b675]">esports</span>
          </div>}

          <div>
            <h1 className="text-xl font-medium tracking-[-0.02em] text-white">
              {title} <span className="font-editorial italic text-[#25c471]">{accentTitle}</span>
            </h1>
            <p className="text-xs text-white/50 mt-1 leading-relaxed">
              {subtitle}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[11px] text-white/60 flex items-center gap-1.5">
              <Lock className="w-3 h-3 text-[#d4b675]" />
              PIN / Password Admin
            </label>
            <div className="relative">
              <input
                type={showPin ? 'text' : 'password'}
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                autoFocus
                placeholder="Masukkan PIN Admin"
                className="f-input w-full px-4 py-2.5 pr-10 text-sm placeholder:text-white/30"
              />
              <button
                type="button"
                aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                onClick={() => setShowPin((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/45 hover:text-white"
              >
                {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {error && <p className="text-xs text-rose-400">{error}</p>}
          </div>

          <button
            type="submit"
            disabled={submitting || !pin.trim()}
            className={`${theme ? 'admin-primary-button ' : 'f-btn-light '}w-full py-2.5 text-xs disabled:opacity-40 flex items-center justify-center gap-2`}
          >
            {submitting ? 'Memverifikasi...' : 'Masuk Studio Admin'}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>

        <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between text-[11px] text-white/45">
          {onToggleTheme ? <ThemeButton theme={theme} onToggle={onToggleTheme} /> : <span>Single Admin Gate</span>}
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-[#d4b675] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3 h-3" />
            Beranda Publik
          </Link>
        </div>
      </div>
    </div>
  );
}
