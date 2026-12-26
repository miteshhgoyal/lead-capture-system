/**
 * Creating a channel and bringing its owner in, with the Telegram user session FCL already stores
 * (Admin > Messages > Connections). The Bot API cannot do any of this.
 */
import type { Api as ApiNs } from "teleproto";
import { codeOf, connectStored, MTPROTO_MISSING, mtprotoReady, telegramLib } from "./mtproto";

export interface ChannelRef {
  id: string;
  accessHash: string;
}
export interface UserRef {
  id: string;
  accessHash: string;
  name?: string;
}

export interface ChannelGateway {
  checkUsername(username: string): Promise<"free" | "taken">;
  createChannel(title: string, about: string): Promise<ChannelRef>;
  /** Channels this account created with this title since `since`. */
  findCreated(title: string, since: Date): Promise<ChannelRef[]>;
  /** The public username the channel has now, if any. */
  currentUsername(channel: ChannelRef): Promise<string | null>;
  setUsername(channel: ChannelRef, username: string): Promise<"ok" | "taken">;
  inspect(link: { username: string } | { inviteHash: string }): Promise<{ ok: true; title: string } | { ok: false; reason: string }>;
  exportInvite(channel: ChannelRef): Promise<string>;
  findUserByPhone(phone: string, name: string): Promise<UserRef | null>;
  /** `blocked` = Telegram does not allow this message; the link has to be sent by hand. */
  sendMessage(user: UserRef, message: string): Promise<{ sent: true } | { sent: false; blocked: string }>;
  isMember(channel: ChannelRef, user: UserRef): Promise<boolean>;
  inviteJoiners(channel: ChannelRef, link: string): Promise<UserRef[]>;
  promote(channel: ChannelRef, user: UserRef): Promise<void>;
  close(): Promise<void>;
}

/** A Telegram failure with a message that can be shown to CRM staff. */
export class TelegramError extends Error {}

const FRIENDLY: [RegExp, string][] = [
  [/CHANNELS_ADMIN_PUBLIC_TOO_MUCH/, "The connected Telegram account has reached Telegram's limit of public channels. Connect another account, or remove the public link from an old channel, then retry."],
  [/CHANNELS_TOO_MUCH/, "The connected Telegram account is in too many channels. Leave some, then retry."],
  [/USER_RESTRICTED/, "Telegram has restricted the connected account, so it cannot create channels right now."],
  [/FRESH_CHANGE_ADMINS_FORBIDDEN/, "Telegram only allows a newly signed-in session to add admins after 24 hours. Retry later."],
  [/ADMINS_TOO_MUCH/, "The channel already has the maximum number of admins."],
  [/AUTH_KEY|SESSION_(REVOKED|EXPIRED)|USER_DEACTIVATED/, "The Telegram account was signed out. Sign it in again in FCL (Admin > Messages > Connections)."],
  [/FLOOD_WAIT|SLOWMODE_WAIT|A wait of \d+ seconds/i, "Telegram asks to wait before trying again. Retry in a while."],
  [/PEER_FLOOD/, "Telegram has temporarily limited the connected account for sending too many invitations."],
  [/API_ID_INVALID/, "The server's Telegram API ID or hash is wrong."],
];

export function explain(e: unknown): string {
  if (e instanceof TelegramError) return e.message;
  const code = codeOf(e);
  const wait = /FLOOD_WAIT_(\d+)/.exec(code)?.[1] ?? /wait of (\d+) seconds/i.exec(code)?.[1];
  if (wait) return `Telegram asks to wait ${Math.ceil(Number(wait) / 60)} minute(s) before trying again.`;
  return FRIENDLY.find(([re]) => re.test(code))?.[1] ?? `Telegram did not complete this (${/^[A-Z0-9_]+$/.test(code) ? code : "no reply"}). Please retry.`;
}

/** Errors after which the person has to be invited by hand. */
const BLOCKED: [RegExp, string][] = [
  [/USER_PRIVACY_RESTRICTED|PRIVACY_PREMIUM_REQUIRED|ALLOW_PAYMENT_REQUIRED/, "Their Telegram privacy settings block the invitation."],
  [/USER_IS_BLOCKED|YOU_BLOCKED_USER/, "They have blocked the connected account."],
  [/PEER_FLOOD/, "Telegram has temporarily limited the connected account from messaging new people."],
  [/INPUT_USER_DEACTIVATED/, "Their Telegram account is deleted."],
  [/CHAT_WRITE_FORBIDDEN/, "Telegram does not allow a message to them."],
];

async function openReal(sessionEnc: string): Promise<ChannelGateway> {
  if (!mtprotoReady()) throw new TelegramError(MTPROTO_MISSING.replace("Channel statistics are", "Telegram is"));
  const { Api, helpers } = await telegramLib();
  const client = await connectStored(sessionEnc);
  const big = (v: string) => helpers.returnBigInt(v);
  const channelOf = (c: ChannelRef) => new Api.InputChannel({ channelId: big(c.id), accessHash: big(c.accessHash) });
  const channelPeer = (c: ChannelRef) => new Api.InputPeerChannel({ channelId: big(c.id), accessHash: big(c.accessHash) });
  const userOf = (u: UserRef) => new Api.InputUser({ userId: big(u.id), accessHash: big(u.accessHash) });
  const userPeer = (u: UserRef) => new Api.InputPeerUser({ userId: big(u.id), accessHash: big(u.accessHash) });
  const refOf = (u: ApiNs.User): UserRef => ({
    id: String(u.id), accessHash: String(u.accessHash ?? 0),
    name: [u.firstName, u.lastName].filter(Boolean).join(" ") + (u.username ? ` (@${u.username})` : ""),
  });
  const channelFrom = (c: ApiNs.Channel): ChannelRef => ({ id: String(c.id), accessHash: String(c.accessHash ?? 0) });

  return {
    async checkUsername(username) {
      try {
        const free = await client.invoke(new Api.channels.CheckUsername({ channel: new Api.InputChannelEmpty(), username }));
        return free ? "free" : "taken";
      } catch (e) {
        if (/USERNAME_(INVALID|OCCUPIED|PURCHASE_AVAILABLE)/.test(codeOf(e))) return "taken";
        throw e;
      }
    },
    async createChannel(title, about) {
      const updates = (await client.invoke(new Api.channels.CreateChannel({ broadcast: true, title, about }))) as ApiNs.Updates;
      const channel = updates.chats.find((c): c is ApiNs.Channel => c instanceof Api.Channel);
      if (!channel) throw new TelegramError("Telegram did not return the new channel. Please retry.");
      return channelFrom(channel);
    },
    async findCreated(title, since) {
      const found: ChannelRef[] = [];
      for await (const d of client.iterDialogs({ limit: 200 })) {
        const c = d.entity;
        if (c instanceof Api.Channel && c.broadcast && c.creator && c.title === title && c.date * 1000 >= since.getTime()) found.push(channelFrom(c));
      }
      return found;
    },
    async currentUsername(channel) {
      const r = await client.invoke(new Api.channels.GetChannels({ id: [channelOf(channel)] }));
      const c = r.chats[0];
      return c instanceof Api.Channel ? (c.username ?? null) : null;
    },
    async setUsername(channel, username) {
      try {
        await client.invoke(new Api.channels.UpdateUsername({ channel: channelOf(channel), username }));
        return "ok";
      } catch (e) {
        if (/USERNAME_NOT_MODIFIED/.test(codeOf(e))) return "ok";
        if (/USERNAME_(INVALID|OCCUPIED|PURCHASE_AVAILABLE)/.test(codeOf(e))) return "taken";
        throw e;
      }
    },
    async inspect(link) {
      const notChannel = { ok: false as const, reason: "That link is not a Telegram channel (it is a group, a bot or a person)." };
      try {
        if ("username" in link) {
          const r = await client.invoke(new Api.contacts.ResolveUsername({ username: link.username }));
          const chat = r.peer instanceof Api.PeerChannel ? r.chats[0] : null;
          return chat instanceof Api.Channel && chat.broadcast ? { ok: true, title: chat.title } : notChannel;
        }
        const invite = await client.invoke(new Api.messages.CheckChatInvite({ hash: link.inviteHash }));
        if (invite instanceof Api.ChatInvite) return invite.broadcast ? { ok: true, title: invite.title } : notChannel;
        const chat = invite.chat;
        return chat instanceof Api.Channel && chat.broadcast ? { ok: true, title: chat.title } : notChannel;
      } catch (e) {
        if (/USERNAME_(NOT_OCCUPIED|INVALID)/.test(codeOf(e))) return { ok: false, reason: "No Telegram channel has that username." };
        if (/INVITE_HASH_(EXPIRED|INVALID|EMPTY)/.test(codeOf(e))) return { ok: false, reason: "That invite link is invalid or has expired." };
        throw e;
      }
    },
    async exportInvite(channel) {
      const r = await client.invoke(new Api.messages.ExportChatInvite({ peer: channelPeer(channel), usageLimit: 1, title: "Channel owner" }));
      if (!(r instanceof Api.ChatInviteExported)) throw new TelegramError("Telegram did not return an invite link. Please retry.");
      return r.link;
    },
    async findUserByPhone(phone, name) {
      const r = await client.invoke(new Api.contacts.ImportContacts({
        contacts: [new Api.InputPhoneContact({ clientId: big("1"), phone, firstName: name, lastName: "" })],
      }));
      const id = String(r.imported[0]?.userId ?? "");
      const user = r.users.find((u): u is ApiNs.User => u instanceof Api.User && String(u.id) === id);
      return user ? refOf(user) : null;
    },
    async sendMessage(user, message) {
      try {
        await client.sendMessage(userPeer(user), { message, linkPreview: false });
        return { sent: true };
      } catch (e) {
        const blocked = BLOCKED.find(([re]) => re.test(codeOf(e)))?.[1];
        if (blocked) return { sent: false, blocked };
        throw e;
      }
    },
    async isMember(channel, user) {
      try {
        const r = await client.invoke(new Api.channels.GetParticipant({ channel: channelOf(channel), participant: userPeer(user) }));
        return !(r.participant instanceof Api.ChannelParticipantLeft || r.participant instanceof Api.ChannelParticipantBanned);
      } catch (e) {
        if (/USER_NOT_PARTICIPANT/.test(codeOf(e))) return false;
        throw e;
      }
    },
    async inviteJoiners(channel, link) {
      const r = await client.invoke(new Api.messages.GetChatInviteImporters({
        peer: channelPeer(channel), link, offsetDate: 0, offsetUser: new Api.InputUserEmpty(), limit: 10,
      }));
      const joined = new Set(r.importers.map((i) => String(i.userId)));
      return r.users.filter((u): u is ApiNs.User => u instanceof Api.User && joined.has(String(u.id))).map(refOf);
    },
    async promote(channel, user) {
      await client.invoke(new Api.channels.EditAdmin({
        channel: channelOf(channel),
        userId: userOf(user),
        adminRights: new Api.ChatAdminRights({
          changeInfo: true, postMessages: true, editMessages: true, deleteMessages: true, inviteUsers: true,
          addAdmins: true, manageCall: true, pinMessages: true,
        }),
        rank: "Owner",
      }));
    },
    close: async () => void (await client.destroy().catch(() => undefined)),
  };
}

type Opener = (sessionEnc: string) => Promise<ChannelGateway>;
const g = globalThis as unknown as { __fclChannelGateway?: Opener | null };

/** Tests: talk to a fake account (null = Telegram). */
export function setChannelGateway(opener: Opener | null): void {
  g.__fclChannelGateway = opener;
}
export const openChannelGateway: Opener = (sessionEnc) => (g.__fclChannelGateway ?? openReal)(sessionEnc);
