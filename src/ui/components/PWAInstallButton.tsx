import React, { useEffect, useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let globalDeferredPrompt: BeforeInstallPromptEvent | null = null;
let globalInstalled = false;
let listenerInitialized = false;
const subscribers = new Set<() => void>();

function notifySubscribers() {
  subscribers.forEach((fn) => fn());
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export function initPWAInstallListener() {
  if (typeof window === 'undefined' || listenerInitialized) return;
  listenerInitialized = true;
  globalInstalled = detectStandalone();

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    globalDeferredPrompt = e as BeforeInstallPromptEvent;
    notifySubscribers();
  });

  window.addEventListener('appinstalled', () => {
    globalInstalled = true;
    globalDeferredPrompt = null;
    notifySubscribers();
  });
}

function detectPlatforms() {
  if (typeof window === 'undefined') {
    return { isIOS: false, isAndroid: false, isSingleFile: false };
  }
  const ua = window.navigator.userAgent.toLowerCase();
  const isIPadOS =
    window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1;
  const isIOS = /iphone|ipad|ipod/.test(ua) || isIPadOS;
  const isAndroid = /android/.test(ua);
  const isSingleFile = window.location.protocol === 'file:';
  return { isIOS, isAndroid, isSingleFile };
}

export function usePWAInstall() {
  initPWAInstallListener();

  const [, setTick] = useState(0);
  const [platforms, setPlatforms] = useState(() => detectPlatforms());

  useEffect(() => {
    setPlatforms(detectPlatforms());
    globalInstalled = detectStandalone();

    const update = () => setTick((t) => t + 1);
    subscribers.add(update);

    const mqlStandalone = window.matchMedia('(display-mode: standalone)');
    const mqlFullscreen = window.matchMedia('(display-mode: fullscreen)');
    const onDisplayChange = () => {
      globalInstalled = detectStandalone();
      update();
    };
    mqlStandalone.addEventListener?.('change', onDisplayChange);
    mqlFullscreen.addEventListener?.('change', onDisplayChange);

    return () => {
      subscribers.delete(update);
      mqlStandalone.removeEventListener?.('change', onDisplayChange);
      mqlFullscreen.removeEventListener?.('change', onDisplayChange);
    };
  }, []);

  const install = async () => {
    if (!globalDeferredPrompt) return false;
    await globalDeferredPrompt.prompt();
    const { outcome } = await globalDeferredPrompt.userChoice;
    if (outcome === 'accepted') {
      globalInstalled = true;
      globalDeferredPrompt = null;
      notifySubscribers();
      return true;
    }
    return false;
  };

  return {
    isInstallable: Boolean(globalDeferredPrompt),
    isInstalled: globalInstalled,
    isIOS: platforms.isIOS,
    isAndroid: platforms.isAndroid,
    isSingleFile: platforms.isSingleFile,
    install,
  };
}

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, isSingleFile, install } = usePWAInstall();
  const [guideType, setGuideType] = useState<'android' | 'ios' | null>(null);

  if (isInstalled || isSingleFile) return null;

  const buttonClass = compact
    ? 'inline-flex items-center gap-1.5 rounded-lg border border-[#C89342]/50 bg-[#EFE8DA] dark:bg-[#2B241F] px-2.5 sm:px-3 py-2 text-xs font-semibold text-[#241C16] dark:text-[#F2ECE1] hover:bg-[#E5DBC7] dark:hover:bg-[#382F28] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]'
    : 'inline-flex items-center gap-2 rounded-lg border border-[#C89342]/50 bg-[#EFE8DA] dark:bg-[#2B241F] px-3 py-2 text-xs font-semibold text-[#241C16] dark:text-[#F2ECE1] hover:bg-[#E5DBC7] dark:hover:bg-[#382F28] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]';

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        aria-label="App installieren"
        title="Als App auf Gerät installieren"
        className={buttonClass}
      >
        <Download className="w-4 h-4 text-[#9B2C2C] dark:text-[#E06C65]" aria-hidden="true" />
        <span className={compact ? 'hidden sm:inline' : ''}>
          {compact ? 'Installieren' : 'App installieren'}
        </span>
      </button>
    );
  }

  if (!isAndroid && !isIOS) return null;

  const label = isAndroid
    ? compact
      ? 'Installieren'
      : 'Auf Tablet installieren'
    : compact
    ? 'Installieren'
    : 'Zum Home-Bildschirm';

  return (
    <>
      <button
        type="button"
        onClick={() => setGuideType(isAndroid ? 'android' : 'ios')}
        aria-label={label}
        title={label}
        className={buttonClass}
      >
        <Smartphone className="w-4 h-4 text-[#9B2C2C] dark:text-[#E06C65]" aria-hidden="true" />
        <span className={compact ? 'hidden sm:inline' : ''}>{label}</span>
      </button>

      {guideType && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#FFFDF8] dark:bg-[#221D19] border border-[#DED4C3] dark:border-[#3A312A] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3
                id="pwa-guide-title"
                className="font-display text-lg font-bold text-[#241C16] dark:text-[#F2ECE1]"
              >
                {guideType === 'android'
                  ? 'Auf Android-Tablet installieren'
                  : 'Auf iPad / iPhone installieren'}
              </h3>
              <button
                type="button"
                onClick={() => setGuideType(null)}
                aria-label="Schließen"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#6A5A4C] dark:text-[#B9AA98] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {guideType === 'android' ? (
              <div className="space-y-3 text-sm text-[#4A3D33] dark:text-[#D5C9BA]">
                <p>
                  Du kannst <strong>Satz-Detektiv</strong> direkt als eigene App auf den Startbildschirm
                  deines Tablets legen – danach startet das Spiel ohne Browser-Leiste und funktioniert auch
                  <strong> offline</strong>:
                </p>
                <ul className="space-y-2 list-disc pl-5">
                  <li>
                    <strong>Chrome / Edge:</strong> Tippe oben rechts auf das Menü{' '}
                    <strong>⋮</strong> und wähle <strong>„App installieren“</strong> oder{' '}
                    <strong>„Zum Startbildschirm hinzufügen“</strong>.
                  </li>
                  <li>
                    <strong>Samsung Internet:</strong> Tippe auf das Menü <strong>≡</strong> →{' '}
                    <strong>„Seite hinzufügen zu“</strong> → <strong>„Startbildschirm“</strong>.
                  </li>
                  <li>
                    <strong>Firefox:</strong> Tippe auf <strong>⋮</strong> →{' '}
                    <strong>„Installieren“</strong>.
                  </li>
                </ul>
              </div>
            ) : (
              <ol className="space-y-2 text-sm text-[#4A3D33] dark:text-[#D5C9BA] list-decimal pl-5">
                <li>
                  Tippe in Safari auf das <strong>Teilen</strong>-Symbol.
                </li>
                <li>
                  Scrolle nach unten und wähle <strong>Zum Home-Bildschirm</strong>.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setGuideType(null)}
              className="w-full min-h-[44px] rounded-xl bg-[#9B2C2C] py-2.5 text-sm font-semibold text-white hover:bg-[#822424] transition-colors cursor-pointer"
            >
              Verstanden
            </button>
          </div>
        </div>
      )}
    </>
  );
};
