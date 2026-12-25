import { getCollection, type CollectionEntry } from 'astro:content';

export const TOPICS = ['Serverless', 'Generative AI', 'Data', 'Containers', 'Community & career'] as const;
export type Topic = (typeof TOPICS)[number];

// Topics come from each post's tags and title, so imported posts need no hand-tagging.
const RULES: Array<[Topic, RegExp]> = [
  ['Generative AI', /\b(genai|ai|bedrock|amazonbedrock|nova|amazonnova|rag|amazonq|agentcore|agents?|anthropic|llama|mcp|kiro|copilot|strands)\b/i],
  ['Serverless', /\b(serverless|lambda|step ?functions?|stepfunctions|event-driven|eda|microservices|dynamodb|api gateway)\b/i],
  ['Data', /\b(dms|awsdms|aws-dms|cdc|informatica|glue|etl|snowflake|data)\b/i],
  ['Containers', /\b(kubernetes|daemonset|pods?|containers?|docker|dockerize)\b/i],
  ['Community & career', /\b(certification|re:?invent|speaker|trends|transitioning|career|community|buzz ?words)\b/i],
];

export function topicsFor(title: string, tags: string[]): Topic[] {
  const haystack = `${title} ${tags.join(' ')}`;
  const found = RULES.filter(([, re]) => re.test(haystack)).map(([t]) => t);
  return found.length ? found : ['Community & career'];
}

export interface FeedItem {
  kind: 'article' | 'quote';
  title: string;
  summary: string;
  date: Date;
  href: string;
  external: boolean;
  /** Where it was published, e.g. "AWS Builder Center"; empty for this site. */
  sourceLabel: string;
  readingTime?: number;
  tags: string[];
  topics: Topic[];
  featured: boolean;
  series?: string;
}

const SOURCE_LABEL: Record<CollectionEntry<'posts'>['data']['source'], string> = {
  original: '',
  devto: 'first on dev.to',
  medium: 'first on Medium',
};

export async function getPosts() {
  // Drafts show while you work on them (npm run dev), never on the live site.
  const posts = await getCollection('posts', ({ data }) => !data.draft || import.meta.env.DEV);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** Every article, from this site and from AWS Builder Center, newest first. */
export async function getArticles(): Promise<FeedItem[]> {
  const posts = await getPosts();
  const builder = await getCollection('builder');

  const items: FeedItem[] = [
    ...posts.map((p) => ({
      kind: 'article' as const,
      title: p.data.title,
      summary: p.data.description,
      date: p.data.date,
      href: `/writing/${p.id}/`,
      external: false,
      sourceLabel: SOURCE_LABEL[p.data.source],
      readingTime: p.data.readingTime ?? Math.max(1, Math.round((p.body ?? '').split(/\s+/).length / 230)),
      tags: p.data.tags,
      topics: topicsFor(p.data.title, p.data.tags),
      featured: p.data.featured,
      series: p.data.series,
    })),
    ...builder.map((b) => ({
      kind: 'article' as const,
      title: b.data.title,
      summary: b.data.summary,
      date: b.data.date,
      href: b.data.url,
      external: true,
      sourceLabel: 'on AWS Builder Center',
      tags: b.data.tags,
      topics: topicsFor(b.data.title, b.data.tags),
      featured: b.data.featured,
    })),
  ];
  return items.sort((a, b) => b.date.valueOf() - a.date.valueOf());
}

/** A series (such as the 4-part AgentCore posts) shows once in lists, as its newest part. */
export function collapseSeries(items: FeedItem[]): FeedItem[] {
  const seen = new Set<string>();
  return items.filter((i) => {
    if (!i.series) return true;
    if (seen.has(i.series)) return false;
    seen.add(i.series);
    return true;
  });
}

export const formatDate = (d: Date, style: 'long' | 'short' = 'long') =>
  d.toLocaleDateString('en-GB', style === 'long' ? { day: 'numeric', month: 'long', year: 'numeric' } : { month: 'short', year: 'numeric' });

export function metaLine(i: FeedItem, style: 'long' | 'short' = 'long') {
  return [formatDate(i.date, style), i.readingTime ? `${i.readingTime} min read` : '', i.sourceLabel].filter(Boolean).join(' · ');
}
