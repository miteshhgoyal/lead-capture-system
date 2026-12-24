import { z } from "zod";
import { MAX_CAPTION, MAX_FILES } from "./telegram/media-rules";
import { MAX_TEXT } from "./telegram/messages";

export const AudienceSchema = z.object({
  groups: z.array(z.string().max(40)).min(1, "Choose who to send to").max(2000),
  partnerIds: z.array(z.string().max(40)).max(2000).default([]),
  users: z.boolean(),
  channels: z.boolean(),
}).refine((a) => a.users || a.channels, "Choose people, channels or both");
export const MessageBody = z.object({
  text: z.string().trim().max(MAX_TEXT, `Keep the message under ${MAX_TEXT} characters`),
  media: z.array(z.string().regex(/^[a-f0-9]{24}$/i)).max(MAX_FILES).default([]),
  audience: AudienceSchema,
  /** ISO time; null = now. */
  scheduledAt: z.iso.datetime({ offset: true }).nullable(),
  expected: z.number().int().min(1),
  confirm: z.literal(true, "Confirm the number of recipients first"),
  requestId: z.string().min(8).max(64),
})
  .refine((m) => m.text || m.media.length, "Write a message or attach a file")
  .refine((m) => !m.media.length || m.text.length <= MAX_CAPTION, `With files attached, the text can be up to ${MAX_CAPTION} characters`);

/** In production a request helps with everything due, so senders take turns. A dev server only sends the message it was asked to. */
export const onlyInDev = (id: string): { onlyId?: string } => (process.env.NODE_ENV === "production" ? {} : { onlyId: id });
