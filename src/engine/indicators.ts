import type {
  Candle,
  FairValueGap,
  KeyLevels,
  OTERange,
  StructureEvent,
  SwingPivot,
} from '../types/trading';

export interface LinePoint {
  time: number;
  value: number;
}

/**
 * Standard Heikin Ashi smoothing formula (used in Joovier's HSS / 100 EMA strategy).
 * Always preserves original bar timestamps and volumes.
 */
export function toHeikinAshi(bars: Candle[]): Candle[] {
  if (bars.length === 0) return [];
  const result: Candle[] = [];
  let prevOpen = (bars[0].open + bars[0].close) / 2;
  let prevClose = (bars[0].open + bars[0].high + bars[0].low + bars[0].close) / 4;

  for (let i = 0; i < bars.length; i += 1) {
    const b = bars[i];
    const haClose = (b.open + b.high + b.low + b.close) / 4;
    const haOpen = i === 0 ? prevOpen : (prevOpen + prevClose) / 2;
    const haHigh = Math.max(b.high, haOpen, haClose);
    const haLow = Math.min(b.low, haOpen, haClose);
    result.push({
      time: b.time,
      open: haOpen,
      high: haHigh,
      low: haLow,
      close: haClose,
      volume: b.volume,
    });
    prevOpen = haOpen;
    prevClose = haClose;
  }
  return result;
}

/**
 * Exponential Moving Average seeded with the simple moving average of the first `period` bars.
 */
export function computeEMA(bars: Candle[], period: number): LinePoint[] {
  if (period <= 0 || bars.length < period) return [];
  const k = 2 / (period + 1);
  let sum = 0;
  for (let i = 0; i < period; i += 1) {
    sum += bars[i].close;
  }
  let ema = sum / period;
  const out: LinePoint[] = [{ time: bars[period - 1].time, value: ema }];
  for (let i = period; i < bars.length; i += 1) {
    ema = bars[i].close * k + ema * (1 - k);
    out.push({ time: bars[i].time, value: ema });
  }
  return out;
}

function getEtDateKeyAndHour(unixSeconds: number): { dateKey: string; hour: number } {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
  });
  const parts = fmt.formatToParts(new Date(unixSeconds * 1000));
  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }
  const hourRaw = Number(map.hour ?? '0');
  return {
    dateKey: `${map.year}-${map.month}-${map.day}`,
    hour: hourRaw === 24 ? 0 : hourRaw,
  };
}

/**
 * Session-reset Volume Weighted Average Price (resets each Eastern Time calendar day).
 * Falls back to equal weighting (volume=1) when feeds report 0 volume (e.g., spot FX).
 */
export function computeVWAP(bars: Candle[]): LinePoint[] {
  if (bars.length === 0) return [];
  const out: LinePoint[] = [];
  let currentDay = '';
  let cumPV = 0;
  let cumV = 0;

  for (const b of bars) {
    const { dateKey } = getEtDateKeyAndHour(b.time);
    if (dateKey !== currentDay) {
      currentDay = dateKey;
      cumPV = 0;
      cumV = 0;
    }
    const typical = (b.high + b.low + b.close) / 3;
    const vol = b.volume > 0 ? b.volume : 1;
    cumPV += typical * vol;
    cumV += vol;
    out.push({ time: b.time, value: cumPV / cumV });
  }
  return out;
}

/**
 * Detects ICT 3-candle Fair Value Gaps (FVGs) and checks mitigation by subsequent candles.
 *   Bullish FVG: candle[i].low > candle[i-2].high (upward imbalance)
 *   Bearish FVG: candle[i].high < candle[i-2].low (downward imbalance)
 */
export function detectFVGs(bars: Candle[], maxCount = 24): FairValueGap[] {
  if (bars.length < 3) return [];
  const gaps: FairValueGap[] = [];

  for (let i = 2; i < bars.length; i += 1) {
    const c1 = bars[i - 2];
    const c2 = bars[i - 1];
    const c3 = bars[i];

    let type: 'bullish' | 'bearish' | null = null;
    let top = 0;
    let bottom = 0;

    if (c3.low > c1.high) {
      type = 'bullish';
      bottom = c1.high;
      top = c3.low;
    } else if (c3.high < c1.low) {
      type = 'bearish';
      top = c1.low;
      bottom = c3.high;
    }

    if (!type) continue;

    // Track whether a later candle fills back through the FVG midpoint (or full fill)
    let mitigated = false;
    let mitigatedTime: number | undefined;
    for (let j = i + 1; j < bars.length; j += 1) {
      const future = bars[j];
      if (type === 'bullish' && future.low <= bottom) {
        mitigated = true;
        mitigatedTime = future.time;
        break;
      }
      if (type === 'bearish' && future.high >= top) {
        mitigated = true;
        mitigatedTime = future.time;
        break;
      }
    }

    gaps.push({
      id: `fvg-${type}-${c2.time}`,
      type,
      startTime: c2.time,
      confirmTime: c3.time,
      top,
      bottom,
      midpoint: (top + bottom) / 2,
      mitigated,
      mitigatedTime,
    });
  }

  return gaps.slice(-maxCount);
}

/**
 * Detects confirmed swing highs/lows, Break of Structure (BOS), Market Structure Shift (MSS),
 * Previous Day High / Low (PDH/PDL), and Asia Session High / Low (20:00–00:00 ET).
 */
export function detectStructureAndLiquidity(bars: Candle[], lookback = 3): KeyLevels {
  const swingHighs: SwingPivot[] = [];
  const swingLows: SwingPivot[] = [];

  for (let i = lookback; i < bars.length - lookback; i += 1) {
    let isHigh = true;
    let isLow = true;
    for (let j = i - lookback; j <= i + lookback; j += 1) {
      if (j === i) continue;
      if (bars[j].high >= bars[i].high) isHigh = false;
      if (bars[j].low <= bars[i].low) isLow = false;
      if (!isHigh && !isLow) break;
    }
    if (isHigh) {
      swingHighs.push({ index: i, time: bars[i].time, price: bars[i].high, kind: 'high' });
    }
    if (isLow) {
      swingLows.push({ index: i, time: bars[i].time, price: bars[i].low, kind: 'low' });
    }
  }

  // Classify BOS vs MSS using close-through of latest confirmed pivot
  const events: StructureEvent[] = [];
  let trend: 'bullish' | 'bearish' | 'neutral' = 'neutral';
  let lastActiveHigh: SwingPivot | null = null;
  let lastActiveLow: SwingPivot | null = null;
  let highIdx = 0;
  let lowIdx = 0;

  for (let i = 0; i < bars.length; i += 1) {
    // Only reveal a pivot once `lookback` confirming bars have elapsed (no look-ahead!)
    while (highIdx < swingHighs.length && swingHighs[highIdx].index + lookback <= i) {
      lastActiveHigh = swingHighs[highIdx];
      highIdx += 1;
    }
    while (lowIdx < swingLows.length && swingLows[lowIdx].index + lookback <= i) {
      lastActiveLow = swingLows[lowIdx];
      lowIdx += 1;
    }

    const bar = bars[i];
    if (lastActiveHigh && bar.close > lastActiveHigh.price) {
      const eventType = trend === 'bearish' ? 'MSS' : 'BOS';
      events.push({
        time: bar.time,
        type: eventType,
        direction: 'bullish',
        price: lastActiveHigh.price,
      });
      trend = 'bullish';
      lastActiveHigh = null;
    } else if (lastActiveLow && bar.close < lastActiveLow.price) {
      const eventType = trend === 'bullish' ? 'MSS' : 'BOS';
      events.push({
        time: bar.time,
        type: eventType,
        direction: 'bearish',
        price: lastActiveLow.price,
      });
      trend = 'bearish';
      lastActiveLow = null;
    }
  }

  // PDH / PDL (previous Eastern Time day relative to latest bar)
  let pdh: number | null = null;
  let pdl: number | null = null;
  let asiaHigh: number | null = null;
  let asiaLow: number | null = null;

  if (bars.length > 0) {
    const dayStats = new Map<string, { high: number; low: number }>();
    const etMeta = bars.map((b) => getEtDateKeyAndHour(b.time));
    for (let i = 0; i < bars.length; i += 1) {
      const { dateKey } = etMeta[i];
      const existing = dayStats.get(dateKey);
      if (!existing) {
        dayStats.set(dateKey, { high: bars[i].high, low: bars[i].low });
      } else {
        existing.high = Math.max(existing.high, bars[i].high);
        existing.low = Math.min(existing.low, bars[i].low);
      }
    }
    const orderedDays = Array.from(dayStats.keys()).sort();
    if (orderedDays.length >= 2) {
      const prev = dayStats.get(orderedDays[orderedDays.length - 2]);
      if (prev) {
        pdh = prev.high;
        pdl = prev.low;
      }
    }

    // Most recent Asia session block (20:00–23:59 ET)
    const lastDayKey = orderedDays[orderedDays.length - 1];
    const prevDayKey = orderedDays.length >= 2 ? orderedDays[orderedDays.length - 2] : null;
    const targetAsiaBars = bars.filter((_, i) => {
      const { dateKey, hour } = etMeta[i];
      return hour >= 20 && (dateKey === prevDayKey || dateKey === lastDayKey);
    });
    if (targetAsiaBars.length > 0) {
      // Narrow to most contiguous trailing Asia block
      let block: Candle[] = [targetAsiaBars[targetAsiaBars.length - 1]];
      for (let i = targetAsiaBars.length - 2; i >= 0; i -= 1) {
        if (block[0].time - targetAsiaBars[i].time <= 3600 * 6) {
          block.unshift(targetAsiaBars[i]);
        } else {
          break;
        }
      }
      asiaHigh = Math.max(...block.map((b) => b.high));
      asiaLow = Math.min(...block.map((b) => b.low));
    }
  }

  return {
    pdh,
    pdl,
    asiaHigh,
    asiaLow,
    swingHighs,
    swingLows,
    events: events.slice(-14),
  };
}

/**
 * Computes ICT Optimal Trade Entry (OTE) zone (62% / 70.5% / 79% retracement)
 * across the recent dealing range (last `lookbackBars` candles).
 */
export function computeOTE(bars: Candle[], lookbackBars = 60): OTERange | null {
  if (bars.length < 10) return null;
  const slice = bars.slice(-lookbackBars);
  let highIdx = 0;
  let lowIdx = 0;
  for (let i = 1; i < slice.length; i += 1) {
    if (slice[i].high >= slice[highIdx].high) highIdx = i;
    if (slice[i].low <= slice[lowIdx].low) lowIdx = i;
  }
  const anchorHigh = slice[highIdx].high;
  const anchorLow = slice[lowIdx].low;
  const range = anchorHigh - anchorLow;
  if (range <= 0) return null;

  // If the high formed after the low, impulse is bullish (look for pullback down into discount OTE)
  const direction: 'bullish' | 'bearish' = highIdx >= lowIdx ? 'bullish' : 'bearish';
  const equilibrium = anchorLow + range * 0.5;
  if (direction === 'bullish') {
    return {
      direction,
      anchorHigh,
      anchorLow,
      equilibrium,
      fib62: anchorHigh - range * 0.62,
      fib705: anchorHigh - range * 0.705,
      fib79: anchorHigh - range * 0.79,
    };
  }
  return {
    direction,
    anchorHigh,
    anchorLow,
    equilibrium,
    fib62: anchorLow + range * 0.62,
    fib705: anchorLow + range * 0.705,
    fib79: anchorLow + range * 0.79,
  };
}
