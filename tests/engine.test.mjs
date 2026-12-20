import assert from 'node:assert/strict';
import test from 'node:test';
import { computeEMA, detectFVGs, toHeikinAshi } from '../src/engine/indicators.ts';
import {
  calculatePositionSize,
  computeJournalMetrics,
  evaluatePositionsOnBar,
  isDailyLossLocked,
} from '../src/engine/paperBroker.ts';
import { getEasternSessionStatus } from '../src/engine/sessions.ts';

const MNQ = {
  id: 'MNQ',
  label: 'MNQ',
  shortName: 'MNQ',
  feedSymbol: 'NQ=F',
  assetClass: 'futures',
  category: 'Micro Futures',
  pointValue: 2,
  tickSize: 0.25,
  tickValue: 0.5,
  priceDecimals: 2,
  allowFractional: false,
  unitLabel: 'contract',
  defaultStopPoints: 20,
  defaultRiskPct: 1,
  notes: '',
};

const MES = { ...MNQ, id: 'MES', shortName: 'MES', feedSymbol: 'ES=F', pointValue: 5, tickValue: 1.25 };
const NQ = { ...MNQ, id: 'NQ', shortName: 'NQ', pointValue: 20, tickValue: 5 };
const SPY = { ...MNQ, id: 'SPY', shortName: 'SPY', assetClass: 'equity', pointValue: 1, tickSize: 0.01, tickValue: 0.01, unitLabel: 'share' };

test('toHeikinAshi computes exact smoothed OHLC', () => {
  const bars = [
    { time: 1, open: 100, high: 110, low: 95, close: 105, volume: 10 },
    { time: 2, open: 105, high: 115, low: 102, close: 112, volume: 20 },
  ];
  const ha = toHeikinAshi(bars);
  assert.equal(ha.length, 2);
  assert.equal(ha[0].close, 102.5);
  assert.equal(ha[0].open, 102.5);
  assert.equal(ha[1].open, 102.5); // (102.5 + 102.5)/2
  assert.equal(ha[1].close, (105 + 115 + 102 + 112) / 4);
  assert.equal(ha[1].high, 115);
  assert.equal(ha[1].low, 102);
});

test('computeEMA calculates period 3 and period 100 accurately', () => {
  const bars = [10, 20, 30, 40].map((c, i) => ({ time: i + 1, open: c, high: c, low: c, close: c, volume: 1 }));
  const ema3 = computeEMA(bars, 3);
  assert.equal(ema3.length, 2);
  assert.equal(ema3[0].value, 20); // SMA(10,20,30)
  assert.equal(ema3[1].value, 30); // 40 * 0.5 + 20 * 0.5

  const bars105 = Array.from({ length: 105 }, (_, i) => ({
    time: i + 1,
    open: 100,
    high: 101,
    low: 99,
    close: 100,
    volume: 1,
  }));
  const ema100 = computeEMA(bars105, 100);
  assert.equal(ema100.length, 6);
  assert.equal(Math.round(ema100[ema100.length - 1].value * 100) / 100, 100);
});

test('detectFVGs finds bullish & bearish gaps and tracks mitigation', () => {
  const bullishBars = [
    { time: 1, open: 100, high: 102, low: 99, close: 101, volume: 10 },
    { time: 2, open: 101, high: 112, low: 101, close: 111, volume: 50 },
    { time: 3, open: 111, high: 114, low: 106, close: 113, volume: 30 }, // gap 102..106
  ];
  const found = detectFVGs(bullishBars);
  assert.equal(found.length, 1);
  assert.equal(found[0].type, 'bullish');
  assert.equal(found[0].bottom, 102);
  assert.equal(found[0].top, 106);
  assert.equal(found[0].mitigated, false);

  const mitigatedBars = [
    ...bullishBars,
    { time: 4, open: 113, high: 113, low: 101, close: 104, volume: 40 },
  ];
  assert.equal(detectFVGs(mitigatedBars)[0].mitigated, true);

  const bearishBars = [
    { time: 1, open: 110, high: 112, low: 108, close: 109, volume: 10 },
    { time: 2, open: 109, high: 109, low: 99, close: 100, volume: 50 },
    { time: 3, open: 100, high: 104, low: 97, close: 98, volume: 30 }, // gap 104..108
  ];
  const bear = detectFVGs(bearishBars);
  assert.equal(bear.length, 1);
  assert.equal(bear[0].type, 'bearish');
  assert.equal(bear[0].top, 108);
  assert.equal(bear[0].bottom, 104);
});

test('calculatePositionSize computes exact math for MNQ, MES, NQ, SPY', () => {
  const mnq = calculatePositionSize({
    equity: 10000,
    riskPercent: 1, // $100 max risk
    entryPrice: 28000,
    stopLossPrice: 27980, // 20 pts -> $40 per MNQ
    takeProfitPrice: 28060, // 60 pts -> 1:3 R:R
    instrument: MNQ,
  });
  assert.equal(mnq.quantity, 2); // floor(100/40) = 2
  assert.equal(mnq.totalRiskDollars, 80);
  assert.equal(mnq.potentialRewardDollars, 240);
  assert.equal(mnq.rrRatio, 3);
  assert.equal(mnq.stopDistanceTicks, 80);

  const mes = calculatePositionSize({
    equity: 5000,
    riskPercent: 1, // $50
    entryPrice: 7370,
    stopLossPrice: 7360, // 10 pts -> $50 per MES
    instrument: MES,
  });
  assert.equal(mes.quantity, 1);
  assert.equal(mes.totalRiskDollars, 50);

  const nq = calculatePositionSize({
    equity: 10000,
    riskPercent: 1, // $100
    entryPrice: 28000,
    stopLossPrice: 27980, // 20 pts -> $400 per NQ!
    instrument: NQ,
  });
  assert.equal(nq.minimumUnitExceedsRisk, true);
  assert.equal(nq.totalRiskDollars, 400);

  const spy = calculatePositionSize({
    equity: 10000,
    riskPercent: 1, // $100
    entryPrice: 720,
    stopLossPrice: 718, // $2/share
    instrument: SPY,
  });
  assert.equal(spy.quantity, 50);
  assert.equal(spy.totalRiskDollars, 100);
});

test('evaluatePositionsOnBar fills limits, hits TP/SL, and applies conservative SL-first tie-breaker', () => {
  const order = {
    id: 'o1',
    instrumentId: 'MNQ',
    side: 'long',
    type: 'limit',
    price: 28000,
    stopLoss: 27980,
    takeProfit: 28060,
    quantity: 2,
    strategy: 'ICT Silver Bullet',
    checklistScore: 5,
    createdAt: 1,
    barTime: 1,
    note: '',
  };
  const fillBar = { time: 2, open: 28010, high: 28015, low: 27995, close: 28005, volume: 100 };
  const filled = evaluatePositionsOnBar([], [order], fillBar, MNQ);
  assert.equal(filled.filledOrders.length, 1);
  assert.equal(filled.remainingOrders.length, 0);
  assert.equal(filled.remainingPositions.length, 1);

  // Conservative tie-breaker: both SL (27980) and TP (28060) hit inside one candle -> SL wins!
  const crazyBar = { time: 3, open: 28005, high: 28070, low: 27975, close: 28065, volume: 500 };
  const tie = evaluatePositionsOnBar(filled.remainingPositions, [], crazyBar, MNQ);
  assert.equal(tie.closedTrades.length, 1);
  assert.equal(tie.closedTrades[0].exitReason, 'SL');
  assert.equal(tie.closedTrades[0].grossPnL, -80);
  assert.equal(tie.closedTrades[0].rMultiple, -1);

  // Clean TP hit
  const tpBar = { time: 4, open: 28010, high: 28065, low: 28005, close: 28062, volume: 200 };
  const win = evaluatePositionsOnBar(filled.remainingPositions, [], tpBar, MNQ);
  assert.equal(win.closedTrades[0].exitReason, 'TP');
  assert.equal(win.closedTrades[0].grossPnL, 240);
  assert.equal(win.closedTrades[0].rMultiple, 3);
});

test('isDailyLossLocked and computeJournalMetrics readiness gate work accurately', () => {
  assert.equal(isDailyLossLocked(10000, 9700, 3), true);
  assert.equal(isDailyLossLocked(10000, 9750, 3), false);

  const trades = Array.from({ length: 50 }, (_, i) => ({
    id: `t-${i}`,
    instrumentId: 'MNQ',
    side: 'long',
    entryPrice: 28000,
    exitPrice: i % 2 === 0 ? 28040 : 27980,
    stopLoss: 27980,
    takeProfit: 28040,
    quantity: 1,
    grossPnL: i % 2 === 0 ? 80 : -40,
    rMultiple: i % 2 === 0 ? 2 : -1,
    strategy: 'ICT Silver Bullet',
    exitReason: i % 2 === 0 ? 'TP' : 'SL',
    checklistScore: 5,
    followedPlan: true,
    openedAt: i,
    closedAt: i + 1,
    sessionLabel: 'SILVER BULLET',
    mode: 'replay_drill',
    note: '',
  }));

  const m = computeJournalMetrics(trades, 10000, 88);
  assert.equal(m.totalTrades, 50);
  assert.equal(m.profitFactor, 2);
  assert.equal(m.winRatePct, 50);
  assert.equal(m.netPnL, 1000);
  assert.equal(m.readyForLive, true);

  const unready = computeJournalMetrics(trades.slice(0, 10), 10000, 50);
  assert.equal(unready.readyForLive, false);
});

test('getEasternSessionStatus classifies key ET windows accurately (EDT / EST)', () => {
  // Wed Oct 14, 2026 14:15 UTC = 10:15 AM EDT -> NY AM Silver Bullet
  assert.equal(getEasternSessionStatus(new Date('2026-10-14T14:15:00Z')).id, 'ny_am_silver_bullet');
  // Wed Oct 14, 2026 16:30 UTC = 12:30 PM EDT -> NY Lunch Chop
  assert.equal(getEasternSessionStatus(new Date('2026-10-14T16:30:00Z')).id, 'ny_lunch');
  // Wed Oct 14, 2026 07:00 UTC = 03:00 AM EDT -> London Killzone
  assert.equal(getEasternSessionStatus(new Date('2026-10-14T07:00:00Z')).id, 'london');
  // Thu Oct 15, 2026 01:00 UTC = 09:00 PM EDT Wed -> Asia Session
  assert.equal(getEasternSessionStatus(new Date('2026-10-15T01:00:00Z')).id, 'asia');
  // Sat Oct 17, 2026 15:00 UTC -> Weekend Closed
  assert.equal(getEasternSessionStatus(new Date('2026-10-17T15:00:00Z')).id, 'weekend');
});
