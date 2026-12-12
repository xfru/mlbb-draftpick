import React from 'react';
import { Moon, Sun } from 'lucide-react';

export default function ThemeButton({ theme, onToggle }) {
  const light = theme === 'light';
  const Icon = light ? Moon : Sun;
  return (
    <button type="button" onClick={onToggle} aria-label="Tema terang" aria-pressed={light}
      title={light ? 'Ganti ke tema gelap' : 'Ganti ke tema terang'}
      className="admin-theme-toggle inline-flex items-center justify-center gap-2 px-3 py-2 text-xs">
      <Icon size={15} aria-hidden="true" />
      <span>{light ? 'Gelap' : 'Terang'}</span>
    </button>
  );
}
