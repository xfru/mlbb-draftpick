import React from 'react';
import { createPortal } from 'react-dom';
import { QRCodeSVG } from 'qrcode.react';
import { X } from 'lucide-react';

export default function CameraQrCode({ label, url, onClose }) {
  if (!url) return null;
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-label={`QR kamera ${label}`} onClick={onClose}>
      <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#111821] p-5 text-center shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between gap-3 text-left">
          <div>
            <div className="text-sm font-semibold text-white">Kamera {label}</div>
            <div className="mt-1 text-xs text-white/55">Pindai dengan HP yang tersambung ke jaringan server.</div>
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup QR kamera" className="rounded-lg p-2 text-white/70 hover:bg-white/10 hover:text-white"><X size={16} /></button>
        </div>
        <div className="mx-auto mt-5 inline-block rounded-xl bg-white p-3"><QRCodeSVG value={url} size={224} level="M" marginSize={0} /></div>
        <div className="mt-4 break-all rounded-lg bg-white/5 px-3 py-2 text-xs text-white/65">{url}</div>
      </div>
    </div>,
    document.body
  );
}
