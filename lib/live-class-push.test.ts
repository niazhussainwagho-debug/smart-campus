import { describe, expect, it } from "vitest";
import {
  createLiveClassEndedMessage,
  createPushTestMessage,
  isAllowedPushEndpoint,
  liveClassNotificationTag,
} from "@/lib/live-class-push";

describe("live class Web Push helpers", () => {
  it("uses a stable slot-and-campus-date notification tag", () => {
    expect(liveClassNotificationTag("slot-123", "2026-12-03")).toBe(
      "live-class-slot-123-2026-12-03",
    );
    expect(liveClassNotificationTag("slot-123", "2026-12-04")).not.toBe(
      liveClassNotificationTag("slot-123", "2026-12-03"),
    );
  });

  it("creates a tagged close message for ended class notifications", () => {
    expect(createLiveClassEndedMessage("live-class-slot-123-2026-12-03")).toEqual({
      type: "live-class-ended",
      tag: "live-class-slot-123-2026-12-03",
      url: "/",
    });
  });

  it("sends a visible test payload when subscribing without an active class", () => {
    expect(createPushTestMessage()).toMatchObject({
      type: "test",
      tag: "smart-campus-push-test",
      title: expect.stringContaining("Smart Campus"),
    });
  });

  it("allows known browser push services and rejects untrusted endpoints", () => {
    expect(isAllowedPushEndpoint("https://fcm.googleapis.com/fcm/send/token")).toBe(
      true,
    );
    expect(
      isAllowedPushEndpoint(
        "https://updates.push.services.mozilla.com/wpush/v2/token",
      ),
    ).toBe(true);
    expect(isAllowedPushEndpoint("http://fcm.googleapis.com/fcm/send/token")).toBe(
      false,
    );
    expect(isAllowedPushEndpoint("https://127.0.0.1/admin")).toBe(false);
    expect(isAllowedPushEndpoint("https://evil.example/fcm/send/token")).toBe(
      false,
    );
  });
});
