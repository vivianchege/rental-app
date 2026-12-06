const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function cycleParts(cycle = {}) {
  if (!cycle || typeof cycle !== 'object' || Array.isArray(cycle)) return null;
  let year = Number(cycle.year);
  let monthIndex = Number(cycle.monthIndex);
  if (Number.isInteger(year) && Number.isInteger(monthIndex) && monthIndex >= 0 && monthIndex < 12) {
    return { year, monthIndex };
  }

  const monthLabel = String(cycle.month || '').trim();
  const match = monthLabel.match(/^(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})$/i);
  if (!match) return null;
  monthIndex = MONTHS.findIndex(month => month.toLowerCase() === match[1].toLowerCase());
  year = Number(match[2]);
  return Number.isInteger(year) && year >= 2000 && monthIndex >= 0 ? { year, monthIndex } : null;
}

/** A billing cycle's rent is for its named month; its water charge is for the prior month. */
export function getCycleWaterPeriod(cycle = {}) {
  const parts = cycleParts(cycle);
  if (!parts) return null;
  const date = new Date(Date.UTC(parts.year, parts.monthIndex - 1, 1));
  return {
    year: date.getUTCFullYear(),
    monthIndex: date.getUTCMonth(),
    label: new Intl.DateTimeFormat('en-KE', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(date),
  };
}
