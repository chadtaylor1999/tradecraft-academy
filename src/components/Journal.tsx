import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { computeJournalMetrics } from '../engine/paperBroker';
import { INSTRUMENTS, formatCurrency, getInstrument } from '../data/instruments';
import type {
  AcademyProgress,
  JournalTrade,
  PaperAccountState,
  StrategyTag,
  TradeSide,
} from '../types/trading';

interface JournalProps {
  account: PaperAccountState;
  progress: AcademyProgress;
  onAddManualTrade: (trade: JournalTrade) => void;
  onUpdateTradeNote: (id: string, note: string) => void;
  onDeleteTrade: (id: string) => void;
  onResetAccount: (startingBalance: number) => void;
  onImportBackup: (data: { account?: PaperAccountState; progress?: AcademyProgress }) => void;
}

const STRATEGIES: StrategyTag[] = [
  'ICT Silver Bullet',
  'ICT 2022 Model',
  'ICT Power of 3 (AMD)',
  'Joovier HA + 100 EMA',
  'A.C.T. Setup',
  'Discretionary Practice',
];

const STRATEGY_LABEL: Record<StrategyTag, string> = {
  'ICT Silver Bullet': 'Morning Fakeout Hour (ICT Silver Bullet)',
  'ICT 2022 Model': 'Fakeout + Price Gap (ICT 2022)',
  'ICT Power of 3 (AMD)': '3-Stage Day Pattern (Power of 3)',
  'Joovier HA + 100 EMA': '30-Min Smooth Candles + Blue Line',
  'A.C.T. Setup': '3-Step Safety Plan (A.C.T.)',
  'Discretionary Practice': 'Free Practice Idea',
};

export const Journal: React.FC<JournalProps> = ({
  account,
  progress,
  onAddManualTrade,
  onUpdateTradeNote,
  onDeleteTrade,
  onResetAccount,
  onImportBackup,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [filterStrategy, setFilterStrategy] = useState<string>('ALL');
  const [showAdd, setShowAdd] = useState(false);

  const [mInst, setMInst] = useState('MNQ');
  const [mSide, setMSide] = useState<TradeSide>('long');
  const [mEntry, setMEntry] = useState(28000);
  const [mExit, setMExit] = useState(28040);
  const [mStop, setMStop] = useState(27980);
  const [mQty, setMQty] = useState(1);
  const [mStrategy, setMStrategy] = useState<StrategyTag>('ICT Silver Bullet');
  const [mChecklist, setMChecklist] = useState(5);
  const [mNote, setMNote] = useState('');

  const quizPct =
    progress.totalQuizQuestions > 0
      ? (progress.bestQuizScore / progress.totalQuizQuestions) * 100
      : 0;

  const metrics = useMemo(
    () => computeJournalMetrics(account.trades, account.startingBalance, quizPct),
    [account.trades, account.startingBalance, quizPct],
  );

  const visibleTrades = useMemo(() => {
    const rev = [...account.trades].sort((a, b) => b.closedAt - a.closedAt);
    return filterStrategy === 'ALL'
      ? rev
      : rev.filter((t) => t.strategy === filterStrategy);
  }, [account.trades, filterStrategy]);

  const curve = metrics.equityCurve;
  const maxEq = Math.max(...curve.map((p) => p.equity), account.startingBalance * 1.05);
  const minEq = Math.min(...curve.map((p) => p.equity), account.startingBalance * 0.95);
  const eqSpan = Math.max(maxEq - minEq, 1);
  const svgPoints = curve
    .map((p, i) => {
      const x = curve.length === 1 ? 300 : 48 + (i / (curve.length - 1)) * 580;
      const y = 165 - ((p.equity - minEq) / eqSpan) * 140;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const startY = 165 - ((account.startingBalance - minEq) / eqSpan) * 140;

  const friendlyGateLabel: Record<string, string> = {
    sample_size: 'Practice Trades Finished',
    profit_factor: 'Profit Score (Money Won ÷ Lost)',
    drawdown: 'Biggest Dip Stayed Small',
    checklist: 'Followed 5-Step Safety List',
    quiz: 'Passed the 18-Q Quiz',
  };

  function handleExportJson() {
    const blob = new Blob([JSON.stringify({ account, progress }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tradecraft-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleExportCsv() {
    const header = ['Date', 'Item', 'Direction', 'Size', 'Entry', 'Exit', 'SafetyStop', 'ProfitOrLoss', 'RewardMultiple', 'GamePlan', 'ChecklistScore', 'HowItEnded', 'Note'];
    const rows = account.trades.map((t) => [
      new Date(t.closedAt).toISOString(),
      t.instrumentId,
      t.side === 'long' ? 'UP (Buy)' : 'DOWN (Sell)',
      t.quantity,
      t.entryPrice,
      t.exitPrice,
      t.stopLoss,
      t.grossPnL.toFixed(2),
      t.rMultiple.toFixed(2),
      `"${STRATEGY_LABEL[t.strategy] ?? t.strategy}"`,
      t.checklistScore,
      t.exitReason,
      `"${(t.note ?? '').replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tradecraft-trades-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        onImportBackup(parsed);
      } catch {
        // Ignore invalid JSON
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function handleSaveManual(e: React.FormEvent) {
    e.preventDefault();
    const inst = getInstrument(mInst);
    const dir = mSide === 'long' ? 1 : -1;
    const grossPnL = (mExit - mEntry) * mQty * inst.pointValue * dir;
    const initRisk = Math.abs(mEntry - mStop);
    const rMultiple = initRisk > 0 ? ((mExit - mEntry) * dir) / initRisk : 0;
    onAddManualTrade({
      id: `manual-${Date.now()}`,
      instrumentId: mInst,
      side: mSide,
      entryPrice: mEntry,
      exitPrice: mExit,
      stopLoss: mStop,
      takeProfit: null,
      quantity: mQty,
      grossPnL,
      rMultiple,
      strategy: mStrategy,
      exitReason: 'LOGGED',
      checklistScore: mChecklist,
      followedPlan: mChecklist >= 4,
      openedAt: Date.now(),
      closedAt: Date.now(),
      sessionLabel: 'Manual Note',
      mode: 'manual',
      note: mNote,
    });
    setMNote('');
    setShowAdd(false);
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>My Progress &amp; Real-Money Checklist</h1>
          <p>Every practice trade saves right here automatically. Don&apos;t use real cash until ALL 5 boxes below turn green!</p>
        </div>
        <div className="toolbar-group">
          <button type="button" className="btn btn-primary btn-xs" onClick={() => setShowAdd((s) => !s)}>
            <Plus size={13} /> Add Trade Note
          </button>
          <button type="button" className="btn btn-xs" onClick={handleExportCsv}>
            <Download size={13} /> Spreadsheet
          </button>
          <button type="button" className="btn btn-xs" onClick={handleExportJson}>
            <Download size={13} /> Save Backup
          </button>
          <button type="button" className="btn btn-xs" onClick={() => fileRef.current?.click()}>
            <Upload size={13} /> Load Backup
          </button>
          <input ref={fileRef} type="file" accept="application/json" style={{ display: 'none' }} onChange={handleImportFile} />
        </div>
      </div>

      {/* 5 MILESTONES BEFORE REAL MONEY */}
      <div className="card" style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={20} className={metrics.readyForLive ? 'text-bull' : 'text-gold'} />
            <strong style={{ fontSize: 15, color: '#f8fafc' }}>
              5 Goals Before Ever Using Real Cash
            </strong>
          </div>
          <span className={`badge ${metrics.readyForLive ? 'badge-bull' : 'badge-gold'}`}>
            {metrics.readyForLive ? 'ALL 5 GREEN — READY FOR TINY PRACTICE LIVE!' : 'KEEP PRACTICING ON FAKE MONEY FIRST'}
          </span>
        </div>
        <div className="gate-grid">
          {metrics.readinessChecks.map((check) => (
            <div key={check.id} className={`gate-item ${check.passed ? 'passed' : ''}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 700 }}>{friendlyGateLabel[check.id] ?? check.label}</span>
                {check.passed ? <CheckCircle2 size={14} className="text-bull" /> : null}
              </div>
              <div className="mono strong" style={{ fontSize: 16, margin: '4px 0' }}>
                {check.current}{' '}
                <span className="muted-xs" style={{ fontWeight: 400 }}>/ Goal: {check.target}</span>
              </div>
              <div className="loss-bar">
                <div className="loss-bar-fill" style={{ width: `${check.progressPct}%`, background: check.passed ? 'var(--bull)' : 'var(--sky)' }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Plain-English Scorecards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total Fake Money Won/Lost</div>
          <div className={`kpi-value ${metrics.netPnL >= 0 ? 'text-bull' : 'text-bear'}`}>
            {formatCurrency(metrics.netPnL, true)}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">How Often You Won</div>
          <div className="kpi-value">{metrics.winRatePct.toFixed(1)}%</div>
          <div className="muted-xs">{metrics.wins} won · {metrics.losses} lost · {metrics.breakevens} even</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Profit Score (Won ÷ Lost)</div>
          <div className={`kpi-value ${metrics.profitFactor >= 1.3 ? 'text-bull' : 'text-gold'}`}>
            {metrics.profitFactor === 99.9 ? '∞' : metrics.profitFactor.toFixed(2)}
          </div>
          <div className="muted-xs">Goal: 1.30 or higher</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Avg Reward vs. Risk</div>
          <div className={`kpi-value ${metrics.avgR >= 0 ? 'text-bull' : 'text-bear'}`}>
            {metrics.avgR >= 0 ? '+' : ''}{metrics.avgR.toFixed(2)}×
          </div>
          <div className="muted-xs">Per $1 risked</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Biggest Dip From High</div>
          <div className={`kpi-value ${metrics.maxDrawdownPct <= 10 ? 'text-sky' : 'text-bear'}`}>
            {metrics.maxDrawdownPct.toFixed(1)}%
          </div>
          <div className="muted-xs">Keep under 10%</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Followed Safety Checklist</div>
          <div className={`kpi-value ${metrics.checklistAdherencePct >= 80 ? 'text-bull' : 'text-gold'}`}>
            {metrics.checklistAdherencePct.toFixed(0)}%
          </div>
          <div className="muted-xs">Goal: 80% or higher</div>
        </div>
      </div>

      {/* Money Graph */}
      <div className="card" style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <strong style={{ fontSize: 13.5 }}>Fake Money Account Line Over Time</strong>
          <div className="toolbar-group">
            <span className="muted-xs">Start fresh with:</span>
            {[5000, 10000, 25000, 50000].map((bal) => (
              <button
                key={bal}
                type="button"
                className="btn btn-xs"
                onClick={() => {
                  if (window.confirm(`Clear all practice trades and reset fake money to $${bal.toLocaleString()}?`)) {
                    onResetAccount(bal);
                  }
                }}
              >
                <RotateCcw size={11} /> ${bal / 1000}K
              </button>
            ))}
          </div>
        </div>
        <div className="diagram-frame" style={{ padding: 8 }}>
          <svg viewBox="0 0 650 185" width="100%" height="185">
            <line x1="48" y1={startY} x2="628" y2={startY} stroke="#475569" strokeDasharray="4 4" />
            <polyline fill="none" stroke={metrics.netPnL >= 0 ? '#10b981' : '#ef4444'} strokeWidth="2.5" points={svgPoints} />
            <text x="44" y="24" fill="#94a3b8" fontSize="9.5" textAnchor="end">${Math.round(maxEq).toLocaleString()}</text>
            <text x="44" y="168" fill="#94a3b8" fontSize="9.5" textAnchor="end">${Math.round(minEq).toLocaleString()}</text>
            <text x="52" y={Math.max(14, startY - 4)} fill="#94a3b8" fontSize="9">Started at ${account.startingBalance.toLocaleString()}</text>
          </svg>
        </div>
      </div>

      {showAdd && (
        <form className="card" onSubmit={handleSaveManual} style={{ marginBottom: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <strong style={{ fontSize: 14 }}>Write Down a Practice Trade</strong>
          <div className="cards-grid-3">
            <div className="field">
              <label>What You Traded</label>
              <select value={mInst} onChange={(e) => setMInst(e.target.value)}>
                {INSTRUMENTS.map((i) => <option key={i.id} value={i.id}>{i.shortName}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Direction</label>
              <select value={mSide} onChange={(e) => setMSide(e.target.value as TradeSide)}>
                <option value="long">UP (Buy / Long)</option>
                <option value="short">DOWN (Sell / Short)</option>
              </select>
            </div>
            <div className="field">
              <label>Game Plan Used</label>
              <select value={mStrategy} onChange={(e) => setMStrategy(e.target.value as StrategyTag)}>
                {STRATEGIES.map((s) => <option key={s} value={s}>{STRATEGY_LABEL[s]}</option>)}
              </select>
            </div>
            <div className="field"><label>Start Price</label><input type="number" step="0.01" value={mEntry} onChange={(e) => setMEntry(Number(e.target.value))} /></div>
            <div className="field"><label>End Price</label><input type="number" step="0.01" value={mExit} onChange={(e) => setMExit(Number(e.target.value))} /></div>
            <div className="field"><label>Safety Stop</label><input type="number" step="0.01" value={mStop} onChange={(e) => setMStop(Number(e.target.value))} /></div>
            <div className="field"><label>How Many</label><input type="number" step="0.01" min="0.0001" value={mQty} onChange={(e) => setMQty(Number(e.target.value))} /></div>
            <div className="field"><label>Checklist Score (0 to 5)</label><input type="number" min="0" max="5" value={mChecklist} onChange={(e) => setMChecklist(Number(e.target.value))} /></div>
            <div className="field"><label>What Did You Learn?</label><input type="text" value={mNote} onChange={(e) => setMNote(e.target.value)} placeholder="I waited patiently / I jumped early..." /></div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" className="btn btn-primary btn-xs">Save Trade</button>
            <button type="button" className="btn btn-xs" onClick={() => setShowAdd(false)}>Cancel</button>
          </div>
        </form>
      )}

      {/* Trade Log */}
      <div className="card">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <strong style={{ fontSize: 14 }}>Past Practice Trades ({visibleTrades.length})</strong>
          <select className="instrument-select" style={{ minWidth: 240 }} value={filterStrategy} onChange={(e) => setFilterStrategy(e.target.value)}>
            <option value="ALL">All Game Plans</option>
            {STRATEGIES.map((s) => <option key={s} value={s}>{STRATEGY_LABEL[s]}</option>)}
          </select>
        </div>
        {visibleTrades.length === 0 ? (
          <p className="muted-xs" style={{ padding: '16px 0' }}>
            No finished trades yet! Open <strong>Practice Chart</strong> and try Drill #1 with fake money — every finished trade pops in here automatically.
          </p>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Item</th>
                  <th>Direction</th>
                  <th>Size</th>
                  <th>Start → End</th>
                  <th>Won / Lost</th>
                  <th>Reward ×</th>
                  <th>Game Plan</th>
                  <th>Safety List</th>
                  <th>How It Ended</th>
                  <th>What I Learned</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visibleTrades.map((t) => (
                  <tr key={t.id}>
                    <td className="mono muted-xs">{new Date(t.closedAt).toLocaleDateString()}</td>
                    <td className="mono strong">{t.instrumentId}</td>
                    <td><span className={`badge ${t.side === 'long' ? 'badge-bull' : 'badge-bear'}`}>{t.side === 'long' ? 'UP (Buy)' : 'DOWN (Sell)'}</span></td>
                    <td className="mono">{t.quantity}</td>
                    <td className="mono">{t.entryPrice.toFixed(2)} → {t.exitPrice.toFixed(2)}</td>
                    <td className={`mono strong ${t.grossPnL >= 0 ? 'text-bull' : 'text-bear'}`}>{formatCurrency(t.grossPnL, true)}</td>
                    <td className={`mono ${t.rMultiple >= 0 ? 'text-bull' : 'text-bear'}`}>{t.rMultiple >= 0 ? '+' : ''}{t.rMultiple.toFixed(2)}×</td>
                    <td>{STRATEGY_LABEL[t.strategy] ?? t.strategy}</td>
                    <td className="mono">{t.checklistScore}/5</td>
                    <td><span className="badge badge-muted">{t.exitReason === 'TP' ? 'PROFIT GOAL' : t.exitReason === 'SL' ? 'SAFETY STOP' : t.exitReason}</span></td>
                    <td>
                      <input
                        type="text"
                        value={t.note}
                        onChange={(e) => onUpdateTradeNote(t.id, e.target.value)}
                        placeholder="Write a quick lesson..."
                        style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 5, padding: '3px 6px', fontSize: 11.5, minWidth: 150 }}
                      />
                    </td>
                    <td>
                      <button type="button" className="btn-close-xs" title="Remove" onClick={() => onDeleteTrade(t.id)}>
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
