import { z } from 'zod';

export const languageSchema = z.enum(['en', 'id']);
export type Language = z.infer<typeof languageSchema>;

export const MAX_REVIEWS = 12;
export function splitReviews(text: string) {
    return text.split(/\r\n?|\n/).map(line => line.trim()).filter(Boolean);
}

export const analyzeRequestSchema = z.object({
    text: z.string().trim().min(1, 'Text is required').max(5000, 'Text too long')
        .refine(text => splitReviews(text).length <= MAX_REVIEWS, 'Too many reviews'),
    language: languageSchema.default('en'),
});
export type AnalyzeRequest = z.infer<typeof analyzeRequestSchema>;

export const emotionScoresSchema = z.object({
    joy: z.number().min(0).max(100),
    sadness: z.number().min(0).max(100),
    anger: z.number().min(0).max(100),
    fear: z.number().min(0).max(100),
    surprise: z.number().min(0).max(100),
}).strict();

export const topics = ['Delivery', 'Packaging', 'Product', 'Price', 'Service', 'Other'] as const;
export const sentiments = ['Positive', 'Neutral', 'Negative'] as const;
const feedback = z.object({
    id: z.number().int().min(1).max(MAX_REVIEWS),
    topic: z.enum(topics),
    sentiment: z.enum(sentiments),
    action: z.string().trim().min(1).max(300),
    reply: z.string().trim().min(1).max(600),
}).strict();

export const sentimentResultSchema = z.object({
    reviews: z.array(feedback).min(1).max(MAX_REVIEWS),
    sentiment: z.enum(sentiments),
    confidence: z.number().int().min(0).max(100),
    emotions: emotionScoresSchema,
    explanation: z.string().trim().min(1).max(1000),
}).strict();

export type SentimentResult = z.infer<typeof sentimentResultSchema>;

export const analyzeApiResponseSchema = sentimentResultSchema.extend({
    success: z.literal(true),
    analyzedAt: z.string().datetime(),
});

export type AnalyzeApiResponse = z.infer<typeof analyzeApiResponseSchema>;

// Each line is its own evidence. Only accept an exact one-to-one result.
export function matchesInput(result: SentimentResult, lines: string[]) {
    return result.reviews.length === lines.length &&
        new Set(result.reviews.map(row => row.id)).size === lines.length &&
        result.reviews.every(row => row.id <= lines.length);
}

// Spreadsheet programs may execute a formula even inside a quoted CSV cell.
export function csvCell(value: string) {
    const safe = /^[\s\u0000-\u001f]*[=+@\-＝＋－＠]/u.test(value) || /^[\t\r\n]/.test(value) ? "'" + value : value;
    return '"' + safe.replaceAll('"', '""') + '"';
}
