// Starts a new post written on this site.
//
//   npm run new:post -- "My post title"
//
// Creates src/content/posts/<slug>.md as a draft. Write it in Markdown, preview it
// with `npm run dev` (drafts show there), then set `draft: false` and open a pull
// request. Put images in public/images/posts/<slug>/ and use /images/posts/<slug>/name.png.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const title = process.argv.slice(2).join(' ').trim();
if (!title) {
  console.error('Give the post a title: npm run new:post -- "My post title"');
  process.exit(1);
}
const slug = title.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '');
const site = join(dirname(fileURLToPath(import.meta.url)), '..');
const file = join(site, 'src', 'content', 'posts', `${slug}.md`);
if (existsSync(file)) {
  console.error(`There is already a post at ${file}`);
  process.exit(1);
}
mkdirSync(join(site, 'public', 'images', 'posts', slug), { recursive: true });
writeFileSync(file, `---
title: ${JSON.stringify(title)}
description: "One or two sentences for lists, search results and link previews."
date: "${new Date().toISOString().slice(0, 10)}"
tags: []
draft: true
---

Start writing here. Use ## for section headings.
`);
console.log(`Created ${file}\nImages go in public/images/posts/${slug}/`);
