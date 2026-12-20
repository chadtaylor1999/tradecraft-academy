import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookA,
  BookOpen,
  Calculator,
  CandlestickChart,
  Clock,
  Download,
  GraduationCap,
  NotebookPen,
  ShieldAlert,
} from 'lucide-react';
import type { SessionInfo } from '../engine/sessions';
import { RECURRING_US_NEWS_GUIDE, formatCountdown } from '../engine/sessions';
import { formatCurrency } from '../data/instruments';
import type { TabId } from '../types/trading';

interface TopBarProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onOpenGlossary: () => void;
  showInstallButton: boolean;
  onClickInstall: () => void;
  session: SessionInfo;
  equity: number;
  dailyPnL: number;
  dailyLossPct: number;
  dailyLossLimitPct: number;
  lockedOut: boolean;
}

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: React.ComponentType<{ size?: number }> }> = [
  { id: 'academy', label: 'Start & Learn', icon: GraduationCap },
  { id: 'cheatsheet', label: 'Picture Cheat Sheet', icon: BookOpen },
  { id: 'tradelab', label: 'Practice Chart', icon: CandlestickChart },
  { id: 'calculator', label: 'Risk & Money Calc', icon: Calculator },
  { id: 'journal', label: 'My Progress', icon: NotebookPen },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  onOpenGlossary,
  showInstallButton,
  onClickInstall,
  session,
  equity,
  dailyPnL,
  dailyLossPct,
  dailyLossLimitPct,
  lockedOut,
}) => {
  const [showNews, setShowNews] = useState(false);

  const sessionToneClass =
    session.status === 'prime'
      ? 'pill-prime'
      : session.status === 'caution'
        ? 'pill-caution'
        : session.status === 'closed'
          ? 'pill-closed'
          : 'pill-active';

  const lossRatio = Math.min(100, Math.max(0, (dailyLossPct / Math.max(dailyLossLimitPct, 0.1)) * 100));

  return (
    <header className="topbar no-print">
      <div className="topbar-left">
        <div className="brand" onClick={() => onSelectTab('academy')} role="button" tabIndex={0}>
          <div className="brand-icon">
            <Activity size={18} />
          </div>
          <div>
            <div className="brand-title">TradeCraft</div>
            <div className="brand-sub">FAKE-MONEY PRACTICE</div>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Primary navigation">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`nav-tab ${activeTab === id ? 'active' : ''}`}
              onClick={() => onSelectTab(id)}
            >
              <Icon size={15} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </div>

      <div className="topbar-right">
        <div className="session-widget" title={session.guidance}>
          <span className={`session-pill ${sessionToneClass}`}>
            <span className="dot" />
            {session.shortLabel}
          </span>
          <div className="session-clock">
            <Clock size={12} />
            <span>{session.etTimeFormatted}</span>
          </div>
          <div className="session-next">
            Next: {formatCountdown(session.minutesUntilNext)}
          </div>
        </div>

        {showInstallButton && (
          <button
            type="button"
            className="btn-ghost install-btn"
            onClick={onClickInstall}
            title="Put TradeCraft on your iPhone, Android, or Desktop"
          >
            <Download size={14} />
            <span>Install App</span>
          </button>
        )}

        <button
          type="button"
          className="btn-ghost dict-btn"
          onClick={onOpenGlossary}
          title="Look up any trading word or acronym in plain English"
        >
          <BookA size={14} />
          <span>Dictionary (A–Z)</span>
        </button>

        <div className="news-popover-wrap">
          <button
            type="button"
            className="btn-ghost news-btn"
            onClick={() => setShowNews((s) => !s)}
            title="Big US news reports that make prices jump wildly"
          >
            <AlertTriangle size={14} />
            <span>Big News Warnings</span>
          </button>
          {showNews && (
            <div className="news-popover">
              <div className="news-popover-head">
                <strong>Big News Reports to Watch Out For</strong>
                <button type="button" className="btn-close-xs" onClick={() => setShowNews(false)}>
                  ×
                </button>
              </div>
              <p className="muted-xs">
                When big government reports come out, prices jump up and down super fast. Stay safely on the sidelines!
              </p>
              <div className="news-list">
                {RECURRING_US_NEWS_GUIDE.map((item) => (
                  <div key={item.title} className="news-item">
                    <div className="news-item-top">
                      <span className="news-badge">WATCH OUT</span>
                      <span className="news-title">{item.title}</span>
                    </div>
                    <div className="news-time">{item.typicalTimeEt}</div>
                    <div className="news-rule">{item.rule}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className={`account-strip ${lockedOut ? 'locked' : ''}`}>
          <div className="account-metric">
            <span className="label">FAKE MONEY</span>
            <span className="mono strong">{formatCurrency(equity)}</span>
          </div>
          <div className="account-metric">
            <span className="label">TODAY</span>
            <span className={`mono strong ${dailyPnL >= 0 ? 'text-bull' : 'text-bear'}`}>
              {formatCurrency(dailyPnL, true)}
            </span>
          </div>
          <div className="loss-meter" title={`Stops trading for today if you lose ${dailyLossLimitPct}%`}>
            <div className="loss-meter-top">
              <span>{lockedOut ? <ShieldAlert size={11} /> : null} DAILY LIMIT</span>
              <span className="mono">
                {dailyLossPct.toFixed(1)}% / {dailyLossLimitPct}%
              </span>
            </div>
            <div className="loss-bar">
              <div
                className={`loss-bar-fill ${lossRatio >= 100 ? 'danger' : lossRatio >= 66 ? 'warn' : ''}`}
                style={{ width: `${lossRatio}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
