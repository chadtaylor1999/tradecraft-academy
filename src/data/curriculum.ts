import type { DiagramId } from '../components/PatternDiagrams';

export interface AcademyModule {
  id: string;
  number: number;
  title: string;
  duration: string;
  difficulty: 'Start Here' | 'Level 2' | 'Money Safety';
  summary: string;
  diagram?: DiagramId;
  keyPoints: string[];
  drillAction: { label: string; scenarioId?: string; tab: 'tradelab' | 'cheatsheet' | 'calculator' | 'journal' };
}

export interface QuizQuestion {
  id: string;
  module: string;
  question: string;
  diagram?: DiagramId;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const ACADEMY_MODULES: AcademyModule[] = [
  {
    id: 'm1-foundations',
    number: 1,
    title: 'What Is Day Trading? (No Hype, Just the Truth)',
    duration: '5 min',
    difficulty: 'Start Here',
    summary:
      'Think of regular investing like planting a tree for 20 years. Day trading is surfing ONE small wave today — in and out in minutes or hours — with fake practice money first until you actually prove you’re good at it.',
    diagram: 'candlestick_anatomy',
    keyPoints: [
      'Green bar = price finished HIGHER. Red bar = price finished LOWER. Skinny sticks (wicks) show how far it stretched before ending.',
      'You can make money going UP ("Buy / Long") OR going DOWN ("Sell / Short" — like borrowing a sneaker to sell high, then buying it back cheaper to return!).',
      'Honest truth: MOST real-money beginners lose money at first — usually from guessing, betting too big, and not using a Safety Stop.',
      'That’s why pilots train in a simulator first. Practice with $10,000 FAKE money here before risking $1 of real cash.',
      'Scam alert: NEVER join TikTok/Telegram "copy my trades" groups or send money to strangers online.',
    ],
    drillAction: { label: 'Open Picture Cheat Sheet', tab: 'cheatsheet' },
  },
  {
    id: 'm2-platforms-specs',
    number: 2,
    title: 'Point Math Made Easy (Small Practice Contracts vs. Huge Ones)',
    duration: '6 min',
    difficulty: 'Start Here',
    summary:
      'Every video talks about "NQ" and "ES." Those track big groups of US companies (tech stocks and the top 500 companies). Always start with the 10× smaller "Micro" version so a small mistake stays small!',
    keyPoints: [
      'Small Nasdaq (Micro Nasdaq = MNQ): Moves $2 for every 1 point ($0.50 per tiny quarter-point tick). A 20-point drop risks $40.',
      'Small S&P 500 (Micro S&P = MES): Moves $5 for every 1 point ($1.25 per tick). Smoother and calmer for learning.',
      'Full-Size Nasdaq (NQ) = $20 per point (10× BIGGER!). Full S&P (ES) = $50 per point! One 25-point drop on full NQ loses $500 instantly.',
      'Borrowed power ("Margin") trap: A broker letting you open a trade with "$50" does NOT cap your loss at $50. You can still lose way more!',
      'Markets close on weekends — so practice with Replay Drills anytime, or live 24/7 Bitcoin on Saturday/Sunday!',
    ],
    drillAction: { label: 'Try Risk & Money Calculator', tab: 'calculator' },
  },
  {
    id: 'm3-sessions-news',
    number: 3,
    title: 'Best Hours to Practice & Big News to Avoid',
    duration: '6 min',
    difficulty: 'Start Here',
    summary:
      'Big banks don’t trade equally all day. Learning the clock (in New York / Eastern Time) saves you from boring chop and surprise news explosions.',
    diagram: 'power_of_3',
    keyPoints: [
      'All pro traders set their clock to Eastern Time (New York) — the live clock at the top of this app does it for you automatically!',
      'Overnight (8 PM–12 AM Eastern) usually moves sideways inside a box. Morning open (9:30 AM Eastern) brings huge energy.',
      'The #1 favorite hour is 10:00–11:00 AM Eastern ("Silver Bullet" hour) — right after the messy first 30 minutes settle down.',
      'Skip Midday Lunch (12:00–1:30 PM Eastern) — lots of boring fakeouts!',
      'Stay completely out right before big US news drops: Inflation Report (CPI), Jobs Report (NFP), and Federal Reserve Interest Rates (FOMC). Click "Big News Warnings" in the top bar anytime!',
    ],
    drillAction: { label: 'Try Practice Drill #1 (Morning Fakeout)', scenarioId: 'ict-ny-bullish-sb', tab: 'tradelab' },
  },
  {
    id: 'm4-ict-core',
    number: 4,
    title: 'The Famous "ICT" Setup in 5 Simple Steps',
    duration: '8 min',
    difficulty: 'Level 2',
    summary:
      'ICT stands for "Inner Circle Trader" — the free YouTube method behind tons of TikTok cheat sheets. Strip away the fancy words and it’s just 5 simple steps:',
    diagram: 'fvg',
    keyPoints: [
      'Step 1 — Pick the side: Are we cheaper than halfway ("Discount" = look UP) or pricier than halfway ("Premium" = look DOWN)?',
      'Step 2 — Watch for a Fakeout: Let price poke past an old high or low to knock out impatient traders first.',
      'Step 3 — Look for a Direction Flip: Price rockets back the OTHER way and closes past a recent turning point.',
      'Step 4 — Spot the Empty Price Gap (Fair Value Gap = FVG): Wait calmly for price to drift back into that gap.',
      'Step 5 — Buckle your seatbelt: Place a Safety Stop behind the fakeout tip, and aim to win at least 2× what you risk!',
    ],
    drillAction: { label: 'Try Practice Drill #2 (Fakeout Drop)', scenarioId: 'ict-bearish-pdh-sweep', tab: 'tradelab' },
  },
  {
    id: 'm5-joovier-act',
    number: 5,
    title: '30-Minute Daily Routine (Smooth Candles + 1 Blue Line)',
    duration: '6 min',
    difficulty: 'Level 2',
    summary:
      'You don’t need to stare at charts for 8 hours! Combine Joovier’s super-clean visual trend trick with our 3-step safety checklist (Analyze → Confirm → Trade).',
    diagram: 'heikin_ashi_ema',
    keyPoints: [
      'Smooth Trend Candles ("Heikin Ashi") blend bars together so winning streaks look clearly green and dropping streaks look clearly red.',
      'IMPORTANT CATCH: Smooth candles show AVERAGED prices, NOT the exact real price — always glance at the big live number in the corner before placing an order!',
      '100-Bar Trend Line ("100 EMA"): Price ABOVE the blue line = only buy UP. Price BELOW = only sell DOWN. Flat tangled line = skip the day!',
      'A.C.T. Safety Habit: Analyze (direction + news) → Confirm (wait for bar close) → Trade (safe size + Safety Stop + write 1 note).',
      'Time cap rule: Take 1 or 2 clean setups max in 30 minutes, then close the app and live your life!',
    ],
    drillAction: { label: 'Try Practice Drill #3 (30-Min Routine)', scenarioId: 'joovier-ha-100ema', tab: 'tradelab' },
  },
  {
    id: 'm6-risk-psychology',
    number: 6,
    title: 'Why Small Risk Wins & When You’re Actually Ready for Real Cash',
    duration: '7 min',
    difficulty: 'Money Safety',
    summary:
      'You don’t need to win every trade to make money! If winning pays $200 and losing only costs $100, you can be WRONG half the time and still come out way ahead.',
    keyPoints: [
      'Winning 4 out of 10 times STILL makes money if every win pays 3× what a loss costs! (4 × $300 = $1,200 won vs. 6 × $100 = $600 lost → +$600 profit!).',
      'Losing 5 or 6 trades in a row happens to EVERYONE. Risking 1% keeps 94% of your money safe. Risking 10% wipes out HALF your account!',
      'This app enforces a 3% Daily Stop Lockout automatically so nobody ever tries to "rage-win back" a bad day.',
      'Watch out for "Funded Account" ads promising "$50,000": usually you only get ~$2,000 of real wiggle room before losing the account. Always size off the LOSS limit, not the big headline number.',
      'NEVER use real cash until ALL 5 green checkmarks pass inside "My Progress" (50+ fake-money trades + 80%+ on this quiz!).',
    ],
    drillAction: { label: 'See My 5 Real-Money Milestones', tab: 'journal' },
  },
];

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    module: 'Lesson 1',
    question: 'A green price bar has a super long skinny stick ("wick") pointing straight DOWN underneath it. What happened?',
    diagram: 'candlestick_anatomy',
    options: [
      'Price stayed low forever',
      'Price dipped way down first, then buyers shoved it right back up before the timer ended',
      'The market crashed and closed',
      'The next bar is guaranteed to double in price',
    ],
    correctIndex: 1,
    explanation: 'Long bottom sticks mean sellers pushed down, got rejected, and buyers took control back before the bar finished.',
  },
  {
    id: 'q2',
    module: 'Lesson 1',
    question: 'A TikTok account reposts someone else’s trading video and says "Click my Telegram link to copy my guaranteed-profit trades!" What do you do?',
    options: [
      'Send them $100 to test it out',
      'Ignore it completely — guaranteed profits and copy-trade Telegram links are major scam warnings',
      'Give them your brokerage password',
      'Trust it if they post screenshots of Lamborghinis and big profits',
    ],
    correctIndex: 1,
    explanation: 'Scammers love fake screenshots and reposted videos. Never send money or join mystery Telegram signal groups.',
  },
  {
    id: 'q3',
    module: 'Lesson 2',
    question: 'On Small/Micro Nasdaq (MNQ), every 1 full point is worth $2. If price jumps up 15 points on 1 contract, how much do you make?',
    options: ['$7.50', '$15.00', '$30.00', '$300.00'],
    correctIndex: 2,
    explanation: '15 points × $2 per point = $30.00! (Full-size NQ would be $300 — 10× bigger and way scarier for beginners.)',
  },
  {
    id: 'q4',
    module: 'Lesson 2',
    question: 'On Small/Micro S&P 500 (MES), 1 full point is $5 (split into 4 tiny quarter-point ticks). How much is 1 tiny tick worth?',
    options: ['$0.25', '$0.50', '$1.25', '$12.50'],
    correctIndex: 2,
    explanation: '$5.00 split into 4 equal ticks = $1.25 per tick.',
  },
  {
    id: 'q5',
    module: 'Lesson 2',
    question: 'You have $5,000 and follow the 1% Safety Rule ($50 max loss). Your Micro Nasdaq (MNQ) Safety Stop is 20 points away ($40 risk per contract). How many contracts should you use?',
    options: ['1 contract ($40 risk — safe!)', '3 contracts ($120 risk)', '5 contracts ($200 risk)', '10 contracts ($400 risk)'],
    correctIndex: 0,
    explanation: '1 contract risks $40, which stays safely underneath your $50 limit. 2 contracts would risk $80 (too big!).',
  },
  {
    id: 'q6',
    module: 'Lesson 2',
    question: 'If a trading company says "$50 deposit lets you trade 1 Micro Nasdaq contract," does that mean $50 is the MOST you can lose?',
    options: [
      'Yes, they promise you can’t lose more than $50',
      'No! That’s just borrowed trading power ("margin") — if price keeps moving against you, you can lose WAY more than $50',
      'Yes, it automatically turns on fake money',
      'Yes, it only works on weekends',
    ],
    correctIndex: 1,
    explanation: 'Only a Safety Stop protects your money. Low deposit requirements actually let you take bigger risks faster!',
  },
  {
    id: 'q7',
    module: 'Lesson 3',
    question: 'Which New York (Eastern Time) hour is known as the prime morning "Silver Bullet" trading window?',
    options: ['2:00 – 3:00 AM Eastern', '8:00 – 9:00 AM Eastern', '10:00 – 11:00 AM Eastern', '12:00 – 1:00 PM Eastern'],
    correctIndex: 2,
    explanation: '10:00–11:00 AM Eastern Time is the #1 morning window right after the messy 9:30 AM opening bell settles down.',
  },
  {
    id: 'q8',
    module: 'Lesson 3',
    question: 'In the 3-Stage Day Pattern (Wait Box → Fakeout Trap → Real Big Move), what happens in Stage 2 (the Fakeout)?',
    diagram: 'power_of_3',
    options: [
      'Price sleeps completely flat',
      'Price jumps briefly outside the box to trick impatient traders, then snaps back the real way',
      'The internet turns off',
      'Everyone gets free money',
    ],
    correctIndex: 1,
    explanation: 'That deceptive push ("Manipulation / Judas Swing") knocks out crowd Safety Stops right before the real move begins!',
  },
  {
    id: 'q9',
    module: 'Lesson 3',
    question: 'Which time of day is usually best to SKIP because it’s full of slow, messy fakeouts?',
    options: ['10:00–11:00 AM Eastern (Best Hour)', '2:00–5:00 AM Eastern (London)', '12:00–1:30 PM Eastern (Midday Lunch Trap)', 'Weekend Replay Drills'],
    correctIndex: 2,
    explanation: 'Midday Lunch (12:00–1:30 PM Eastern) is slow and choppy. Sitting on your hands saves tons of silly losses!',
  },
  {
    id: 'q10',
    module: 'Lesson 3',
    question: 'On a big Federal Reserve Interest Rate Decision day (2:00 PM Eastern), what is the smartest beginner move?',
    options: [
      'Double your bet right at 1:59 PM',
      'Turn off your Safety Stop',
      'Be completely out of all trades before 1:55 PM and just watch safely',
      'Click Buy and Sell really fast',
    ],
    correctIndex: 2,
    explanation: 'Major news reports whip prices both ways violently in milliseconds. Smart beginners stay safe on the sidelines!',
  },
  {
    id: 'q11',
    module: 'Lesson 4',
    question: 'When looking at 3 green bars zooming UP, what creates an empty "Price Gap" (Fair Value Gap / FVG)?',
    diagram: 'fvg',
    options: [
      'Any 3 green bars in a row',
      'Bar 3’s bottom stays completely ABOVE Bar 1’s top, leaving an unfilled gap around Bar 2',
      'All 3 bars sit completely sideways',
      'Price touches the blue 100-bar line',
    ],
    correctIndex: 1,
    explanation: 'Price moved up so fast that Bar 1 and Bar 3 didn’t overlap at all — leaving a blank strip price often revisits.',
  },
  {
    id: 'q12',
    module: 'Lesson 4',
    question: 'What’s the difference between a Trend-Going Break (BOS) and a Direction Flip (MSS)?',
    diagram: 'bos_mss',
    options: [
      'They mean the exact same thing',
      'BOS means the current trend kept going; MSS means price violently flipped the opposite direction',
      'MSS only happens on Bitcoin',
      'BOS only happens at night',
    ],
    correctIndex: 1,
    explanation: 'Think of BOS as climbing the next stair in the same direction, and MSS as spinning around to head the other way!',
  },
  {
    id: 'q13',
    module: 'Lesson 4',
    question: 'Nasdaq (MNQ) makes a brand-new high, while its twin S&P 500 (MES) refuses to make a new high. What does that clue warn you?',
    options: [
      'Nothing — ignore it',
      'The rally might be running out of gas (called "SMT Divergence" — twins stopped agreeing!)',
      'Guaranteed rocket straight up forever',
      'Your computer clock is wrong',
    ],
    correctIndex: 1,
    explanation: 'When Nasdaq and S&P 500 normally move together and suddenly disagree at a high or low, watch closely for a turn!',
  },
  {
    id: 'q14',
    module: 'Lesson 4',
    question: 'If a move is split in half (50%), where do smart traders prefer to look for a BUY ("going UP") entry?',
    diagram: 'ote_fib',
    options: [
      'Way up high in the expensive zone (above 50%)',
      'In the cheap "Discount" half (below 50%), especially the 62%–79% pullback sale zone',
      'At the very highest tip possible',
      'During lunch trap hour',
    ],
    correctIndex: 1,
    explanation: 'Buying on sale in Discount (62%–79% pullback, called "Optimal Trade Entry / OTE") gives way better odds and smaller risk!',
  },
  {
    id: 'q15',
    module: 'Lesson 5',
    question: 'What is the #1 catch beginners forget when using Smooth Trend Candles ("Heikin Ashi")?',
    diagram: 'heikin_ashi_ema',
    options: [
      'They show averaged prices instead of the exact real price — always check the real live price before placing orders!',
      'They only work on Sundays',
      'They guarantee every trade wins',
      'They automatically buy for you',
    ],
    correctIndex: 0,
    explanation: 'Smooth candles make trends look crystal clear, but their bars are math averages — always check the real price when placing your Safety Stop!',
  },
  {
    id: 'q16',
    module: 'Lesson 5',
    question: 'If the blue 100-Bar Trend Line is totally flat and price keeps zigzagging back and forth across it, what should you do?',
    options: [
      'Trade even faster',
      'Sit out and do nothing — flat tangled lines mean messy sideways chop',
      'Bet 3× bigger',
      'Turn off your Safety Stop',
    ],
    correctIndex: 1,
    explanation: 'Trend routines only work when there’s an actual trend! Skipping messy days is a superpower.',
  },
  {
    id: 'q17',
    module: 'Lesson 6',
    question: 'Suppose you only win 4 out of 10 trades. Each WIN pays $300, and each LOSS costs $100. Are you making or losing money?',
    options: [
      'Losing $200',
      'Breaking even ($0)',
      'Making +$600 profit! (4 wins = +$1,200 minus 6 losses = -$600)',
      'Making $3,000',
    ],
    correctIndex: 2,
    explanation: 'You do NOT need to be right 90% of the time! Keeping losses tiny and letting winners pay 2×–3× builds real profit.',
  },
  {
    id: 'q18',
    module: 'Lesson 6',
    question: 'If you lose 6 normal trades in a row, how much of $10,000 do you have left if you risked 1% per trade vs. 10% per trade?',
    options: [
      'About $9,415 left (1% risk) vs. ONLY $5,314 left (10% risk)!',
      'Exact same amount',
      '$5,000 vs. $0',
      '$9,900 vs. $8,000',
    ],
    correctIndex: 0,
    explanation: 'Small 1% risk barely scratches you ($9,415 left). Risking 10% cuts your money nearly in HALF — making it super hard to climb back!',
  },
];
