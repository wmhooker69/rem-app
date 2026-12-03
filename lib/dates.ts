/** Today (or N days from now) as YYYY-MM-DD, in UTC to match the database. */
export function isoDay(daysFromNow = 0) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
}
