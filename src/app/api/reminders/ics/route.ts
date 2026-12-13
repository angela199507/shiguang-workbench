import { currentUserId, fail } from '@/lib/auth';
import { getReminders } from '@/lib/db';
import type { ReminderConfig } from '@/lib/types';

export const dynamic = 'force-dynamic';

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

/** iCalendar 行折叠：按 UTF-8 字节数在字符边界折行，避免拆坏中文 */
function fold(line: string): string {
  const chars = [...line];
  const out: string[] = [];
  let cur = '';
  let bytes = 0;
  for (const ch of chars) {
    const size = new TextEncoder().encode(ch).length;
    if (bytes + size > 73) {
      out.push(cur);
      cur = ' ';
      bytes = 1;
    }
    cur += ch;
    bytes += size;
  }
  out.push(cur);
  return out.join('\r\n');
}

function toMinutes(s: string): number {
  const [h, m] = s.split(':').map(Number);
  return h * 60 + m;
}

function minuteToStr(m: number): string {
  return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}${String(m % 60).padStart(2, '0')}`;
}

interface Event {
  title: string;
  hhmm: string;
  rrule: string;
  uid: string;
}

function buildEvents(c: ReminderConfig, date: string): Event[] {
  const events: Event[] = [];
  if (c.stretch.enabled) {
    c.stretch.times.forEach((t, i) => {
      events.push({
        title: c.stretch.title,
        hhmm: t.replace(':', ''),
        rrule: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR',
        uid: `stretch-${i}-shiguang@local`,
      });
    });
  }
  if (c.water.enabled) {
    const start = toMinutes(c.water.start);
    const end = toMinutes(c.water.end);
    const step = c.water.everyMinutes;
    let i = 0;
    for (let m = start; m <= end && i < 24; m += step, i++) {
      events.push({
        title: c.water.title,
        hhmm: minuteToStr(m),
        rrule: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR',
        uid: `water-${i}-shiguang@local`,
      });
    }
  }
  if (c.sleep.enabled) {
    events.push({
      title: c.sleep.title,
      hhmm: c.sleep.time.replace(':', ''),
      rrule: 'FREQ=DAILY',
      uid: 'sleep-shiguang@local',
    });
  }
  return events;
}

export async function GET() {
  const uid = await currentUserId();
  if (!uid) return fail('请先进入空间', 401);
  const cfg = getReminders(uid);
  const now = new Date();
  const tomorrow = new Date(now.getTime() + 86400000);
  const anchor = `${tomorrow.getUTCFullYear()}${String(tomorrow.getUTCMonth() + 1).padStart(2, '0')}${String(tomorrow.getUTCDate()).padStart(2, '0')}`;
  const stamp = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}${String(now.getUTCDate()).padStart(2, '0')}T${String(now.getUTCHours()).padStart(2, '0')}${String(now.getUTCMinutes()).padStart(2, '0')}${String(now.getUTCSeconds()).padStart(2, '0')}Z`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SHIGUANG DAYBOOK//REMINDERS//ZH-CN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:拾光工作台提醒',
    'X-WR-TIMEZONE:Asia/Shanghai',
    'BEGIN:VTIMEZONE',
    'TZID:Asia/Shanghai',
    'BEGIN:STANDARD',
    'DTSTART:19700101T000000',
    'TZOFFSETFROM:+0800',
    'TZOFFSETTO:+0800',
    'TZNAME:CST',
    'END:STANDARD',
    'END:VTIMEZONE',
  ];

  for (const e of buildEvents(cfg, anchor)) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.uid}`,
      `DTSTAMP:${stamp}`,
      `DTSTART;TZID=Asia/Shanghai:${anchor}T${e.hhmm}00`,
      `RRULE:${e.rrule}`,
      `SUMMARY:${esc(e.title)}`,
      'DESCRIPTION:来自拾光工作台的温柔提醒',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${esc(e.title)}`,
      'TRIGGER;RELATED=START:PT0S',
      'END:VALARM',
      'END:VEVENT'
    );
  }
  lines.push('END:VCALENDAR');

  const body = lines.map(fold).join('\r\n') + '\r\n';
  return new Response(body, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="shiguang-reminders.ics"',
      'Cache-Control': 'no-store',
    },
  });
}
