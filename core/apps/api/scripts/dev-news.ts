/** Read-only cubing feeds for LOCAL_DOMAINS=news. No database or background jobs. */
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cubingNewsRoutes } from '../src/routes/cubing_news.js';

if (process.env.NODE_ENV === 'production') throw new Error('Local preview only');

const app = new Hono();
app.route('/v1', cubingNewsRoutes);
const port = Number(process.env.PORT || 3017);
serve({ fetch: app.fetch, hostname: '127.0.0.1', port }, () => {
  console.log(`Cubing news preview http://127.0.0.1:${port}/v1/news/wca`);
});
