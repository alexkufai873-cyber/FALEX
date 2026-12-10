import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'card' }> = ({
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    if (variant === 'card') {
      return (
        <button
          type="button"
          onClick={install}
          className="w-full min-h-[48px] flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-gradient-to-r from-theme-accent/20 to-theme-accent2/20 border border-theme-accent/30 text-left hover:from-theme-accent/25 hover:to-theme-accent2/25 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-theme-accent to-theme-accent2 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-sm font-semibold text-theme-text">Install FALEX App</div>
              <div className="text-xs text-theme-muted">Add to Android home screen for instant launch</div>
            </div>
          </div>
          <Download className="w-4 h-4 text-theme-accent shrink-0" />
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={install}
        className="min-h-[40px] px-3 py-1.5 rounded-xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-md hover:opacity-95 transition-opacity"
      >
        <Download className="w-3.5 h-3.5" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="min-h-[40px] px-3 py-1.5 rounded-xl border border-white/15 bg-white/5 text-xs font-medium text-theme-text inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:bg-white/10 transition-colors"
        >
          <Smartphone className="w-3.5 h-3.5 text-theme-accent" />
          Install App
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-3xl bg-theme-card border border-white/10 p-6 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-theme-text">Add FALEX to Home Screen</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-theme-muted hover:text-theme-text"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm text-theme-muted list-decimal list-inside">
                <li>Tap the Share icon in your browser bar.</li>
                <li>Scroll down and tap Add to Home Screen.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[46px] rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-sm font-semibold text-white"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-2xl bg-theme-elevated border border-theme-accent/40 text-xs font-medium text-theme-text shadow-lg flex items-center gap-2 whitespace-nowrap"
    >
      <span className="w-2 h-2 rounded-full bg-theme-accent" aria-hidden="true" />
      <span>Offline Mode — Cached interface active</span>
    </div>
  );
};
