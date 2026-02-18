import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import dotenv from 'dotenv';
import { MeiliSearch } from 'meilisearch';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const dataDir = path.join(rootDir, 'data', 'entries');

const port = Number(process.env.PORT || 3000);
const indexName = process.env.INDEX_NAME || 'worklogs';

const app = Fastify({ logger: true });

const meiliClient = new MeiliSearch({
  host: process.env.MEILI_HOST || 'http://127.0.0.1:7700',
  apiKey: process.env.MEILI_API_KEY || undefined,
});

const sanitize = (value = '') =>
  String(value)
    .trim()
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n');

const slugify = (value = '') =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 50);

const toMarkdown = (entry) => {
  const header = [
    '---',
    `id: ${entry.id}`,
    `title: "${entry.title.replace(/"/g, '\\"')}"`,
    `link: "${entry.link.replace(/"/g, '\\"')}"`,
    `createdAt: ${entry.createdAt}`,
    `tags: [${entry.tags.map((t) => `"${t.replace(/"/g, '\\"')}"`).join(', ')}]`,
    '---',
    '',
  ].join('\n');

  return `${header}${entry.content}\n`;
};

const getIndex = async () => {
  const index = meiliClient.index(indexName);
  await index.updateFilterableAttributes(['tags', 'createdAt']);
  await index.updateSortableAttributes(['createdAt']);
  return index;
};

const withMeiliGuard = async (reply, work) => {
  try {
    return await work();
  } catch (error) {
    app.log.error(error);
    reply.code(503).send({
      message: 'Meilisearch connection failed. Check MEILI_HOST and server status.',
    });
    return null;
  }
};

app.register(fastifyStatic, {
  root: path.join(rootDir, 'public'),
  prefix: '/',
});

app.get('/api/health', async () => ({ ok: true }));

app.get('/api/tags', async (_request, reply) =>
  withMeiliGuard(reply, async () => {
    const index = await getIndex();
    const response = await index.search('', {
      limit: 0,
      facets: ['tags'],
    });
    const facets = response.facetDistribution?.tags || {};
    const tags = Object.keys(facets).sort((a, b) => a.localeCompare(b));
    return { tags };
  })
);

app.post('/api/entries', async (request, reply) => {
  const body = request.body || {};
  const title = sanitize(body.title);
  const content = sanitize(body.content);
  const link = sanitize(body.link || '');
  const tags = Array.isArray(body.tags)
    ? [...new Set(body.tags.map((t) => sanitize(t)).filter(Boolean))]
    : [];

  if (!title || !content) {
    return reply.code(400).send({ message: 'title and content are required.' });
  }

  const now = new Date();
  const createdAt = now.toISOString();
  const datePrefix = createdAt.slice(0, 10);
  const id = `${datePrefix}-${slugify(title)}-${Math.random().toString(36).slice(2, 8)}`;

  const entry = {
    id,
    title,
    content,
    link,
    tags,
    createdAt,
  };

  await fs.mkdir(dataDir, { recursive: true });
  const filePath = path.join(dataDir, `${id}.md`);
  await fs.writeFile(filePath, toMarkdown(entry), 'utf8');

  const result = await withMeiliGuard(reply, async () => {
    const index = await getIndex();
    await index.addDocuments([entry], { primaryKey: 'id' });
    return entry;
  });

  if (!result) {
    return;
  }

  return reply.code(201).send(result);
});

app.get('/api/search', async (request, reply) =>
  withMeiliGuard(reply, async () => {
    const q = sanitize(request.query.q || '');
    const rawTags = sanitize(request.query.tags || '');
    const tags = rawTags
      ? rawTags
          .split(',')
          .map((v) => sanitize(v))
          .filter(Boolean)
      : [];

    const index = await getIndex();
    const filter = tags.length
      ? tags.map((tag) => `tags = "${tag.replace(/"/g, '\\"')}"`)
      : undefined;

    const response = await index.search(q, {
      limit: 30,
      sort: ['createdAt:desc'],
      filter,
    });

    return { hits: response.hits || [] };
  })
);

app.setNotFoundHandler((_req, reply) => {
  reply.sendFile('index.html');
});

app.listen({ port, host: '0.0.0.0' }).catch((error) => {
  app.log.error(error);
  process.exit(1);
});
