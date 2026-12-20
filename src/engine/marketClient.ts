import type { Candle, SmtStatus, Timeframe } from '../types/trading';

const CRYPTO_SYMBOLS = new Set(['BTC-USD', 'ETH-USD', 'SOL-USD']);
const COINBASE_GRANULARITY: Record<Timeframe, number> = {
  '1m': 60,
  '5m': 300,
  '15m': 900,
  '1h': 3600,
  '1d': 86400,
};

const AGGREGATE_SECONDS: Record<Timeframe, number> = {
  '1m': 300,
  '5m': 300,
  '15m': 900,
  '1h': 3600,
  '1d': 86400,
};

interface SnapshotFile {
  updatedAt: number;
  interval: string;
  symbols: Record<string, Candle[]>;
}

let cachedSnapshot: SnapshotFile | null = null;
let cachedSnapshotAt = 0;

function normalizeBars(rawBars: Candle[]): Candle[] {
  const byTime = new Map<number, Candle>();
  for (const b of rawBars) {
    if (
      !b ||
      !Number.isFinite(b.time) ||
      !Number.isFinite(b.open) ||
      !Number.isFinite(b.high) ||
      !Number.isFinite(b.low) ||
      !Number.isFinite(b.close)
    ) {
      continue;
    }
    const time = Math.floor(b.time);
    byTime.set(time, {
      time,
      open: b.open,
      high: Math.max(b.high, b.open, b.close),
      low: Math.min(b.low, b.open, b.close),
      close: b.close,
      volume: Number.isFinite(b.volume) && b.volume >= 0 ? b.volume : 0,
    });
  }
  return Array.from(byTime.values()).sort((a, b) => a.time - b.time);
}

function aggregateBars(bars: Candle[], targetInterval: Timeframe): Candle[] {
  const bucketSec = AGGREGATE_SECONDS[targetInterval];
  if (bucketSec <= 300) return bars;
  const buckets = new Map<number, Candle>();
  for (const b of bars) {
    const key = Math.floor(b.time / bucketSec) * bucketSec;
    const prev = buckets.get(key);
    if (!prev) {
      buckets.set(key, { ...b, time: key });
    } else {
      prev.high = Math.max(prev.high, b.high);
      prev.low = Math.min(prev.low, b.low);
      prev.close = b.close;
      prev.volume += b.volume;
    }
  }
  return Array.from(buckets.values()).sort((a, b) => a.time - b.time);
}

async function loadSnapshot(): Promise<SnapshotFile | null> {
  if (cachedSnapshot && Date.now() - cachedSnapshotAt < 60_000) {
    return cachedSnapshot;
  }
  try {
    const resp = await fetch('./market-snapshot.json');
    if (!resp.ok) return null;
    const ct = resp.headers.get('content-type') ?? '';
    if (!ct.includes('json')) return null;
    const data = (await resp.json()) as SnapshotFile;
    if (!data?.symbols) return null;
    cachedSnapshot = data;
    cachedSnapshotAt = Date.now();
    return data;
  } catch {
    return null;
  }
}

export interface MarketFetchResult {
  source: 'proxy' | 'coinbase' | 'snapshot';
  label: string;
  bars: Candle[];
}

export async function fetchCandlesClient(
  feedSymbol: string,
  interval: Timeframe,
): Promise<MarketFetchResult> {
  // 1) Fast path: local Node proxy when running on the Windows Desktop app
  try {
    const proxyResp = await fetch(
      `./api/candles?symbol=${encodeURIComponent(feedSymbol)}&interval=${encodeURIComponent(interval)}`,
    );
    const ct = proxyResp.headers.get('content-type') ?? '';
    if (proxyResp.ok && ct.includes('application/json')) {
      const data = await proxyResp.json();
      if (Array.isArray(data.bars) && data.bars.length > 0) {
        return {
          source: data.source === 'coinbase' ? 'coinbase' : 'proxy',
          label:
            data.source === 'coinbase'
              ? 'LIVE 24/7 CRYPTO'
              : `LIVE PRICES${data.delayed ? ' (DELAYED)' : ''}`,
          bars: normalizeBars(data.bars),
        };
      }
    }
  } catch {
    // Static mobile/web host — fall through gracefully!
  }

  // 2) Direct browser live Coinbase feed (supports CORS * for iPhone/Android!)
  if (CRYPTO_SYMBOLS.has(feedSymbol)) {
    const gran = COINBASE_GRANULARITY[interval] ?? 300;
    const cbResp = await fetch(
      `https://api.exchange.coinbase.com/products/${encodeURIComponent(feedSymbol)}/candles?granularity=${gran}`,
    );
    if (!cbResp.ok) {
      throw new Error('Could not reach live 24/7 crypto prices.');
    }
    const rows = (await cbResp.json()) as number[][];
    const bars = normalizeBars(
      rows.map((r) => ({
        time: Number(r[0]),
        low: Number(r[1]),
        high: Number(r[2]),
        open: Number(r[3]),
        close: Number(r[4]),
        volume: Number(r[5]),
      })),
    );
    if (bars.length > 0) {
      return {
        source: 'coinbase',
        label: 'LIVE 24/7 CRYPTO',
        bars,
      };
    }
  }

  // 3) Fallback for Futures / Stocks / Forex on phones: real recent saved snapshot
  const snap = await loadSnapshot();
  const snapBars = snap?.symbols?.[feedSymbol];
  if (snapBars && snapBars.length > 0) {
    const normalized = aggregateBars(normalizeBars(snapBars), interval);
    return {
      source: 'snapshot',
      label: 'RECENT REAL MARKET',
      bars: normalized,
    };
  }

  throw new Error('No market prices available offline — try a Practice Drill!');
}

function findSwings(bars: Candle[], lookback = 3) {
  const highs: number[] = [];
  const lows: number[] = [];
  for (let i = lookback; i < bars.length - lookback; i += 1) {
    let isH = true;
    let isL = true;
    for (let j = i - lookback; j <= i + lookback; j += 1) {
      if (j === i) continue;
      if (bars[j].high >= bars[i].high) isH = false;
      if (bars[j].low <= bars[i].low) isL = false;
      if (!isH && !isL) break;
    }
    if (isH) highs.push(bars[i].high);
    if (isL) lows.push(bars[i].low);
  }
  return { highs, lows };
}

export async function fetchSmtClient(interval: Timeframe): Promise<SmtStatus | null> {
  const safeInterval = interval === '1d' ? '1h' : interval;
  try {
    const resp = await fetch(`./api/smt?interval=${encodeURIComponent(safeInterval)}`);
    const ct = resp.headers.get('content-type') ?? '';
    if (resp.ok && ct.includes('application/json')) {
      return (await resp.json()) as SmtStatus;
    }
  } catch {
    // Fall back to snapshot comparison on static phone/web host
  }

  const snap = await loadSnapshot();
  const nqBars = snap?.symbols?.['NQ=F']?.slice(-120);
  const esBars = snap?.symbols?.['ES=F']?.slice(-120);
  if (!nqBars || !esBars || nqBars.length < 20 || esBars.length < 20) return null;

  const nqS = findSwings(nqBars, 3);
  const esS = findSwings(esBars, 3);
  let status: SmtStatus['status'] = 'aligned';
  let summary = 'Nasdaq and S&P 500 recent swings moved together.';

  if (nqS.highs.length >= 2 && esS.highs.length >= 2) {
    const nqHH = nqS.highs[nqS.highs.length - 1] > nqS.highs[nqS.highs.length - 2];
    const esHH = esS.highs[esS.highs.length - 1] > esS.highs[esS.highs.length - 2];
    if (nqHH !== esHH) {
      status = 'bearish_smt';
      summary = 'Recent highs disagreed between Nasdaq and S&P 500 (bearish warning clue).';
    }
  }
  if (status === 'aligned' && nqS.lows.length >= 2 && esS.lows.length >= 2) {
    const nqLL = nqS.lows[nqS.lows.length - 1] < nqS.lows[nqS.lows.length - 2];
    const esLL = esS.lows[esS.lows.length - 1] < esS.lows[esS.lows.length - 2];
    if (nqLL !== esLL) {
      status = 'bullish_smt';
      summary = 'Recent lows disagreed between Nasdaq and S&P 500 (bullish bounce clue).';
    }
  }

  return {
    status,
    summary,
    interval: safeInterval,
    nqPrice: nqBars[nqBars.length - 1].close,
    esPrice: esBars[esBars.length - 1].close,
    updatedAt: snap?.updatedAt ?? Date.now(),
  };
}
