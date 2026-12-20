import React, { useMemo, useState } from 'react';
import { INSTRUMENTS, formatCurrency, formatPrice, getInstrument } from '../data/instruments';
import { calculatePositionSize } from '../engine/paperBroker';

type CalcTab = 'sizing' | 'expectancy' | 'ote';

function simulateEquityPath(
  start: number,
  riskPct: number,
  winRatePct: number,
  rr: number,
  trades: number,
  seedInput: number,
): number[] {
  const path = [start];
  let equity = start;
  let seed = seedInput;
  const rand = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < trades; i += 1) {
    const risk = equity * (riskPct / 100);
    const won = rand() * 100 < winRatePct;
    equity = Math.max(0, equity + (won ? risk * rr : -risk));
    path.push(equity);
  }
  return path;
}

export const Calculator: React.FC = () => {
  const [tab, setTab] = useState<CalcTab>('sizing');

  const [instrumentId, setInstrumentId] = useState('MNQ');
  const [equity, setEquity] = useState(10000);
  const [riskPct, setRiskPct] = useState(1);
  const [entry, setEntry] = useState(28000);
  const [stop, setStop] = useState(27980);
  const [target, setTarget] = useState(28060);

  const [winRate, setWinRate] = useState(45);
  const [rr, setRr] = useState(2.5);
  const [simSeed, setSimSeed] = useState(42);

  const [fibDir, setFibDir] = useState<'bullish' | 'bearish'>('bullish');
  const [swingLow, setSwingLow] = useState(27948);
  const [swingHigh, setSwingHigh] = useState(28082);

  const instrument = getInstrument(instrumentId);
  const sizeResult = useMemo(
    () =>
      calculatePositionSize({
        equity,
        riskPercent: riskPct,
        entryPrice: entry,
        stopLossPrice: stop,
        takeProfitPrice: target,
        instrument,
      }),
    [equity, riskPct, entry, stop, target, instrument],
  );

  const expectancyR = (winRate / 100) * rr - (1 - winRate / 100) * 1;
  const safePath = useMemo(() => simulateEquityPath(equity, 1, winRate, rr, 50, simSeed), [equity, winRate, rr, simSeed]);
  const dangerPath = useMemo(() => simulateEquityPath(equity, 10, winRate, rr, 50, simSeed), [equity, winRate, rr, simSeed]);
  const lossStreakSafe = equity * Math.pow(0.99, 6);
  const lossStreakDanger = equity * Math.pow(0.9, 6);

  const maxEq = Math.max(...safePath, ...dangerPath, equity * 1.2);
  const toSvg = (path: number[]) =>
    path
      .map((val, i) => {
        const x = 44 + (i / (path.length - 1)) * 590;
        const y = 205 - (val / Math.max(maxEq, 1)) * 185;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  const range = Math.max(0, swingHigh - swingLow);
  const eq50 = swingLow + range * 0.5;
  const ote62 = fibDir === 'bullish' ? swingHigh - range * 0.62 : swingLow + range * 0.62;
  const ote705 = fibDir === 'bullish' ? swingHigh - range * 0.705 : swingLow + range * 0.705;
  const ote79 = fibDir === 'bullish' ? swingHigh - range * 0.79 : swingLow + range * 0.79;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Risk &amp; Money Calculators</h1>
          <p>Do the math in 2 seconds before every trade so one mistake never wipes out your account.</p>
        </div>
        <div className="seg-group">
          <button type="button" className={`seg-btn ${tab === 'sizing' ? 'active' : ''}`} onClick={() => setTab('sizing')}>
            How Big Can I Trade?
          </button>
          <button type="button" className={`seg-btn ${tab === 'expectancy' ? 'active' : ''}`} onClick={() => setTab('expectancy')}>
            1% vs 10% Safety Test
          </button>
          <button type="button" className={`seg-btn ${tab === 'ote' ? 'active' : ''}`} onClick={() => setTab('ote')}>
            Discount Sale Zone
          </button>
        </div>
      </div>

      {tab === 'sizing' && (
        <div className="cards-grid-2">
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3 style={{ margin: 0 }}>Fill In Your Trade Idea</h3>
            <div className="field">
              <label>What Are You Practicing?</label>
              <select
                value={instrumentId}
                onChange={(e) => {
                  const next = getInstrument(e.target.value);
                  setInstrumentId(next.id);
                  if (next.assetClass === 'futures') {
                    setEntry(next.id.includes('ES') ? 7370 : 28000);
                    setStop(next.id.includes('ES') ? 7362 : 27980);
                    setTarget(next.id.includes('ES') ? 7394 : 28060);
                  } else if (next.assetClass === 'crypto') {
                    setEntry(46800);
                    setStop(46400);
                    setTarget(47800);
                  } else if (next.assetClass === 'forex') {
                    setEntry(1.16);
                    setStop(1.1585);
                    setTarget(1.164);
                  } else {
                    setEntry(725);
                    setStop(723);
                    setTarget(730);
                  }
                }}
              >
                {INSTRUMENTS.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-grid-2">
              <div className="field">
                <label>Total Money in Account ($)</label>
                <input type="number" value={equity} onChange={(e) => setEquity(Number(e.target.value))} />
              </div>
              <div className="field">
                <label>Max % to Risk on 1 Trade</label>
                <input type="number" step="0.25" value={riskPct} onChange={(e) => setRiskPct(Number(e.target.value))} />
              </div>
              <div className="field">
                <label>Your Buy / Sell Price (Entry)</label>
                <input type="number" step={instrument.tickSize} value={entry} onChange={(e) => setEntry(Number(e.target.value))} />
              </div>
              <div className="field">
                <label>Safety Stop (Exit if Wrong)</label>
                <input type="number" step={instrument.tickSize} value={stop} onChange={(e) => setStop(Number(e.target.value))} />
              </div>
              <div className="field" style={{ gridColumn: 'span 2' }}>
                <label>Profit Goal (Cash Out Target)</label>
                <input type="number" step={instrument.tickSize} value={target} onChange={(e) => setTarget(Number(e.target.value))} />
              </div>
            </div>
            <p className="muted-xs">{instrument.notes}</p>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3 style={{ margin: 0 }}>Your Safe Answer</h3>
            <div className="size-summary" style={{ padding: 14 }}>
              <div className="kv">
                <span className="k">Safe Amount to Trade</span>
                <span className="v text-sky" style={{ fontSize: 22 }}>
                  {sizeResult.quantity} {instrument.unitLabel}{sizeResult.quantity === 1 ? '' : 's'}
                </span>
              </div>
              <div className="kv">
                <span className="k">Reward vs. Risk</span>
                <span className={`v ${(sizeResult.rrRatio ?? 0) >= 2 ? 'text-bull' : 'text-gold'}`} style={{ fontSize: 18 }}>
                  {sizeResult.rrRatio ? `Risk $1 → Win $${sizeResult.rrRatio.toFixed(2)}` : '—'}
                </span>
              </div>
              <div className="kv">
                <span className="k">Most You Lose if Wrong</span>
                <span className="v text-bear">{formatCurrency(sizeResult.totalRiskDollars)}</span>
              </div>
              <div className="kv">
                <span className="k">Profit if Goal Hits</span>
                <span className="v text-bull">
                  {sizeResult.potentialRewardDollars != null ? formatCurrency(sizeResult.potentialRewardDollars) : '—'}
                </span>
              </div>
              <div className="kv">
                <span className="k">Distance to Safety Stop</span>
                <span className="v">{sizeResult.stopDistancePoints.toFixed(instrument.priceDecimals)} pts</span>
              </div>
              <div className="kv">
                <span className="k">Tiny Steps (Ticks)</span>
                <span className="v">{sizeResult.stopDistanceTicks.toFixed(0)} ticks</span>
              </div>
              <div className="kv">
                <span className="k">Risk for 1 {instrument.unitLabel}</span>
                <span className="v">{formatCurrency(sizeResult.riskPerUnit)}</span>
              </div>
              <div className="kv">
                <span className="k">Your Max Budget ({riskPct}%)</span>
                <span className="v">{formatCurrency(sizeResult.maxAllowedRiskDollars)}</span>
              </div>
            </div>
            {sizeResult.minimumUnitExceedsRisk && (
              <div className="alert-box alert-danger">
                Even 1 {instrument.unitLabel} ({formatCurrency(sizeResult.riskPerUnit)}) is bigger than your {riskPct}% safety limit ({formatCurrency(sizeResult.maxAllowedRiskDollars)}). Use a smaller starter contract like Micro Nasdaq (MNQ) or move your Safety Stop closer!
              </div>
            )}
            {instrument.warning && (
              <div className="alert-box alert-warn">{instrument.warning}</div>
            )}
          </div>
        </div>
      )}

      {tab === 'expectancy' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <h3 style={{ margin: 0 }}>Why Small Risk Saves You (Same 50 Trades!)</h3>
              <p className="muted-xs">Green line = safe 1% risk per trade. Red line = gambling 10% per trade on the exact same luck.</p>
            </div>
            <button type="button" className="btn btn-primary btn-xs" onClick={() => setSimSeed((s) => s + 17)}>
              Roll 50 New Pretend Trades
            </button>
          </div>

          <div className="cards-grid-3">
            <div className="field">
              <label>Starting Money ($)</label>
              <input type="number" value={equity} onChange={(e) => setEquity(Math.max(100, Number(e.target.value)))} />
            </div>
            <div className="field">
              <label>How Often You Win: {winRate}% of trades</label>
              <input type="range" min={20} max={80} value={winRate} onChange={(e) => setWinRate(Number(e.target.value))} />
            </div>
            <div className="field">
              <label>Each Win Pays: {rr.toFixed(1)}× what a loss costs</label>
              <input type="range" min={1} max={5} step={0.1} value={rr} onChange={(e) => setRr(Number(e.target.value))} />
            </div>
          </div>

          <div className="kpi-grid" style={{ marginBottom: 0 }}>
            <div className="kpi-card">
              <div className="kpi-label">Avg Profit Per Trade</div>
              <div className={`kpi-value ${expectancyR >= 0 ? 'text-bull' : 'text-bear'}`}>
                {expectancyR >= 0 ? '+' : ''}{expectancyR.toFixed(2)}× risk
              </div>
              <div className="muted-xs">{expectancyR > 0 ? 'Winning math!' : 'Losing math — raise reward!'}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">After 6 Losses (1% Safe)</div>
              <div className="kpi-value text-bull">{formatCurrency(lossStreakSafe)}</div>
              <div className="muted-xs">Barely scratched!</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">After 6 Losses (10% Risky)</div>
              <div className="kpi-value text-bear">{formatCurrency(lossStreakDanger)}</div>
              <div className="muted-xs">Nearly cut in HALF!</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Finished At (1% vs 10%)</div>
              <div className="kpi-value" style={{ fontSize: 15 }}>
                <span className="text-bull">{formatCurrency(safePath[safePath.length - 1])}</span> /{' '}
                <span className="text-bear">{formatCurrency(dangerPath[dangerPath.length - 1])}</span>
              </div>
            </div>
          </div>

          <div className="diagram-frame" style={{ padding: 10 }}>
            <svg viewBox="0 0 660 225" width="100%" height="225">
              <line x1="44" y1="20" x2="634" y2="20" stroke="#1e293b" strokeDasharray="3 4" />
              <line x1="44" y1="112" x2="634" y2="112" stroke="#1e293b" strokeDasharray="3 4" />
              <line x1="44" y1="205" x2="634" y2="205" stroke="#334155" />
              <polyline fill="none" stroke="#ef4444" strokeWidth="2.2" points={toSvg(dangerPath)} opacity="0.9" />
              <polyline fill="none" stroke="#10b981" strokeWidth="2.6" points={toSvg(safePath)} />
              <text x="50" y="16" fill="#94a3b8" fontSize="10">${Math.round(maxEq).toLocaleString()}</text>
              <text x="50" y="220" fill="#94a3b8" fontSize="10">Start</text>
              <text x="630" y="220" fill="#94a3b8" fontSize="10" textAnchor="end">After 50 Trades</text>
              <text x="480" y="18" fill="#10b981" fontSize="11" fontWeight="700">— Safe 1% Risk</text>
              <text x="630" y="34" fill="#ef4444" fontSize="11" fontWeight="700" textAnchor="end">— Risky 10% Gambling</text>
            </svg>
          </div>
        </div>
      )}

      {tab === 'ote' && (
        <div className="cards-grid-2">
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3 style={{ margin: 0 }}>Find the &ldquo;On Sale&rdquo; Pullback Zone</h3>
            <p className="muted-xs">
              Traders call this 62%–79% pullback zone &ldquo;Optimal Trade Entry&rdquo; (shortened to OTE). Think of it like waiting for a 70%-off sale instead of paying full price!
            </p>
            <div className="seg-group">
              <button type="button" className={`seg-btn ${fibDir === 'bullish' ? 'active-bull' : ''}`} onClick={() => setFibDir('bullish')}>
                Move Went UP (Buy Cheap Dip)
              </button>
              <button type="button" className={`seg-btn ${fibDir === 'bearish' ? 'active-bear' : ''}`} onClick={() => setFibDir('bearish')}>
                Move Went DOWN (Sell High Bounce)
              </button>
            </div>
            <div className="form-grid-2">
              <div className="field">
                <label>Bottom of the Move</label>
                <input type="number" step="0.25" value={swingLow} onChange={(e) => setSwingLow(Number(e.target.value))} />
              </div>
              <div className="field">
                <label>Top of the Move</label>
                <input type="number" step="0.25" value={swingHigh} onChange={(e) => setSwingHigh(Number(e.target.value))} />
              </div>
            </div>
          </div>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h3 style={{ margin: 0 }}>Sale Prices to Watch</h3>
            <div className="size-summary">
              <div className="kv"><span className="k">Top of Move</span><span className="v">{formatPrice(swingHigh, getInstrument('MNQ'))}</span></div>
              <div className="kv"><span className="k">Bottom of Move</span><span className="v">{formatPrice(swingLow, getInstrument('MNQ'))}</span></div>
              <div className="kv"><span className="k">Halfway Line (50%)</span><span className="v text-sky">{formatPrice(eq50, getInstrument('MNQ'))}</span></div>
              <div className="kv"><span className="k">Total Size of Move</span><span className="v">{range.toFixed(2)} pts</span></div>
              <div className="kv"><span className="k">62% Pullback (Start of Sale)</span><span className="v text-gold">{formatPrice(ote62, getInstrument('MNQ'))}</span></div>
              <div className="kv"><span className="k">70.5% Sweet Spot (Best Spot)</span><span className="v text-bull">{formatPrice(ote705, getInstrument('MNQ'))}</span></div>
              <div className="kv" style={{ gridColumn: 'span 2' }}><span className="k">79% Deep Discount</span><span className="v text-gold">{formatPrice(ote79, getInstrument('MNQ'))}</span></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
