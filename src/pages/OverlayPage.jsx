import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useDraft } from '../context/DraftContext.jsx';
import OverlayCanvas from '../components/OverlayCanvas.jsx';
import PersistentCameraAudio from '../components/PersistentCameraAudio.jsx';

export default function OverlayPage() {
  const { state, heroMap, clockOffset } = useDraft();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const previewBackdrop = params.get('preview') === '1';
  const overrideTemplate = params.get('template') || null;
  const overrideScene = params.get('scene') || null;

  useEffect(() => {
    if (!previewBackdrop) {
      document.documentElement.classList.add('obs-transparent');
    } else {
      document.documentElement.classList.remove('obs-transparent');
    }
    document.title = 'OBS Overlay — KG2 Clash Draft Pick';
    return () => {
      document.documentElement.classList.remove('obs-transparent');
    };
  }, [previewBackdrop]);

  return (
    <div className="w-screen h-screen overflow-hidden bg-transparent">
      {state && (
        <PersistentCameraAudio
          state={state}
          onlyWhenVisible={false}
          showUnlockPrompt={true}
        />
      )}
      <OverlayCanvas
        state={state}
        heroMap={heroMap}
        clockOffset={clockOffset}
        previewBackdrop={previewBackdrop}
        overrideTemplate={overrideTemplate}
        overrideScene={overrideScene}
        enableSfx={true}
      />
    </div>
  );
}
