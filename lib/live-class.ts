import type { DayOfWeek } from "@/generated/prisma/enums";

export const CAMPUS_TIME_ZONE = "Asia/Karachi";

export type LiveClassSlot = {
  id: string;
  dayOfWeek: DayOfWeek;
  startTime: Date | string;
  endTime: Date | string;
};

export type ActiveLiveClass<T extends LiveClassSlot> = T & {
  sessionId: string;
  dateKey: string;
};

export type CampusClock = {
  dayOfWeek: DayOfWeek;
  dateKey: string;
  time: string;
};

const dayByShortName: Record<string, DayOfWeek> = {
  Mon: "MON",
  Tue: "TUE",
  Wed: "WED",
  Thu: "THU",
  Fri: "FRI",
  Sat: "SAT",
  Sun: "SUN",
};

export function getCampusClock(
  now: Date,
  timeZone = CAMPUS_TIME_ZONE,
): CampusClock {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((value) => value.type === type)?.value ?? "";
  const weekday = dayByShortName[part("weekday")];
  if (!weekday) {
    throw new Error("Could not determine the campus weekday.");
  }

  return {
    dayOfWeek: weekday,
    dateKey: `${part("year")}-${part("month")}-${part("day")}`,
    time: `${part("hour")}:${part("minute")}:${part("second")}`,
  };
}

export function databaseTimeKey(value: Date | string): string {
  const time =
    value instanceof Date
      ? value.toISOString().slice(11, 19)
      : value.length === 5
        ? `${value}:00`
        : value;
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(time)) {
    throw new Error("Timetable contains an invalid time.");
  }
  return time;
}

export function getLiveClassSessionId(
  slotId: string,
  dateKey: string,
): string {
  return `${dateKey}:${slotId}`;
}

export function findActiveLiveClasses<T extends LiveClassSlot>(
  slots: readonly T[],
  now: Date,
  timeZone = CAMPUS_TIME_ZONE,
): Array<ActiveLiveClass<T>> {
  const clock = getCampusClock(now, timeZone);
  return slots
    .filter((slot) => {
      if (slot.dayOfWeek !== clock.dayOfWeek) return false;
      const start = databaseTimeKey(slot.startTime);
      const end = databaseTimeKey(slot.endTime);
      return start <= clock.time && clock.time < end;
    })
    .map((slot) => ({
      ...slot,
      sessionId: getLiveClassSessionId(slot.id, clock.dateKey),
      dateKey: clock.dateKey,
    }));
}

export function selectUnnotifiedSessions<T extends { sessionId: string }>(
  activeClasses: readonly T[],
  alreadyNotified: ReadonlySet<string>,
): T[] {
  const selected = new Set<string>();
  return activeClasses.filter(({ sessionId }) => {
    if (alreadyNotified.has(sessionId) || selected.has(sessionId)) return false;
    selected.add(sessionId);
    return true;
  });
}
