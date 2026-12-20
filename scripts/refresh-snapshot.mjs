// Generates public/market-snapshot.json so static/mobile hosting (GitHub Pages)
// always has real recent bars for Futures, Stocks/ETFs, and Forex alongside
// live 24/7 Coinbase Crypto directly in the browser.
import { readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const OUT_FILE = join(ROOT, 'public', 'market-snapshot.json');
const SYMBOLS = ['NQ=F', 'ES=F', 'SPY', 'QQQ', 'NVDA', 'AAPL', 'TSLA', 'EURUSD=X', 'GBPUSD=X'];
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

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
    byTime.set(time, {
      time,
      open: Number(bar.open.toFixed(5)),
      high: Number(Math.max(bar.high, bar.open, bar.close).toFixed(5)),
      low: Number(Math.min(bar.low, bar.open, bar.close).toFixed(5)),
      close: Number(bar.close.toFixed(5)),
      volume: Number.isFinite(bar.volume) && bar.volume >= 0 ? Math.round(bar.volume) : 0,
    });
  }
  // Keep latest 360 5m bars (~30 trading hours) per symbol to keep mobile download fast
  return Array.from(byTime.values())
    .sort((a, b) => a.time - b.time)
    .slice(-360);
}

async function fetchYahoo5m(symbol) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=5m&range=5d&includePrePost=true`;
  const resp = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status} for ${symbol}`);
  const json = await resp.json();
  const result = json?.chart?.result?.[0];
  if (!result) throw new Error(`No result for ${symbol}`);
  const ts = result.timestamp ?? [];
  const q = result.indicators?.quote?.[0] ?? {};
  const raw = [];
  for (let i = 0; i < ts.length; i += 1) {
    if (
      ts[i] == null ||
      q.open?.[i] == null ||
      q.high?.[i] == null ||
      q.low?.[i] == null ||
      q.close?.[i] == null
    ) {
      continue;
    }
    raw.push({
      time: Number(ts[i]),
      open: Number(q.open[i]),
      high: Number(q.high[i]),
      low: Number(q.low[i]),
      close: Number(q.close[i]),
      volume: q.volume?.[i] == null ? 0 : Number(q.volume[i]),
    });
  }
  const bars = normalizeBars(raw);
  if (bars.length === 0) throw new Error(`Zero valid bars for ${symbol}`);
  return bars;
}

let existing = { updatedAt: null, symbols: {} };
try {
  existing = JSON.parse(await readFile(OUT_FILE, 'utf8'));
} catch {
  // First run
}

const nextSymbols = { ...(existing.symbols ?? {}) };
let okCount = 0;

for (const sym of SYMBOLS) {
  try {
    nextSymbols[sym] = await fetchYahoo5m(sym);
    okCount += 1;
    console.log(`OK ${sym}: ${nextSymbols[sym].length} bars`);
  } catch (err) {
    console.warn(`WARN ${sym}: ${err instanceof Error ? err.message : err} (kept previous snapshot)`);
  }
}

const payload = {
  updatedAt: Date.now(),
  interval: '5m',
  symbols: nextSymbols,
};

await writeFile(OUT_FILE, JSON.stringify(payload), 'utf8');
console.log(`Saved ${OUT_FILE} (${okCount}/${SYMBOLS.length} refreshed)`);
