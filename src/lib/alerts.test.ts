import { describe, expect, it } from "vitest";
import { claimAlertSlot, shouldPostSlaAlert } from "@/lib/alerts";

const askedAt = new Date("2026-08-01T12:00:00.000Z");

describe("shouldPostSlaAlert", () => {
  it("posts once when a question is unanswered past the channel SLA", () => {
    expect(
      shouldPostSlaAlert({
        askedAt,
        now: new Date("2026-08-01T13:01:00.000Z"),
        slaMinutes: 60,
        firstResponseAt: null,
        alertedAt: null,
        alertsEnabled: true,
      }),
    ).toBe(true);
  });

  it("does not post before the SLA elapses", () => {
    expect(
      shouldPostSlaAlert({
        askedAt,
        now: new Date("2026-08-01T12:59:00.000Z"),
        slaMinutes: 60,
        firstResponseAt: null,
        alertedAt: null,
        alertsEnabled: true,
      }),
    ).toBe(false);
  });

  it("does not post if someone already replied", () => {
    expect(
      shouldPostSlaAlert({
        askedAt,
        now: new Date("2026-08-01T14:00:00.000Z"),
        slaMinutes: 60,
        firstResponseAt: new Date("2026-08-01T12:10:00.000Z"),
        alertedAt: null,
        alertsEnabled: true,
      }),
    ).toBe(false);
  });

  it("does not post when alerts are off (free plan)", () => {
    expect(
      shouldPostSlaAlert({
        askedAt,
        now: new Date("2026-08-01T14:00:00.000Z"),
        slaMinutes: 60,
        firstResponseAt: null,
        alertedAt: null,
        alertsEnabled: false,
      }),
    ).toBe(false);
  });
});

describe("alert dedup", () => {
  it("claims only when the question has not been alerted", () => {
    expect(claimAlertSlot(null)).toBe("claim");
    expect(claimAlertSlot(new Date("2026-08-01T13:02:00.000Z"))).toBe("skip");
  });

  it("never alerts the same question twice after a successful claim", () => {
    const claimedAt = new Date("2026-08-01T13:02:00.000Z");
    expect(claimAlertSlot(claimedAt)).toBe("skip");
    expect(
      shouldPostSlaAlert({
        askedAt,
        now: new Date("2026-08-01T15:00:00.000Z"),
        slaMinutes: 60,
        firstResponseAt: null,
        alertedAt: claimedAt,
        alertsEnabled: true,
      }),
    ).toBe(false);
  });

  it("two scanners racing: only a null alertedAt may claim", () => {
    let alertedAt: Date | null = null;
    const first = claimAlertSlot(alertedAt);
    if (first === "claim") alertedAt = new Date();
    const second = claimAlertSlot(alertedAt);
    expect(first).toBe("claim");
    expect(second).toBe("skip");
  });
});
