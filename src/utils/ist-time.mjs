/**
 * Explicit Indian Standard Time (IST, UTC+05:30) date and time utilities.
 *
 * FogLine calculates all train schedules and data-age checks against explicit
 * +05:30 offsets so results do not shift with the user's browser timezone.
 */

export const IST_TIMEZONE = 'Asia/Kolkata';
export const IST_OFFSET = '+05:30';
export const IST_OFFSET_MINUTES = 330;

const pad2 = (value) => String(value).padStart(2, '0');

/**
 * Convert a Date (or epoch ms) into an explicit IST ISO-8601 string
 * (`YYYY-MM-DDTHH:mm:ss+05:30`).
 */
export function toIstIsoString(input = new Date()) {
  const ms = input instanceof Date ? input.getTime() : new Date(input).getTime();
  if (!Number.isFinite(ms)) {
    throw new RangeError('Cannot format an invalid date as IST.');
  }
  const shifted = new Date(ms + IST_OFFSET_MINUTES * 60_000);
  const year = shifted.getUTCFullYear();
  const month = pad2(shifted.getUTCMonth() + 1);
  const day = pad2(shifted.getUTCDate());
  const hour = pad2(shifted.getUTCHours());
  const minute = pad2(shifted.getUTCMinutes());
  const second = pad2(shifted.getUTCSeconds());
  return `${year}-${month}-${day}T${hour}:${minute}:${second}${IST_OFFSET}`;
}

/**
 * Return today's calendar date in IST (`YYYY-MM-DD`).
 */
export function getIstDateString(input = new Date()) {
  return toIstIsoString(input).slice(0, 10);
}

/**
 * Build an explicit IST ISO string from a date (`YYYY-MM-DD`) and time (`HH:MM`).
 */
export function buildIstIso(dateStr, timeStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr))) {
    throw new RangeError('Date must be in YYYY-MM-DD format.');
  }
  if (!/^\d{2}:\d{2}(:\d{2})?$/.test(String(timeStr))) {
    throw new RangeError('Time must be in HH:MM format.');
  }
  const normalizedTime = timeStr.length === 5 ? `${timeStr}:00` : timeStr;
  const iso = `${dateStr}T${normalizedTime}${IST_OFFSET}`;
  if (!Number.isFinite(Date.parse(iso))) {
    throw new RangeError('Invalid IST date or time.');
  }
  return iso;
}

/**
 * Normalize a `YYYY-MM-DDTHH:MM` (or full ISO) input into an explicit IST ISO string.
 * Inputs without an offset are interpreted as IST (+05:30).
 */
export function normalizeToIstIso(value) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new RangeError('Date-time value is required.');
  }
  const trimmed = value.trim();
  if (/(Z|[+-]\d{2}:?\d{2})$/i.test(trimmed)) {
    const parsed = Date.parse(trimmed);
    if (!Number.isFinite(parsed)) {
      throw new RangeError('Date-time value is invalid.');
    }
    return toIstIsoString(parsed);
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) {
    return `${trimmed}:00${IST_OFFSET}`;
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(trimmed)) {
    return `${trimmed}${IST_OFFSET}`;
  }
  throw new RangeError('Enter a valid date and time.');
}

/**
 * Shift an explicit IST ISO string (or Date) by `minutes` and return a new IST ISO string.
 */
export function addMinutesIst(dateTime, minutes) {
  if (typeof minutes !== 'number' || !Number.isFinite(minutes)) {
    throw new TypeError('Minutes must be a finite number.');
  }
  const iso = typeof dateTime === 'string' ? normalizeToIstIso(dateTime) : toIstIsoString(dateTime);
  const ms = Date.parse(iso);
  return toIstIsoString(ms + minutes * 60_000);
}

/**
 * Format an instant or IST ISO string as 24-hour IST time (e.g., `09:48`).
 */
export function formatIstTime24(dateTime) {
  const ms = typeof dateTime === 'string' ? Date.parse(normalizeToIstIso(dateTime)) : new Date(dateTime).getTime();
  if (!Number.isFinite(ms)) return '--:--';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(ms));
}

/**
 * Format an instant or IST ISO string as a short IST date (e.g., `16 Dec 2026`).
 */
export function formatIstDate(dateTime) {
  const ms = typeof dateTime === 'string' ? Date.parse(normalizeToIstIso(dateTime)) : new Date(dateTime).getTime();
  if (!Number.isFinite(ms)) return 'Invalid date';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(ms));
}

/**
 * Format a full IST date + time readout (e.g., `16 Dec 2026 · 08:12 IST`).
 */
export function formatIstDateTime(dateTime) {
  return `${formatIstDate(dateTime)} · ${formatIstTime24(dateTime)} IST`;
}

/**
 * Extract `YYYY-MM-DDTHH:MM` in IST for `<input type="datetime-local" />`.
 */
export function toIstDateTimeLocalValue(dateTime) {
  const iso = typeof dateTime === 'string' ? normalizeToIstIso(dateTime) : toIstIsoString(dateTime);
  return iso.slice(0, 16);
}

/**
 * Format a duration in minutes using a true minus sign for negative values.
 */
export function formatMinutesLabel(minutes) {
  const rounded = Math.round(minutes);
  const sign = rounded < 0 ? '−' : '';
  return `${sign}${Math.abs(rounded)} min`;
}
