import { z } from 'zod';

export const ChannelSchema = z.enum(['storefront', 'social', 'marketplace']);
export type Channel = z.infer<typeof ChannelSchema>;

export const CaptionSchema = z.object({
  altText: z.string().trim().min(1).max(320),
  tags: z.array(z.string().trim().min(1).max(60)).min(1).max(8),
  verify: z.array(z.string().trim().min(1).max(180)).min(1).max(6),
  title: z.string().trim().min(1).max(200),
  caption: z.string().trim().min(1).max(2000),
  categories: z.array(z.string().trim().min(1).max(80)).max(5),
  objects: z.array(z.string().trim().min(1).max(80)).max(20),
  colors: z.array(z.string().trim().min(1).max(40)).max(10),
  mood: z.string().trim().min(1).max(300),
}).strict();

export const CaptionResponseSchema = CaptionSchema.extend({
  success: z.literal(true),
  channel: ChannelSchema,
  filename: z.string().trim().min(1).max(255),
  captionedAt: z.string().datetime(),
});

export type Caption = z.infer<typeof CaptionSchema>;
export type CaptionResponse = z.infer<typeof CaptionResponseSchema>;

export const LanguageSchema = z.enum(['en', 'id']);
export type Language = z.infer<typeof LanguageSchema>;
