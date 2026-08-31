export const DEMO_GUILD_ID = "seed-guild";

export const FREE_HISTORY_DAYS = 7;
export const PAID_HISTORY_DAYS = 90;
export const FREE_CHANNEL_LIMIT = 1;
export const PAID_PRICE_USD = 29;

export const DEFAULT_SLA_MINUTES = 60;
export const SLA_SCAN_INTERVAL_MS = 60_000;

export const SOLVED_TAG_PATTERN = /^(solved|resolved|answered)$/i;

export const SOLVED_REACTION_NAMES = new Set([
  "✅",
  "☑️",
  "✔",
  "✔️",
  "white_check_mark",
  "ballot_box_with_check",
  "heavy_check_mark",
]);

export const BOT_PERMISSION_NAMES = [
  "ViewChannel",
  "SendMessages",
  "EmbedLinks",
  "ReadMessageHistory",
  "SendMessagesInThreads",
  "AddReactions",
  "UseExternalEmojis",
] as const;
