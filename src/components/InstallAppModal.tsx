import React, { useMemo, useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';

interface InstallAppModalProps {
  open: boolean;
  onClose: () => void;
  canNativePrompt: boolean;
  onTriggerNativeInstall: () => void;
}

export const InstallAppModal: React.FC<InstallAppModalProps> = ({
  open,
  onClose,
  canNativePrompt,
  onTriggerNativeInstall,
}) => {
  const defaultTab = useMemo<'ios' | 'android'>(() => {
    const ua = navigator.userAgent.toLowerCase();
    return /iphone|ipad|ipod/.test(ua) ? 'ios' : 'android';
  }, []);

  const [tab, setTab] = useState<'ios' | 'android'>(defaultTab);

  if (!open) return null;

  return (
    <div className="drawer-backdrop no-print" onClick={onClose} role="presentation">
      <div
        className="install-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Install TradeCraft App"
      >
        <div className="drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <div className="brand-icon" style={{ width: 32, height: 32 }}>
              <Smartphone size={17} />
            </div>
            <div>
              <strong style={{ fontSize: 16, color: '#f8fafc', display: 'block' }}>
                Put TradeCraft on Your Phone or PC
              </strong>
              <span className="muted-xs">Free · No App Store needed · Works offline too!</span>
            </div>
          </div>
          <button type="button" className="btn-close-xs" onClick={onClose} aria-label="Close install guide">
            <X size={20} />
          </button>
        </div>

        <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="seg-group" style={{ width: '100%' }}>
            <button
              type="button"
              style={{ flex: 1, padding: '8px 10px' }}
              className={`seg-btn ${tab === 'ios' ? 'active-bull' : ''}`}
              onClick={() => setTab('ios')}
            >
              iPhone / iPad
            </button>
            <button
              type="button"
              style={{ flex: 1, padding: '8px 10px' }}
              className={`seg-btn ${tab === 'android' ? 'active-bull' : ''}`}
              onClick={() => setTab('android')}
            >
              Android / Computer
            </button>
          </div>

          {tab === 'ios' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="install-step">
                <span className="step-badge">1</span>
                <div>
                  <strong>Open this link in Safari</strong>
                  <div className="muted-xs">On iPhone, Apple requires Safari (not Chrome) to add Home Screen apps.</div>
                </div>
              </div>
              <div className="install-step">
                <span className="step-badge">2</span>
                <div>
                  <strong>
                    Tap the Share button <Share size={13} style={{ verticalAlign: 'middle' }} />
                  </strong>
                  <div className="muted-xs">It&apos;s the little square with an arrow pointing UP at the bottom of Safari.</div>
                </div>
              </div>
              <div className="install-step">
                <span className="step-badge">3</span>
                <div>
                  <strong>Scroll down &amp; tap &ldquo;Add to Home Screen&rdquo; → &ldquo;Add&rdquo;</strong>
                  <div className="muted-xs">TradeCraft now sits right on his iPhone Home Screen like a real app!</div>
                </div>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {canNativePrompt && (
                <button
                  type="button"
                  className="btn btn-bull"
                  style={{ width: '100%', padding: '12px 14px', fontSize: 14 }}
                  onClick={onTriggerNativeInstall}
                >
                  <Download size={16} />
                  Download &amp; Install App Now
                </button>
              )}
              <div className="install-step">
                <span className="step-badge">1</span>
                <div>
                  <strong>Open this link in Chrome (Android) or Chrome/Edge (PC)</strong>
                  <div className="muted-xs">It automatically sets up the TradeCraft icon.</div>
                </div>
              </div>
              <div className="install-step">
                <span className="step-badge">2</span>
                <div>
                  <strong>Tap the 3-dots menu (⋮) in the top corner</strong>
                  <div className="muted-xs">Or click the little computer-download icon inside the address bar.</div>
                </div>
              </div>
              <div className="install-step">
                <span className="step-badge">3</span>
                <div>
                  <strong>Tap &ldquo;Install App&rdquo; (or &ldquo;Add to Home Screen&rdquo;)</strong>
                  <div className="muted-xs">Opens full-screen with zero browser bars and works offline!</div>
                </div>
              </div>
            </div>
          )}

          <div className="cs-callout alert-ok">
            <strong>Good to know:</strong> All progress, lessons, quiz scores, and fake-money trades save right on the device automatically.
          </div>
        </div>
      </div>
    </div>
  );
};
