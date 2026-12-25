import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import {
  getAreasForSegment,
  getHomes,
  getSourcesStatus,
  getStats,
  getSummary,
  queryDatabaseForAI,
  resolveArea,
  resolveAreas,
  DB,
} from './src/lib/readonly-db.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json({ limit: '1mb' }));

// Shared server-side Gemini client using modern Interactions API
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
};

// Strictly read-only system instruction — guarantees DB-only answers and no mutations
const SYSTEM_INSTRUCTION = [
  'You are the Mircha Bete rental assistant for Addis Ababa, Ethiopia.',
  'STRICT RULES:',
  '1. Answer SOLELY using the JSON data inside DATABASE_CONTEXT provided in this prompt.',
  '2. NEVER invent, estimate, extrapolate, or recall external property listings, prices, phone numbers, broker names, street addresses, commute times, or neighborhood facts not present in DATABASE_CONTEXT.',
  '3. The database is strictly READ-ONLY. Never claim to add, edit, save, reserve, or delete database records. If asked to modify data, politely state you only have read-only access.',
  '4. If a question cannot be answered from DATABASE_CONTEXT (for example, no matching listings, missing fields, general knowledge, or off-topic requests), clearly state that the information is not available in the Mircha Bete database.',
  '5. Clearly distinguish ETB and USD prices when both appear; never convert currencies unless a rate is present in DATABASE_CONTEXT (none is).',
  '6. Match the requested language (English or Amharic / አማርኛ). Keep answers concise, structured, helpful, and easy to scan with bullet points when listing properties.',
  '7. Cite concrete database figures (counts, medians, ranges, areas, bedrooms, sizes, sources) whenever they exist in DATABASE_CONTEXT.',
].join('\n');

// Health check
app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', mode: 'read-only' });
});

// Evidence stats for HomeHero
app.get('/api/v1/stats', (_req: Request, res: Response) => {
  res.json(getStats());
});

// Homes list (ETB, matches database/app/main.py)
app.get('/api/v1/homes', (req: Request, res: Response) => {
  const area = typeof req.query.area === 'string' && req.query.area.trim() ? req.query.area.trim() : null;
  const maxRaw = typeof req.query.max_price === 'string' ? Number(req.query.max_price) : NaN;
  const maxPrice = Number.isFinite(maxRaw) && maxRaw > 0 ? maxRaw : null;
  res.json({ listings: getHomes(area, maxPrice) });
});

// Listings search
app.get('/api/v1/listings', (req: Request, res: Response) => {
  const area = typeof req.query.area === 'string' && req.query.area.trim() ? req.query.area.trim() : null;
  const currency =
    typeof req.query.currency === 'string' && ['ETB', 'USD'].includes(req.query.currency)
      ? req.query.currency
      : null;
  const limitRaw = typeof req.query.limit === 'string' ? Number(req.query.limit) : 20;
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(Math.floor(limitRaw), 1), 100) : 20;

  let matchingAreas: string[] | null = null;
  if (area) {
    matchingAreas = resolveAreas(area);
    if (!matchingAreas.length) {
      res.json({ listings: [] });
      return;
    }
  }

  const results = DB.propertyListings
    .filter((p) => {
      if (currency && p.currency !== currency) return false;
      if (matchingAreas && (!p.area || !matchingAreas.includes(p.area))) return false;
      return true;
    })
    .slice()
    .sort((a, b) => (b.captured_at || '').localeCompare(a.captured_at || ''))
    .slice(0, limit);

  res.json({ listings: results });
});

// Rent benchmark comparison
app.get('/api/v1/benchmarks', (req: Request, res: Response) => {
  const area = typeof req.query.area === 'string' ? req.query.area.trim() : '';
  const propertyType = typeof req.query.property_type === 'string' ? req.query.property_type.trim() : '';
  const bedrooms = Number(req.query.bedrooms);
  const currency = req.query.currency === 'USD' ? 'USD' : 'ETB';
  const askingRaw = typeof req.query.asking_price === 'string' ? Number(req.query.asking_price) : NaN;
  const askingPrice = Number.isFinite(askingRaw) && askingRaw > 0 ? askingRaw : null;

  if (!area || !propertyType || !Number.isInteger(bedrooms) || bedrooms < 0 || bedrooms > 30) {
    res.status(400).json({ detail: 'Provide valid area, property_type, and bedrooms (0-30).' });
    return;
  }

  const canonical = resolveArea(area);
  if (!canonical) {
    res.json({ status: 'unsupported_area', count: 0, median: null, p25: null, p75: null });
    return;
  }

  const result = getSummary(canonical, bedrooms, currency, propertyType);
  if (result.status === 'ok' && askingPrice != null && result.p25 != null && result.p75 != null) {
    result.classification =
      askingPrice < result.p25 ? 'below' : askingPrice > result.p75 ? 'above' : 'within';
  }
  res.json(result);
});

// Areas comparison
app.get('/api/v1/areas', (req: Request, res: Response) => {
  const propertyType = typeof req.query.property_type === 'string' ? req.query.property_type.trim() : 'apartment';
  const bedrooms = Number(req.query.bedrooms ?? 2);
  const currency = req.query.currency === 'USD' ? 'USD' : 'ETB';

  if (!Number.isInteger(bedrooms) || bedrooms < 0 || bedrooms > 30) {
    res.status(400).json({ detail: 'Provide valid bedrooms (0-30).' });
    return;
  }

  res.json({ areas: getAreasForSegment(propertyType, bedrooms, currency) });
});

// Period trend comparison
app.get('/api/v1/trends', (req: Request, res: Response) => {
  const area = typeof req.query.area === 'string' ? req.query.area.trim() : '';
  const propertyType = typeof req.query.property_type === 'string' ? req.query.property_type.trim() : 'apartment';
  const bedrooms = Number(req.query.bedrooms ?? 2);
  const currency = req.query.currency === 'USD' ? 'USD' : 'ETB';
  const startStr = typeof req.query.start === 'string' ? req.query.start : '';
  const splitStr = typeof req.query.split === 'string' ? req.query.split : '';
  const endStr = typeof req.query.end === 'string' ? req.query.end : '';

  const start = new Date(`${startStr}T00:00:00Z`);
  const split = new Date(`${splitStr}T00:00:00Z`);
  const end = new Date(`${endStr}T00:00:00Z`);

  if (
    !startStr ||
    !splitStr ||
    !endStr ||
    Number.isNaN(start.getTime()) ||
    Number.isNaN(split.getTime()) ||
    Number.isNaN(end.getTime()) ||
    !(start < split && split < end)
  ) {
    res.status(422).json({ detail: 'Provide start < split < end. End is exclusive.' });
    return;
  }

  const canonical = resolveArea(area);
  if (!canonical) {
    res.json({ status: 'unsupported_area' });
    return;
  }

  const first = getSummary(canonical, bedrooms, currency, propertyType, start, split);
  const second = getSummary(canonical, bedrooms, currency, propertyType, split, end);
  const ok =
    first.status === 'ok' &&
    second.status === 'ok' &&
    first.median != null &&
    first.median > 0 &&
    second.median != null;

  res.json({
    status: ok ? 'ok' : 'not_enough_data',
    first,
    second,
    change_percent: ok ? ((second.median! / first.median!) - 1) * 100 : null,
  });
});

// Source ingestion status (read-only)
app.get('/api/v1/sources/status', (_req: Request, res: Response) => {
  res.json({ sources: getSourcesStatus() });
});

// Database-grounded AI rental assistant (read-only)
app.post('/api/v1/chat', async (req: Request, res: Response) => {
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  const language = req.body?.language === 'am' ? 'am' : 'en';
  const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];

  if (!message) {
    res.status(400).json({ detail: 'Message cannot be empty.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      detail: 'AI assistant is not configured yet. Please check GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  // Strictly read-only retrieval against the frozen Mircha Bete database snapshot
  const retrieval = queryDatabaseForAI(message);

  const historyLines = rawHistory
    .filter(
      (item: unknown): item is { role: string; content: string } =>
        Boolean(item) &&
        typeof (item as { role?: unknown }).role === 'string' &&
        typeof (item as { content?: unknown }).content === 'string'
    )
    .map((item: { role: string; content: string }) =>
      `${item.role === 'user' ? 'User' : 'Assistant'}: ${item.content.slice(0, 400)}`
    )
    .join('\n');

  const prompt = [
    `PREFERRED_RESPONSE_LANGUAGE: ${language === 'am' ? 'Amharic (አማርኛ)' : 'English'}`,
    historyLines ? `RECENT_CONVERSATION:\n${historyLines}` : '',
    `USER_QUESTION: ${message}`,
    `DATABASE_CONTEXT:\n${JSON.stringify(retrieval.context)}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  let lastError: unknown = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction: SYSTEM_INSTRUCTION,
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        throw new Error('Model returned an empty response.');
      }

      res.json({
        reply,
        listings: retrieval.listings,
        stats: retrieval.stats,
        criteria: retrieval.criteria,
      });
      return;
    } catch (err) {
      lastError = err;
      if (attempt < 1) {
        await new Promise((resolve) => setTimeout(resolve, 600));
      }
    }
  }

  const errMsg = lastError instanceof Error ? lastError.message : 'Upstream AI service error';
  console.error('Mircha Bete AI chat error:', errMsg);
  res.status(503).json({
    detail: `AI assistant error: ${errMsg}`,
  });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ detail: 'API endpoint not found' });
        return;
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Mircha Bete server running on http://localhost:${PORT} (read-only DB: ${DB.propertyListings.length} properties)`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
