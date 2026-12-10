import React, { useRef, useState } from 'react';
import { FileSpreadsheet, Download, Upload, Check, AlertCircle } from 'lucide-react';
import { adminFetch } from '../utils/adminAuth.js';

export default function ExcelSyncBar({ compact = false }) {
  const fileRef = useRef(null);
  const [downloading, setDownloading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [status, setStatus] = useState(null); // { type: 'ok' | 'err', msg: string }

  const handleDownloadTemplate = async () => {
    setDownloading(true);
    setStatus(null);
    try {
      const res = await adminFetch('/api/excel/template');
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Gagal mengunduh template Excel.');
      }
      const blob = await res.blob();
      const disp = res.headers.get('content-disposition') || '';
      const match = disp.match(/filename="([^"]+)"/i);
      const filename = match?.[1] || 'KG2-Tournament-Template.xlsx';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatus({
        type: 'ok',
        msg: `Template "${filename}" berhasil diunduh (berisi sheet Tim & Player, Player & Role [EXP/Jungle/Mid/Gold/Roam], Jadwal & BO, dan Panduan).`
      });
    } catch (err) {
      setStatus({ type: 'err', msg: err.message });
    } finally {
      setDownloading(false);
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setStatus(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await adminFetch('/api/excel/import', {
        method: 'POST',
        body: fd
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Gagal mengimpor file Excel.');
      }
      setStatus({
        type: 'ok',
        msg: `Sinkron otomatis berhasil! ${data.teamsCount} Tim (${data.playersCount} Player + Role) & ${data.schedulesCount} Jadwal Match/BO langsung diperbarui ke Turnamen & OBS.`
      });
    } catch (err) {
      setStatus({ type: 'err', msg: err.message });
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div
      className={`bg-[#0b0f0d] border border-[#25c471]/30 ${
        compact ? 'p-3.5' : 'p-4'
      } space-y-2.5`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 bg-[#25c471]/15 border border-[#25c471]/40 flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-4 h-4 text-[#4be392]" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold uppercase tracking-wider text-white">
              Sinkron Otomatis Data Excel (.xlsx / .csv)
            </div>
            <p className="text-[11px] text-white/50">
              Edit data Tim, Player + Role (<strong>EXP · Jungle · Mid · Gold · Roam</strong>), Jadwal Match &amp; BO di Excel lalu upload untuk sinkron langsung ke OBS.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-semibold text-white transition disabled:opacity-45"
          >
            <Download className="w-3.5 h-3.5 text-[#d4b675]" />
            <span>{downloading ? 'Menyiapkan...' : 'Download Template Excel'}</span>
          </button>

          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#25c471] hover:bg-[#34d982] text-[#060807] text-xs font-extrabold cursor-pointer transition">
            <Upload className="w-3.5 h-3.5" />
            <span>{importing ? 'Menyinkronkan...' : 'Import & Sinkron Excel'}</span>
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              disabled={importing}
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {status && (
        <div
          className={`flex items-center gap-2 text-[11.5px] px-3 py-2 border ${
            status.type === 'ok'
              ? 'bg-[#25c471]/12 border-[#25c471]/40 text-[#4be392]'
              : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
          }`}
        >
          {status.type === 'ok' ? (
            <Check className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{status.msg}</span>
        </div>
      )}
    </div>
  );
}
