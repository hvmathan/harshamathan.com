// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://harshamathan.com',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
});
