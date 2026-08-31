const INTERROGATIVE_OPENER =
  /^(how|what|why|when|where|who|whom|which|whose|can|could|should|would|will|does|did|do|is|are|am|was|were|may|might|shall|has|have|had|any|anyone|anybody|someone|help|pls|please)\b/i;

export type QuestionSignal = {
  content: string;
  isForumPost: boolean;
};

export function isLikelyQuestion(input: QuestionSignal): boolean {
  if (input.isForumPost) return true;
  const text = input.content.trim();
  if (!text) return false;
  if (text.includes("?")) return true;
  const firstLine = text.split(/\r?\n/, 1)[0]?.trim() ?? "";
  return INTERROGATIVE_OPENER.test(firstLine);
}

export function previewContent(content: string, max = 280): string {
  const collapsed = content.replace(/\s+/g, " ").trim();
  if (collapsed.length <= max) return collapsed;
  return `${collapsed.slice(0, max - 1)}…`;
}
