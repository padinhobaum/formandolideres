const MONTHS = ["jan.", "fev.", "mar.", "abr.", "mai.", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];
const WEEKDAYS = ["dom.", "seg.", "ter.", "qua.", "qui.", "sex.", "sáb."];

/** How long ago something was posted, in the words people use: "agora", "há 5 min", "ontem", "12 de mar.". */
export function timeAgo(iso: string, now: Date = new Date()): string {
  const then = new Date(iso);
  const minutes = Math.floor((now.getTime() - then.getTime()) / 60000);
  if (minutes < 1) return "agora";
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "ontem";
  if (days < 7) return `há ${days} dias`;
  const year = then.getFullYear() === now.getFullYear() ? "" : ` de ${then.getFullYear()}`;
  return `${then.getDate()} de ${MONTHS[then.getMonth()]}${year}`;
}

/** A calendar day ("2026-03-12") as "qui., 12 de mar."; read as a local date, so no time zone shifts it. */
export function dayLabel(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  const local = new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1);
  return `${WEEKDAYS[local.getDay()]}, ${local.getDate()} de ${MONTHS[local.getMonth()]}`;
}

/** A lesson's length: 754 seconds reads "12:34", an hour and a half "1h30". */
export function durationLabel(seconds: number | null): string | null {
  if (!seconds || seconds <= 0) return null;
  const minutes = Math.floor(seconds / 60);
  if (minutes >= 60) return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, "0")}`;
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}
