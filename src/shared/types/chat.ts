/** The chats file of a workspace, `.baddy/chats/<workspaceId>.json` (`ChatsFile` in Rust). The chats are opaque to Rust. */
export type ChatsFileV1 = {
  version: 1;
  workspaceId: string;
  /** The chat that was open when the file was saved. */
  activeChatId: string | null;
  chats: unknown[];
};
