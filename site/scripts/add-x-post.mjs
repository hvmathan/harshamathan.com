// Adds a post from X to the "On X" card on the home page.
//
//   npm run add:x -- https://x.com/hvmathan/status/1234567890
//
// Fetches the post's text and date from X's public oEmbed endpoint (no API key), and saves them
// to src/data/x-posts.json, newest first. The card shows the first three. Nothing from X loads
// in visitors' browsers: the text is part of the built page.
//
// To remove a post, delete its entry from src/data/x-posts.json. To fix its wording, edit "text".
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const FILE = join(import.meta.dirname, '..', 'src', 'data', 'x-posts.json');
const HANDLE = 'hvmathan';

const input = process.argv[2];
const match = input?.match(/^https:\/\/(?:www\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]+)\/status\/(\d+)/);
if (!match) {
  console.error('Usage: npm run add:x -- https://x.com/hvmathan/status/<id>');
  process.exit(1);
}
const [, handle, id] = match;
if (handle.toLowerCase() !== HANDLE) {
  console.error(`That post is by @${handle}. The card is for @${HANDLE}'s own posts.`);
  process.exit(1);
}
const url = `https://x.com/${HANDLE}/status/${id}`;

const res = await fetch(`https://publish.twitter.com/oembed?omit_script=1&dnt=true&url=${encodeURIComponent(url)}`);
if (!res.ok) {
  console.error(`X answered ${res.status}. Check the link is public and still exists.`);
  process.exit(1);
}
const { html } = await res.json();

const decode = (s) => s
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&amp;/g, '&');

const body = html.match(/<p[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? '';
const text = decode(body
  .replace(/<br\s*\/?>/gi, '\n')
  // Links in a post: keep their visible text; drop the trailing pic.twitter.com / t.co media links.
  .replace(/<a [^>]*>(pic\.twitter\.com\/\S+|https:\/\/t\.co\/\S+)<\/a>/gi, '')
  .replace(/<a [^>]*>([\s\S]*?)<\/a>/gi, '$1')
  .replace(/<[^>]+>/g, ''))
  .replace(/[ \t]+\n/g, '\n')
  .trim();
const dateText = [...html.matchAll(/<a [^>]*>([^<]+)<\/a>/g)].at(-1)?.[1];
const date = dateText && !Number.isNaN(Date.parse(dateText)) ? new Date(`${dateText} UTC`).toISOString().slice(0, 10) : null;

if (!text) {
  console.error("Couldn't read the post's text. Add it to src/data/x-posts.json by hand.");
  process.exit(1);
}

const posts = JSON.parse(readFileSync(FILE, 'utf8')).filter((p) => p.url !== url);
posts.push({ url, date, text });
posts.sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
writeFileSync(FILE, `${JSON.stringify(posts, null, 2)}\n`);
console.log(`Added (${date ?? 'no date'}): ${text.slice(0, 80)}${text.length > 80 ? '…' : ''}`);
