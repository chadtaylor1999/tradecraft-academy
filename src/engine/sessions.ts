export interface SessionInfo {
  id:
    | 'weekend'
    | 'asia'
    | 'london'
    | 'ny_pre'
    | 'ny_am_open'
    | 'ny_am_silver_bullet'
    | 'ny_lunch'
    | 'ny_pm_silver_bullet'
    | 'ny_close'
    | 'off_hours';
  label: string;
  shortLabel: string;
  status: 'prime' | 'active' | 'caution' | 'closed';
  etTimeFormatted: string;
  etDayName: string;
  guidance: string;
  nextWindowLabel: string;
  minutesUntilNext: number;
}

export interface RecurringNewsItem {
  title: string;
  typicalTimeEt: string;
  impact: 'HIGH';
  rule: string;
}

export const RECURRING_US_NEWS_GUIDE: RecurringNewsItem[] = [
  {
    title: 'Inflation Report (CPI — Consumer Price Index)',
    typicalTimeEt: '8:30 AM Eastern Time (once a month, mid-month)',
    impact: 'HIGH',
    rule: 'Stay out 15 minutes before & after. Prices jump wildly up and down in seconds!',
  },
  {
    title: 'Monthly Jobs Report (NFP — Non-Farm Payrolls)',
    typicalTimeEt: '8:30 AM Eastern Time (1st Friday of every month)',
    impact: 'HIGH',
    rule: 'Don’t guess before the news! Wait for the crazy spike to calm down first.',
  },
  {
    title: 'Wholesale Price Report (PPI) & Store Sales',
    typicalTimeEt: '8:30 AM Eastern Time (once a month)',
    impact: 'HIGH',
    rule: 'Wait until after the 9:30 AM stock market opening settles before trusting chart clues.',
  },
  {
    title: 'Federal Reserve Interest Rate Decision (FOMC)',
    typicalTimeEt: '2:00 PM Eastern Time & speech at 2:30 PM (about every 6 weeks)',
    impact: 'HIGH',
    rule: 'Beginners: exit ALL open trades before 1:55 PM Eastern. Extreme rollercoaster risk!',
  },
  {
    title: 'Weekly Unemployment Report (Jobless Claims)',
    typicalTimeEt: '8:30 AM Eastern Time (every Thursday morning)',
    impact: 'HIGH',
    rule: 'Expect a quick burst of speed right at 8:30 AM. Let it settle first.',
  },
];

function parseEtClock(now: Date) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts = fmt.formatToParts(now);
  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }
  const hourRaw = Number(map.hour ?? '0');
  const hour = hourRaw === 24 ? 0 : hourRaw;
  const minute = Number(map.minute ?? '0');
  const second = Number(map.second ?? '0');
  const weekday = map.weekday ?? 'Mon';

  const displayFmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
    timeZoneName: 'short',
  });

  return {
    weekday,
    hour,
    minute,
    second,
    totalMinutes: hour * 60 + minute,
    etTimeFormatted: displayFmt.format(now),
  };
}

const KILLZONE_STARTS = [
  { start: 120, label: 'London Morning (2:00 AM Eastern)' },
  { start: 570, label: 'New York Open (9:30 AM Eastern)' },
  { start: 600, label: 'Best Morning Hour (10:00 AM Eastern)' },
  { start: 840, label: 'Afternoon Hour (2:00 PM Eastern)' },
  { start: 1200, label: 'Overnight Asia Session (8:00 PM Eastern)' },
];

function getNextKillzone(totalMinutes: number, weekday: string): { label: string; minutes: number } {
  if (weekday === 'Sat') {
    const minsLeftToday = 1440 - totalMinutes;
    return { label: 'Sunday Market Re-Open (6:00 PM Eastern)', minutes: minsLeftToday + 18 * 60 };
  }
  if (weekday === 'Sun' && totalMinutes < 18 * 60) {
    return { label: 'Sunday Market Re-Open (6:00 PM Eastern)', minutes: 18 * 60 - totalMinutes };
  }
  for (const w of KILLZONE_STARTS) {
    if (w.start > totalMinutes) {
      return { label: w.label, minutes: w.start - totalMinutes };
    }
  }
  return {
    label: 'London Morning (2:00 AM Eastern)',
    minutes: 1440 - totalMinutes + 120,
  };
}

export function getEasternSessionStatus(now: Date = new Date()): SessionInfo {
  const { weekday, totalMinutes, etTimeFormatted } = parseEtClock(now);
  const next = getNextKillzone(totalMinutes, weekday);

  // Futures closed: Friday 17:00 ET -> Sunday 18:00 ET
  const isClosedWeekend =
    weekday === 'Sat' ||
    (weekday === 'Fri' && totalMinutes >= 17 * 60) ||
    (weekday === 'Sun' && totalMinutes < 18 * 60);

  if (isClosedWeekend) {
    return {
      id: 'weekend',
      label: 'Stock & Futures Markets Closed (Weekend)',
      shortLabel: 'WEEKEND CLOSED',
      status: 'closed',
      etTimeFormatted,
      etDayName: weekday,
      guidance: 'Stocks & futures are closed right now. Try the Step-by-Step Replay Drills or live 24/7 Bitcoin!',
      nextWindowLabel: next.label,
      minutesUntilNext: next.minutes,
    };
  }

  // 20:00 - 23:59 ET: Asia Session
  if (totalMinutes >= 20 * 60) {
    return {
      id: 'asia',
      label: 'Overnight Asia Session (Sideways Range)',
      shortLabel: 'OVERNIGHT RANGE',
      status: 'active',
      etTimeFormatted,
      etDayName: weekday,
      guidance: 'Price usually moves slower at night. Mark the high and low — morning traders often target them.',
      nextWindowLabel: next.label,
      minutesUntilNext: next.minutes,
    };
  }

  // 02:00 - 05:00 ET: London Open Killzone
  if (totalMinutes >= 2 * 60 && totalMinutes < 5 * 60) {
    return {
      id: 'london',
      label: 'London Open Active Window',
      shortLabel: 'LONDON OPEN',
      status: 'prime',
      etTimeFormatted,
      etDayName: weekday,
      guidance: 'Early morning burst of trading! Often makes a fakeout push past the overnight high or low.',
      nextWindowLabel: next.label,
      minutesUntilNext: next.minutes,
    };
  }

  // 08:00 - 09:30 ET: NY Pre-Market Prep
  if (totalMinutes >= 8 * 60 && totalMinutes < 9 * 60 + 30) {
    return {
      id: 'ny_pre',
      label: 'Before the Bell (Watch for 8:30 AM News)',
      shortLabel: 'BEFORE OPEN',
      status: 'caution',
      etTimeFormatted,
      etDayName: weekday,
      guidance: 'Mark yesterday’s high/low and check Big News Warnings. Wait until after 9:30 AM Eastern to settle.',
      nextWindowLabel: next.label,
      minutesUntilNext: next.minutes,
    };
  }

  // 09:30 - 10:00 ET: NY AM Open
  if (totalMinutes >= 9 * 60 + 30 && totalMinutes < 10 * 60) {
    return {
      id: 'ny_am_open',
      label: 'New York Market Just Opened!',
      shortLabel: 'MORNING OPEN',
      status: 'prime',
      etTimeFormatted,
      etDayName: weekday,
      guidance: 'Super busy first 30 minutes! Watch out for a fakeout push before the real move starts.',
      nextWindowLabel: next.label,
      minutesUntilNext: next.minutes,
    };
  }

  // 10:00 - 11:00 ET: NY AM Silver Bullet
  if (totalMinutes >= 10 * 60 && totalMinutes < 11 * 60) {
    return {
      id: 'ny_am_silver_bullet',
      label: 'Best Morning Hour (10–11 AM Eastern / "Silver Bullet")',
      shortLabel: 'BEST HOUR NOW',
      status: 'prime',
      etTimeFormatted,
      etDayName: weekday,
      guidance: 'Favorite 1-hour practice window! Look for a fakeout, direction flip, and Price Gap. 1 good trade and done!',
      nextWindowLabel: next.label,
      minutesUntilNext: next.minutes,
    };
  }

  // 12:00 - 13:30 ET: NY Lunch Chop Warning
  if (totalMinutes >= 12 * 60 && totalMinutes < 13 * 60 + 30) {
    return {
      id: 'ny_lunch',
      label: 'Midday Lunch Trap — Slow & Choppy',
      shortLabel: 'LUNCH TRAP',
      status: 'caution',
      etTimeFormatted,
      etDayName: weekday,
      guidance: 'Lots of messy fakeouts during lunch! Smart beginners sit on their hands until 2:00 PM Eastern.',
      nextWindowLabel: next.label,
      minutesUntilNext: next.minutes,
    };
  }

  // 14:00 - 15:00 ET: NY PM Silver Bullet
  if (totalMinutes >= 14 * 60 && totalMinutes < 15 * 60) {
    return {
      id: 'ny_pm_silver_bullet',
      label: 'Afternoon Trading Hour (2–3 PM Eastern)',
      shortLabel: 'AFTERNOON HOUR',
      status: 'prime',
      etTimeFormatted,
      etDayName: weekday,
      guidance: 'Second active window of the day — just check it’s not a Federal Reserve rate-decision day (2:00 PM).',
      nextWindowLabel: next.label,
      minutesUntilNext: next.minutes,
    };
  }

  // 15:00 - 16:00 ET: Power Hour / Close
  if (totalMinutes >= 15 * 60 && totalMinutes < 16 * 60) {
    return {
      id: 'ny_close',
      label: 'Final Hour Before Closing Bell',
      shortLabel: 'CLOSING HOUR',
      status: 'active',
      etTimeFormatted,
      etDayName: weekday,
      guidance: 'Day wraps up at 4:00 PM Eastern. Good time to lock in profits and review your notes.',
      nextWindowLabel: next.label,
      minutesUntilNext: next.minutes,
    };
  }

  return {
    id: 'off_hours',
    label: 'Quiet Hours (Between Main Windows)',
    shortLabel: 'QUIET HOURS',
    status: 'active',
    etTimeFormatted,
    etDayName: weekday,
    guidance: 'Slower part of the day. Great time to read lessons, review the Cheat Sheet, or do Replay Drills!',
    nextWindowLabel: next.label,
    minutesUntilNext: next.minutes,
  };
}

export function formatCountdown(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h >= 24) {
    const d = Math.floor(h / 24);
    const remH = h % 24;
    return `${d}d ${remH}h`;
  }
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}
