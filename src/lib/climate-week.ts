// The Clima de Turma week runs Monday to Sunday in the school's timezone, whatever the server's clock zone is.
const SCHOOL_TIME_ZONE = "America/Sao_Paulo";

/** The Monday (YYYY-MM-DD) of the school week that contains `now`. */
export function climateWeekStart(now: Date = new Date()): string {
  const local = new Intl.DateTimeFormat("en-CA", {
    timeZone: SCHOOL_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const day = new Date(`${local}T00:00:00Z`);
  const weekday = day.getUTCDay(); // 0 = Sunday
  day.setUTCDate(day.getUTCDate() + (weekday === 0 ? -6 : 1 - weekday));
  return day.toISOString().slice(0, 10);
}
