import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Academy } from './components/Academy';
import { Calculator } from './components/Calculator';
import { CheatSheet } from './components/CheatSheet';
import { GlossaryDrawer } from './components/GlossaryDrawer';
import { InstallAppModal } from './components/InstallAppModal';
import { Journal } from './components/Journal';
import { TopBar } from './components/TopBar';
import { TradeLab } from './components/TradeLab';
import { QUIZ_QUESTIONS } from './data/curriculum';
import { getInstrument } from './data/instruments';
import {
  calculateRMultiple,
  calculateUnrealizedPnL,
  evaluatePositionsOnBar,
  isDailyLossLocked,
} from './engine/paperBroker';
import { getEasternSessionStatus } from './engine/sessions';
import { useLocalStorage } from './hooks/useLocalStorage';
import type {
  AcademyProgress,
  Candle,
  Instrument,
  JournalTrade,
  PaperAccountState,
  PendingOrder,
  Position,
  TabId,
} from './types/trading';

const INITIAL_ACCOUNT: PaperAccountState = {
  startingBalance: 10000,
  cashBalance: 10000,
  dayStartEquity: 10000,
  dailyLossLimitPct: 3,
  lastSessionDay: new Date().toISOString().slice(0, 10),
  positions: [],
  pendingOrders: [],
  trades: [],
};

const INITIAL_PROGRESS: AcademyProgress = {
  completedModules: [],
  bestQuizScore: 0,
  totalQuizQuestions: QUIZ_QUESTIONS.length,
  quizAttempts: 0,
  lastQuizAnswers: {},
};

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function App() {
  // Land beginners on "Start & Learn" first instead of dropping them onto a chart!
  const [activeTab, setActiveTab] = useState<TabId>('academy');
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  const [installPromptEvent, setInstallPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as { standalone?: boolean }).standalone)
    );
  });
  const [requestedScenarioId, setRequestedScenarioId] = useState<string | null>(null);
  const [account, setAccount] = useLocalStorage<PaperAccountState>('tradecraft_account_v1', INITIAL_ACCOUNT);
  const [progress, setProgress] = useLocalStorage<AcademyProgress>('tradecraft_progress_v1', INITIAL_PROGRESS);
  const [now, setNow] = useState<Date>(() => new Date());
  const [toast, setToast] = useState<string | null>(null);
  const [lastMarks, setLastMarks] = useState<Record<string, number>>({});

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPromptEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setInstallPromptEvent(null);
      setInstallOpen(false);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleTriggerNativeInstall = useCallback(() => {
    if (!installPromptEvent) return;
    void installPromptEvent.prompt().then(() => {
      setInstallPromptEvent(null);
      setInstallOpen(false);
    });
  }, [installPromptEvent]);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 3600);
  }, []);

  const session = useMemo(() => getEasternSessionStatus(now), [now]);

  useEffect(() => {
    const today = now.toISOString().slice(0, 10);
    if (account.lastSessionDay !== today) {
      setAccount((prev) => ({
        ...prev,
        dayStartEquity: prev.cashBalance,
        lastSessionDay: today,
      }));
    }
  }, [now, account.lastSessionDay, setAccount]);

  const unrealizedPnL = useMemo(() => {
    return account.positions.reduce((sum, pos) => {
      const mark = lastMarks[pos.instrumentId] ?? pos.entryPrice;
      const inst = getInstrument(pos.instrumentId);
      return sum + calculateUnrealizedPnL(pos, mark, inst);
    }, 0);
  }, [account.positions, lastMarks]);

  const equity = account.cashBalance + unrealizedPnL;
  const dailyPnL = equity - account.dayStartEquity;
  const dailyLossPct =
    dailyPnL < 0 && account.dayStartEquity > 0
      ? (Math.abs(dailyPnL) / account.dayStartEquity) * 100
      : 0;
  const lockedOut = isDailyLossLocked(account.dayStartEquity, equity, account.dailyLossLimitPct);

  const handleEvaluateBar = useCallback(
    (bar: Candle, instrument: Instrument, mode: 'live_paper' | 'replay_drill') => {
      setLastMarks((prev) =>
        prev[instrument.id] === bar.close ? prev : { ...prev, [instrument.id]: bar.close },
      );

      setAccount((prev) => {
        const hasRelevant =
          prev.positions.some((p) => p.instrumentId === instrument.id) ||
          prev.pendingOrders.some((o) => o.instrumentId === instrument.id);
        if (!hasRelevant) return prev;

        const res = evaluatePositionsOnBar(
          prev.positions,
          prev.pendingOrders,
          bar,
          instrument,
          session.shortLabel,
          mode,
        );
        if (res.closedTrades.length === 0 && res.filledOrders.length === 0) {
          return prev;
        }
        const realizedDelta = res.closedTrades.reduce((sum, t) => sum + t.grossPnL, 0);
        if (res.filledOrders.length > 0) {
          notify(`Waiting order started on ${instrument.shortName}!`);
        }
        if (res.closedTrades.length > 0) {
          const last = res.closedTrades[res.closedTrades.length - 1];
          const reasonText =
            last.exitReason === 'TP'
              ? 'Profit Goal hit!'
              : last.exitReason === 'BREAKEVEN'
                ? 'Closed at $0 loss!'
                : 'Safety Stop hit!';
          notify(
            `${reasonText} ${last.grossPnL >= 0 ? 'You made +' : 'You lost -'}$${Math.abs(last.grossPnL).toFixed(2)} (${last.rMultiple >= 0 ? '+' : ''}${last.rMultiple.toFixed(2)}× risk)`,
          );
        }
        return {
          ...prev,
          cashBalance: prev.cashBalance + realizedDelta,
          positions: res.remainingPositions,
          pendingOrders: res.remainingOrders,
          trades: [...prev.trades, ...res.closedTrades],
        };
      });
    },
    [session.shortLabel, setAccount, notify],
  );

  const handlePlaceMarketOrder = useCallback(
    (pos: Position) => {
      setLastMarks((prev) => ({ ...prev, [pos.instrumentId]: pos.entryPrice }));
      setAccount((prev) => ({
        ...prev,
        positions: [...prev.positions, pos],
      }));
    },
    [setAccount],
  );

  const handlePlaceLimitOrder = useCallback(
    (order: PendingOrder) => {
      setAccount((prev) => ({
        ...prev,
        pendingOrders: [...prev.pendingOrders, order],
      }));
    },
    [setAccount],
  );

  const handleCancelOrder = useCallback(
    (orderId: string) => {
      setAccount((prev) => ({
        ...prev,
        pendingOrders: prev.pendingOrders.filter((o) => o.id !== orderId),
      }));
      notify('Waiting order canceled.');
    },
    [setAccount, notify],
  );

  const handleMoveSLToBE = useCallback(
    (positionId: string) => {
      setAccount((prev) => ({
        ...prev,
        positions: prev.positions.map((p) =>
          p.id === positionId ? { ...p, stopLoss: p.entryPrice, movedToBE: true } : p,
        ),
      }));
      notify('Safety Stop moved to $0 loss! You can’t lose money on this trade now.');
    },
    [setAccount, notify],
  );

  const handleScaleOutHalf = useCallback(
    (positionId: string, currentPrice: number, instrument: Instrument) => {
      setAccount((prev) => {
        const pos = prev.positions.find((p) => p.id === positionId);
        if (!pos) return prev;
        const closeQty = instrument.allowFractional
          ? Math.round((pos.quantity / 2) * 10000) / 10000
          : Math.floor(pos.quantity / 2);
        if (closeQty <= 0) return prev;
        const remainingQty = instrument.allowFractional
          ? Math.round((pos.quantity - closeQty) * 10000) / 10000
          : pos.quantity - closeQty;
        const pnl = calculateUnrealizedPnL(
          { side: pos.side, entryPrice: pos.entryPrice, quantity: closeQty },
          currentPrice,
          instrument,
        );
        const r = calculateRMultiple(pos.side, pos.entryPrice, currentPrice, pos.initialStopLoss);
        const partialTrade: JournalTrade = {
          id: `partial-${pos.id}-${Date.now()}`,
          instrumentId: pos.instrumentId,
          side: pos.side,
          entryPrice: pos.entryPrice,
          exitPrice: currentPrice,
          stopLoss: pos.initialStopLoss,
          takeProfit: pos.takeProfit,
          quantity: closeQty,
          grossPnL: pnl,
          rMultiple: r,
          strategy: pos.strategy,
          exitReason: 'SCALE_OUT',
          checklistScore: pos.checklistScore,
          followedPlan: pos.checklistScore >= 4,
          openedAt: pos.openedAt,
          closedAt: Date.now(),
          sessionLabel: session.shortLabel,
          mode: 'replay_drill',
          note: `Cashed out half (${closeQty} ${instrument.unitLabel})`,
        };
        notify(`Cashed out half: ${pnl >= 0 ? '+' : '-'}$${Math.abs(pnl).toFixed(2)}`);
        return {
          ...prev,
          cashBalance: prev.cashBalance + pnl,
          positions: prev.positions.map((p) =>
            p.id === positionId
              ? { ...p, quantity: remainingQty, scaledOut: true, realizedPartialPnL: p.realizedPartialPnL + pnl }
              : p,
          ),
          trades: [...prev.trades, partialTrade],
        };
      });
    },
    [session.shortLabel, setAccount, notify],
  );

  const handleClosePosition = useCallback(
    (positionId: string, currentPrice: number, instrument: Instrument) => {
      setAccount((prev) => {
        const pos = prev.positions.find((p) => p.id === positionId);
        if (!pos) return prev;
        const pnl = calculateUnrealizedPnL(pos, currentPrice, instrument);
        const r = calculateRMultiple(pos.side, pos.entryPrice, currentPrice, pos.initialStopLoss);
        const trade: JournalTrade = {
          id: `manual-close-${pos.id}-${Date.now()}`,
          instrumentId: pos.instrumentId,
          side: pos.side,
          entryPrice: pos.entryPrice,
          exitPrice: currentPrice,
          stopLoss: pos.initialStopLoss,
          takeProfit: pos.takeProfit,
          quantity: pos.quantity,
          grossPnL: pnl,
          rMultiple: r,
          strategy: pos.strategy,
          exitReason: 'MANUAL',
          checklistScore: pos.checklistScore,
          followedPlan: pos.checklistScore >= 4,
          openedAt: pos.openedAt,
          closedAt: Date.now(),
          sessionLabel: session.shortLabel,
          mode: 'replay_drill',
          note: pos.note,
        };
        notify(`Exited trade: ${pnl >= 0 ? 'made +' : 'lost -'}$${Math.abs(pnl).toFixed(2)}`);
        return {
          ...prev,
          cashBalance: prev.cashBalance + pnl,
          positions: prev.positions.filter((p) => p.id !== positionId),
          trades: [...prev.trades, trade],
        };
      });
    },
    [session.shortLabel, setAccount, notify],
  );

  const handleResetDayLockout = useCallback(() => {
    setAccount((prev) => ({
      ...prev,
      dayStartEquity: prev.cashBalance + unrealizedPnL,
    }));
    notify('Started a brand-new practice day!');
  }, [setAccount, unrealizedPnL, notify]);

  const handleAddManualTrade = useCallback(
    (trade: JournalTrade) => {
      setAccount((prev) => ({
        ...prev,
        cashBalance: prev.cashBalance + trade.grossPnL,
        trades: [...prev.trades, trade],
      }));
      notify('Saved trade note to My Progress!');
    },
    [setAccount, notify],
  );

  const handleUpdateTradeNote = useCallback(
    (id: string, note: string) => {
      setAccount((prev) => ({
        ...prev,
        trades: prev.trades.map((t) => (t.id === id ? { ...t, note } : t)),
      }));
    },
    [setAccount],
  );

  const handleDeleteTrade = useCallback(
    (id: string) => {
      setAccount((prev) => {
        const target = prev.trades.find((t) => t.id === id);
        if (!target) return prev;
        return {
          ...prev,
          cashBalance: prev.cashBalance - target.grossPnL,
          trades: prev.trades.filter((t) => t.id !== id),
        };
      });
    },
    [setAccount],
  );

  const handleResetAccount = useCallback(
    (startingBalance: number) => {
      setAccount({
        startingBalance,
        cashBalance: startingBalance,
        dayStartEquity: startingBalance,
        dailyLossLimitPct: 3,
        lastSessionDay: new Date().toISOString().slice(0, 10),
        positions: [],
        pendingOrders: [],
        trades: [],
      });
      notify(`Fake money reset to $${startingBalance.toLocaleString()}!`);
    },
    [setAccount, notify],
  );

  const handleImportBackup = useCallback(
    (data: { account?: PaperAccountState; progress?: AcademyProgress }) => {
      if (data.account) setAccount(data.account);
      if (data.progress) setProgress(data.progress);
      notify('Loaded backup successfully!');
    },
    [setAccount, setProgress, notify],
  );

  const handleOpenDrill = useCallback((tab: TabId, scenarioId?: string) => {
    if (scenarioId) setRequestedScenarioId(scenarioId);
    setActiveTab(tab);
  }, []);

  return (
    <div className="app-shell">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenGlossary={() => setGlossaryOpen(true)}
        showInstallButton={!isInstalled}
        onClickInstall={() => {
          if (installPromptEvent) {
            handleTriggerNativeInstall();
          } else {
            setInstallOpen(true);
          }
        }}
        session={session}
        equity={equity}
        dailyPnL={dailyPnL}
        dailyLossPct={dailyLossPct}
        dailyLossLimitPct={account.dailyLossLimitPct}
        lockedOut={lockedOut}
      />
      <main className="app-main">
        {activeTab === 'academy' && (
          <Academy
            progress={progress}
            onUpdateProgress={setProgress}
            onOpenDrill={handleOpenDrill}
          />
        )}
        {activeTab === 'cheatsheet' && <CheatSheet />}
        {activeTab === 'tradelab' && (
          <TradeLab
            account={account}
            equity={equity}
            lockedOut={lockedOut}
            sessionLabel={session.shortLabel}
            requestedScenarioId={requestedScenarioId}
            onClearRequestedScenario={() => setRequestedScenarioId(null)}
            onPlaceMarketOrder={handlePlaceMarketOrder}
            onPlaceLimitOrder={handlePlaceLimitOrder}
            onCancelOrder={handleCancelOrder}
            onMoveSLToBE={handleMoveSLToBE}
            onScaleOutHalf={handleScaleOutHalf}
            onClosePosition={handleClosePosition}
            onEvaluateBar={handleEvaluateBar}
            onResetDayLockout={handleResetDayLockout}
            onNotify={notify}
          />
        )}
        {activeTab === 'calculator' && <Calculator />}
        {activeTab === 'journal' && (
          <Journal
            account={account}
            progress={progress}
            onAddManualTrade={handleAddManualTrade}
            onUpdateTradeNote={handleUpdateTradeNote}
            onDeleteTrade={handleDeleteTrade}
            onResetAccount={handleResetAccount}
            onImportBackup={handleImportBackup}
          />
        )}
      </main>
      <footer className="no-print" style={{ textAlign: 'center', padding: '8px 16px 16px', fontSize: 11.5, color: '#94a3b8' }}>
        100% fake-money learning app — NOT financial advice. Real-money day trading is risky and most beginners lose money at first. Practice here until all 5 progress goals turn green!
      </footer>
      <GlossaryDrawer open={glossaryOpen} onClose={() => setGlossaryOpen(false)} />
      <InstallAppModal
        open={installOpen}
        onClose={() => setInstallOpen(false)}
        canNativePrompt={Boolean(installPromptEvent)}
        onTriggerNativeInstall={handleTriggerNativeInstall}
      />
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

export default App;
