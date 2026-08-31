export type FirstResponseQuestion = {
  askedAt: Date;
  authorId: string;
  firstResponseAt: Date | null;
};

export type FirstResponseEvent = {
  at: Date;
  responderId: string;
  responderName: string;
  kind: "peer" | "staff";
};

export type FirstResponseRecord = {
  firstResponseAt: Date;
  firstResponseMs: number;
  firstResponderId: string;
  firstResponderName: string;
  firstResponderKind: "peer" | "staff";
};

export function applyFirstResponse(
  question: FirstResponseQuestion,
  event: FirstResponseEvent,
): FirstResponseRecord | null {
  if (question.firstResponseAt) return null;
  if (event.responderId === question.authorId) return null;
  if (event.at.getTime() < question.askedAt.getTime()) return null;
  return {
    firstResponseAt: event.at,
    firstResponseMs: event.at.getTime() - question.askedAt.getTime(),
    firstResponderId: event.responderId,
    firstResponderName: event.responderName,
    firstResponderKind: event.kind,
  };
}

export function isStaffResponder(input: {
  roleIds: string[];
  staffRoleIds: string[];
  permissions?: bigint | null;
}): boolean {
  if (input.roleIds.some((id) => input.staffRoleIds.includes(id))) return true;
  if (input.permissions != null) {
    const administrator = BigInt(1) << BigInt(3);
    const manageGuild = BigInt(1) << BigInt(5);
    if (
      (input.permissions & administrator) === administrator ||
      (input.permissions & manageGuild) === manageGuild
    ) {
      return true;
    }
  }
  return false;
}

export function percentileNearestRank(values: number[], percentile: number): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.ceil((percentile / 100) * sorted.length) - 1;
  return sorted[Math.max(0, Math.min(sorted.length - 1, rank))] ?? null;
}
