// Refreshes src/data/builder.json from your public AWS Builder Center profile.
//
//   npm run import:builder
//
// New posts are added as cards that link to builder.aws.com. Posts already in
// builder.json keep any summary, tags or "featured" flag you edited by hand,
// so it is safe to run again after every new post.
//
// This uses the same public API the Builder Center profile page calls. It is not
// a documented API, so if it changes and this script fails, add the post to
// builder.json by hand instead.
import { readFile, writeFile } from 'node:fs/promises';

const ALIAS = 'harsha1603';
const API = 'https://api.builder.aws.com';
const OUT = new URL('../src/data/builder.json', import.meta.url);

// Builder Center posts that are already on this site as full posts (from dev.to).
const SKIP = new Set([
  '335rVkaKQk775HtfjnhEIfe8JVw', // Building a Proactive AI Travel Agent on AWS Bedrock AgentCore = AgentCore part 4
]);

// Builder Center tags are slugs; show them the way the rest of the site does.
const TAG_LABELS = {
  'aws-lambda': 'Lambda',
  'amazon-bedrock': 'Bedrock',
  'generative-ai': 'Generative AI',
  'strands-agents': 'Strands Agents',
  agents: 'Agents',
  serverless: 'Serverless',
  kiro: 'Kiro',
  rust: 'Rust',
};

async function post(path, body) {
  const res = await fetch(API + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'https://builder.aws.com' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status} ${await res.text()}`);
  return res.json();
}

const slugify = (s) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-').slice(0, 8).join('-');

const { profile } = await post('/ums/getProfileByAlias', { alias: ALIAS });
const userId = profile.basicInfo.builderProfileId;

const contents = [];
let nextToken;
do {
  const page = await post('/cs/content/user', {
    userId,
    builderProfileId: userId,
    contentType: 'ARTICLE',
    pageSize: 50,
    ...(nextToken ? { nextToken } : {}),
  });
  contents.push(...page.feedContents);
  nextToken = page.nextToken;
} while (nextToken);

const existing = JSON.parse(await readFile(OUT, 'utf8'));
const byContentId = new Map(
  existing.map((e) => [e.url.match(/\/content\/([A-Za-z0-9]+)/)?.[1], e]),
);

let added = 0;
const result = [...existing];
for (const c of contents) {
  if (c.status && c.status !== 'LIVE') continue;
  const contentId = c.contentId.replace('/content/', '');
  if (SKIP.has(contentId) || byContentId.has(contentId)) continue;
  const article = c.contentTypeSpecificResponse?.article ?? {};
  result.push({
    id: slugify(c.title),
    title: c.title.trim(),
    summary: (article.description ?? '').trim(),
    url: `https://builder.aws.com/content/${contentId}`,
    date: new Date(c.createdAt).toISOString().slice(0, 10),
    tags: (article.tags ?? []).map((t) => TAG_LABELS[t]).filter(Boolean),
    featured: false,
  });
  added++;
}

result.sort((a, b) => b.date.localeCompare(a.date));
await writeFile(OUT, JSON.stringify(result, null, 2) + '\n');
console.log(`Builder Center: ${contents.length} posts on the profile, ${added} added, ${result.length} in builder.json.`);
