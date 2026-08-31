import { ChannelType } from "discord-api-types/v10";

export function isThreadChannelType(type: number): boolean {
  return (
    type === ChannelType.PublicThread ||
    type === ChannelType.PrivateThread ||
    type === ChannelType.AnnouncementThread
  );
}

export function isForumLikeType(type: number): boolean {
  return type === ChannelType.GuildForum || type === ChannelType.GuildMedia;
}

export function isWatchableType(type: number): boolean {
  return (
    type === ChannelType.GuildText ||
    type === ChannelType.GuildAnnouncement ||
    isForumLikeType(type)
  );
}

export function channelTypeLabel(type: string): string {
  switch (type) {
    case "forum":
      return "Forum";
    case "media":
      return "Media";
    case "announcement":
      return "Announcement";
    case "text":
    default:
      return "Text";
  }
}

export function storeChannelType(type: number): string {
  switch (type) {
    case ChannelType.GuildForum:
      return "forum";
    case ChannelType.GuildMedia:
      return "media";
    case ChannelType.GuildAnnouncement:
      return "announcement";
    default:
      return "text";
  }
}

export function jumpUrl(guildId: string, channelOrThreadId: string, messageId: string): string {
  return `https://discord.com/channels/${guildId}/${channelOrThreadId}/${messageId}`;
}
