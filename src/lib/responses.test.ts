import { describe, expect, it } from "vitest";
import {
  applyFirstResponse,
  isStaffResponder,
  percentileNearestRank,
} from "@/lib/responses";

const askedAt = new Date("2026-08-01T12:00:00.000Z");

describe("applyFirstResponse", () => {
  it("records latency from a non-asker reply", () => {
    const recorded = applyFirstResponse(
      { askedAt, authorId: "asker", firstResponseAt: null },
      {
        at: new Date("2026-08-01T12:04:30.000Z"),
        responderId: "helper",
        responderName: "mira",
        kind: "peer",
      },
    );
    expect(recorded).not.toBeNull();
    expect(recorded?.firstResponseMs).toBe(4.5 * 60_000);
    expect(recorded?.firstResponderKind).toBe("peer");
  });

  it("ignores the asker talking to themselves", () => {
    expect(
      applyFirstResponse(
        { askedAt, authorId: "asker", firstResponseAt: null },
        {
          at: new Date("2026-08-01T12:01:00.000Z"),
          responderId: "asker",
          responderName: "omer",
          kind: "peer",
        },
      ),
    ).toBeNull();
  });

  it("does not overwrite an existing first response", () => {
    expect(
      applyFirstResponse(
        {
          askedAt,
          authorId: "asker",
          firstResponseAt: new Date("2026-08-01T12:02:00.000Z"),
        },
        {
          at: new Date("2026-08-01T12:03:00.000Z"),
          responderId: "staff-1",
          responderName: "priya",
          kind: "staff",
        },
      ),
    ).toBeNull();
  });

  it("ignores replies timestamped before the question", () => {
    expect(
      applyFirstResponse(
        { askedAt, authorId: "asker", firstResponseAt: null },
        {
          at: new Date("2026-08-01T11:59:00.000Z"),
          responderId: "helper",
          responderName: "mira",
          kind: "peer",
        },
      ),
    ).toBeNull();
  });
});

describe("first-response latency percentiles", () => {
  it("computes median and p90 with nearest-rank", () => {
    const values = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((m) => m * 60_000);
    expect(percentileNearestRank(values, 50)).toBe(5 * 60_000);
    expect(percentileNearestRank(values, 90)).toBe(9 * 60_000);
    expect(percentileNearestRank([], 50)).toBeNull();
  });
});

describe("isStaffResponder", () => {
  it("uses configured guild roles", () => {
    expect(
      isStaffResponder({ roleIds: ["mod"], staffRoleIds: ["staff", "mod"] }),
    ).toBe(true);
    expect(isStaffResponder({ roleIds: ["member"], staffRoleIds: ["staff"] })).toBe(false);
  });

  it("treats Administrator / Manage Server as staff", () => {
    expect(
      isStaffResponder({
        roleIds: [],
        staffRoleIds: ["staff"],
        permissions: BigInt(1) << BigInt(3),
      }),
    ).toBe(true);
  });
});
