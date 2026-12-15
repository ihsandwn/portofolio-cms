import { z } from 'zod';

export const languageSchema = z.enum(['en', 'id']);
export type Language = z.infer<typeof languageSchema>;

export const requestFieldsSchema = z.object({
    jobDescription: z.string().trim().min(1, 'Job description is required').max(20000, 'Job description exceeds max length'),
    language: languageSchema.default('en'),
});
export type RequestFields = z.infer<typeof requestFieldsSchema>;

const criterion = z.object({
    criterion: z.string().trim().min(3).max(500),
    evidence: z.string().trim().min(3).max(500).nullable(),
    gap: z.string().trim().min(1).max(300).nullable(),
    question: z.string().trim().min(5).max(400),
}).strict();

export const screeningResultSchema = z.object({
    criteria: z.array(criterion).min(1).max(8),
}).strict();

export type ScreeningResult = z.infer<typeof screeningResultSchema>;

// Allow layout whitespace from PDFs, never paraphrased or invented quotations.
export function verifyQuotes(data: ScreeningResult, job: string, resume: string): ScreeningResult {
    const clean = (value: string) => value.replace(/\s+/g, ' ').trim();
    const description = clean(job);
    const source = clean(resume);
    const seen = new Set<string>();
    const criteria = data.criteria.flatMap(row => {
        const key = clean(row.criterion);
        if (!description.includes(key) || seen.has(key)) return [];
        seen.add(key);
        if (row.evidence && !source.includes(clean(row.evidence))) {
            return [{ ...row, evidence: null, gap: null }];
        }
        return [row];
    });
    return screeningResultSchema.parse({ criteria });
}

export const screeningApiResponseSchema = screeningResultSchema.extend({
    success: z.literal(true),
    filename: z.string().min(1).max(255),
    screenedAt: z.string().datetime(),
});

export type ScreeningApiResponse = z.infer<typeof screeningApiResponseSchema>;
