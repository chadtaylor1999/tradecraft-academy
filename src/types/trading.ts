export type AssetClass = 'futures' | 'equity' | 'crypto' | 'forex';

export type Timeframe = '1m' | '5m' | '15m' | '1h' | '1d';

export type CandleStyleMode = 'standard' | 'heikin_ashi';

export type MarketMode = 'live' | 'replay';

export type TradeSide = 'long' | 'short';

export type OrderType = 'market' | 'limit';

export type TabId = 'tradelab' | 'cheatsheet' | 'academy' | 'calculator' | 'journal';

export type StrategyTag =
  | 'ICT Silver Bullet'
  | 'ICT 2022 Model'
  | 'ICT Power of 3 (AMD)'
  | 'Joovier HA + 100 EMA'
  | 'A.C.T. Setup'
  | 'Discretionary Practice';

export interface Candle {
  time: number; // unix epoch seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface Instrument {
  id: string;
  label: string;
  shortName: string;
  feedSymbol: string;
  assetClass: AssetClass;
  category: string;
  pointValue: number; // dollar change per 1.00 price move per 1 unit (contract/share/coin/micro lot)
  tickSize: number;
  tickValue: number; // dollar value of 1 tick
  priceDecimals: number;
  allowFractional: boolean;
  unitLabel: string; // 'contract', 'share', 'coin', 'micro lot'
  defaultStopPoints: number;
  defaultRiskPct: number;
  badge?: string;
  warning?: string;
  notes: string;
}

export interface OverlayFlags {
  ema100: boolean;
  ema20: boolean;
  vwap: boolean;
  fvgs: boolean;
  liquidity: boolean; // PDH/PDL & Asia High/Low
  structure: boolean; // BOS / MSS markers
  ote: boolean; // 62% - 79% OTE Fib zone
}

export interface FairValueGap {
  id: string;
  type: 'bullish' | 'bearish';
  startTime: number;
  confirmTime: number;
  top: number;
  bottom: number;
  midpoint: number;
  mitigated: boolean;
  mitigatedTime?: number;
}

export interface StructureEvent {
  time: number;
  type: 'BOS' | 'MSS';
  direction: 'bullish' | 'bearish';
  price: number;
}

export interface SwingPivot {
  index: number;
  time: number;
  price: number;
  kind: 'high' | 'low';
}

export interface KeyLevels {
  pdh: number | null;
  pdl: number | null;
  asiaHigh: number | null;
  asiaLow: number | null;
  swingHighs: SwingPivot[];
  swingLows: SwingPivot[];
  events: StructureEvent[];
}

export interface OTERange {
  direction: 'bullish' | 'bearish';
  anchorHigh: number;
  anchorLow: number;
  equilibrium: number; // 0.50
  fib62: number;
  fib705: number;
  fib79: number;
}

export interface SmtStatus {
  status: 'bullish_smt' | 'bearish_smt' | 'aligned' | 'unavailable';
  summary: string;
  interval: string;
  nqPrice: number | null;
  esPrice: number | null;
  updatedAt: number;
}

export interface PendingOrder {
  id: string;
  instrumentId: string;
  side: TradeSide;
  type: OrderType;
  price: number;
  stopLoss: number;
  takeProfit: number | null;
  quantity: number;
  strategy: StrategyTag;
  checklistScore: number; // 0..5
  createdAt: number;
  barTime: number;
  note: string;
}

export interface Position {
  id: string;
  instrumentId: string;
  side: TradeSide;
  entryPrice: number;
  stopLoss: number;
  initialStopLoss: number;
  takeProfit: number | null;
  quantity: number;
  initialQuantity: number;
  strategy: StrategyTag;
  checklistScore: number;
  openedAt: number;
  entryBarTime: number;
  movedToBE: boolean;
  scaledOut: boolean;
  realizedPartialPnL: number;
  note: string;
}

export interface JournalTrade {
  id: string;
  instrumentId: string;
  side: TradeSide;
  entryPrice: number;
  exitPrice: number;
  stopLoss: number;
  takeProfit: number | null;
  quantity: number;
  grossPnL: number;
  rMultiple: number;
  strategy: StrategyTag;
  exitReason: 'TP' | 'SL' | 'MANUAL' | 'SCALE_OUT' | 'BREAKEVEN' | 'LOGGED';
  checklistScore: number; // 0..5
  followedPlan: boolean;
  openedAt: number;
  closedAt: number;
  sessionLabel: string;
  mode: 'live_paper' | 'replay_drill' | 'manual';
  note: string;
}

export interface ReplayScenario {
  id: string;
  title: string;
  subtitle: string;
  instrumentId: string;
  timeframe: Timeframe;
  startingBarCount: number;
  strategyHint: StrategyTag;
  objective: string;
  bars: Candle[];
  annotations: Array<{ time: number; text: string; color: string }>;
}

export interface PaperAccountState {
  startingBalance: number;
  cashBalance: number;
  dayStartEquity: number;
  dailyLossLimitPct: number;
  lastSessionDay: string;
  positions: Position[];
  pendingOrders: PendingOrder[];
  trades: JournalTrade[];
}

export interface AcademyProgress {
  completedModules: string[];
  bestQuizScore: number;
  totalQuizQuestions: number;
  quizAttempts: number;
  lastQuizAnswers: Record<string, number>;
}
