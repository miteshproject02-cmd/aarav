import React, { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;

    if (standalone) {
      setIsInstalled(true);
      return;
    }

    const ua = window.navigator.userAgent;
    const iosDevice = /iPad|iPhone|iPod/.test(ua) && !(window as unknown as { MSStream?: unknown }).MSStream;
    setIsIOS(iosDevice);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (isInstalled || (!deferredPrompt && !isIOS)) {
    return null;
  }

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }
    if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleInstall()}
        className={`inline-flex items-center gap-1.5 border border-[#C6A66B]/60 text-[#171717] hover:bg-[#171717] hover:text-[#F8F6F1] transition-colors whitespace-nowrap shrink-0 ${
          compact ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-xs font-medium'
        }`}
        aria-label="Install AURELIA ESTATES app"
      >
        <Download className="w-3.5 h-3.5 text-[#C6A66B]" />
        <span>Install App</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 bg-[#171717]/65 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
        >
          <div className="bg-[#F8F6F1] border border-[#C6A66B]/40 max-w-md w-full p-6 text-[#171717] shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#A6864C]">
                  Mobile Web App
                </p>
                <h3 id="ios-install-title" className="font-serif text-2xl mt-1">
                  Install AURELIA ESTATES
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close installation instructions"
                className="p-1.5 text-[#525252] hover:text-[#171717]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-[#525252] mt-4 leading-relaxed">
              Add AURELIA ESTATES to your iPhone or iPad Home Screen for full-screen property discovery and offline access:
            </p>
            <ol className="mt-4 space-y-2.5 text-sm text-[#171717] list-decimal list-inside">
              <li className="flex items-center gap-2">
                <span>1. Tap the Safari Share button</span>
                <Share className="w-4 h-4 text-[#A6864C] inline shrink-0" />
                <span>in your browser toolbar.</span>
              </li>
              <li>Scroll down and tap <span className="font-semibold">Add to Home Screen</span>.</li>
              <li>Tap <span className="font-semibold">Add</span> in the top-right corner.</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-6 w-full py-2.5 bg-[#171717] text-[#F8F6F1] text-sm font-medium hover:bg-[#2a2a2a] transition-colors"
            >
              Understood
            </button>
          </div>
        </div>
      )}
    </>
  );
};
