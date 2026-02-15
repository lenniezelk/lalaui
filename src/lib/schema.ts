import { z } from 'zod';

export const themeSchema = z.object({
    // Controls the "vibe" and colors of the lake and UI
    colors: z.object({
        waterBase: z.string()
            .regex(/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(?:,\s*(?:0|1|0?\.\d+))?\s*\)$/)
            .describe("RGBA color for the deep water (e.g., 'rgba(0, 102, 204, 1)')"),
        caustics: z.string()
            .regex(/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(?:,\s*(?:0|1|0?\.\d+))?\s*\)$/)
            .describe("RGBA color for the light ripples on the surface (e.g., 'rgba(102, 204, 255, 0.8)')"),
    }),

    // A small "Easter Egg" or explanation from the AI to the user
    aiNote: z.string().describe("A short, 1-sentence friendly explanation of the design choice"),
});

export type Theme = z.infer<typeof themeSchema>;