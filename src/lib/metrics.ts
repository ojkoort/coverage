import { percentileNearestRank } from "@/lib/responses";

export type QuestionMetric = {
  channelId: string;
  channelName: string;
  authorName: string;
  authorId: string;
  content: string;
  askedAt: Date;
  jumpUrl: string;
  firstResponseAt: Date | null;
  firstResponseMs: number | null;
  firstResponderName: string | null;
  firstResponderKind: string | null;
  resolvedAt: Date | null;
};

export type ChannelMetric = {
  id: string;
  name: string;
  type: string;
  slaMinutes: number;
  watched: boolean;
};

export type ResponderMetric = {
  userId: string;
  username: string;
  kind: string;
  replyCount: number;
};

export function coverageRate(questions: QuestionMetric[]): number | null {
  if (questions.length === 0) return null;
  const answered = questions.filter((q) => q.firstResponseAt).length;
  return answered / questions.length;
}

export function responseTimes(questions: QuestionMetric[]): number[] {
  return questions
    .map((q) => q.firstResponseMs)
    .filter((ms): ms is number => typeof ms === "number");
}

export function peerStaffSplit(questions: QuestionMetric[]): {
  peer: number;
  staff: number;
  unanswered: number;
} {
  let peer = 0;
  let staff = 0;
  let unanswered = 0;
  for (const q of questions) {
    if (q.firstResponderKind === "staff") staff += 1;
    else if (q.firstResponderKind === "peer") peer += 1;
    else unanswered += 1;
  }
  return { peer, staff, unanswered };
}

export function unansweredQueue(questions: QuestionMetric[]): QuestionMetric[] {
  return questions
    .filter((q) => !q.firstResponseAt)
    .sort((a, b) => a.askedAt.getTime() - b.askedAt.getTime());
}

export function perChannelStats(questions: QuestionMetric[], channels: ChannelMetric[]) {
  return channels
    .filter((c) => c.watched)
    .map((channel) => {
      const rows = questions.filter((q) => q.channelId === channel.id);
      const times = responseTimes(rows);
      return {
        ...channel,
        questionCount: rows.length,
        unanswered: rows.filter((q) => !q.firstResponseAt).length,
        coverage: coverageRate(rows),
        medianMs: percentileNearestRank(times, 50),
        p90Ms: percentileNearestRank(times, 90),
      };
    });
}

export function summarizeGuild(input: {
  questions: QuestionMetric[];
  channels: ChannelMetric[];
  responders: ResponderMetric[];
}) {
  const times = responseTimes(input.questions);
  return {
    questionCount: input.questions.length,
    unanswered: unansweredQueue(input.questions),
    coverage: coverageRate(input.questions),
    medianMs: percentileNearestRank(times, 50),
    p90Ms: percentileNearestRank(times, 90),
    split: peerStaffSplit(input.questions),
    channels: perChannelStats(input.questions, input.channels),
    responders: [...input.responders].sort((a, b) => b.replyCount - a.replyCount).slice(0, 8),
  };
}
