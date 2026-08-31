import { describe, expect, it } from "vitest";
import { isLikelyQuestion, previewContent } from "@/lib/questions";

describe("isLikelyQuestion", () => {
  it("treats a question mark as a question", () => {
    expect(
      isLikelyQuestion({ content: "anyone seen this error?", isForumPost: false }),
    ).toBe(true);
  });

  it("treats interrogative openers as questions", () => {
    expect(isLikelyQuestion({ content: "How do I pin a package version", isForumPost: false })).toBe(
      true,
    );
    expect(isLikelyQuestion({ content: "does this work on windows", isForumPost: false })).toBe(
      true,
    );
    expect(isLikelyQuestion({ content: "can someone review this PR", isForumPost: false })).toBe(
      true,
    );
    expect(isLikelyQuestion({ content: "why is the webhook retrying", isForumPost: false })).toBe(
      true,
    );
  });

  it("treats every new forum post as a question", () => {
    expect(isLikelyQuestion({ content: "SDK 4.2 notes", isForumPost: true })).toBe(true);
    expect(isLikelyQuestion({ content: "", isForumPost: true })).toBe(true);
  });

  it("rejects empty text and statements in text channels", () => {
    expect(isLikelyQuestion({ content: "   ", isForumPost: false })).toBe(false);
    expect(isLikelyQuestion({ content: "shipped the fix in 1.4.2", isForumPost: false })).toBe(
      false,
    );
    expect(isLikelyQuestion({ content: "thanks!", isForumPost: false })).toBe(false);
  });

  it("uses the first line for opener detection", () => {
    expect(
      isLikelyQuestion({
        content: "where should env files live\nI currently keep them in root",
        isForumPost: false,
      }),
    ).toBe(true);
  });
});

describe("previewContent", () => {
  it("collapses whitespace and truncates", () => {
    expect(previewContent("hello   world")).toBe("hello world");
    expect(previewContent("abcdefghij", 8)).toBe("abcdefg…");
  });
});
