import type { Meeting } from './api';

const safeDay = (date: Date) => date.toISOString().slice(0, 10);

export function calendarWeek(today: string, offset: number) {
  const date = new Date(today + 'T00:00:00Z');
  date.setUTCDate(
    date.getUTCDate() - ((date.getUTCDay() + 6) % 7) + offset * 7,
  );
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(date);
    day.setUTCDate(date.getUTCDate() + i);
    return safeDay(day);
  });
}

function minutes(time: string) {
  const [hours, minutes, seconds] = time.split(':').map(Number);
  return hours * 60 + minutes + seconds / 60;
}

export function positionMeetings(
  rows: Meeting[],
  day: string,
  minimumMinutes = 30,
) {
  const ordered = rows
    .filter((row) => row.meeting_date === day)
    .map((row) => {
      const start = minutes(row.start_time);
      return { row, start, end: Math.max(start, minutes(row.end_time)) };
    })
    .sort((a, b) => a.start - b.start || a.end - b.end || a.row.id - b.row.id);
  let lanes: number[] = [];
  let group: {
    row: Meeting;
    start: number;
    end: number;
    lane: number;
    width: number;
  }[] = [];
  const positions: typeof group = [];
  function flush() {
    for (const entry of group)
      positions.push({ ...entry, width: lanes.length });
    group = [];
    lanes = [];
  }
  for (const item of ordered) {
    if (lanes.length && lanes.every((end) => end <= item.start)) flush();
    const firstFree = lanes.findIndex((end) => end <= item.start);
    const lane = firstFree === -1 ? lanes.length : firstFree;
    const end = Math.min(1440, Math.max(item.end, item.start + minimumMinutes));
    lanes[lane] = end;
    group.push({ ...item, end, lane, width: 1 });
  }
  flush();
  return positions;
}
