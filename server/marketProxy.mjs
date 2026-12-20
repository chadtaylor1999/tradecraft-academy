// Zero-dependency Node market data proxy for TradeCraft Academy
// Routes:
//   GET /api/health
//   GET /api/candles?symbol=<sym>&interval=<1m|5m|15m|1h|1d>&range=<1d|5d|1mo|6mo>
//   GET /api/smt?interval=5m

const CACHE = new Map();

const CRYPTO_SYMBOLS = new Set(['BTC-USD', 'ETH-USD', 'SOL-USD']);
const COINBASE_GRANULARITY = {
  '1m': 60,
  '5m': 300,
  '15m': 900,
  '1h': 3600,
  '1d': 86400,
};

const VALID_INTERVALS = new Set(['1m', '5m', '15m', '1h', '1d']);
const VALID_RANGES = new Set(['1d', '5d', '1mo', '3mo', '6mo', '1y']);

const DEFAULT_RANGE_BY_INTERVAL = {
  '1m': '1d',
  '5m': '5d',
  '15m': '5d',
  '1h': '1mo',
  '1d': '6mo',
};

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function cacheTtlMs(interval) {
  return interval === '1m' || interval === '5m' ? 15_000 : 45_000;
}

function normalizeBars(rawBars) {
  const byTime = new Map();
  for (const bar of rawBars) {
    if (
      !bar ||
      !Number.isFinite(bar.time) ||
      !Number.isFinite(bar.open) ||
      !Number.isFinite(bar.high) ||
      !Number.isFinite(bar.low) ||
      !Number.isFinite(bar.close)
    ) {
      continue;
    }
    const time = Math.floor(bar.time);
    const high = Math.max(bar.high, bar.open, bar.close);
    const low = Math.min(bar.low, bar.open, bar.close);
    byTime.set(time, {
      time,
      open: bar.open,
      high,
      low,
      close: bar.close,
      volume: Number.isFinite(bar.volume) && bar.volume >= 0 ? bar.volume : 0,
    });
  }
  return Array.from(byTime.values()).sort((a, b) => a.time - b.time);
}

async function fetchJson(url, headers = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    const resp = await fetch(url, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/json',
        ...headers,
      },
      signal: controller.signal,
    });
    if (!resp.ok) {
      throw new Error(`Upstream HTTP ${resp.status} for ${url}`);
    }
    return await resp.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchCoinbaseCandles(symbol, interval) {
  const granularity = COINBASE_GRANULARITY[interval] ?? 300;
  const url = `https://api.exchange.coinbase.com/products/${encodeURIComponent(symbol)}/candles?granularity=${granularity}`;
  const data = await fetchJson(url);
  if (!Array.isArray(data)) {
    throw new Error('Unexpected Coinbase response payload');
  }
  // Coinbase returns [time, low, high, open, close, volume] newest-first
  const bars = normalizeBars(
    data.map((row) => ({
      time: Number(row[0]),
      low: Number(row[1]),
      high: Number(row[2]),
      open: Number(row[3]),
      close: Number(row[4]),
      volume: Number(row[5]),
    })),
  );
  const last = bars[bars.length - 1];
  const first = bars[0];
  return {
    symbol,
    interval,
    source: 'coinbase',
    delayed: false,
    bars,
    meta: {
      regularMarketPrice: last ? last.close : null,
      previousClose: first ? first.open : null,
      currency: 'USD',
      exchangeName: 'Coinbase 24/7',
      marketState: 'REGULAR',
      fetchedAt: Date.now(),
    },
  };
}

async function fetchYahooCandles(symbol, interval, range) {
  const safeRange = VALID_RANGES.has(range)
    ? range
    : DEFAULT_RANGE_BY_INTERVAL[interval] ?? '5d';
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=${encodeURIComponent(interval)}&range=${encodeURIComponent(safeRange)}&includePrePost=true`;
  const json = await fetchJson(url);
  const result = json?.chart?.result?.[0];
  if (!result) {
    throw new Error(`No chart result returned for ${symbol}`);
  }
  const timestamps = result.timestamp ?? [];
  const quote = result.indicators?.quote?.[0] ?? {};
  const opens = quote.open ?? [];
  const highs = quote.high ?? [];
  const lows = quote.low ?? [];
  const closes = quote.close ?? [];
  const volumes = quote.volume ?? [];

  const rawBars = [];
  for (let i = 0; i < timestamps.length; i += 1) {
    const t = timestamps[i];
    const o = opens[i];
    const h = highs[i];
    const l = lows[i];
    const c = closes[i];
    if (
      t == null ||
      o == null ||
      h == null ||
      l == null ||
      c == null
    ) {
      continue;
    }
    rawBars.push({
      time: Number(t),
      open: Number(o),
      high: Number(h),
      low: Number(l),
      close: Number(c),
      volume: volumes[i] == null ? 0 : Number(volumes[i]),
    });
  }

  const bars = normalizeBars(rawBars);
  const meta = result.meta ?? {};
  return {
    symbol,
    interval,
    source: 'yahoo',
    delayed: true,
    bars,
    meta: {
      regularMarketPrice:
        Number.isFinite(meta.regularMarketPrice)
          ? meta.regularMarketPrice
          : bars[bars.length - 1]?.close ?? null,
      previousClose:
        Number.isFinite(meta.chartPreviousClose)
          ? meta.chartPreviousClose
          : Number.isFinite(meta.previousClose)
            ? meta.previousClose
            : null,
      currency: meta.currency ?? 'USD',
      exchangeName: meta.exchangeName ?? 'Market',
      marketState: meta.marketState ?? 'UNKNOWN',
      fetchedAt: Date.now(),
    },
  };
}

async function getCandles(symbol, interval, range) {
  const safeInterval = VALID_INTERVALS.has(interval) ? interval : '5m';
  const safeRange = VALID_RANGES.has(range)
    ? range
    : DEFAULT_RANGE_BY_INTERVAL[safeInterval] ?? '5d';
  const key = `${symbol}|${safeInterval}|${safeRange}`;
  const now = Date.now();
  const cached = CACHE.get(key);
  if (cached && now - cached.savedAt < cacheTtlMs(safeInterval)) {
    return { ...cached.payload, cached: true };
  }
  const payload = CRYPTO_SYMBOLS.has(symbol)
    ? await fetchCoinbaseCandles(symbol, safeInterval)
    : await fetchYahooCandles(symbol, safeInterval, safeRange);
  if (payload.bars.length === 0) {
    throw new Error(`No valid OHLC bars returned for ${symbol}`);
  }
  CACHE.set(key, { savedAt: now, payload });
  return { ...payload, cached: false };
}

function findRecentSwingPivots(bars, lookback = 3) {
  const highs = [];
  const lows = [];
  for (let i = lookback; i < bars.length - lookback; i += 1) {
    let isHigh = true;
    let isLow = true;
    for (let j = i - lookback; j <= i + lookback; j += 1) {
      if (j === i) continue;
      if (bars[j].high >= bars[i].high) isHigh = false;
      if (bars[j].low <= bars[i].low) isLow = false;
      if (!isHigh && !isLow) break;
    }
    if (isHigh) highs.push({ index: i, time: bars[i].time, price: bars[i].high });
    if (isLow) lows.push({ index: i, time: bars[i].time, price: bars[i].low });
  }
  return { highs, lows };
}

async function computeSmtStatus(interval = '5m') {
  const safeInterval = VALID_INTERVALS.has(interval) ? interval : '5m';
  const [nq, es] = await Promise.all([
    getCandles('NQ=F', safeInterval, safeInterval === '1m' ? '1d' : '5d'),
    getCandles('ES=F', safeInterval, safeInterval === '1m' ? '1d' : '5d'),
  ]);
  const nqBars = nq.bars.slice(-120);
  const esBars = es.bars.slice(-120);
  const nqPivots = findRecentSwingPivots(nqBars, 3);
  const esPivots = findRecentSwingPivots(esBars, 3);

  const nqPrice = nqBars[nqBars.length - 1]?.close ?? null;
  const esPrice = esBars[esBars.length - 1]?.close ?? null;

  const nqLastHigh = nqPivots.highs.slice(-2);
  const esLastHigh = esPivots.highs.slice(-2);
  const nqLastLow = nqPivots.lows.slice(-2);
  const esLastLow = esPivots.lows.slice(-2);

  let status = 'aligned';
  let summary = 'NQ and ES recent swing structure are moving in sync (no active SMT divergence).';

  if (nqLastHigh.length === 2 && esLastHigh.length === 2) {
    const nqHigherHigh = nqLastHigh[1].price > nqLastHigh[0].price;
    const esHigherHigh = esLastHigh[1].price > esLastHigh[0].price;
    if (nqHigherHigh !== esHigherHigh) {
      status = 'bearish_smt';
      summary = nqHigherHigh
        ? `Bearish SMT: NQ printed a higher high (${nqLastHigh[1].price.toFixed(2)}) while ES failed to confirm (${esLastHigh[1].price.toFixed(2)}). Watch for downside displacement.`
        : `Bearish SMT: ES printed a higher high (${esLastHigh[1].price.toFixed(2)}) while NQ failed to confirm (${nqLastHigh[1].price.toFixed(2)}). Watch for downside displacement.`;
    }
  }

  if (status === 'aligned' && nqLastLow.length === 2 && esLastLow.length === 2) {
    const nqLowerLow = nqLastLow[1].price < nqLastLow[0].price;
    const esLowerLow = esLastLow[1].price < esLastLow[0].price;
    if (nqLowerLow !== esLowerLow) {
      status = 'bullish_smt';
      summary = nqLowerLow
        ? `Bullish SMT: NQ swept a lower low (${nqLastLow[1].price.toFixed(2)}) while ES held a higher low (${esLastLow[1].price.toFixed(2)}). Watch for bullish MSS.`
        : `Bullish SMT: ES swept a lower low (${esLastLow[1].price.toFixed(2)}) while NQ held a higher low (${nqLastLow[1].price.toFixed(2)}). Watch for bullish MSS.`;
    }
  }

  return {
    status,
    summary,
    interval: safeInterval,
    nqPrice,
    esPrice,
    updatedAt: Date.now(),
  };
}

function sendJson(res, statusCode, data) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

export async function handleApiRequest(req, res) {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const path = url.pathname;

  if (path === '/api/health') {
    sendJson(res, 200, { ok: true, time: Date.now() });
    return;
  }

  if (path === '/api/candles') {
    const symbol = (url.searchParams.get('symbol') ?? '').trim().toUpperCase();
    const interval = (url.searchParams.get('interval') ?? '5m').trim();
    const range = (url.searchParams.get('range') ?? '').trim();

    if (!symbol || !/^[A-Z0-9=.\-^]+$/.test(symbol)) {
      sendJson(res, 400, { error: 'Invalid or missing symbol parameter' });
      return;
    }

    try {
      const payload = await getCandles(symbol, interval, range);
      sendJson(res, 200, payload);
    } catch (err) {
      sendJson(res, 502, {
        error: err instanceof Error ? err.message : 'Market data upstream error',
        symbol,
        interval,
      });
    }
    return;
  }

  if (path === '/api/smt') {
    const interval = (url.searchParams.get('interval') ?? '5m').trim();
    try {
      const smt = await computeSmtStatus(interval);
      sendJson(res, 200, smt);
    } catch (err) {
      sendJson(res, 200, {
        status: 'unavailable',
        summary: 'Unable to fetch NQ/ES SMT comparison right now.',
        interval,
        nqPrice: null,
        esPrice: null,
        updatedAt: Date.now(),
        error: err instanceof Error ? err.message : 'Upstream error',
      });
    }
    return;
  }

  sendJson(res, 404, { error: `Unknown API route: ${path}` });
}
