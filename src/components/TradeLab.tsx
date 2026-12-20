import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CandlestickSeries,
  ColorType,
  LineSeries,
  LineStyle,
  createChart,
  createSeriesMarkers,
  type IChartApi,
  type IPriceLine,
  type ISeriesApi,
  type ISeriesMarkersPluginApi,
  type SeriesMarker,
  type Time,
} from 'lightweight-charts';
import {
  AlertTriangle,
  FastForward,
  HelpCircle,
  Info,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  StepForward,
} from 'lucide-react';
import {
  INSTRUMENTS,
  formatCurrency,
  formatPrice,
  getInstrument,
} from '../data/instruments';
import { REPLAY_SCENARIOS } from '../data/replayScenarios';
import {
  computeEMA,
  computeOTE,
  computeVWAP,
  detectFVGs,
  detectStructureAndLiquidity,
  toHeikinAshi,
} from '../engine/indicators';
import { fetchCandlesClient, fetchSmtClient } from '../engine/marketClient';
import { calculatePositionSize, calculateUnrealizedPnL } from '../engine/paperBroker';
import type {
  Candle,
  CandleStyleMode,
  FairValueGap,
  Instrument,
  MarketMode,
  OrderType,
  OverlayFlags,
  PaperAccountState,
  PendingOrder,
  Position,
  SmtStatus,
  StrategyTag,
  Timeframe,
  TradeSide,
} from '../types/trading';

interface TradeLabProps {
  account: PaperAccountState;
  equity: number;
  lockedOut: boolean;
  sessionLabel: string;
  requestedScenarioId: string | null;
  onClearRequestedScenario: () => void;
  onPlaceMarketOrder: (pos: Position) => void;
  onPlaceLimitOrder: (order: PendingOrder) => void;
  onCancelOrder: (orderId: string) => void;
  onMoveSLToBE: (positionId: string) => void;
  onScaleOutHalf: (positionId: string, currentPrice: number, instrument: Instrument) => void;
  onClosePosition: (positionId: string, currentPrice: number, instrument: Instrument) => void;
  onEvaluateBar: (bar: Candle, instrument: Instrument, mode: 'live_paper' | 'replay_drill') => void;
  onResetDayLockout: () => void;
  onNotify: (msg: string) => void;
}

const TIMEFRAMES: Array<{ id: Timeframe; label: string }> = [
  { id: '1m', label: '1 min' },
  { id: '5m', label: '5 min' },
  { id: '15m', label: '15 min' },
  { id: '1h', label: '1 hr' },
  { id: '1d', label: '1 day' },
];

const STRATEGIES: Array<{ value: StrategyTag; label: string }> = [
  { value: 'ICT Silver Bullet', label: 'Morning Fakeout Hour (10–11 AM)' },
  { value: 'ICT 2022 Model', label: 'Fakeout + Price Gap Setup' },
  { value: 'ICT Power of 3 (AMD)', label: '3-Stage Day Pattern' },
  { value: 'Joovier HA + 100 EMA', label: '30-Min Smooth Candles + Blue Line' },
  { value: 'A.C.T. Setup', label: '3-Step Safety Plan (A.C.T.)' },
  { value: 'Discretionary Practice', label: 'Just Trying an Idea' },
];

const CHECKLIST_ITEMS = [
  'Good time of day (or a Practice Drill) — NOT the midday lunch trap',
  'I see the main direction (buy cheap dips, sell high bounces)',
  'I waited for a clear clue bar to finish closing (no guessing!)',
  'My Safety Stop is set and keeps my loss small (1% to 2% max)',
  'My Profit Goal tries to win at least 2× what I risk',
];

const GROUPED_INSTRUMENTS = INSTRUMENTS.reduce<Record<string, Instrument[]>>((acc, inst) => {
  if (!acc[inst.category]) acc[inst.category] = [];
  acc[inst.category].push(inst);
  return acc;
}, {});

export const TradeLab: React.FC<TradeLabProps> = ({
  account,
  equity,
  lockedOut,
  sessionLabel,
  requestedScenarioId,
  onClearRequestedScenario,
  onPlaceMarketOrder,
  onPlaceLimitOrder,
  onCancelOrder,
  onMoveSLToBE,
  onScaleOutHalf,
  onClosePosition,
  onEvaluateBar,
  onResetDayLockout,
  onNotify,
}) => {
  // Simple View by default so beginners only see the essentials!
  const [proMode, setProMode] = useState(false);
  const [showHowTo, setShowHowTo] = useState(true);

  const [instrumentId, setInstrumentId] = useState<string>('MNQ');
  const [timeframe, setTimeframe] = useState<Timeframe>('5m');
  const [candleMode, setCandleMode] = useState<CandleStyleMode>('standard');
  const [marketMode, setMarketMode] = useState<MarketMode>('replay');
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('ict-ny-bullish-sb');

  const [overlays, setOverlays] = useState<OverlayFlags>({
    ema100: true,
    ema20: false,
    vwap: false,
    fvgs: true,
    liquidity: true,
    structure: false,
    ote: false,
  });

  const [liveBars, setLiveBars] = useState<Candle[]>([]);
  const [feedSource, setFeedSource] = useState<string>('PRACTICE DRILL');
  const [feedError, setFeedError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [smt, setSmt] = useState<SmtStatus | null>(null);

  const [replayIndex, setReplayIndex] = useState<number>(162);
  const [isPlaying, setIsPlaying] = useState(false);
  const [replaySpeed, setReplaySpeed] = useState<1 | 2 | 5>(2);
  const [selectedFvg, setSelectedFvg] = useState<FairValueGap | null>(null);

  const [side, setSide] = useState<TradeSide>('long');
  const [orderType, setOrderType] = useState<OrderType>('market');
  const [strategy, setStrategy] = useState<StrategyTag>('ICT Silver Bullet');
  const [riskPct, setRiskPct] = useState<number>(1);
  const [entryInput, setEntryInput] = useState<string>('');
  const [stopInput, setStopInput] = useState<string>('');
  const [targetInput, setTargetInput] = useState<string>('');
  const [tradeNote, setTradeNote] = useState<string>('');
  const [strictChecklist, setStrictChecklist] = useState<boolean>(true);
  const [checklist, setChecklist] = useState<boolean[]>([false, false, false, false, false]);

  const instrument = getInstrument(instrumentId);
  const activeScenario = useMemo(
    () => REPLAY_SCENARIOS.find((s) => s.id === selectedScenarioId) ?? null,
    [selectedScenarioId],
  );

  useEffect(() => {
    if (!requestedScenarioId) return;
    const scenario = REPLAY_SCENARIOS.find((s) => s.id === requestedScenarioId);
    if (scenario) {
      setMarketMode('replay');
      setSelectedScenarioId(scenario.id);
      setInstrumentId(scenario.instrumentId);
      setTimeframe(scenario.timeframe);
      setStrategy(scenario.strategyHint);
      setReplayIndex(scenario.startingBarCount);
      setIsPlaying(false);
      setSelectedFvg(null);
      setFeedSource('PRACTICE DRILL');
      if (scenario.id === 'joovier-ha-100ema') {
        setCandleMode('heikin_ashi');
        setOverlays((o) => ({ ...o, ema100: true }));
      } else {
        setCandleMode('standard');
      }
      onNotify(`Loaded ${scenario.title}`);
    }
    onClearRequestedScenario();
  }, [requestedScenarioId, onClearRequestedScenario, onNotify]);

  const fetchLiveCandles = useCallback(async () => {
    setLoading(true);
    setFeedError(null);
    try {
      const result = await fetchCandlesClient(instrument.feedSymbol, timeframe);
      setLiveBars(result.bars);
      setFeedSource(result.label);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load market prices';
      setFeedError(msg);
      setFeedSource('OFFLINE');
    } finally {
      setLoading(false);
    }
  }, [instrument.feedSymbol, timeframe]);

  const fetchSmt = useCallback(async () => {
    try {
      const data = await fetchSmtClient(timeframe);
      if (data) setSmt(data);
    } catch {
      // Ignore silently
    }
  }, [timeframe]);

  useEffect(() => {
    if (marketMode === 'live' || selectedScenarioId === 'live-history') {
      void fetchLiveCandles();
      void fetchSmt();
    } else if (activeScenario) {
      setFeedSource('PRACTICE DRILL');
      setFeedError(null);
    }
  }, [marketMode, selectedScenarioId, activeScenario, fetchLiveCandles, fetchSmt]);

  useEffect(() => {
    if (marketMode !== 'live') return;
    const id = window.setInterval(() => {
      void fetchLiveCandles();
      void fetchSmt();
    }, 25_000);
    return () => window.clearInterval(id);
  }, [marketMode, fetchLiveCandles, fetchSmt]);

  const fullBars = useMemo<Candle[]>(() => {
    if (marketMode === 'replay' && activeScenario) {
      return activeScenario.bars;
    }
    return liveBars;
  }, [marketMode, activeScenario, liveBars]);

  const visibleBars = useMemo<Candle[]>(() => {
    if (fullBars.length === 0) return [];
    if (marketMode === 'replay') {
      const clamped = Math.max(10, Math.min(replayIndex, fullBars.length));
      return fullBars.slice(0, clamped);
    }
    return fullBars;
  }, [fullBars, marketMode, replayIndex]);

  const currentBar = visibleBars[visibleBars.length - 1] ?? null;
  const currentPrice = currentBar?.close ?? 0;

  const displayedBars = useMemo(
    () => (candleMode === 'heikin_ashi' ? toHeikinAshi(visibleBars) : visibleBars),
    [visibleBars, candleMode],
  );

  const ema100Data = useMemo(
    () => (overlays.ema100 ? computeEMA(displayedBars, 100) : []),
    [displayedBars, overlays.ema100],
  );
  const ema20Data = useMemo(
    () => (proMode && overlays.ema20 ? computeEMA(displayedBars, 20) : []),
    [displayedBars, overlays.ema20, proMode],
  );
  const vwapData = useMemo(
    () => (proMode && overlays.vwap ? computeVWAP(visibleBars) : []),
    [visibleBars, overlays.vwap, proMode],
  );
  const fvgs = useMemo(
    () => (overlays.fvgs ? detectFVGs(visibleBars, 18) : []),
    [visibleBars, overlays.fvgs],
  );
  const activeFvgs = useMemo(() => fvgs.filter((g) => !g.mitigated).slice(-5), [fvgs]);
  const keyLevels = useMemo(
    () =>
      overlays.liquidity || (proMode && overlays.structure)
        ? detectStructureAndLiquidity(visibleBars, 3)
        : null,
    [visibleBars, overlays.liquidity, overlays.structure, proMode],
  );
  const ote = useMemo(
    () => (proMode && overlays.ote ? computeOTE(visibleBars, 60) : null),
    [visibleBars, overlays.ote, proMode],
  );

  const lastSeedRef = useRef<string>('');
  useEffect(() => {
    if (!currentBar) return;
    const key = `${instrument.id}|${marketMode}|${selectedScenarioId}|${side}`;
    if (lastSeedRef.current === key && entryInput !== '' && stopInput !== '') return;
    lastSeedRef.current = key;
    const dir = side === 'long' ? 1 : -1;
    const dec = instrument.priceDecimals;
    setEntryInput(currentBar.close.toFixed(dec));
    setStopInput((currentBar.close - dir * instrument.defaultStopPoints).toFixed(dec));
    setTargetInput((currentBar.close + dir * instrument.defaultStopPoints * 2.5).toFixed(dec));
  }, [currentBar, instrument, marketMode, selectedScenarioId, side, entryInput, stopInput]);

  const prevEvaluatedBarRef = useRef<string>('');
  useEffect(() => {
    if (!currentBar) return;
    const evalKey = `${instrument.id}|${marketMode}|${currentBar.time}|${currentBar.close}|${currentBar.high}|${currentBar.low}`;
    if (prevEvaluatedBarRef.current === evalKey) return;
    prevEvaluatedBarRef.current = evalKey;
    onEvaluateBar(
      currentBar,
      instrument,
      marketMode === 'replay' ? 'replay_drill' : 'live_paper',
    );
  }, [currentBar, instrument, marketMode, onEvaluateBar]);

  useEffect(() => {
    if (marketMode !== 'replay' || !isPlaying) return;
    const ms = replaySpeed === 1 ? 1000 : replaySpeed === 2 ? 500 : 200;
    const id = window.setInterval(() => {
      setReplayIndex((idx) => {
        if (idx >= fullBars.length) {
          setIsPlaying(false);
          return fullBars.length;
        }
        return idx + 1;
      });
    }, ms);
    return () => window.clearInterval(id);
  }, [marketMode, isPlaying, replaySpeed, fullBars.length]);

  // ------------- LIGHTWEIGHT CHARTS v5 SETUP -------------
  const chartContainerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const ema100SeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const ema20SeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const vwapSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const markersPluginRef = useRef<ISeriesMarkersPluginApi<Time> | null>(null);
  const priceLinesRef = useRef<IPriceLine[]>([]);

  useEffect(() => {
    const el = chartContainerRef.current;
    if (!el) return;

    const chart = createChart(el, {
      layout: {
        background: { type: ColorType.Solid, color: '#0b1120' },
        textColor: '#94a3b8',
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: 11,
      },
      grid: {
        vertLines: { color: 'rgba(30, 45, 74, 0.5)' },
        horzLines: { color: 'rgba(30, 45, 74, 0.5)' },
      },
      crosshair: {
        vertLine: { color: '#38bdf8', width: 1, style: LineStyle.Dashed },
        horzLine: { color: '#38bdf8', width: 1, style: LineStyle.Dashed },
      },
      rightPriceScale: { borderColor: '#1e2d4a' },
      timeScale: { borderColor: '#1e2d4a', timeVisible: true, secondsVisible: false },
      width: el.clientWidth,
      height: el.clientHeight || 460,
    });

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#10b981',
      downColor: '#ef4444',
      borderVisible: false,
      wickUpColor: '#10b981',
      wickDownColor: '#ef4444',
    });

    const ema100Series = chart.addSeries(LineSeries, {
      color: '#38bdf8',
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: true,
      title: '100-Bar Line',
    });
    const ema20Series = chart.addSeries(LineSeries, {
      color: '#a78bfa',
      lineWidth: 1,
      priceLineVisible: false,
      lastValueVisible: false,
      title: '20-Bar Line',
    });
    const vwapSeries = chart.addSeries(LineSeries, {
      color: '#f59e0b',
      lineWidth: 1,
      lineStyle: LineStyle.Dashed,
      priceLineVisible: false,
      lastValueVisible: false,
      title: 'Daily Avg',
    });

    const markersPlugin = createSeriesMarkers(candleSeries, []);

    chartRef.current = chart;
    candleSeriesRef.current = candleSeries;
    ema100SeriesRef.current = ema100Series;
    ema20SeriesRef.current = ema20Series;
    vwapSeriesRef.current = vwapSeries;
    markersPluginRef.current = markersPlugin;

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        chart.applyOptions({ width: Math.floor(rect.width), height: Math.floor(rect.height) });
      }
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
      candleSeriesRef.current = null;
      ema100SeriesRef.current = null;
      ema20SeriesRef.current = null;
      vwapSeriesRef.current = null;
      markersPluginRef.current = null;
      priceLinesRef.current = [];
    };
  }, []);

  useEffect(() => {
    const candleSeries = candleSeriesRef.current;
    const ema100Series = ema100SeriesRef.current;
    const ema20Series = ema20SeriesRef.current;
    const vwapSeries = vwapSeriesRef.current;
    const markersPlugin = markersPluginRef.current;
    if (!candleSeries || !ema100Series || !ema20Series || !vwapSeries || !markersPlugin) return;

    candleSeries.applyOptions({
      priceFormat: {
        type: 'price',
        precision: instrument.priceDecimals,
        minMove: instrument.tickSize,
      },
    });

    candleSeries.setData(
      displayedBars.map((b) => ({
        time: b.time as Time,
        open: b.open,
        high: b.high,
        low: b.low,
        close: b.close,
      })),
    );

    ema100Series.setData(ema100Data.map((p) => ({ time: p.time as Time, value: p.value })));
    ema20Series.setData(ema20Data.map((p) => ({ time: p.time as Time, value: p.value })));
    vwapSeries.setData(vwapData.map((p) => ({ time: p.time as Time, value: p.value })));

    const markers: SeriesMarker<Time>[] = [];
    const barTimeSet = new Set(displayedBars.map((b) => b.time));

    if (proMode && overlays.structure && keyLevels) {
      for (const ev of keyLevels.events) {
        if (!barTimeSet.has(ev.time)) continue;
        markers.push({
          time: ev.time as Time,
          position: ev.direction === 'bullish' ? 'belowBar' : 'aboveBar',
          color: ev.type === 'MSS' ? '#f59e0b' : '#38bdf8',
          shape: ev.direction === 'bullish' ? 'arrowUp' : 'arrowDown',
          text: ev.type === 'MSS' ? 'Flip (MSS)' : 'Break (BOS)',
        });
      }
    }

    if (overlays.fvgs) {
      for (const gap of activeFvgs.slice(-3)) {
        if (!barTimeSet.has(gap.confirmTime)) continue;
        markers.push({
          time: gap.confirmTime as Time,
          position: gap.type === 'bullish' ? 'belowBar' : 'aboveBar',
          color: gap.type === 'bullish' ? '#10b981' : '#ef4444',
          shape: 'circle',
          text: gap.type === 'bullish' ? 'Up Gap' : 'Down Gap',
        });
      }
    }

    if (marketMode === 'replay' && activeScenario) {
      for (const ann of activeScenario.annotations) {
        if (!barTimeSet.has(ann.time)) continue;
        markers.push({
          time: ann.time as Time,
          position: 'aboveBar',
          color: ann.color,
          shape: 'square',
          text: ann.text,
        });
      }
    }

    markers.sort((a, b) => Number(a.time) - Number(b.time));
    markersPlugin.setMarkers(markers);

    for (const oldLine of priceLinesRef.current) {
      candleSeries.removePriceLine(oldLine);
    }
    priceLinesRef.current = [];

    const addLine = (
      price: number | null | undefined,
      color: string,
      title: string,
      style: LineStyle = LineStyle.Dashed,
      lineWidth: 1 | 2 = 1,
    ) => {
      if (price == null || !Number.isFinite(price)) return;
      const line = candleSeries.createPriceLine({
        price,
        color,
        lineWidth,
        lineStyle: style,
        axisLabelVisible: true,
        title,
      });
      priceLinesRef.current.push(line);
    };

    if (overlays.liquidity && keyLevels) {
      addLine(keyLevels.pdh, '#f43f5e', 'Yesterday High', LineStyle.Dotted);
      addLine(keyLevels.pdl, '#22c55e', 'Yesterday Low', LineStyle.Dotted);
      addLine(keyLevels.asiaHigh, '#f59e0b', 'Overnight High', LineStyle.Dashed);
      addLine(keyLevels.asiaLow, '#f59e0b', 'Overnight Low', LineStyle.Dashed);
    }

    if (proMode && overlays.ote && ote) {
      addLine(ote.equilibrium, '#94a3b8', 'Halfway (50%)', LineStyle.Dotted);
      addLine(ote.fib62, '#f59e0b', 'Sale 62%', LineStyle.Dashed);
      addLine(ote.fib705, '#10b981', 'Best 70.5%', LineStyle.Solid);
      addLine(ote.fib79, '#f59e0b', 'Sale 79%', LineStyle.Dashed);
    }

    if (selectedFvg) {
      const fvgColor = selectedFvg.type === 'bullish' ? '#10b981' : '#ef4444';
      addLine(selectedFvg.top, fvgColor, 'Gap Top', LineStyle.Solid);
      addLine(selectedFvg.midpoint, '#38bdf8', 'Gap Half', LineStyle.Dotted);
      addLine(selectedFvg.bottom, fvgColor, 'Gap Bottom', LineStyle.Solid);
    }

    for (const pos of account.positions) {
      if (pos.instrumentId !== instrument.id) continue;
      addLine(pos.entryPrice, '#38bdf8', pos.side === 'long' ? 'ENTRY (UP)' : 'ENTRY (DOWN)', LineStyle.Solid, 2);
      addLine(pos.stopLoss, '#ef4444', 'Safety Stop', LineStyle.Solid, 1);
      addLine(pos.takeProfit, '#10b981', 'Profit Goal', LineStyle.Solid, 1);
    }
    for (const ord of account.pendingOrders) {
      if (ord.instrumentId !== instrument.id) continue;
      addLine(ord.price, '#a78bfa', ord.side === 'long' ? 'WAIT BUY' : 'WAIT SELL', LineStyle.Dashed, 1);
    }
  }, [
    displayedBars,
    ema100Data,
    ema20Data,
    vwapData,
    overlays,
    proMode,
    keyLevels,
    activeFvgs,
    ote,
    selectedFvg,
    account.positions,
    account.pendingOrders,
    instrument,
    marketMode,
    activeScenario,
  ]);

  const fitKey = `${instrumentId}|${timeframe}|${marketMode}|${selectedScenarioId}|${fullBars.length > 0}`;
  const lastFitRef = useRef('');
  useEffect(() => {
    if (!chartRef.current || displayedBars.length === 0) return;
    if (lastFitRef.current === fitKey) return;
    lastFitRef.current = fitKey;
    chartRef.current.timeScale().fitContent();
  }, [fitKey, displayedBars.length]);

  const activeOrderType: OrderType = proMode ? orderType : 'market';
  const entryVal = activeOrderType === 'market' ? currentPrice : Number(entryInput);
  const stopVal = Number(stopInput);
  const targetVal = targetInput.trim() === '' ? null : Number(targetInput);
  const sizeCalc = useMemo(
    () =>
      calculatePositionSize({
        equity,
        riskPercent: riskPct,
        entryPrice: entryVal,
        stopLossPrice: stopVal,
        takeProfitPrice: targetVal,
        instrument,
      }),
    [equity, riskPct, entryVal, stopVal, targetVal, instrument],
  );

  const checklistScore = checklist.filter(Boolean).length;
  const sideStopValid =
    entryVal > 0 &&
    stopVal > 0 &&
    ((side === 'long' && stopVal < entryVal) || (side === 'short' && stopVal > entryVal));
  const sideTargetValid =
    targetVal == null ||
    (side === 'long' ? targetVal > entryVal : targetVal < entryVal);

  const canSubmit =
    !lockedOut &&
    currentBar != null &&
    sizeCalc.valid &&
    sideStopValid &&
    sideTargetValid &&
    (!strictChecklist || checklistScore === CHECKLIST_ITEMS.length);

  function handleSubmitOrder() {
    if (!currentBar || !canSubmit) return;
    if (activeOrderType === 'market') {
      const pos: Position = {
        id: `pos-${Date.now()}`,
        instrumentId: instrument.id,
        side,
        entryPrice: currentBar.close,
        stopLoss: stopVal,
        initialStopLoss: stopVal,
        takeProfit: targetVal,
        quantity: sizeCalc.quantity,
        initialQuantity: sizeCalc.quantity,
        strategy,
        checklistScore,
        openedAt: Date.now(),
        entryBarTime: currentBar.time,
        movedToBE: false,
        scaledOut: false,
        realizedPartialPnL: 0,
        note: tradeNote,
      };
      onPlaceMarketOrder(pos);
      onNotify(
        `Started fake trade! Betting ${side === 'long' ? 'UP' : 'DOWN'} with ${sizeCalc.quantity} ${instrument.unitLabel}${sizeCalc.quantity === 1 ? '' : 's'} @ ${formatPrice(currentBar.close, instrument)}`,
      );
    } else {
      const order: PendingOrder = {
        id: `ord-${Date.now()}`,
        instrumentId: instrument.id,
        side,
        type: 'limit',
        price: entryVal,
        stopLoss: stopVal,
        takeProfit: targetVal,
        quantity: sizeCalc.quantity,
        strategy,
        checklistScore,
        createdAt: Date.now(),
        barTime: currentBar.time,
        note: tradeNote,
      };
      onPlaceLimitOrder(order);
      onNotify(`Waiting order placed at ${formatPrice(entryVal, instrument)}!`);
    }
    setTradeNote('');
  }

  function handleSelectScenario(id: string) {
    setSelectedScenarioId(id);
    setIsPlaying(false);
    setSelectedFvg(null);
    if (id === 'live-history') {
      setReplayIndex(Math.min(60, Math.max(20, liveBars.length - 40)));
      return;
    }
    const sc = REPLAY_SCENARIOS.find((s) => s.id === id);
    if (sc) {
      setInstrumentId(sc.instrumentId);
      setTimeframe(sc.timeframe);
      setStrategy(sc.strategyHint);
      setReplayIndex(sc.startingBarCount);
      setCandleMode(id === 'joovier-ha-100ema' ? 'heikin_ashi' : 'standard');
      if (id === 'joovier-ha-100ema') setOverlays((o) => ({ ...o, ema100: true }));
    }
  }

  return (
    <div>
      {/* Friendly collapsible 3-step helper */}
      {showHowTo && (
        <div className="howto-strip">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', flex: 1 }}>
            <HelpCircle size={16} className="text-sky" />
            <span style={{ fontSize: 12.5 }}>
              <strong>How to practice here:</strong>{' '}
              <span className="text-sky">1)</span> Click <strong>&ldquo;+1 Bar&rdquo;</strong> to move forward in time ·{' '}
              <span className="text-sky">2)</span> Pick <strong>UP (Buy)</strong> or <strong>DOWN (Sell)</strong> on the right ·{' '}
              <span className="text-sky">3)</span> Check the 5 safety boxes &amp; watch what happens — zero real cash!
            </span>
          </div>
          <button type="button" className="btn-close-xs" onClick={() => setShowHowTo(false)} title="Hide tip">
            ×
          </button>
        </div>
      )}

      {/* Toolbar */}
      <div className="tradelab-toolbar">
        <div className="toolbar-group">
          <select
            className="instrument-select"
            value={instrumentId}
            onChange={(e) => {
              setInstrumentId(e.target.value);
              setSelectedFvg(null);
              if (marketMode === 'replay' && selectedScenarioId !== 'live-history') {
                setMarketMode('live');
              }
            }}
          >
            {Object.entries(GROUPED_INSTRUMENTS).map(([cat, list]) => (
              <optgroup key={cat} label={cat}>
                {list.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.shortName}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

          <div className="seg-group">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf.id}
                type="button"
                className={`seg-btn ${timeframe === tf.id ? 'active' : ''}`}
                onClick={() => setTimeframe(tf.id)}
              >
                {tf.label}
              </button>
            ))}
          </div>

          <div className="seg-group">
            <button
              type="button"
              className={`seg-btn ${candleMode === 'standard' ? 'active' : ''}`}
              onClick={() => setCandleMode('standard')}
            >
              Normal Bars
            </button>
            <button
              type="button"
              className={`seg-btn ${candleMode === 'heikin_ashi' ? 'active' : ''}`}
              onClick={() => setCandleMode('heikin_ashi')}
              title="Smoothed trend candles (called Heikin Ashi)"
            >
              Smooth Bars
            </button>
          </div>
        </div>

        <div className="toolbar-group">
          <div className="seg-group">
            <button
              type="button"
              className={`seg-btn ${!proMode ? 'active' : ''}`}
              onClick={() => setProMode(false)}
            >
              Simple View
            </button>
            <button
              type="button"
              className={`seg-btn ${proMode ? 'active-bull' : ''}`}
              onClick={() => setProMode(true)}
            >
              Full Pro Tools
            </button>
          </div>

          <div className="seg-group">
            <button
              type="button"
              className={`seg-btn ${marketMode === 'replay' ? 'active' : ''}`}
              onClick={() => {
                setMarketMode('replay');
                if (selectedScenarioId === 'live-history' && liveBars.length > 50) {
                  setReplayIndex(Math.floor(liveBars.length * 0.6));
                }
              }}
            >
              Practice Drill
            </button>
            <button
              type="button"
              className={`seg-btn ${marketMode === 'live' ? 'active-bull' : ''}`}
              onClick={() => {
                setIsPlaying(false);
                setMarketMode('live');
              }}
            >
              Live Market
            </button>
          </div>
          <span className={`badge ${feedSource.includes('LIVE') ? 'badge-bull' : 'badge-gold'}`}>
            {loading ? 'LOADING...' : feedSource}
          </span>
          {marketMode === 'live' && (
            <button type="button" className="btn btn-xs" onClick={() => void fetchLiveCandles()} title="Refresh live prices">
              <RefreshCw size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Chart Helpers (Only 3 simple buttons in Simple View!) */}
      <div className="overlay-bar">
        <div className="toolbar-group">
          <span className="muted-xs" style={{ fontWeight: 700, marginRight: 2 }}>SHOW ON CHART:</span>
          <button type="button" className={`chip-toggle ${overlays.ema100 ? 'on' : ''}`} onClick={() => setOverlays((o) => ({ ...o, ema100: !o.ema100 }))}>
            Blue Trend Line (100-Bar Avg)
          </button>
          <button type="button" className={`chip-toggle ${overlays.fvgs ? 'on-bull' : ''}`} onClick={() => setOverlays((o) => ({ ...o, fvgs: !o.fvgs }))}>
            Price Gaps / FVGs ({activeFvgs.length})
          </button>
          <button type="button" className={`chip-toggle ${overlays.liquidity ? 'on-gold' : ''}`} onClick={() => setOverlays((o) => ({ ...o, liquidity: !o.liquidity }))}>
            Yesterday &amp; Overnight High/Low
          </button>
          {proMode && (
            <>
              <button type="button" className={`chip-toggle ${overlays.ema20 ? 'on' : ''}`} onClick={() => setOverlays((o) => ({ ...o, ema20: !o.ema20 }))}>
                Fast Line (20 EMA)
              </button>
              <button type="button" className={`chip-toggle ${overlays.vwap ? 'on-gold' : ''}`} onClick={() => setOverlays((o) => ({ ...o, vwap: !o.vwap }))}>
                Daily Avg Price (VWAP)
              </button>
              <button type="button" className={`chip-toggle ${overlays.structure ? 'on' : ''}`} onClick={() => setOverlays((o) => ({ ...o, structure: !o.structure }))}>
                Break / Flip Arrows (BOS/MSS)
              </button>
              <button type="button" className={`chip-toggle ${overlays.ote ? 'on-gold' : ''}`} onClick={() => setOverlays((o) => ({ ...o, ote: !o.ote }))}>
                Sale Zone (62–79% OTE)
              </button>
            </>
          )}
        </div>

        {proMode && (
          <div
            className="smt-pill"
            title={smt?.summary ?? 'Checks if Nasdaq (NQ) and S&P 500 (ES) agree with each other'}
            style={{
              borderColor:
                smt?.status === 'bullish_smt'
                  ? 'var(--bull)'
                  : smt?.status === 'bearish_smt'
                    ? 'var(--bear)'
                    : 'var(--border)',
              color:
                smt?.status === 'bullish_smt'
                  ? 'var(--bull)'
                  : smt?.status === 'bearish_smt'
                    ? 'var(--bear)'
                    : 'var(--muted)',
            }}
          >
            <span>Twins Check (NQ vs ES):</span>
            <strong>
              {smt?.status === 'bullish_smt'
                ? 'Disagree (Bullish clue)'
                : smt?.status === 'bearish_smt'
                  ? 'Disagree (Bearish clue)'
                  : smt?.status === 'aligned'
                    ? 'Moving Together'
                    : '—'}
            </strong>
          </div>
        )}
      </div>

      {/* Replay Controls */}
      {marketMode === 'replay' && (
        <div className="replay-bar">
          <div style={{ flex: 1, minWidth: 260 }}>
            <div className="toolbar-group">
              <select
                className="instrument-select"
                style={{ minWidth: 300 }}
                value={selectedScenarioId}
                onChange={(e) => handleSelectScenario(e.target.value)}
              >
                {REPLAY_SCENARIOS.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {sc.title}
                  </option>
                ))}
                <option value="live-history">Replay Recent Real Prices ({instrument.shortName})</option>
              </select>
              <span className="mono muted-xs">
                Bar {visibleBars.length} of {fullBars.length}
              </span>
            </div>
            {activeScenario && (
              <div className="replay-objective">
                <strong className="text-gold">Your Mission:</strong> {activeScenario.objective}
              </div>
            )}
          </div>
          <div className="toolbar-group">
            <button
              type="button"
              className="btn btn-primary btn-xs"
              onClick={() => setIsPlaying((p) => !p)}
              disabled={replayIndex >= fullBars.length}
            >
              {isPlaying ? <Pause size={13} /> : <Play size={13} />}
              {isPlaying ? 'Pause' : 'Auto-Play'}
            </button>
            <button
              type="button"
              className="btn btn-xs"
              onClick={() => {
                setIsPlaying(false);
                setReplayIndex((i) => Math.min(fullBars.length, i + 1));
              }}
              disabled={replayIndex >= fullBars.length}
            >
              <StepForward size={13} /> +1 Bar
            </button>
            <div className="seg-group">
              {([1, 2, 5] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  className={`seg-btn ${replaySpeed === spd ? 'active' : ''}`}
                  onClick={() => setReplaySpeed(spd)}
                >
                  <FastForward size={10} style={{ verticalAlign: 'middle' }} /> {spd}x
                </button>
              ))}
            </div>
            <button
              type="button"
              className="btn btn-xs"
              onClick={() => {
                setIsPlaying(false);
                setReplayIndex(
                  activeScenario
                    ? activeScenario.startingBarCount
                    : Math.max(20, Math.floor(fullBars.length * 0.6)),
                );
              }}
            >
              <RotateCcw size={12} /> Start Over
            </button>
          </div>
        </div>
      )}

      {/* Main Chart + Order Box */}
      <div className="tradelab-grid">
        <div className="chart-panel">
          <div className="chart-header">
            <div className="toolbar-group">
              <strong style={{ fontSize: 15, color: '#f8fafc' }}>{instrument.shortName}</strong>
              <span className="badge badge-sky">
                ${instrument.pointValue} per point · ${instrument.tickValue} per tiny step
              </span>
            </div>
            <div className="toolbar-group">
              <span className="chart-price-big">{formatPrice(currentPrice, instrument)}</span>
              {currentBar && (
                <span className="mono muted-xs">
                  {new Date(currentBar.time * 1000).toLocaleString('en-US', {
                    timeZone: 'America/New_York',
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                    hour12: true,
                  })}{' '}
                  Eastern
                </span>
              )}
            </div>
          </div>

          <div ref={chartContainerRef} className="chart-container" />

          {candleMode === 'heikin_ashi' && (
            <div className="chart-banner">
              <Info size={14} />
              <span>
                <strong>Smooth Bars (Heikin Ashi) are ON:</strong> Bars are averaged to look cleaner. Your trades always use the REAL price shown above ({formatPrice(currentPrice, instrument)}).
              </span>
            </div>
          )}
          {feedError && marketMode === 'live' && (
            <div className="chart-banner" style={{ color: '#fecaca', background: 'rgba(239,68,68,0.12)' }}>
              <AlertTriangle size={14} />
              <span>{feedError} — Try Practice Drill or Bitcoin (open 24/7)!</span>
            </div>
          )}
        </div>

        {/* Right Sidebar: Plain-English Practice Trade Box */}
        <aside className="card order-ticket">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: 14, color: '#f8fafc' }}>Make a Practice Trade</strong>
            <span className="badge badge-muted">FAKE MONEY ($0)</span>
          </div>

          {lockedOut && (
            <div className="alert-box alert-danger" style={{ flexDirection: 'column' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <ShieldAlert size={15} />
                <strong>Daily Stop Limit Reached ({account.dailyLossLimitPct}%)</strong>
              </div>
              <span>We paused trading for today so you don&apos;t try to chase losses. Good habit!</span>
              <button type="button" className="btn btn-xs" onClick={onResetDayLockout}>
                Start a New Practice Day
              </button>
            </div>
          )}

          {instrument.warning && (
            <div className="alert-box alert-warn">
              <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{instrument.warning}</span>
            </div>
          )}

          <div className="seg-group" style={{ width: '100%' }}>
            <button
              type="button"
              style={{ flex: 1, fontSize: 11.5, padding: '7px 6px' }}
              className={`seg-btn ${side === 'long' ? 'active-bull' : ''}`}
              onClick={() => {
                setSide('long');
                if (currentPrice > 0) {
                  setStopInput((currentPrice - instrument.defaultStopPoints).toFixed(instrument.priceDecimals));
                  setTargetInput((currentPrice + instrument.defaultStopPoints * 2.5).toFixed(instrument.priceDecimals));
                }
              }}
            >
              ↑ Goes UP (Buy)
            </button>
            <button
              type="button"
              style={{ flex: 1, fontSize: 11.5, padding: '7px 6px' }}
              className={`seg-btn ${side === 'short' ? 'active-bear' : ''}`}
              onClick={() => {
                setSide('short');
                if (currentPrice > 0) {
                  setStopInput((currentPrice + instrument.defaultStopPoints).toFixed(instrument.priceDecimals));
                  setTargetInput((currentPrice - instrument.defaultStopPoints * 2.5).toFixed(instrument.priceDecimals));
                }
              }}
            >
              ↓ Goes DOWN (Sell)
            </button>
          </div>

          <div className="form-grid-2">
            {proMode && (
              <div className="field">
                <label>When to Enter</label>
                <select value={orderType} onChange={(e) => setOrderType(e.target.value as OrderType)}>
                  <option value="market">Right Now (Market)</option>
                  <option value="limit">Wait for Price (Limit)</option>
                </select>
              </div>
            )}
            <div className="field" style={{ gridColumn: proMode ? undefined : 'span 2' }}>
              <label>Game Plan You&apos;re Testing</label>
              <select value={strategy} onChange={(e) => setStrategy(e.target.value as StrategyTag)}>
                {STRATEGIES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label>{activeOrderType === 'market' ? 'Current Price' : 'Wait Entry Price'}</label>
              <input
                type="number"
                step={instrument.tickSize}
                disabled={activeOrderType === 'market'}
                value={activeOrderType === 'market' ? currentPrice.toFixed(instrument.priceDecimals) : entryInput}
                onChange={(e) => setEntryInput(e.target.value)}
              />
            </div>
            <div className="field">
              <label>Safety Stop (Exit if Wrong)</label>
              <input
                type="number"
                step={instrument.tickSize}
                value={stopInput}
                onChange={(e) => setStopInput(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label>Profit Goal (Auto-Cash Out)</label>
            <input
              type="number"
              step={instrument.tickSize}
              value={targetInput}
              onChange={(e) => setTargetInput(e.target.value)}
              placeholder="Optional"
            />
          </div>

          <div className="field">
            <label>How Much to Risk: {riskPct}% ({formatCurrency(equity * (riskPct / 100))} max)</label>
            <div className="seg-group" style={{ width: '100%' }}>
              {[0.5, 1, 1.5, 2].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  style={{ flex: 1 }}
                  className={`seg-btn ${riskPct === pct ? 'active' : ''}`}
                  onClick={() => setRiskPct(pct)}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>

          <div className="size-summary">
            <div className="kv">
              <span className="k">Safe Size</span>
              <span className="v text-sky">
                {sizeCalc.quantity} {instrument.unitLabel}{sizeCalc.quantity === 1 ? '' : 's'}
              </span>
            </div>
            <div className="kv">
              <span className="k">Reward vs. Risk</span>
              <span className={`v ${(sizeCalc.rrRatio ?? 0) >= 2 ? 'text-bull' : (sizeCalc.rrRatio ?? 0) >= 1.5 ? 'text-gold' : 'text-bear'}`} style={{ fontSize: 12.5 }}>
                {sizeCalc.rrRatio ? `$1 → $${sizeCalc.rrRatio.toFixed(2)}` : '—'}
              </span>
            </div>
            <div className="kv">
              <span className="k">Most You Lose</span>
              <span className="v text-bear">{formatCurrency(sizeCalc.totalRiskDollars)}</span>
            </div>
            <div className="kv">
              <span className="k">Could Win</span>
              <span className="v text-bull">
                {sizeCalc.potentialRewardDollars != null ? formatCurrency(sizeCalc.potentialRewardDollars) : '—'}
              </span>
            </div>
          </div>

          {!sideStopValid && entryVal > 0 && (
            <div className="alert-box alert-danger">
              For {side === 'long' ? 'UP (Buy)' : 'DOWN (Sell)'}, your Safety Stop must be {side === 'long' ? 'BELOW' : 'ABOVE'} the entry price!
            </div>
          )}
          {!sideTargetValid && (
            <div className="alert-box alert-danger">
              For {side === 'long' ? 'UP (Buy)' : 'DOWN (Sell)'}, your Profit Goal must be {side === 'long' ? 'ABOVE' : 'BELOW'} the entry price!
            </div>
          )}
          {sizeCalc.minimumUnitExceedsRisk && (
            <div className="alert-box alert-warn">
              Even 1 {instrument.unitLabel} ({formatCurrency(sizeCalc.riskPerUnit)}) is bigger than your {riskPct}% safety budget. Use smaller MNQ/MES or move your Safety Stop closer!
            </div>
          )}
          {sizeCalc.rrRatio != null && sizeCalc.rrRatio < 1.5 && sideTargetValid && (
            <div className="alert-box alert-warn">
              Reward is a bit small compared to your risk. Try aiming to win at least 2× what you risk!
            </div>
          )}

          <div className="checklist-box">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 11.5 }}>5-Box Safety Check ({checklistScore}/5)</strong>
              <label style={{ fontSize: 10.5, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={strictChecklist}
                  onChange={(e) => setStrictChecklist(e.target.checked)}
                />
                Require all 5
              </label>
            </div>
            {CHECKLIST_ITEMS.map((label, idx) => (
              <label key={label} className="check-row">
                <input
                  type="checkbox"
                  checked={checklist[idx]}
                  onChange={(e) => {
                    const next = [...checklist];
                    next[idx] = e.target.checked;
                    setChecklist(next);
                  }}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          <div className="field">
            <label>Quick Note (Optional)</label>
            <input
              type="text"
              value={tradeNote}
              onChange={(e) => setTradeNote(e.target.value)}
              placeholder="Why am I taking this trade?"
            />
          </div>

          <button
            type="button"
            className={`btn ${side === 'long' ? 'btn-bull' : 'btn-bear'}`}
            style={{ width: '100%', padding: '11px 12px', fontSize: 13.5 }}
            disabled={!canSubmit}
            onClick={handleSubmitOrder}
          >
            {side === 'long' ? '↑ Bet Goes UP' : '↓ Bet Goes DOWN'} ({sizeCalc.quantity} {instrument.unitLabel}{sizeCalc.quantity === 1 ? '' : 's'})
          </button>
          {strictChecklist && checklistScore < 5 && !lockedOut && (
            <div className="muted-xs" style={{ textAlign: 'center', color: 'var(--gold)' }}>
              Check all 5 safety boxes above to unlock the button!
            </div>
          )}
        </aside>
      </div>

      {/* Bottom Panel */}
      <div className="card positions-panel">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <strong style={{ fontSize: 14 }}>
            My Open Fake Trades ({account.positions.length})
            {account.pendingOrders.length > 0 ? ` · Waiting Orders (${account.pendingOrders.length})` : ''}
          </strong>
          {activeFvgs.length > 0 && (
            <div className="fvg-list">
              <span className="muted-xs" style={{ alignSelf: 'center', fontWeight: 700 }}>Open Price Gaps (click to highlight):</span>
              {activeFvgs.map((gap) => (
                <button
                  key={gap.id}
                  type="button"
                  className="fvg-chip"
                  style={{
                    borderColor: selectedFvg?.id === gap.id ? 'var(--sky)' : gap.type === 'bullish' ? 'var(--bull)' : 'var(--bear)',
                    color: gap.type === 'bullish' ? 'var(--bull)' : 'var(--bear)',
                  }}
                  onClick={() => {
                    setSelectedFvg((cur) => (cur?.id === gap.id ? null : gap));
                    if (proMode && orderType === 'limit') {
                      setEntryInput(gap.midpoint.toFixed(instrument.priceDecimals));
                    }
                  }}
                >
                  {gap.type === 'bullish' ? '▲ Up Gap' : '▼ Down Gap'} {formatPrice(gap.bottom, instrument)}–{formatPrice(gap.top, instrument)}
                </button>
              ))}
            </div>
          )}
        </div>

        {account.positions.length === 0 && account.pendingOrders.length === 0 ? (
          <p className="muted-xs">
            No open trades yet! Pick a Practice Drill above, click <strong>+1 Bar</strong> a few times, check the 5 safety boxes, and try a fake-money trade.
          </p>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Status</th>
                  <th>Item</th>
                  <th>Direction</th>
                  <th>Size</th>
                  <th>Start Price</th>
                  <th>Safety Stop / Goal</th>
                  <th>Won / Lost So Far</th>
                  <th>Buttons</th>
                </tr>
              </thead>
              <tbody>
                {account.positions.map((pos) => {
                  const posInst = getInstrument(pos.instrumentId);
                  const markPrice = pos.instrumentId === instrument.id ? currentPrice : pos.entryPrice;
                  const uPnL = calculateUnrealizedPnL(pos, markPrice, posInst);
                  return (
                    <tr key={pos.id}>
                      <td><span className="badge badge-bull">OPEN</span></td>
                      <td className="mono strong">{pos.instrumentId}</td>
                      <td><span className={`badge ${pos.side === 'long' ? 'badge-bull' : 'badge-bear'}`}>{pos.side === 'long' ? 'UP (Buy)' : 'DOWN (Sell)'}</span></td>
                      <td className="mono">{pos.quantity}</td>
                      <td className="mono">{formatPrice(pos.entryPrice, posInst)}</td>
                      <td className="mono">
                        <span className="text-bear">{formatPrice(pos.stopLoss, posInst)}</span> /{' '}
                        <span className="text-bull">{pos.takeProfit != null ? formatPrice(pos.takeProfit, posInst) : '—'}</span>
                      </td>
                      <td className={`mono strong ${uPnL >= 0 ? 'text-bull' : 'text-bear'}`}>
                        {formatCurrency(uPnL, true)}
                      </td>
                      <td>
                        <div className="toolbar-group">
                          <button
                            type="button"
                            className="btn btn-xs"
                            disabled={pos.movedToBE}
                            onClick={() => onMoveSLToBE(pos.id)}
                          >
                            Move Stop to $0 Loss
                          </button>
                          <button
                            type="button"
                            className="btn btn-xs"
                            disabled={pos.scaledOut || (!posInst.allowFractional && pos.quantity < 2)}
                            onClick={() => onScaleOutHalf(pos.id, markPrice, posInst)}
                          >
                            Cash Out Half
                          </button>
                          <button
                            type="button"
                            className="btn btn-xs btn-bear"
                            onClick={() => onClosePosition(pos.id, markPrice, posInst)}
                          >
                            Exit Now
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {account.pendingOrders.map((ord) => {
                  const ordInst = getInstrument(ord.instrumentId);
                  return (
                    <tr key={ord.id}>
                      <td><span className="badge badge-sky">WAITING</span></td>
                      <td className="mono strong">{ord.instrumentId}</td>
                      <td><span className={`badge ${ord.side === 'long' ? 'badge-bull' : 'badge-bear'}`}>{ord.side === 'long' ? 'UP (Buy)' : 'DOWN (Sell)'}</span></td>
                      <td className="mono">{ord.quantity}</td>
                      <td className="mono">{formatPrice(ord.price, ordInst)}</td>
                      <td className="mono">
                        <span className="text-bear">{formatPrice(ord.stopLoss, ordInst)}</span> /{' '}
                        <span className="text-bull">{ord.takeProfit != null ? formatPrice(ord.takeProfit, ordInst) : '—'}</span>
                      </td>
                      <td className="muted-xs">Waiting for price...</td>
                      <td>
                        <button type="button" className="btn btn-xs" onClick={() => onCancelOrder(ord.id)}>
                          Cancel
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
