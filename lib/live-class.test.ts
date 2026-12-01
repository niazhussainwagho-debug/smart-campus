import { describe, expect, it } from "vitest";
import {
  findActiveLiveClasses,
  getCampusClock,
  getLiveClassSessionId,
  selectUnnotifiedSessions,
  type LiveClassSlot,
} from "@/lib/live-class";

const mondaySlot: LiveClassSlot = {
  id: "slot-1",
  dayOfWeek: "MON",
  startTime: "08:30",
  endTime: "09:15",
};

describe("live class detection", () => {
  it("uses the campus timezone and matches the start inclusively and end exclusively", () => {
    const now = new Date("2026-03-02T03:30:00.000Z");
    const active = findActiveLiveClasses([mondaySlot], now);

    expect(active).toHaveLength(1);
    expect(active[0]).toMatchObject({
      sessionId: "2026-03-02:slot-1",
      dateKey: "2026-03-02",
    });
    expect(findActiveLiveClasses([mondaySlot], new Date("2026-03-02T04:15:00Z")))
      .toHaveLength(0);
  });

  it("does not match the same time on a different campus weekday", () => {
    expect(
      findActiveLiveClasses(
        [mondaySlot],
        new Date("2026-03-03T03:45:00.000Z"),
      ),
    ).toHaveLength(0);
  });

  it("creates a fresh session key on each campus date", () => {
    expect(getLiveClassSessionId("slot-1", "2026-03-02")).not.toBe(
      getLiveClassSessionId("slot-1", "2026-03-09"),
    );
    expect(
      getCampusClock(new Date("2026-12-01T20:00:00.000Z")).dateKey,
    ).toBe("2026-12-02");
  });

  it("interprets database time Date values as UTC clock values", () => {
    const slot = {
      ...mondaySlot,
      startTime: new Date("1970-01-01T08:30:00.000Z"),
      endTime: new Date("1970-01-01T09:15:00.000Z"),
    };

    expect(findActiveLiveClasses([slot], new Date("2026-03-02T03:45:00Z")))
      .toHaveLength(1);
  });

  it("filters already-notified and duplicate sessions", () => {
    const active = [
      { sessionId: "today:slot-1" },
      { sessionId: "today:slot-1" },
      { sessionId: "today:slot-2" },
    ];

    expect(
      selectUnnotifiedSessions(active, new Set(["today:slot-2"])),
    ).toEqual([{ sessionId: "today:slot-1" }]);
  });
});
