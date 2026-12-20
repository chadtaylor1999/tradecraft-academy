import type { DiagramId } from '../components/PatternDiagrams';

export interface CheatSheetCard {
  id: string;
  category: 'Step 1: Basics' | 'Chart Clues (ICT)' | '30-Min Routine' | '3-Step Plan (A.C.T.)' | 'Safety & Risk';
  title: string;
  tagline: string;
  diagram: DiagramId;
  summary: string;
  rules: string[];
  commonMistake: string;
  proTip: string;
}

export const CHEAT_SHEET_CARDS: CheatSheetCard[] = [
  {
    id: 'candlesticks',
    category: 'Step 1: Basics',
    title: 'How to Read a Price Bar (Candlestick)',
    tagline: 'Each bar is a mini scoreboard showing who won that chunk of time',
    diagram: 'candlestick_anatomy',
    summary:
      'Every green or red bar tells a tiny story. Green means price ended HIGHER than it started. Red means price ended LOWER. The thick part is the "Body" (start to end). The skinny sticks are "Wicks" (highest and lowest prices touched along the way).',
    rules: [
      'On a 5-minute chart, each bar shows 5 minutes of action. On a 1-hour chart, each bar shows 1 hour.',
      'A long bottom stick means sellers pushed down, then buyers shoved price right back up!',
      'A long top stick means buyers pushed up, then sellers shoved price right back down!',
      'Wait for the timer to finish and the bar to close before acting.',
    ],
    commonMistake: 'Clicking Buy in the middle of a giant green jump right before it drops back down.',
    proTip: 'If you understand Open (start), Close (end), High, and Low — you already know half the game!',
  },
  {
    id: 'fvg',
    category: 'Chart Clues (ICT)',
    title: 'Price Gap (Fair Value Gap / "FVG")',
    tagline: 'An empty jump where price rushed too fast — it often comes back to visit',
    diagram: 'fvg',
    summary:
      'When big banks buy or sell super fast across 3 candles, Bar 1 and Bar 3 don’t touch — leaving an empty blank strip around Bar 2. Traders call that a Fair Value Gap (FVG). Price often dips back into that gap before taking off again.',
    rules: [
      'Upward Gap: Bar 3’s bottom sits ABOVE Bar 1’s top.',
      'Downward Gap: Bar 3’s top sits BELOW Bar 1’s bottom.',
      'The best gaps happen right after a fakeout spike during a busy morning hour.',
      'Wait for price to drift back into the gap instead of chasing way up high.',
    ],
    commonMistake: 'Trading every tiny gap when price is just drifting sideways with no energy.',
    proTip: 'Turn ON "Price Gaps (FVG)" on the Practice Chart — the app finds them automatically for you!',
  },
  {
    id: 'order-block',
    category: 'Chart Clues (ICT)',
    title: 'Launchpad Candle (Order Block / "OB")',
    tagline: 'The last opposite-color candle right before a rocket move',
    diagram: 'order_block',
    summary:
      'Right before price shoots way up, there is often one last red candle where big buyers loaded up. Traders call that candle an Order Block (OB). When price later dips back down to that launchpad, buyers often step in again.',
    rules: [
      'Going UP launchpad: Last red bar right before a huge green takeoff.',
      'Going DOWN launchpad: Last green bar right before a huge red drop.',
      'Works best when it sits right next to a Price Gap (FVG).',
      'If a candle blasts straight through the launchpad and closes past it, ignore it — it broke.',
    ],
    commonMistake: 'Picking random red bars inside a boring sideways range.',
    proTip: 'Always put your Safety Stop safely behind the launchpad, never right on the edge.',
  },
  {
    id: 'liquidity',
    category: 'Chart Clues (ICT)',
    title: 'Fakeout Stop-Hunt (Liquidity Sweep)',
    tagline: 'Big players often fake out impatient traders BEFORE the real move',
    diagram: 'liquidity_sweep',
    summary:
      'Almost everyone hides their Safety Stop right above obvious high spots or below obvious low spots. Big players know that! They push price just past that line to knock people out, grab cheap orders, and then shoot the real direction.',
    rules: [
      'Mark yesterday’s highest and lowest price plus overnight highs and lows.',
      'Don’t chase a sudden breakout right past an obvious line — wait to see if it’s a fakeout!',
      'If price pokes below a low and snaps right back above it, sellers probably just got trapped.',
      'This fakeout is Step 1 of the famous "ICT 2022" setup taught free on YouTube.',
    ],
    commonMistake: 'Putting your Safety Stop right at the exact same obvious spot as the whole crowd.',
    proTip: 'Give your Safety Stop a little breathing room just beyond the tip of the fakeout stick.',
  },
  {
    id: 'bos-mss',
    category: 'Chart Clues (ICT)',
    title: 'Trend Going vs. Direction Flip (BOS vs. MSS)',
    tagline: 'Is the trend still alive, or did it just flip around?',
    diagram: 'bos_mss',
    summary:
      'Break of Structure (BOS) simply means the trend kept going (like stepping up onto the next stair). Market Structure Shift (MSS) means price violently flipped the OTHER way after a fakeout — warning you a new trend just began.',
    rules: [
      'Uptrend + closes above the last peak = Trend Keeps Going (BOS).',
      'Fakeout spike + strong close past the last turning point = Direction Flip (MSS).',
      'Require a real candle BODY to close past the line — a tiny poke from a wick doesn’t count.',
      'Look for your Price Gap (FVG) inside the strong move that caused the flip.',
    ],
    commonMistake: 'Panicking or flipping early on a tiny wick poke before the candle even closes.',
    proTip: 'Switch the Practice Chart to "Full Pro Tools" whenever you want to see BOS/MSS arrows auto-labeled.',
  },
  {
    id: 'po3',
    category: 'Chart Clues (ICT)',
    title: '3-Stage Day Pattern (Power of 3 / "AMD")',
    tagline: '1. Wait Box → 2. Fakeout Trap → 3. Real Big Move',
    diagram: 'power_of_3',
    summary:
      'Many days follow the exact same 3 steps (shortened to AMD): Accumulation (sideways box overnight), Manipulation (fake breakout at the morning open to trap people), and Distribution (the real big move of the day).',
    rules: [
      'Stage 1 (Wait Box / Accumulation): Don’t force trades inside the slow overnight box.',
      'Stage 2 (Fakeout / Manipulation): Expect a head-fake right around 9:30 AM Eastern Time.',
      'Stage 3 (Real Move / Distribution): Join the move once it turns cleanly back out the other side.',
    ],
    commonMistake: 'Jumping in during the very first 2 minutes after the 9:30 AM opening bell.',
    proTip: 'Let the first 5 to 15 minutes show whether the opening push is a trap!',
  },
  {
    id: 'ote',
    category: 'Chart Clues (ICT)',
    title: 'Discount Sale Zone (62%–79% Pullback / "OTE")',
    tagline: 'Buy when it’s on sale (cheap) — sell when it’s overpriced',
    diagram: 'ote_fib',
    summary:
      'Just like shopping for sneakers, pros hate paying full price after a huge jump. Measure a big move in half (50%). Waiting for price to pull back 62% to 79% is called Optimal Trade Entry (OTE) — your "on sale" zone.',
    rules: [
      'Below halfway (50%) = Discount (cheap zone — good for buying UP).',
      'Above halfway (50%) = Premium (expensive zone — good for betting DOWN).',
      'The sweet spot is a 62% to 79% pullback (70.5% is dead center).',
      'Even better when a Price Gap (FVG) sits right inside that sale zone!',
    ],
    commonMistake: 'Buying at the very top after price already shot way up.',
    proTip: 'Use the "Discount Sale Zone" calculator tab to get these exact numbers in 1 second.',
  },
  {
    id: 'joovier-ha',
    category: '30-Min Routine',
    title: 'Simple 30-Minute Routine (Smooth Candles + 100-Bar Line)',
    tagline: 'One calm 30-minute session a day — zero staring at screens for 8 hours',
    diagram: 'heikin_ashi_ema',
    summary:
      'Joovier’s beginner-friendly routine uses Smooth Trend Candles (called Heikin Ashi) plus just ONE blue line: the 100-Bar Average (100 EMA). Above the blue line = only look UP. Below = only look DOWN.',
    rules: [
      'Price clearly ABOVE blue Trend Line = ONLY bet UP (buy).',
      'Price clearly BELOW blue Trend Line = ONLY bet DOWN (sell).',
      'If the blue line is flat and price keeps zigzagging across it — do NOTHING.',
      'Wait for a calm rest/pullback, then enter on the first strong trend bar with a flat edge.',
    ],
    commonMistake: 'Forgetting Smooth Candles show AVERAGED prices! Always glance at the real price when placing orders.',
    proTip: 'Try Practice Drill #3 on the Practice Chart — it turns both tools on for you automatically!',
  },
  {
    id: 'act-framework',
    category: '3-Step Plan (A.C.T.)',
    title: '3-Step Game Plan ("A.C.T.")',
    tagline: 'Analyze → Confirm → Trade (stops impulsive guessing!)',
    diagram: 'bos_mss',
    summary:
      'A simple 3-step checklist you run before EVERY trade so you act like a calm pilot instead of hitting buttons out of boredom.',
    rules: [
      '1. ANALYZE — Check the main direction, yesterday’s high/low, right time of day, and big news.',
      '2. CONFIRM — Wait for your exact setup candle to finish closing. Never guess early!',
      '3. TRADE — Size safely (max 1% risk), attach a Safety Stop + Profit Goal, and log what happened.',
    ],
    commonMistake: 'Skipping steps 1 and 2 just because price looks exciting right now.',
    proTip: 'The Practice Chart’s 5-box checklist walks you through A.C.T. on every single trade.',
  },
  {
    id: 'risk-golden-rules',
    category: 'Safety & Risk',
    title: 'Golden Money-Protection Rules',
    tagline: 'Rule #1: Don’t lose your chips. Profits come second.',
    diagram: 'power_of_3',
    summary:
      'Even great traders lose 4 or 5 trades in a row sometimes. Small risk keeps you safe so bad luck never knocks you out of the game.',
    rules: [
      '1% Max Risk Rule: On $10,000, risk AT MOST $100 on one trade (use $50 / 0.5% while learning!).',
      '3% Daily Stop Rule: Lose 3% today? App locks trading. Close it and come back tomorrow.',
      'ALWAYS use a real computer Safety Stop — never say "I’ll exit mentally later."',
      'Low deposit ("margin") does NOT limit your losses! Only a Safety Stop protects you.',
    ],
    commonMistake: 'Risking 10% or 20% to "make it big fast" — a normal 6-loss streak wipes out HALF your account.',
    proTip: 'Open "Risk & Money Calc → 1% vs 10% Safety Test" to watch that math happen live!',
  },
];

export const PLAYBOOK_COMPARISON = [
  {
    name: 'Plan A: Morning Fakeout Setup (ICT "Silver Bullet")',
    bestFor: 'Patient traders who like 1 clear hour with crisp rules',
    windows: '10:00–11:00 AM Eastern Time (and 2:00–3:00 PM Eastern)',
    chart: 'Normal Candles (5-minute)',
    indicators: 'Price Gaps (FVG) + Key Highs & Lows',
    steps: [
      'Check yesterday’s high/low and overnight range',
      'Wait for a fakeout push to knock out crowd stops',
      'Wait for a strong snap-back & Direction Flip',
      'Enter when price dips into the empty Price Gap',
      'Put Safety Stop past the fakeout tip; aim for 2× reward',
    ],
  },
  {
    name: 'Plan B: Simple 30-Min Trend Plan (Joovier)',
    bestFor: 'Brand-new beginners & busy school/work schedules',
    windows: 'First 30–60 min after 9:30 AM Eastern Time',
    chart: 'Smooth Trend Candles (Heikin Ashi)',
    indicators: 'Just 1 blue line: 100-Bar Trend Average',
    steps: [
      'Only buy ABOVE the blue line; only sell BELOW it',
      'Skip if the blue line looks flat and messy',
      'Wait for a short rest back near the blue line',
      'Enter on the first strong trend bar back the right way',
      'Set Safety Stop + 2× Profit Goal, take 1–2 trades & stop',
    ],
  },
  {
    name: 'Plan C: 3-Step Safety Habit (A.C.T.)',
    bestFor: 'Staying calm and building good habits on ANY chart',
    windows: 'Active hours only — skip the 12:00–1:30 PM Lunch Trap',
    chart: 'Works on Futures, Stocks, Crypto, and Currencies',
    indicators: '5-Box Checklist + Money Calculator + Journal',
    steps: [
      'Analyze: Direction, highs/lows, and news check',
      'Confirm: Wait for your rule candle to close',
      'Trade: Safe 1% size, Safety Stop, Profit Goal',
      'Write down 1 quick sentence on what you saw',
      'Review every weekend before touching a dime of real cash',
    ],
  },
];

export const KILLZONE_TABLE = [
  { session: 'Overnight Asia Range', hoursEt: '8:00 PM – 12:00 AM Eastern', activity: 'Calm / Sideways', playbook: 'Draws the overnight box highs and lows.' },
  { session: 'London Morning Open', hoursEt: '2:00 AM – 5:00 AM Eastern', activity: 'Busy (Currencies)', playbook: 'Often fakes out past the overnight box.' },
  { session: 'Before New York Opens', hoursEt: '8:00 AM – 9:30 AM Eastern', activity: 'News Spike Risk', playbook: 'Check 8:30 AM Inflation/Jobs news. Wait for calm.' },
  { session: 'New York Opening Bell', hoursEt: '9:30 AM – 10:00 AM Eastern', activity: 'Very Busy', playbook: 'Wild opening swings — watch for the morning fakeout!' },
  { session: 'Best Morning Hour ("Silver Bullet")', hoursEt: '10:00 AM – 11:00 AM Eastern', activity: 'BEST HOUR', playbook: 'Cleanest setup hour of the day. 1 great trade & done!' },
  { session: 'Midday Lunch Trap', hoursEt: '12:00 PM – 1:30 PM Eastern', activity: 'SLOW / TRAP', playbook: 'Avoid! Choppy back-and-forth wastes money.' },
  { session: 'Afternoon Hour ("PM Window")', hoursEt: '2:00 PM – 3:00 PM Eastern', activity: 'Busy (Watch Fed)', playbook: 'Second window — skip if Federal Reserve announces rates.' },
];

export const SCAM_RED_FLAGS = [
  'Fake social-media accounts stealing real YouTubers’ videos and linking to private Telegram groups saying "Copy my trades!" (the exact TikTok link we checked earlier had a risky Telegram link!).',
  'ANYONE promising "guaranteed daily money," "95% win rate," or asking you to send cash/crypto so they can trade for you.',
  'Flashing screenshots of giant profits with no official tax/broker proof — fake paper-account apps make it easy to fake screenshots.',
  'Charging $500–$5,000 to teach basic concepts that are 100% free (everything on this app is free public knowledge!).',
  'Mixing up "$50 minimum deposit to open a trade" with "safe amount to keep in your account" — borrowed trading power can wipe out small accounts in seconds.',
];
