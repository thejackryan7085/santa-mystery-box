export interface TimezoneOption {
  value: string;
  label: string;
}

export const ADMIN_TIMEZONES: TimezoneOption[] = [
  { value: 'UTC', label: 'Universal Time (UTC)' },
  { value: 'America/New_York', label: 'Eastern Time — US (ET)' },
  { value: 'America/Chicago', label: 'Central Time — US (CT)' },
  { value: 'America/Denver', label: 'Mountain Time — US (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time — US (PT)' },
  { value: 'Europe/London', label: 'London (GMT / BST)' },
  { value: 'Europe/Paris', label: 'Central European (CET / CEST)' },
  { value: 'Asia/Dubai', label: 'Dubai (GST)' },
  { value: 'Asia/Kolkata', label: 'India Standard Time (IST)' },
  { value: 'Asia/Singapore', label: 'Singapore Time (SGT)' },
  { value: 'Asia/Tokyo', label: 'Japan Standard Time (JST)' },
  { value: 'Australia/Sydney', label: 'Sydney (AEST / AEDT)' },
];

export function getTimezoneShortCode(timeZone: string, date: Date = new Date()): string {
  if (timeZone === 'UTC') return 'UTC';
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'short',
    }).formatToParts(date);
    const tzPart = parts.find((p) => p.type === 'timeZoneName')?.value;
    return tzPart || timeZone;
  } catch {
    return timeZone;
  }
}

export function formatLiveClockParts(
  date: Date,
  timeZone: string
): { time: string; dateStr: string; zoneLabel: string } {
  try {
    const time = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(date);

    const dateStr = new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date);

    return {
      time,
      dateStr,
      zoneLabel: getTimezoneShortCode(timeZone, date),
    };
  } catch {
    return {
      time: date.toISOString().slice(11, 19),
      dateStr: date.toISOString().slice(0, 10),
      zoneLabel: 'UTC',
    };
  }
}

/**
 * Formats an ISO UTC timestamp for Admin views using the selected International Clock timezone,
 * always including the short timezone label (e.g. "Dec 9, 2026, 01:27 AM UTC").
 */
export function formatAdminTimestamp(
  iso: string | null | undefined,
  timeZone: string
): string {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return new Intl.DateTimeFormat('en-US', {
      timeZone,
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZoneName: 'short',
    }).format(d);
  } catch {
    return iso;
  }
}

/**
 * Formats an ISO UTC timestamp in the customer's own automatic device local timezone
 * in a clean, human-friendly format (e.g. "13 December 2026, 7:24 PM") without GMT offsets.
 */
export function formatCustomerLocalDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    const datePart = new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(d);
    const timePart = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(d);
    return `${datePart}, ${timePart}`;
  } catch {
    return '—';
  }
}
