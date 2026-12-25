// Imports Harsha's posts from dev.to (public API) and Medium (RSS feed) into
// site/src/content/posts as Markdown, and downloads their images into
// site/public/images/posts/<slug>/ so the site never hot-links another platform.
//
// Run from site/:  npm run import:posts
// Re-running overwrites the imported files. Posts you have edited by hand should
// have `imported: false` in their frontmatter; those are skipped.

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import TurndownService from 'turndown';

const DEVTO_USER = 'hvmathan';
const MEDIUM_USER = 'harshavignesh1';

// Posts that touch on day-job topics: imported as drafts until Harsha has reviewed them.
const REVIEW_FIRST = [/claims assistant/i, /tokenization & data masking/i];

// Hand-written summaries for posts whose opening lines don't make a good one (they start with links).
const SUMMARY_OVERRIDES = {
  'migrating-a-local-multi-agent-travel-system-to-aws-bedrock-agentcore-part-3':
    'Part 3 of the series: moving a local multi-agent travel system onto Amazon Bedrock AgentCore.',
  'what-is-pagination-and-how-can-you-leverage-it-in-aws-step-function':
    'What pagination is, why it matters in almost every system, and how to use it in AWS Step Functions.',
};

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const postsDir = join(root, 'site', 'src', 'content', 'posts');
const imagesDir = join(root, 'site', 'public', 'images', 'posts');
mkdirSync(postsDir, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { headers: { 'user-agent': 'harshamathan.com-importer' } });
    if (res.ok) return res.json();
    if (res.status === 429 && attempt < 5) { await sleep(2000 * attempt); continue; }
    throw new Error(`${res.status} for ${url}`);
  }
}

function slugify(title) {
  return title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .split('-')
    .reduce((acc, word) => (acc.length + word.length < 90 ? (acc ? `${acc}-${word}` : word) : acc), '');
}

// Long titles that share a start (Part 1, Part 2…) must still get different names.
const usedSlugs = new Set();
function uniqueSlug(title) {
  let slug = slugify(title);
  for (let n = 2; usedSlugs.has(slug); n++) slug = `${slugify(title)}-${n}`;
  usedSlugs.add(slug);
  return slug;
}

const normTitle = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// dev.to wraps images in a resizing proxy; the original URL is URL-encoded at the end.
function originalImageUrl(url) {
  const m = url.match(/^https:\/\/media\d*\.dev\.to\/[^]*?\/(https%3A%2F%2F[^)\s"']+)/i);
  return m ? decodeURIComponent(m[1]) : url;
}

async function downloadImage(url, slug) {
  const src = originalImageUrl(url);
  const clean = src.split('?')[0];
  let ext = (clean.match(/\.(png|jpe?g|gif|webp|svg|avif)$/i) || [])[1];
  const res = await fetch(src, { headers: { 'user-agent': 'Mozilla/5.0' } });
  if (!res.ok) { console.warn(`  ! image ${res.status}: ${src}`); return null; }
  if (!ext) {
    const type = res.headers.get('content-type') || '';
    ext = (type.match(/image\/(png|jpeg|gif|webp|svg\+xml|avif)/) || [])[1] || 'png';
    ext = ext.replace('jpeg', 'jpg').replace('svg+xml', 'svg');
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const name = `${createHash('sha1').update(src).digest('hex').slice(0, 10)}.${ext.toLowerCase()}`;
  const dir = join(imagesDir, slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, name), buf);
  return `/images/posts/${slug}/${name}`;
}

// Replaces every remote image in the Markdown with a local copy.
async function localiseImages(md, slug) {
  const urls = new Set();
  for (const m of md.matchAll(/!\[[^\]]*\]\((https?:\/\/[^)\s]+)(?:\s+"[^"]*")?\)/g)) urls.add(m[1]);
  for (const m of md.matchAll(/<img[^>]+src="(https?:\/\/[^"]+)"/g)) urls.add(m[1]);
  for (const url of urls) {
    const local = await downloadImage(url, slug);
    if (local) md = md.split(url).join(local);
  }
  return md;
}

// dev.to "liquid tags" ({% embed … %}, {% youtube … %}) don't render elsewhere: turn them into links.
function convertLiquidTags(md) {
  return md
    .replace(/\{%\s*youtube\s+([\w-]+)\s*%\}/g, (_, id) => `[Watch on YouTube](https://www.youtube.com/watch?v=${id})`)
    .replace(/\{%\s*(?:embed|link|github|twitter|post)\s+(\S+?)\s*%\}/g, (_, url) => {
      const href = /^https?:/.test(url) ? url : `https://dev.to/${url}`;
      return `[${href}](${href})`;
    })
    .replace(/\{%\s*[^%]*%\}/g, '');
}

function seriesFor(title) {
  if (!/bedrock agentcore/i.test(title)) return null;
  const part = /final part/i.test(title) ? 4 : Number((title.match(/part\s*(\d)/i) || [])[1]) || null;
  return { series: 'Building a Proactive AI Travel Agent on AWS Bedrock AgentCore', seriesPart: part };
}

function frontmatter(data) {
  const lines = ['---'];
  for (const [k, v] of Object.entries(data)) {
    if (v === undefined || v === null || v === '') continue;
    lines.push(`${k}: ${JSON.stringify(v)}`);
  }
  lines.push('---', '');
  return lines.join('\n');
}

function skipBecauseEdited(file) {
  if (!existsSync(file)) return false;
  return /^imported:\s*false\s*$/m.test(readFileSync(file, 'utf8'));
}

// A one-line summary from the post's own text, cut at a word boundary.
function summaryFrom(md, max = 180) {
  const plain = md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^#+\s.*$/gm, ' ')
    .replace(/[#*_`>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length > max ? `${plain.slice(0, plain.lastIndexOf(' ', max - 3))}…` : plain;
}

// Summaries are shown in lists: no bare web addresses, no dangling separators.
const cleanSummary = (text) => text.replace(/https?:\/\/\S+/g, '').replace(/\s+([-–—:])\s*(?=…|$)/g, '').replace(/\s{2,}/g, ' ').trim();

const report = [];

async function importDevto() {
  const list = await getJson(`https://dev.to/api/articles?username=${DEVTO_USER}&per_page=1000`);
  for (const item of list) {
    const a = await getJson(`https://dev.to/api/articles/${item.id}`);
    const title = a.title.trim();
    const slug = uniqueSlug(title);
    const file = join(postsDir, `${slug}.md`);
    if (skipBecauseEdited(file)) { report.push({ slug, source: 'devto', skipped: 'edited by hand' }); continue; }
    let body = convertLiquidTags(a.body_markdown || '');
    body = await localiseImages(body, slug);
    const cover = a.cover_image ? await downloadImage(a.cover_image, slug) : null;
    const series = seriesFor(title) || {};
    const draft = REVIEW_FIRST.some((re) => re.test(title));
    writeFileSync(file, frontmatter({
      title,
      description: SUMMARY_OVERRIDES[slug] ?? cleanSummary(/\.\.\.\s*$|…\s*$/.test(a.description || '') ? summaryFrom(body) : a.description || ''),
      date: a.published_at,
      updated: a.edited_at || undefined,
      tags: a.tags || [],
      source: 'devto',
      originalUrl: a.url,
      canonicalUrl: a.canonical_url || a.url,
      readingTime: a.reading_time_minutes,
      cover,
      ...series,
      draft,
      imported: true,
    }) + body.trim() + '\n');
    report.push({ slug, source: 'devto', title, draft });
    await sleep(400);
  }
  return new Set(list.map((a) => normTitle(a.title)));
}

async function importMedium(devtoTitles) {
  const res = await fetch(`https://medium.com/feed/@${MEDIUM_USER}`, { headers: { 'user-agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`Medium feed ${res.status}`);
  const xml = await res.text();
  const td = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced', bulletListMarker: '-' });
  td.addRule('figure', {
    filter: 'figure',
    replacement: (content, node) => {
      const img = node.querySelector('img');
      const cap = node.querySelector('figcaption');
      if (!img) return `\n\n${content}\n\n`;
      const alt = (cap ? cap.textContent : img.getAttribute('alt') || '').trim().replace(/[\[\]]/g, '');
      return `\n\n![${alt}](${img.getAttribute('src')})${cap ? `\n*${cap.textContent.trim()}*` : ''}\n\n`;
    },
  });
  td.addRule('pre', {
    filter: 'pre',
    replacement: (_, node) => `\n\n\`\`\`\n${node.textContent.replace(/\n+$/, '')}\n\`\`\`\n\n`,
  });

  for (const chunk of xml.split('<item>').slice(1)) {
    const pick = (tag) => (chunk.match(new RegExp(`<${tag}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`)) || [])[1];
    const title = pick('title').trim();
    const slug = uniqueSlug(title);
    if (devtoTitles.has(normTitle(title))) { report.push({ slug, source: 'medium', skipped: 'duplicate of a dev.to post' }); continue; }
    const file = join(postsDir, `${slug}.md`);
    if (skipBecauseEdited(file)) { report.push({ slug, source: 'medium', skipped: 'edited by hand' }); continue; }
    let html = pick('content:encoded') || '';
    html = html
      .replace(/<img[^>]+medium\.com\/_\/stat[^>]*>/g, '') // tracking pixel
      .replace(/^\s*<h3>[\s\S]*?<\/h3>/, ''); // Medium repeats the title as the first heading
    let body = td.turndown(html);
    body = body.replace(/\n*\[[^\]]*was originally published in[\s\S]*$/i, '');
    body = await localiseImages(body, slug);
    const tags = [...chunk.matchAll(/<category><!\[CDATA\[(.*?)\]\]><\/category>/g)].map((m) => m[1]);
    const link = (pick('link') || '').trim().split('?')[0];
    const plain = body.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/[#*_`>\[\]()]/g, '').replace(/\s+/g, ' ').trim();
    const description = plain.length > 180 ? `${plain.slice(0, plain.lastIndexOf(' ', 177))}…` : plain;
    const words = plain.split(' ').length;
    writeFileSync(file, frontmatter({
      title,
      description: SUMMARY_OVERRIDES[slug] ?? cleanSummary(description),
      date: new Date(pick('pubDate')).toISOString(),
      tags,
      source: 'medium',
      originalUrl: link,
      canonicalUrl: link,
      readingTime: Math.max(1, Math.round(words / 230)),
      draft: REVIEW_FIRST.some((re) => re.test(title)),
      imported: true,
    }) + body.trim() + '\n');
    report.push({ slug, source: 'medium', title });
  }
}

const devtoTitles = await importDevto();
await importMedium(devtoTitles);
writeFileSync(join(root, 'site', 'scripts', 'import-report.json'), JSON.stringify(report, null, 2) + '\n');
for (const r of report) console.log(`${r.skipped ? 'skip' : r.draft ? 'DRAFT' : 'ok  '}  ${r.source.padEnd(6)} ${r.slug}${r.skipped ? `  (${r.skipped})` : ''}`);
console.log(`\n${report.filter((r) => !r.skipped).length} posts written to site/src/content/posts`);
