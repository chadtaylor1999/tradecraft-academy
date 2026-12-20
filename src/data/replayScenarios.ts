import type { Candle, ReplayScenario } from '../types/trading';

/**
 * Generates deterministic 5-minute price bars starting from a real Eastern Time timestamp
 * so our chart clues (overnight highs/lows, price gaps, direction flips, 100-bar trend line)
 * show up crystal clear during practice drills.
 */
function buildBars(
  startUtcIso: string,
  segments: Array<{
    count: number;
    endPrice: number;
    volatility: number;
    wickFactor?: number;
    volumeBase?: number;
  }>,
  startPrice: number,
): Candle[] {
  const bars: Candle[] = [];
  let time = Math.floor(new Date(startUtcIso).getTime() / 1000);
  let price = startPrice;
  let seed = startPrice * 13 + 7;

  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (const seg of segments) {
    const step = (seg.endPrice - price) / seg.count;
    const wf = seg.wickFactor ?? 0.55;
    const vb = seg.volumeBase ?? 1200;
    for (let i = 0; i < seg.count; i += 1) {
      const open = price;
      const noise = (rand() - 0.5) * seg.volatility * 0.7;
      const close = i === seg.count - 1 ? seg.endPrice : open + step + noise;
      const highWick = rand() * seg.volatility * wf + 0.75;
      const lowWick = rand() * seg.volatility * wf + 0.75;
      const high = Math.max(open, close) + highWick;
      const low = Math.min(open, close) - lowWick;
      const round = (v: number) => Math.round(v * 4) / 4;
      bars.push({
        time,
        open: round(open),
        high: round(Math.max(high, open, close)),
        low: round(Math.min(low, open, close)),
        close: round(close),
        volume: Math.round(vb * (0.7 + rand() * 0.9)),
      });
      price = round(close);
      time += 300;
    }
  }
  return bars;
}

const silverBulletBars: Candle[] = buildBars(
  '2026-10-15T00:00:00Z',
  [
    { count: 16, endPrice: 28030, volatility: 14, volumeBase: 600 },
    { count: 16, endPrice: 27996, volatility: 12, volumeBase: 550 },
    { count: 16, endPrice: 28022, volatility: 12, volumeBase: 620 },
    { count: 24, endPrice: 28056, volatility: 16, volumeBase: 1100 },
    { count: 24, endPrice: 28014, volatility: 15, volumeBase: 1050 },
    { count: 24, endPrice: 28034, volatility: 12, volumeBase: 900 },
    { count: 24, endPrice: 28018, volatility: 12, volumeBase: 1150 },
    { count: 18, endPrice: 28030, volatility: 14, volumeBase: 1600 },
    { count: 5, endPrice: 27960, volatility: 18, wickFactor: 0.7, volumeBase: 3400 },
    { count: 1, endPrice: 27968, volatility: 8, wickFactor: 0.6, volumeBase: 4100 },
    { count: 1, endPrice: 28008, volatility: 5, wickFactor: 0.15, volumeBase: 5200 },
    { count: 1, endPrice: 28052, volatility: 4, wickFactor: 0.15, volumeBase: 5800 },
    { count: 1, endPrice: 28080, volatility: 6, wickFactor: 0.25, volumeBase: 4700 },
    { count: 1, endPrice: 28068, volatility: 7, wickFactor: 0.3, volumeBase: 3200 },
    { count: 2, endPrice: 28034, volatility: 6, wickFactor: 0.35, volumeBase: 2500 },
    { count: 2, endPrice: 28044, volatility: 7, wickFactor: 0.4, volumeBase: 2700 },
    { count: 8, endPrice: 28118, volatility: 12, volumeBase: 3900 },
    { count: 8, endPrice: 28162, volatility: 14, volumeBase: 3300 },
  ],
  28008,
);

silverBulletBars[167] = { time: silverBulletBars[167].time, open: 27962, high: 27978, low: 27948, close: 27975, volume: 4600 };
silverBulletBars[168] = { time: silverBulletBars[168].time, open: 27975, high: 28024, low: 27973, close: 28020, volume: 6100 };
silverBulletBars[169] = { time: silverBulletBars[169].time, open: 28020, high: 28072, low: 28016, close: 28068, volume: 5800 };
silverBulletBars[170] = { time: silverBulletBars[170].time, open: 28068, high: 28082, low: 28048, close: 28070, volume: 4200 };
silverBulletBars[171] = { time: silverBulletBars[171].time, open: 28070, high: 28072, low: 28032, close: 28036, volume: 2900 };
silverBulletBars[172] = { time: silverBulletBars[172].time, open: 28036, high: 28048, low: 28022, close: 28044, volume: 3100 };

const bearishSweepBars: Candle[] = buildBars(
  '2026-10-16T04:00:00Z',
  [
    { count: 36, endPrice: 28195, volatility: 16, volumeBase: 900 },
    { count: 30, endPrice: 28150, volatility: 15, volumeBase: 1000 },
    { count: 30, endPrice: 28208, volatility: 14, volumeBase: 1300 },
    { count: 18, endPrice: 28190, volatility: 12, volumeBase: 1400 },
    { count: 4, endPrice: 28252, volatility: 16, wickFactor: 0.75, volumeBase: 3600 },
    { count: 6, endPrice: 28128, volatility: 12, wickFactor: 0.25, volumeBase: 4800 },
    { count: 4, endPrice: 28188, volatility: 8, wickFactor: 0.35, volumeBase: 2600 },
    { count: 14, endPrice: 28024, volatility: 14, volumeBase: 4100 },
    { count: 6, endPrice: 28055, volatility: 12, volumeBase: 2300 },
  ],
  28165,
);

bearishSweepBars[118] = { time: bearishSweepBars[118].time, open: 28246, high: 28270, low: 28238, close: 28242, volume: 4700 };
bearishSweepBars[119] = { time: bearishSweepBars[119].time, open: 28242, high: 28244, low: 28188, close: 28192, volume: 6200 };
bearishSweepBars[120] = { time: bearishSweepBars[120].time, open: 28192, high: 28196, low: 28144, close: 28148, volume: 5900 };
bearishSweepBars[121] = { time: bearishSweepBars[121].time, open: 28148, high: 28158, low: 28122, close: 28132, volume: 4600 };
bearishSweepBars[122] = { time: bearishSweepBars[122].time, open: 28132, high: 28178, low: 28130, close: 28174, volume: 2700 };
bearishSweepBars[123] = { time: bearishSweepBars[123].time, open: 28174, high: 28206, low: 28166, close: 28188, volume: 2900 };

const joovierTrendBars: Candle[] = buildBars(
  '2026-10-19T04:00:00Z',
  [
    { count: 40, endPrice: 27860, volatility: 14, volumeBase: 1100 },
    { count: 40, endPrice: 27945, volatility: 15, volumeBase: 1300 },
    { count: 28, endPrice: 28035, volatility: 14, volumeBase: 1700 },
    { count: 8, endPrice: 27972, volatility: 10, wickFactor: 0.5, volumeBase: 2100 },
    { count: 2, endPrice: 27996, volatility: 7, wickFactor: 0.85, volumeBase: 2800 },
    { count: 14, endPrice: 28115, volatility: 12, wickFactor: 0.25, volumeBase: 3600 },
    { count: 10, endPrice: 28175, volatility: 14, volumeBase: 3100 },
  ],
  27790,
);

export const REPLAY_SCENARIOS: ReplayScenario[] = [
  {
    id: 'ict-ny-bullish-sb',
    title: 'Practice 1: Morning Fakeout & Bounce (10 AM Eastern)',
    subtitle: 'Fake drop traps sellers → Price jumps UP leaving a gap → Dip & Buy',
    instrumentId: 'MNQ',
    timeframe: '5m',
    startingBarCount: 162,
    strategyHint: 'ICT Silver Bullet',
    objective:
      'Click "+1 Bar" slowly (or hit "Auto-Play"). Watch price dip below the overnight low to fake people out, then zoom UP leaving an empty Price Gap (~28,024–28,048). When price dips back into that gap, practice betting UP with your Safety Stop at 27,944 and Profit Goal around 28,120!',
    bars: silverBulletBars,
    annotations: [
      { time: silverBulletBars[167].time, text: 'Fake drop traps sellers', color: '#f59e0b' },
      { time: silverBulletBars[169].time, text: 'Fast jump UP + Price Gap', color: '#10b981' },
      { time: silverBulletBars[172].time, text: 'Dip back = Buy spot', color: '#38bdf8' },
    ],
  },
  {
    id: 'ict-bearish-pdh-sweep',
    title: 'Practice 2: Fake Jump UP & Drop (Betting Price Falls)',
    subtitle: 'Fake spike traps buyers → Sharp drop leaves a gap → Sell Down',
    instrumentId: 'MNQ',
    timeframe: '5m',
    startingBarCount: 112,
    strategyHint: 'ICT 2022 Model',
    objective:
      'Watch price spike above 28,220 to trick eager buyers, then drop hard leaving a downward Price Gap (~28,196–28,238). Practice clicking "Bet Price Goes DOWN" with your Safety Stop above the fakeout tip (28,274) and Profit Goal around 28,040!',
    bars: bearishSweepBars,
    annotations: [
      { time: bearishSweepBars[118].time, text: 'Fake jump traps buyers', color: '#f59e0b' },
      { time: bearishSweepBars[120].time, text: 'Downward Price Gap', color: '#ef4444' },
    ],
  },
  {
    id: 'joovier-ha-100ema',
    title: 'Practice 3: Easy 30-Min Trend Ride (Smooth Candles + Blue Line)',
    subtitle: 'Follow the trend line — wait for a little rest, then jump back in',
    instrumentId: 'MNQ',
    timeframe: '5m',
    startingBarCount: 108,
    strategyHint: 'Joovier HA + 100 EMA',
    objective:
      'Notice Smooth Trend Candles + the blue 100-Bar Trend Line are already turned on! Price stays ABOVE the blue line (uptrend). Wait for the little red rest bars to stop falling near the blue line, then buy the first strong flat-bottom green bar!',
    bars: joovierTrendBars,
    annotations: [
      { time: joovierTrendBars[117].time, text: 'Bounced off blue line', color: '#38bdf8' },
    ],
  },
];
