import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string().default(''),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    source: z.enum(['original', 'devto', 'medium']).default('original'),
    originalUrl: z.string().url().optional(),
    canonicalUrl: z.string().url().optional(),
    readingTime: z.number().optional(),
    cover: z.string().optional(),
    series: z.string().optional(),
    seriesPart: z.number().optional(),
    draft: z.boolean().default(false),
    imported: z.boolean().default(false),
  }),
});

export const collections = { posts };
