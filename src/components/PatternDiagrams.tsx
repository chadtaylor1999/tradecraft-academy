import React from 'react';

export type DiagramId =
  | 'candlestick_anatomy'
  | 'fvg'
  | 'order_block'
  | 'liquidity_sweep'
  | 'bos_mss'
  | 'power_of_3'
  | 'ote_fib'
  | 'heikin_ashi_ema';

interface PatternDiagramProps {
  id: DiagramId;
  height?: number;
}

const BULL = '#10b981';
const BEAR = '#ef4444';
const GOLD = '#f59e0b';
const SKY = '#38bdf8';
const MUTED = '#94a3b8';
const BG = '#0b1120';
const GRID = '#1e293b';

export const PatternDiagram: React.FC<PatternDiagramProps> = ({ id, height = 160 }) => {
  return (
    <div className="diagram-frame" style={{ height }}>
      <svg viewBox="0 0 360 160" width="100%" height="100%" role="img" aria-label={id}>
        <rect x="0" y="0" width="360" height="160" rx="8" fill={BG} />
        <line x1="16" y1="40" x2="344" y2="40" stroke={GRID} strokeDasharray="3 4" />
        <line x1="16" y1="80" x2="344" y2="80" stroke={GRID} strokeDasharray="3 4" />
        <line x1="16" y1="120" x2="344" y2="120" stroke={GRID} strokeDasharray="3 4" />

        {id === 'candlestick_anatomy' && (
          <>
            {/* Green Up Bar */}
            <line x1="88" y1="22" x2="88" y2="136" stroke={BULL} strokeWidth="2.5" />
            <rect x="70" y="48" width="36" height="58" rx="3" fill={BULL} />
            <text x="88" y="150" fill={BULL} fontSize="10" fontWeight="700" textAnchor="middle">GREEN = PRICE UP</text>
            <text x="115" y="28" fill={MUTED} fontSize="9.5">Highest Tip (Wick)</text>
            <text x="115" y="52" fill="#e2e8f0" fontSize="9.5" fontWeight="600">Ended Here (Close)</text>
            <text x="115" y="80" fill={MUTED} fontSize="9.5">Thick Body</text>
            <text x="115" y="108" fill="#e2e8f0" fontSize="9.5" fontWeight="600">Started Here (Open)</text>
            <text x="115" y="136" fill={MUTED} fontSize="9.5">Lowest Tip (Wick)</text>

            {/* Red Down Bar */}
            <line x1="252" y1="22" x2="252" y2="136" stroke={BEAR} strokeWidth="2.5" />
            <rect x="234" y="48" width="36" height="58" rx="3" fill={BEAR} />
            <text x="252" y="150" fill={BEAR} fontSize="10" fontWeight="700" textAnchor="middle">RED = PRICE DOWN</text>
            <text x="278" y="28" fill={MUTED} fontSize="9.5">Highest Tip</text>
            <text x="278" y="52" fill="#e2e8f0" fontSize="9.5" fontWeight="600">Started (Open)</text>
            <text x="278" y="108" fill="#e2e8f0" fontSize="9.5" fontWeight="600">Ended (Close)</text>
            <text x="278" y="136" fill={MUTED} fontSize="9.5">Lowest Tip</text>
          </>
        )}

        {id === 'fvg' && (
          <>
            {/* Empty Gap Highlight */}
            <rect x="75" y="64" width="245" height="30" fill="rgba(16, 185, 129, 0.16)" stroke={BULL} strokeDasharray="4 3" strokeWidth="1" />
            <text x="306" y="82" fill={BULL} fontSize="9" fontWeight="700" textAnchor="end">PRICE GAP (FVG)</text>
            <line x1="75" y1="79" x2="320" y2="79" stroke={SKY} strokeDasharray="2 3" strokeWidth="1" />
            <text x="322" y="82" fill={SKY} fontSize="8.5" fontWeight="600">Half</text>

            {/* Candle 1 */}
            <line x1="90" y1="94" x2="90" y2="134" stroke={BULL} strokeWidth="2" />
            <rect x="78" y="102" width="24" height="22" rx="2" fill={BULL} />
            <text x="90" y="149" fill={MUTED} fontSize="9" textAnchor="middle">Bar 1</text>

            {/* Candle 2 */}
            <line x1="138" y1="44" x2="138" y2="112" stroke={BULL} strokeWidth="2" />
            <rect x="126" y="48" width="24" height="58" rx="2" fill={BULL} />
            <text x="138" y="149" fill={MUTED} fontSize="9" textAnchor="middle">Bar 2 (Fast)</text>

            {/* Candle 3 */}
            <line x1="186" y1="30" x2="186" y2="64" stroke={BULL} strokeWidth="2" />
            <rect x="174" y="34" width="24" height="24" rx="2" fill={BULL} />
            <text x="186" y="149" fill={MUTED} fontSize="9" textAnchor="middle">Bar 3</text>

            {/* Pullback & Bounce */}
            <path d="M 198 42 L 236 78 L 285 26" fill="none" stroke={GOLD} strokeWidth="2.2" strokeDasharray="4 2" />
            <circle cx="236" cy="78" r="4.5" fill={GOLD} />
            <text x="236" y="116" fill={GOLD} fontSize="9.5" fontWeight="700" textAnchor="middle">Dip Back &amp; Buy</text>
            <text x="18" y="23" fill="#e2e8f0" fontSize="9.5" fontWeight="600">Bar 1 and Bar 3 don&apos;t touch = Empty Gap left behind</text>
          </>
        )}

        {id === 'order_block' && (
          <>
            {/* Launchpad Zone */}
            <rect x="64" y="88" width="254" height="32" fill="rgba(56, 189, 248, 0.14)" stroke={SKY} strokeDasharray="4 3" strokeWidth="1" />
            <text x="310" y="107" fill={SKY} fontSize="8.8" fontWeight="700" textAnchor="end">LAUNCHPAD (ORDER BLOCK)</text>
            <line x1="50" y1="74" x2="50" y2="108" stroke={BEAR} strokeWidth="2" />
            <rect x="42" y="80" width="16" height="20" rx="2" fill={BEAR} />
            <line x1="82" y1="88" x2="82" y2="124" stroke={BEAR} strokeWidth="2" />
            <rect x="72" y="92" width="20" height="26" rx="2" fill={BEAR} stroke="#ffffff" strokeWidth="1" />
            <text x="82" y="142" fill={SKY} fontSize="9" fontWeight="700" textAnchor="middle">Last Red Bar</text>
            <rect x="106" y="64" width="18" height="44" rx="2" fill={BULL} />
            <rect x="132" y="34" width="18" height="38" rx="2" fill={BULL} />
            <path d="M 150 38 L 210 96 L 285 26" fill="none" stroke={BULL} strokeWidth="2.2" />
            <circle cx="210" cy="96" r="4.5" fill={GOLD} />
            <text x="210" y="138" fill={GOLD} fontSize="9.5" fontWeight="700" textAnchor="middle">Bounce Spot</text>
            <text x="18" y="23" fill="#e2e8f0" fontSize="9.5" fontWeight="600">Last red bar right before price blasts straight up</text>
          </>
        )}

        {id === 'liquidity_sweep' && (
          <>
            <line x1="20" y1="104" x2="340" y2="104" stroke={GOLD} strokeWidth="1.5" strokeDasharray="5 3" />
            <text x="22" y="98" fill={GOLD} fontSize="9.2" fontWeight="700">Crowd&apos;s Safety Stops Sit Right Below Here</text>
            <path d="M 35 66 L 78 104 L 118 76 L 160 104 L 195 82" fill="none" stroke={MUTED} strokeWidth="2" />
            <circle cx="78" cy="104" r="3" fill={GOLD} />
            <circle cx="160" cy="104" r="3" fill={GOLD} />
            <path d="M 195 82 L 222 136 L 250 74 L 312 24" fill="none" stroke={BULL} strokeWidth="2.5" />
            <circle cx="222" cy="136" r="4.5" fill={BEAR} />
            <text x="222" y="152" fill={BEAR} fontSize="9.2" fontWeight="700" textAnchor="middle">Fakeout Drop (Stop Hunt!)</text>
            <text x="295" y="42" fill={BULL} fontSize="9.5" fontWeight="700" textAnchor="middle">Real Move Up</text>
          </>
        )}

        {id === 'bos_mss' && (
          <>
            {/* Left: Continuation */}
            <text x="90" y="22" fill={BULL} fontSize="9.5" fontWeight="700" textAnchor="middle">Trend Keeps Going (BOS)</text>
            <path d="M 24 126 L 62 84 L 90 108 L 138 46" fill="none" stroke={BULL} strokeWidth="2.3" />
            <line x1="42" y1="84" x2="146" y2="84" stroke={SKY} strokeDasharray="3 3" strokeWidth="1.2" />
            <text x="108" y="78" fill={SKY} fontSize="9" fontWeight="700">Higher High</text>

            <line x1="180" y1="16" x2="180" y2="144" stroke={GRID} strokeWidth="1.5" />

            {/* Right: Reversal */}
            <text x="270" y="22" fill={BEAR} fontSize="9.5" fontWeight="700" textAnchor="middle">Direction Flip! (MSS)</text>
            <path d="M 200 112 L 228 72 L 252 94 L 278 44 L 318 124" fill="none" stroke={BEAR} strokeWidth="2.3" />
            <line x1="238" y1="94" x2="338" y2="94" stroke={GOLD} strokeDasharray="3 3" strokeWidth="1.2" />
            <circle cx="278" cy="44" r="3.5" fill={GOLD} />
            <text x="278" y="37" fill={GOLD} fontSize="8.5" textAnchor="middle">Fakeout</text>
            <text x="334" y="88" fill={GOLD} fontSize="9" fontWeight="700" textAnchor="end">Flips Down</text>
          </>
        )}

        {id === 'power_of_3' && (
          <>
            <rect x="20" y="64" width="96" height="40" rx="3" fill="rgba(148, 163, 184, 0.14)" stroke={MUTED} strokeDasharray="4 3" />
            <text x="68" y="122" fill={MUTED} fontSize="8.8" fontWeight="700" textAnchor="middle">1. WAIT BOX</text>
            <text x="68" y="133" fill={MUTED} fontSize="7.8" textAnchor="middle">(Sideways overnight)</text>
            <path d="M 26 88 L 44 72 L 62 96 L 80 74 L 98 94 L 116 82" fill="none" stroke={MUTED} strokeWidth="2" />

            <path d="M 116 82 L 154 128 L 182 88" fill="none" stroke={BEAR} strokeWidth="2.5" />
            <circle cx="154" cy="128" r="4" fill={BEAR} />
            <text x="158" y="146" fill={BEAR} fontSize="9" fontWeight="700" textAnchor="middle">2. FAKEOUT TRAP</text>

            <path d="M 182 88 L 222 52 L 246 66 L 318 22" fill="none" stroke={BULL} strokeWidth="2.6" />
            <text x="276" y="79" fill={BULL} fontSize="9.2" fontWeight="700" textAnchor="middle">3. REAL BIG MOVE</text>
            <text x="276" y="92" fill={MUTED} fontSize="8" textAnchor="middle">(Follow this one!)</text>
          </>
        )}

        {id === 'ote_fib' && (
          <>
            <rect x="30" y="24" width="290" height="56" fill="rgba(239, 68, 68, 0.10)" />
            <text x="312" y="39" fill={BEAR} fontSize="9.2" fontWeight="700" textAnchor="end">TOO EXPENSIVE (Good to Sell)</text>
            <line x1="30" y1="80" x2="320" y2="80" stroke="#e2e8f0" strokeWidth="1.2" strokeDasharray="4 3" />
            <text x="312" y="75" fill="#e2e8f0" fontSize="8.5" textAnchor="end">Halfway Line (50%)</text>
            <rect x="30" y="80" width="290" height="56" fill="rgba(16, 185, 129, 0.08)" />
            <rect x="30" y="93" width="290" height="20" fill="rgba(245, 158, 11, 0.25)" stroke={GOLD} strokeWidth="1" />
            <text x="312" y="106" fill={GOLD} fontSize="9.2" fontWeight="700" textAnchor="end">BEST SALE ZONE (62%–79% Off)</text>
            <text x="312" y="131" fill={BULL} fontSize="8.8" fontWeight="600" textAnchor="end">CHEAP / DISCOUNT (Good to Buy)</text>
            <path d="M 48 134 L 138 26 L 204 104 L 278 22" fill="none" stroke={SKY} strokeWidth="2.4" />
            <circle cx="204" cy="104" r="4.5" fill={GOLD} />
          </>
        )}

        {id === 'heikin_ashi_ema' && (
          <>
            <path d="M 20 128 Q 160 112 340 58" fill="none" stroke={SKY} strokeWidth="2.5" />
            <text x="336" y="48" fill={SKY} fontSize="9.2" fontWeight="700" textAnchor="end">Trend Line (100-Bar Avg)</text>
            <rect x="44" y="92" width="14" height="22" rx="2" fill={BULL} />
            <rect x="68" y="78" width="14" height="24" rx="2" fill={BULL} />
            <rect x="92" y="64" width="14" height="22" rx="2" fill={BULL} />
            <rect x="122" y="64" width="14" height="16" rx="2" fill={BEAR} />
            <rect x="146" y="74" width="14" height="18" rx="2" fill={BEAR} />
            <line x1="177" y1="74" x2="177" y2="102" stroke={GOLD} strokeWidth="2" />
            <rect x="170" y="79" width="14" height="10" rx="1" fill={GOLD} />
            <text x="177" y="122" fill={GOLD} fontSize="9" fontWeight="700" textAnchor="middle">Little Rest</text>
            <line x1="201" y1="54" x2="201" y2="82" stroke={BULL} strokeWidth="2" />
            <rect x="194" y="60" width="14" height="22" rx="2" fill={BULL} stroke="#fff" strokeWidth="1" />
            <rect x="218" y="44" width="14" height="24" rx="2" fill={BULL} />
            <rect x="242" y="28" width="14" height="24" rx="2" fill={BULL} />
            <text x="206" y="142" fill={BULL} fontSize="9.2" fontWeight="700" textAnchor="middle">Buy First Flat-Bottom Green Bar</text>
          </>
        )}
      </svg>
    </div>
  );
};
