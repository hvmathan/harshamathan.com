import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** Articles: imported from dev.to and Medium, or written here first. */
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
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
    imported: z.boolean().default(false),
  }),
});

/** Notes: short evergreen pages that are updated over time, not dated posts. */
const notes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/notes' }),
  schema: z.object({
    title: z.string(),
    description: z.string().default(''),
    updated: z.coerce.date(),
    order: z.number().default(100),
    draft: z.boolean().default(false),
  }),
});

/** Quotes: one entry per quote, in src/data/quotes.json. */
const quotes = defineCollection({
  loader: file('src/data/quotes.json'),
  schema: z.object({
    text: z.string(),
    author: z.string(),
    source: z.string().optional(),
    note: z.string().optional(),
    added: z.coerce.date(),
    tags: z.array(z.string()).default([]),
  }),
});

/** Posts published on AWS Builder Center: shown as cards that link there. */
const builder = defineCollection({
  loader: file('src/data/builder.json'),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    url: z.string().url(),
    date: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    featured: z.boolean().default(false),
  }),
});

export const collections = { posts, notes, quotes, builder };
