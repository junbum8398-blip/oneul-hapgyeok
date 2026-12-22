/**
 * calendar.ts
 * 채용한 곳을 휴대폰·PC 캘린더에 넣는 .ics 파일을 만듭니다. 서버나 계정 없이 기기 캘린더로 바로 갑니다.
 */

export interface CalendarEvent {
  title: string;
  start: Date;
  minutes: number;
  description?: string;
  location?: string;
  url?: string;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** UTC 기준 20261222T100000Z 모양 */
export function icsTime(d: Date): string {
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
}

/** 쉼표·세미콜론·줄바꿈을 .ics 규칙대로 바꿉니다. */
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');

export function buildIcs(ev: CalendarEvent, now = new Date()): string {
  const end = new Date(ev.start.getTime() + ev.minutes * 60_000);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//oneul-hapgyeok//ko',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${icsTime(ev.start)}-${Math.abs(hash(ev.title))}@oneul-hapgyeok`,
    `DTSTAMP:${icsTime(now)}`,
    `DTSTART:${icsTime(ev.start)}`,
    `DTEND:${icsTime(end)}`,
    `SUMMARY:${esc(ev.title)}`,
    ...(ev.location ? [`LOCATION:${esc(ev.location)}`] : []),
    ...(ev.description ? [`DESCRIPTION:${esc(ev.description)}`] : []),
    ...(ev.url ? [`URL:${ev.url}`] : []),
    'BEGIN:VALARM',
    'TRIGGER:-PT1H',
    'ACTION:DISPLAY',
    `DESCRIPTION:${esc(ev.title)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.join('\r\n') + '\r\n';
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}

/** 다음 월요일 낮 12시(한국 시간). 일요일 측정 결과가 나온 뒤입니다. */
export function nextMondayNoonKst(from = new Date()): Date {
  const kst = new Date(from.getTime() + 9 * 3600_000);
  const day = kst.getUTCDay(); // 0 일 ~ 6 토
  const add = ((8 - day) % 7) || 7;
  return new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate() + add, 3, 0));
}

/** 브라우저에서 .ics 파일을 내려받게 합니다. */
export function downloadIcs(filename: string, ics: string): void {
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
