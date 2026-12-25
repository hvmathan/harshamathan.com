import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getArticles } from '../lib/content';
import { SITE } from '../site';

export async function GET(context: APIContext) {
  const articles = await getArticles();
  return rss({
    title: SITE.title,
    description: SITE.description,
    site: context.site!,
    items: articles.map((a) => ({
      title: a.title,
      description: a.summary,
      pubDate: a.date,
      link: a.href,
      categories: a.topics,
    })),
  });
}
