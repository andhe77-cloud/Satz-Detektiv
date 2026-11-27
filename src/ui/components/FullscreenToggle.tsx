import React, { useCallback, useEffect, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';

interface FullscreenDocument extends Document {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

function getFullscreenElement(): Element | null {
  if (typeof document === 'undefined') return null;
  const doc = document as FullscreenDocument;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

function checkFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDocument;
  const root = document.documentElement as FullscreenElement;
  const hasApi = Boolean(root.requestFullscreen || root.webkitRequestFullscreen);
  if (!hasApi) return false;
  if (typeof doc.fullscreenEnabled === 'boolean') return doc.fullscreenEnabled;
  if (typeof doc.webkitFullscreenEnabled === 'boolean') return doc.webkitFullscreenEnabled;
  return true;
}

export function useFullscreen() {
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => Boolean(getFullscreenElement()));
  const [isSupported, setIsSupported] = useState<boolean>(() => checkFullscreenSupported());
  const [errorHint, setErrorHint] = useState<string | null>(null);

  useEffect(() => {
    setIsSupported(checkFullscreenSupported());
    setIsFullscreen(Boolean(getFullscreenElement()));

    const onChange = () => {
      setIsFullscreen(Boolean(getFullscreenElement()));
      setErrorHint(null);
    };

    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      document.removeEventListener('webkitfullscreenchange', onChange);
    };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    setErrorHint(null);
    const doc = document as FullscreenDocument;
    const root = document.documentElement as FullscreenElement;

    try {
      if (getFullscreenElement()) {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
        return;
      }

      if (root.requestFullscreen) {
        try {
          await root.requestFullscreen({ navigationUI: 'hide' });
        } catch {
          await root.requestFullscreen();
        }
      } else if (root.webkitRequestFullscreen) {
        await root.webkitRequestFullscreen();
      } else {
        setErrorHint('Vollbild wird in diesem Browser leider nicht direkt unterstützt.');
      }
    } catch {
      setErrorHint('Vollbild konnte in dieser Ansicht nicht aktiviert werden.');
    }
  }, []);

  return { isFullscreen, isSupported, toggleFullscreen, errorHint };
}

interface FullscreenButtonProps {
  variant?: 'header' | 'settings';
}

export const FullscreenButton: React.FC<FullscreenButtonProps> = ({ variant = 'header' }) => {
  const { isFullscreen, isSupported, toggleFullscreen, errorHint } = useFullscreen();

  if (variant === 'settings') {
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-[#241C16] dark:text-[#F2ECE1]">Vollbildmodus</div>
            <div className="text-xs text-[#6A5A4C] dark:text-[#B9AA98]">
              {isSupported
                ? 'Blendet Browser- und Tablet-Leisten für ungestörtes Lesen aus'
                : 'Tipp: Über „Zum Home-Bildschirm“ startet die App ohne Browser-Leiste'}
            </div>
          </div>
          {isSupported && (
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-pressed={isFullscreen}
              className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors ${
                isFullscreen
                  ? 'border-[#266B47] bg-[#EAF5EE] dark:bg-[#193325] text-[#1E5B3A] dark:text-[#7CD3A2]'
                  : 'border-[#DED4C3] dark:border-[#3A312A] bg-[#EFE8DA] dark:bg-[#2B241F] text-[#241C16] dark:text-[#F2ECE1] hover:bg-[#E5DBC7] dark:hover:bg-[#382F28]'
              }`}
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="w-4 h-4 text-[#9B2C2C] dark:text-[#E06C65]" aria-hidden="true" />
              )}
              <span>{isFullscreen ? 'Vollbild beenden' : 'Vollbild an'}</span>
            </button>
          )}
        </div>
        {errorHint && (
          <p className="text-xs text-[#9B2C2C] dark:text-[#F2918B]">{errorHint}</p>
        )}
      </div>
    );
  }

  if (!isSupported) return null;

  return (
    <button
      type="button"
      onClick={toggleFullscreen}
      aria-pressed={isFullscreen}
      aria-label={isFullscreen ? 'Vollbild beenden' : 'Vollbild aktivieren'}
      title={isFullscreen ? 'Vollbild beenden' : 'Vollbild aktivieren'}
      className={`min-h-[40px] px-2.5 sm:px-3 py-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
        isFullscreen
          ? 'border-[#266B47] bg-[#EAF5EE] dark:bg-[#193325] text-[#1E5B3A] dark:text-[#7CD3A2]'
          : 'border-[#DED4C3] dark:border-[#3A312A] bg-[#FFFDF8] dark:bg-[#221D19] text-[#241C16] dark:text-[#F2ECE1] hover:bg-[#EFE8DA] dark:hover:bg-[#2B241F]'
      }`}
    >
      {isFullscreen ? (
        <Minimize2 className="w-4 h-4" aria-hidden="true" />
      ) : (
        <Maximize2 className="w-4 h-4 text-[#9B2C2C] dark:text-[#E06C65]" aria-hidden="true" />
      )}
      <span className="hidden sm:inline">{isFullscreen ? 'Normal' : 'Vollbild'}</span>
    </button>
  );
};
