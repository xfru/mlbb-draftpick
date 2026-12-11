import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { DraftProvider } from './context/DraftContext.jsx';
import { ConfirmProvider } from './components/ConfirmDialog.jsx';
import AdminPage from './pages/AdminPage.jsx';
import OverlayPage from './pages/OverlayPage.jsx';
import VerticalOverlayPage from './pages/VerticalOverlayPage.jsx';
import CameraSenderPage from './pages/CameraSenderPage.jsx';
import PublicTournamentPage from './pages/PublicTournamentPage.jsx';
import LandingPage from './pages/LandingPage.jsx';
import DraftOnlyPage from './pages/DraftOnlyPage.jsx';
import MultiviewPage from './pages/MultiviewPage.jsx';

export default function App() {
  return (
    <DraftProvider>
      <ConfirmProvider>
        <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/t/:slug" element={<PublicTournamentPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/overlay" element={<OverlayPage />} />
          <Route path="/overlay-vertical" element={<VerticalOverlayPage />} />
          <Route path="/cam/:slot" element={<CameraSenderPage />} />
          <Route path="/public" element={<PublicTournamentPage />} />
          <Route path="/tournament" element={<PublicTournamentPage />} />
          <Route path="/draft-only" element={<DraftOnlyPage />} />
          <Route path="/multiview" element={<MultiviewPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ConfirmProvider>
    </DraftProvider>
  );
}

