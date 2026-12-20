export type GlossaryCategory =
  | 'Basics'
  | 'Buying & Safety'
  | 'Chart Clues'
  | 'Market Times & News'
  | 'Scorecard';

export interface GlossaryEntry {
  term: string;
  acronym?: string;
  category: GlossaryCategory;
  simpleMeaning: string;
  analogy: string;
}

export const GLOSSARY_TERMS: GlossaryEntry[] = [
  // Basics
  {
    term: 'Paper Trading (Fake-Money Practice)',
    category: 'Basics',
    simpleMeaning:
      'Practicing trades on real-looking charts using $10,000 of pretend money so mistakes cost $0.',
    analogy: 'Like a flight simulator for pilots — you crash the pretend plane first so you never crash a real one.',
  },
  {
    term: 'Candlestick (Price Bar)',
    category: 'Basics',
    simpleMeaning:
      'One green or red bar that shows where the price started, ended, jumped up to, and dipped down to during a chunk of time (like 5 minutes).',
    analogy: 'A mini scoreboard for every 5 minutes showing whether buyers (green) or sellers (red) won.',
  },
  {
    term: 'Body & Wick',
    category: 'Basics',
    simpleMeaning:
      'The thick rectangle (Body) shows start price to end price. The skinny sticks poking out top and bottom (Wicks) show the highest and lowest spots price touched before closing.',
    analogy: 'Like a tug-of-war: the wick shows how far one side pulled before getting dragged back.',
  },
  {
    term: 'Futures Contract (Bet on a Market Index)',
    acronym: 'MNQ · MES · NQ · ES',
    category: 'Basics',
    simpleMeaning:
      'A contract whose price tracks a big group of top US companies. Nasdaq-100 (mostly tech stocks) uses NQ (full) and MNQ (Micro, 10× smaller). S&P 500 (500 big US companies) uses ES (full) and MES (Micro, 10× smaller).',
    analogy: 'Think of MNQ and MES like "kid-sized" practice bikes ($2 or $5 per point), while NQ and ES are heavy motorcycles ($20 or $50 per point).',
  },
  {
    term: 'Point & Tick',
    category: 'Basics',
    simpleMeaning:
      'A Point is a whole-number move (like 28,000 to 28,001). On Nasdaq/S&P futures, each point is split into 4 tiny steps called Ticks (0.25 each). On Micro Nasdaq (MNQ), 1 tick = $0.50 and 1 full point = $2.00.',
    analogy: 'Like a dollar (1 point) made of 4 quarters (4 ticks).',
  },
  {
    term: 'Smooth Trend Candles',
    acronym: 'Heikin Ashi',
    category: 'Basics',
    simpleMeaning:
      'A smoothed version of candlesticks that averages prices together so messy back-and-forth wiggles turn into clear green or red streaks.',
    analogy: 'Like putting sunglasses on during a bright glare — easier to spot the trend, though you always peek at normal candles for the exact real price.',
  },
  {
    term: 'Trading Power / Borrowed Muscle',
    acronym: 'Leverage & Margin',
    category: 'Basics',
    simpleMeaning:
      'Margin is the small deposit a broker lets you put down to control a much bigger trade. That borrowed muscle (leverage) multiplies both wins AND losses.',
    analogy: 'Like a skateboard ramp: going fast feels awesome when you land, and hurts way more when you wipe out. A $50 deposit requirement does NOT mean $50 is the most you can lose!',
  },
  // Buying & Safety
  {
    term: 'Bet Price Goes UP (Buy)',
    acronym: 'Long',
    category: 'Buying & Safety',
    simpleMeaning:
      'You buy now hoping the price climbs higher so you can sell it back later for more money.',
    analogy: 'Buying a rare trading card for $20 and selling it next hour for $30 = $10 profit.',
  },
  {
    term: 'Bet Price Goes DOWN (Sell)',
    acronym: 'Short',
    category: 'Buying & Safety',
    simpleMeaning:
      'You bet the price is going to drop. If it falls lower than where you entered, you make money!',
    analogy: 'Borrowing a friend’s $100 sneaker to sell for $100, buying it back on sale for $70, and returning the sneaker — you pocket the $30 difference.',
  },
  {
    term: 'Safety Stop (Auto-Exit if Wrong)',
    acronym: 'SL (Stop-Loss)',
    category: 'Buying & Safety',
    simpleMeaning:
      'A price you set ahead of time where the computer automatically gets you out of a losing trade so a small mistake never turns into a huge disaster.',
    analogy: 'Your car seatbelt. You NEVER take a drive without buckling up.',
  },
  {
    term: 'Profit Goal (Auto-Cash Out)',
    acronym: 'TP (Take-Profit)',
    category: 'Buying & Safety',
    simpleMeaning:
      'A target price where the computer automatically sells and locks in your winnings so greed doesn’t steal them back.',
    analogy: 'Calling "I’m walking away from the arcade table as soon as I win $50!"',
  },
  {
    term: 'Reward vs. Risk Ratio',
    acronym: 'R:R',
    category: 'Buying & Safety',
    simpleMeaning:
      'Compares how much you could WIN to how much you could LOSE on a trade. A "1 to 2" (written 1:2) means risking $50 to try to win $100.',
    analogy: 'Would you risk losing $10 to win $2? Nope! You want games where winning pays at least double what losing costs.',
  },
  {
    term: '1% Safety Rule & Daily Lockout',
    category: 'Buying & Safety',
    simpleMeaning:
      'Never risk more than 1% of your total account on one single trade (e.g., $100 max on a $10,000 account). If you lose 3% in one day, STOP trading until tomorrow.',
    analogy: 'A video game lives system — losing one heart hurts a little; smashing your controller to "win it back fast" loses the whole game.',
  },
  // Chart Clues
  {
    term: 'Trend Line (100-Bar Average)',
    acronym: '100 EMA (Exponential Moving Average)',
    category: 'Chart Clues',
    simpleMeaning:
      'A smooth blue line that averages the last 100 candles, giving extra weight to recent prices. If price is above it, the trend is UP; below it, the trend is DOWN.',
    analogy: 'Think of it like a gentle river current. Swimming WITH the current is way easier than fighting against it.',
  },
  {
    term: 'Daily Average Fair Price',
    acronym: 'VWAP (Volume-Weighted Average Price)',
    category: 'Chart Clues',
    simpleMeaning:
      'The average price most buyers and sellers paid so far today. Big companies often judge if today’s price is "cheap" or "expensive" compared to this line.',
    analogy: 'Like checking the average price of a bike online before deciding if a store’s price is a good deal.',
  },
  {
    term: 'Price Gap (Empty Jump)',
    acronym: 'FVG (Fair Value Gap)',
    category: 'Chart Clues',
    simpleMeaning:
      'When price zooms up or down so fast across 3 candles that the first candle and third candle don’t overlap — leaving an empty gap in the middle. Price often comes back to peek into that gap before continuing.',
    analogy: 'Like painting a wall in a huge rush and missing a strip — the painter often steps back to fill the blank spot.',
  },
  {
    term: 'Big-Player Footprint Candle',
    acronym: 'OB (Order Block)',
    category: 'Chart Clues',
    simpleMeaning:
      'The very last opposite-color candle right before a huge rocket move. Big banks often left unfinished orders there, so price may bounce when it returns.',
    analogy: 'A launchpad where a rocket blasted off from.',
  },
  {
    term: 'Crowd Stop-Hunt (Fakeout Spike)',
    acronym: 'Liquidity Sweep (BSL / SSL)',
    category: 'Chart Clues',
    simpleMeaning:
      'Lots of people hide their Safety Stops right above obvious highs (Buy-Side Liquidity = BSL) or below obvious lows (Sell-Side Liquidity = SSL). Big players push price just past that line to grab those orders, then snap back the real way.',
    analogy: 'Like a basketball pump-fake: everybody jumps one way, and then the player dribbles past them the other way.',
  },
  {
    term: 'Trend Keeps Going Break',
    acronym: 'BOS (Break of Structure)',
    category: 'Chart Clues',
    simpleMeaning:
      'In an uptrend, price closes cleanly above the last peak — proving the uptrend is still alive and strong.',
    analogy: 'Climbing a staircase and stepping up onto the next higher step.',
  },
  {
    term: 'Direction Flip Signal',
    acronym: 'MSS (Market Structure Shift)',
    category: 'Chart Clues',
    simpleMeaning:
      'Right after a fakeout spike, price violently smashes the opposite way and closes past a recent turning point — a strong clue the direction just flipped.',
    analogy: 'When a fast-moving train hits a switch track and suddenly heads the opposite way.',
  },
  {
    term: '3-Stage Day Pattern (Trap → Real Move)',
    acronym: 'Power of 3 (AMD)',
    category: 'Chart Clues',
    simpleMeaning:
      'Many trading days repeat 3 steps: 1) Accumulation (sideways waiting box), 2) Manipulation (fake breakout / "Judas Swing" to trap impatient people), 3) Distribution (the real big move).',
    analogy: 'A magician waving their left hand (fakeout) before pulling the rabbit out with the right hand (real move).',
  },
  {
    term: 'Cheap vs. Expensive Pullback Zone',
    acronym: 'OTE (Optimal Trade Entry: 62%–79%)',
    category: 'Chart Clues',
    simpleMeaning:
      'Split a big move in half (50%). Below half is "Discount" (cheap — good for buying). Above half is "Premium" (expensive — good for selling). Smart traders love waiting for a 62%–79% pullback before jumping in.',
    analogy: 'Waiting for a sneaker to go on a 70% off sale instead of paying full mall price!',
  },
  {
    term: 'Two-Chart Match Check',
    acronym: 'SMT Divergence',
    category: 'Chart Clues',
    simpleMeaning:
      'Nasdaq (MNQ) and S&P 500 (MES) usually move like twins. If one makes a brand-new high while its twin refuses to go higher, the rally might be running out of gas!',
    analogy: 'When two teammates run a race and one starts slowing down — something is probably about to change.',
  },
  {
    term: 'Inner Circle Trader Style',
    acronym: 'ICT (Smart Money Concepts / SMC)',
    category: 'Chart Clues',
    simpleMeaning:
      'A popular free YouTube teaching style focused on watching where big banks and funds hunt stops, leave price gaps (FVGs), and move at specific hours of the day.',
    analogy: 'Trying to track the footprints of the giant whales in the ocean instead of chasing tiny fish.',
  },
  {
    term: 'Analyze → Confirm → Trade',
    acronym: 'A.C.T.',
    category: 'Chart Clues',
    simpleMeaning:
      'Our 3-step safety habit before every trade: 1) Analyze (check direction, levels & news), 2) Confirm (wait for your exact clue to close), 3) Trade (calculate size, set safety stop, write it down).',
    analogy: 'Like "Stop, Look, and Listen" before crossing the street.',
  },
  // Market Times & News
  {
    term: 'Best Trading Hours (Killzones)',
    acronym: 'ET (Eastern Time — New York)',
    category: 'Market Times & News',
    simpleMeaning:
      'Most big price moves happen during predictable New York clock hours: Overnight Asia Range (8 PM–12 AM), London Open (2–5 AM), and New York Morning (9:30–11 AM Eastern). Midday Lunch (12–1:30 PM) is slow and choppy.',
    analogy: 'A restaurant is packed at dinner rush and empty at 3 PM. Trade when the big players are actually awake!',
  },
  {
    term: 'Prime Morning Hour',
    acronym: 'Silver Bullet (10–11 AM ET)',
    category: 'Market Times & News',
    simpleMeaning:
      'A famous 1-hour window from 10:00 to 11:00 AM Eastern Time (and 2:00–3:00 PM Eastern) right after the messy 9:30 AM opening bell settles down.',
    analogy: 'Letting the crazy first wave crash on the beach before paddling out.',
  },
  {
    term: 'Big Government News Drops',
    acronym: 'CPI · NFP · PPI · FOMC',
    category: 'Market Times & News',
    simpleMeaning:
      'Inflation Report (CPI = Consumer Price Index), Monthly Jobs Report (NFP = Non-Farm Payrolls), Wholesale Prices (PPI), and the Federal Reserve Interest Rate Decision (FOMC). Prices explode both ways in seconds when these drop!',
    analogy: 'Like a sudden lightning storm — beginners wait indoors until the thunder stops.',
  },
  // Scorecard
  {
    term: 'Win Rate & Profit Score',
    acronym: 'Profit Factor',
    category: 'Scorecard',
    simpleMeaning:
      'Win Rate is how often you win. Profit Factor divides ALL dollars won by ALL dollars lost. Above 1.00 means you are making money overall; 1.30+ is solid!',
    analogy: 'Even if you only win 4 out of 10 games, if each win gives you $30 and each loss costs $10, you walk away way ahead (+$60).',
  },
  {
    term: 'Biggest Dip From Your High',
    acronym: 'Max Drawdown',
    category: 'Scorecard',
    simpleMeaning:
      'The largest drop your account took from its highest peak down to a low point before recovering. Keeping this small (under 10%) proves you control losses calmly.',
    analogy: 'The biggest drop on a rollercoaster — small drops are easy to stomach; giant cliffs make people panic and jump off.',
  },
];
