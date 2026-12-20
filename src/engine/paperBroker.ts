import type {
  Candle,
  Instrument,
  JournalTrade,
  PendingOrder,
  Position,
} from '../types/trading';

export interface PositionSizeInput {
  equity: number;
  riskPercent: number;
  entryPrice: number;
  stopLossPrice: number;
  takeProfitPrice?: number | null;
  instrument: Instrument;
}

export interface PositionSizeResult {
  quantity: number;
  stopDistancePoints: number;
  stopDistanceTicks: number;
  riskPerUnit: number;
  maxAllowedRiskDollars: number;
  totalRiskDollars: number;
  potentialRewardDollars: number | null;
  rrRatio: number | null;
  exceedsMaxRisk: boolean;
  minimumUnitExceedsRisk: boolean;
  valid: boolean;
}

export function calculatePositionSize(input: PositionSizeInput): PositionSizeResult {
  const { equity, riskPercent, entryPrice, stopLossPrice, takeProfitPrice, instrument } = input;
  const maxAllowedRiskDollars = Math.max(0, equity * (riskPercent / 100));
  const stopDistancePoints = Math.abs(entryPrice - stopLossPrice);

  if (
    !Number.isFinite(equity) ||
    equity <= 0 ||
    !Number.isFinite(riskPercent) ||
    riskPercent <= 0 ||
    !Number.isFinite(entryPrice) ||
    !Number.isFinite(stopLossPrice) ||
    stopDistancePoints <= 0
  ) {
    return {
      quantity: 0,
      stopDistancePoints: 0,
      stopDistanceTicks: 0,
      riskPerUnit: 0,
      maxAllowedRiskDollars,
      totalRiskDollars: 0,
      potentialRewardDollars: null,
      rrRatio: null,
      exceedsMaxRisk: false,
      minimumUnitExceedsRisk: false,
      valid: false,
    };
  }

  const stopDistanceTicks = stopDistancePoints / instrument.tickSize;
  const riskPerUnit = stopDistancePoints * instrument.pointValue;

  let quantity = 0;
  let minimumUnitExceedsRisk = false;

  if (instrument.allowFractional) {
    const rawQty = maxAllowedRiskDollars / riskPerUnit;
    quantity = Math.max(0.0001, Math.floor(rawQty * 10000) / 10000);
  } else {
    const whole = Math.floor(maxAllowedRiskDollars / riskPerUnit);
    if (whole < 1) {
      quantity = 1;
      minimumUnitExceedsRisk = true;
    } else {
      quantity = whole;
    }
  }

  const totalRiskDollars = quantity * riskPerUnit;
  const exceedsMaxRisk = totalRiskDollars > maxAllowedRiskDollars * 1.01;

  let potentialRewardDollars: number | null = null;
  let rrRatio: number | null = null;
  if (takeProfitPrice != null && Number.isFinite(takeProfitPrice)) {
    const targetDistancePoints = Math.abs(takeProfitPrice - entryPrice);
    potentialRewardDollars = targetDistancePoints * instrument.pointValue * quantity;
    rrRatio = stopDistancePoints > 0 ? targetDistancePoints / stopDistancePoints : null;
  }

  return {
    quantity,
    stopDistancePoints,
    stopDistanceTicks,
    riskPerUnit,
    maxAllowedRiskDollars,
    totalRiskDollars,
    potentialRewardDollars,
    rrRatio,
    exceedsMaxRisk,
    minimumUnitExceedsRisk,
    valid: true,
  };
}

export function calculateUnrealizedPnL(
  position: Pick<Position, 'side' | 'entryPrice' | 'quantity'>,
  currentPrice: number,
  instrument: Pick<Instrument, 'pointValue'>,
): number {
  const direction = position.side === 'long' ? 1 : -1;
  return (currentPrice - position.entryPrice) * position.quantity * instrument.pointValue * direction;
}

export function calculateRMultiple(
  side: 'long' | 'short',
  entryPrice: number,
  exitPrice: number,
  initialStopLoss: number,
): number {
  const initialRisk = Math.abs(entryPrice - initialStopLoss);
  if (initialRisk <= 0) return 0;
  const direction = side === 'long' ? 1 : -1;
  return ((exitPrice - entryPrice) * direction) / initialRisk;
}

/**
 * Evaluates pending limit orders and open positions against an incoming OHLC bar.
 * Tie-breaker: conservative SL-first if both SL and TP occur inside the same bar.
 */
export function evaluatePositionsOnBar(
  positions: Position[],
  pendingOrders: PendingOrder[],
  bar: Candle,
  instrument: Instrument,
  sessionLabel = 'Replay / Paper',
  mode: 'live_paper' | 'replay_drill' = 'live_paper',
): {
  remainingPositions: Position[];
  remainingOrders: PendingOrder[];
  closedTrades: JournalTrade[];
  filledOrders: PendingOrder[];
} {
  const nextPositions: Position[] = positions.map((p) => ({ ...p }));
  const remainingOrders: PendingOrder[] = [];
  const filledOrders: PendingOrder[] = [];

  for (const order of pendingOrders) {
    if (order.instrumentId !== instrument.id) {
      remainingOrders.push(order);
      continue;
    }
    const touched = bar.low <= order.price && order.price <= bar.high;
    if (touched) {
      filledOrders.push(order);
      nextPositions.push({
        id: `pos-${order.id}`,
        instrumentId: order.instrumentId,
        side: order.side,
        entryPrice: order.price,
        stopLoss: order.stopLoss,
        initialStopLoss: order.stopLoss,
        takeProfit: order.takeProfit,
        quantity: order.quantity,
        initialQuantity: order.quantity,
        strategy: order.strategy,
        checklistScore: order.checklistScore,
        openedAt: Date.now(),
        entryBarTime: bar.time,
        movedToBE: false,
        scaledOut: false,
        realizedPartialPnL: 0,
        note: order.note,
      });
    } else {
      remainingOrders.push(order);
    }
  }

  const remainingPositions: Position[] = [];
  const closedTrades: JournalTrade[] = [];

  for (const pos of nextPositions) {
    if (pos.instrumentId !== instrument.id) {
      remainingPositions.push(pos);
      continue;
    }

    const hitStop =
      pos.side === 'long' ? bar.low <= pos.stopLoss : bar.high >= pos.stopLoss;
    const hitTarget =
      pos.takeProfit != null &&
      (pos.side === 'long' ? bar.high >= pos.takeProfit : bar.low <= pos.takeProfit);

    // Conservative tie-breaker: if both hit in one bar, assume Stop Loss triggered first
    if (hitStop) {
      const exitPrice = pos.stopLoss;
      const grossPnL = calculateUnrealizedPnL(pos, exitPrice, instrument);
      const rMultiple = calculateRMultiple(pos.side, pos.entryPrice, exitPrice, pos.initialStopLoss);
      closedTrades.push({
        id: `trd-${pos.id}-${bar.time}-sl`,
        instrumentId: pos.instrumentId,
        side: pos.side,
        entryPrice: pos.entryPrice,
        exitPrice,
        stopLoss: pos.initialStopLoss,
        takeProfit: pos.takeProfit,
        quantity: pos.quantity,
        grossPnL,
        rMultiple,
        strategy: pos.strategy,
        exitReason: pos.movedToBE && Math.abs(exitPrice - pos.entryPrice) <= instrument.tickSize ? 'BREAKEVEN' : 'SL',
        checklistScore: pos.checklistScore,
        followedPlan: pos.checklistScore >= 4,
        openedAt: pos.openedAt,
        closedAt: Date.now(),
        sessionLabel,
        mode,
        note: pos.note,
      });
    } else if (hitTarget && pos.takeProfit != null) {
      const exitPrice = pos.takeProfit;
      const grossPnL = calculateUnrealizedPnL(pos, exitPrice, instrument);
      const rMultiple = calculateRMultiple(pos.side, pos.entryPrice, exitPrice, pos.initialStopLoss);
      closedTrades.push({
        id: `trd-${pos.id}-${bar.time}-tp`,
        instrumentId: pos.instrumentId,
        side: pos.side,
        entryPrice: pos.entryPrice,
        exitPrice,
        stopLoss: pos.initialStopLoss,
        takeProfit: pos.takeProfit,
        quantity: pos.quantity,
        grossPnL,
        rMultiple,
        strategy: pos.strategy,
        exitReason: 'TP',
        checklistScore: pos.checklistScore,
        followedPlan: pos.checklistScore >= 4,
        openedAt: pos.openedAt,
        closedAt: Date.now(),
        sessionLabel,
        mode,
        note: pos.note,
      });
    } else {
      remainingPositions.push(pos);
    }
  }

  return { remainingPositions, remainingOrders, closedTrades, filledOrders };
}

export function isDailyLossLocked(
  dayStartEquity: number,
  currentEquity: number,
  dailyLossLimitPct: number,
): boolean {
  if (dayStartEquity <= 0 || dailyLossLimitPct <= 0) return false;
  const drawdownPct = ((dayStartEquity - currentEquity) / dayStartEquity) * 100;
  return drawdownPct >= dailyLossLimitPct;
}

export interface ReadinessCheck {
  id: string;
  label: string;
  current: string;
  target: string;
  passed: boolean;
  progressPct: number;
}

export interface JournalMetrics {
  totalTrades: number;
  wins: number;
  losses: number;
  breakevens: number;
  winRatePct: number;
  netPnL: number;
  grossProfit: number;
  grossLoss: number;
  profitFactor: number;
  avgR: number;
  expectancyDollars: number;
  maxDrawdownDollars: number;
  maxDrawdownPct: number;
  checklistAdherencePct: number;
  equityCurve: Array<{ label: string; equity: number; pnl: number }>;
  readinessChecks: ReadinessCheck[];
  readyForLive: boolean;
}

export function computeJournalMetrics(
  trades: JournalTrade[],
  startingBalance: number,
  quizMasteryPct: number,
): JournalMetrics {
  const ordered = [...trades].sort((a, b) => a.closedAt - b.closedAt);
  let equity = startingBalance;
  let peak = startingBalance;
  let maxDrawdownDollars = 0;
  let maxDrawdownPct = 0;
  let grossProfit = 0;
  let grossLoss = 0;
  let wins = 0;
  let losses = 0;
  let breakevens = 0;
  let sumR = 0;
  let followedCount = 0;

  const equityCurve: Array<{ label: string; equity: number; pnl: number }> = [
    { label: 'Start', equity: startingBalance, pnl: 0 },
  ];

  for (let i = 0; i < ordered.length; i += 1) {
    const t = ordered[i];
    equity += t.grossPnL;
    if (equity > peak) peak = equity;
    const dd = peak - equity;
    const ddPct = peak > 0 ? (dd / peak) * 100 : 0;
    if (dd > maxDrawdownDollars) maxDrawdownDollars = dd;
    if (ddPct > maxDrawdownPct) maxDrawdownPct = ddPct;

    if (t.grossPnL > 0.01) {
      wins += 1;
      grossProfit += t.grossPnL;
    } else if (t.grossPnL < -0.01) {
      losses += 1;
      grossLoss += Math.abs(t.grossPnL);
    } else {
      breakevens += 1;
    }

    sumR += Number.isFinite(t.rMultiple) ? t.rMultiple : 0;
    if (t.followedPlan || t.checklistScore >= 4) followedCount += 1;

    equityCurve.push({
      label: `#${i + 1}`,
      equity,
      pnl: t.grossPnL,
    });
  }

  const totalTrades = ordered.length;
  const netPnL = equity - startingBalance;
  const winRatePct = totalTrades > 0 ? (wins / totalTrades) * 100 : 0;
  const profitFactor =
    grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? 99.9 : 0;
  const avgR = totalTrades > 0 ? sumR / totalTrades : 0;
  const expectancyDollars = totalTrades > 0 ? netPnL / totalTrades : 0;
  const checklistAdherencePct =
    totalTrades > 0 ? (followedCount / totalTrades) * 100 : 0;

  // Objective 5-point "Ready for Real Money?" Readiness Gate
  const readinessChecks: ReadinessCheck[] = [
    {
      id: 'sample_size',
      label: 'Logged Paper Trades',
      current: `${totalTrades}`,
      target: '≥ 50 trades',
      passed: totalTrades >= 50,
      progressPct: Math.min(100, (totalTrades / 50) * 100),
    },
    {
      id: 'profit_factor',
      label: 'Profit Factor',
      current: profitFactor === 99.9 ? '∞' : profitFactor.toFixed(2),
      target: '≥ 1.30',
      passed: totalTrades >= 10 && profitFactor >= 1.3,
      progressPct: Math.min(100, (Math.min(profitFactor, 2) / 1.3) * 100),
    },
    {
      id: 'drawdown',
      label: 'Max Drawdown Control',
      current: `${maxDrawdownPct.toFixed(1)}%`,
      target: '≤ 10.0%',
      passed: totalTrades >= 10 && maxDrawdownPct <= 10,
      progressPct: totalTrades === 0 ? 0 : maxDrawdownPct <= 10 ? 100 : Math.max(0, 100 - (maxDrawdownPct - 10) * 5),
    },
    {
      id: 'checklist',
      label: 'Pre-Trade Plan Adherence',
      current: `${checklistAdherencePct.toFixed(0)}%`,
      target: '≥ 80%',
      passed: totalTrades >= 10 && checklistAdherencePct >= 80,
      progressPct: Math.min(100, (checklistAdherencePct / 80) * 100),
    },
    {
      id: 'quiz',
      label: 'Academy Quiz Mastery',
      current: `${quizMasteryPct.toFixed(0)}%`,
      target: '≥ 80%',
      passed: quizMasteryPct >= 80,
      progressPct: Math.min(100, (quizMasteryPct / 80) * 100),
    },
  ];

  const readyForLive = readinessChecks.every((c) => c.passed);

  return {
    totalTrades,
    wins,
    losses,
    breakevens,
    winRatePct,
    netPnL,
    grossProfit,
    grossLoss,
    profitFactor,
    avgR,
    expectancyDollars,
    maxDrawdownDollars,
    maxDrawdownPct,
    checklistAdherencePct,
    equityCurve,
    readinessChecks,
    readyForLive,
  };
}
