import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
const FIREBASE_PROJECT_ID = 'gen-lang-client-0154668661';
const FIREBASE_CERT_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const ANALYTICS_STORE_PATH = path.resolve(__dirname, '.aurelia_analytics.json');

interface GroundedSource {
  url: string;
  title?: string;
}

interface SuggestedResearchFields {
  projectName?: string;
  developerName?: string;
  city?: string;
  locality?: string;
  address?: string;
  category?: string;
  reraNumber?: string;
  configurations?: string;
  priceNote?: string;
}

interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  name?: string;
}

interface RateBucket {
  timestamps: number[];
}

interface LoginAttemptState {
  count: number;
  lockedUntil: number;
  lastAttempt: number;
}

interface AnalyticsStore {
  totalVisitors: number;
  monthlyCounts: Record<string, number>;
  dailyCounts: Record<string, number>;
  seenDailySessions: Record<string, string[]>;
}

const rateBuckets = new Map<string, RateBucket>();
const loginAttempts = new Map<string, LoginAttemptState>();
let certCache: { certs: Record<string, string>; expiresAt: number } = {
  certs: {},
  expiresAt: 0,
};

let analyticsState: AnalyticsStore = loadAnalyticsStore();

function loadAnalyticsStore(): AnalyticsStore {
  try {
    if (fs.existsSync(ANALYTICS_STORE_PATH)) {
      const raw = fs.readFileSync(ANALYTICS_STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<AnalyticsStore>;
      return {
        totalVisitors: Number(parsed.totalVisitors) || 0,
        monthlyCounts:
          parsed.monthlyCounts && typeof parsed.monthlyCounts === 'object'
            ? parsed.monthlyCounts
            : {},
        dailyCounts:
          parsed.dailyCounts && typeof parsed.dailyCounts === 'object'
            ? parsed.dailyCounts
            : {},
        seenDailySessions:
          parsed.seenDailySessions && typeof parsed.seenDailySessions === 'object'
            ? parsed.seenDailySessions
            : {},
      };
    }
  } catch {
    // Fallback cleanly to empty in-memory store
  }
  return {
    totalVisitors: 0,
    monthlyCounts: {},
    dailyCounts: {},
    seenDailySessions: {},
  };
}

function persistAnalyticsStore(): void {
  try {
    // Keep only the most recent 14 days of dedup session hashes to keep storage compact
    const dateKeys = Object.keys(analyticsState.seenDailySessions).sort();
    if (dateKeys.length > 14) {
      for (const oldKey of dateKeys.slice(0, dateKeys.length - 14)) {
        delete analyticsState.seenDailySessions[oldKey];
      }
    }
    fs.writeFileSync(ANALYTICS_STORE_PATH, JSON.stringify(analyticsState, null, 2), 'utf8');
  } catch {
    // Read-only filesystems keep in-memory analytics without crashing
  }
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function createRateLimiter(keyPrefix: string, maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = getClientIp(req);
    const key = `${keyPrefix}:${ip}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key) || { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((t) => now - t < windowMs);

    if (bucket.timestamps.length >= maxRequests) {
      res.status(429).json({
        error: 'Too many requests. Please pause briefly and try again.',
      });
      return;
    }

    bucket.timestamps.push(now);
    rateBuckets.set(key, bucket);
    next();
  };
}

async function fetchGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (now < certCache.expiresAt && Object.keys(certCache.certs).length > 0) {
    return certCache.certs;
  }

  const response = await fetch(FIREBASE_CERT_URL);
  if (!response.ok) {
    throw new Error('Failed to retrieve Google Auth public certificates.');
  }
  const certs = (await response.json()) as Record<string, string>;
  const cacheControl = response.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSeconds = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  certCache = {
    certs,
    expiresAt: now + Math.max(300, maxAgeSeconds) * 1000,
  };
  return certs;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/');
  const jsonStr = Buffer.from(padded, 'base64').toString('utf8');
  return JSON.parse(jsonStr) as T;
}

async function verifyFirebaseBearerToken(req: Request): Promise<VerifiedFirebaseUser | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }

  try {
    const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(parts[0]);
    const payload = decodeBase64UrlJson<{
      iss?: string;
      aud?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      email_verified?: boolean;
      name?: string;
    }>(parts[1]);

    if (header.alg !== 'RS256' || !header.kid) {
      return null;
    }

    const certs = await fetchGooglePublicCerts();
    const pem = certs[header.kid];
    if (!pem) {
      return null;
    }

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    const signatureBuffer = Buffer.from(
      parts[2].replace(/-/g, '+').replace(/_/g, '/'),
      'base64'
    );
    const validSig = verifier.verify(pem, signatureBuffer);
    if (!validSig) {
      return null;
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (
      payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}` ||
      payload.aud !== FIREBASE_PROJECT_ID ||
      typeof payload.sub !== 'string' ||
      !payload.sub.trim() ||
      typeof payload.exp !== 'number' ||
      payload.exp <= nowSec ||
      typeof payload.iat !== 'number' ||
      payload.iat > nowSec + 300 ||
      payload.email_verified !== true
    ) {
      return null;
    }

    return {
      uid: payload.sub,
      email: typeof payload.email === 'string' ? payload.email : '',
      emailVerified: true,
      name: typeof payload.name === 'string' ? payload.name : undefined,
    };
  } catch {
    return null;
  }
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    return null;
  }
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function extractSuggestedFields(rawText: string): SuggestedResearchFields {
  try {
    const match = rawText.match(/```json\s*([\s\S]*?)```/i);
    if (!match || !match[1]) return {};
    const parsed = JSON.parse(match[1]) as Record<string, unknown>;
    const out: SuggestedResearchFields = {};
    const copyStr = (key: keyof SuggestedResearchFields) => {
      const val = parsed[key];
      if (typeof val === 'string' && val.trim()) {
        out[key] = val.trim();
      }
    };
    copyStr('projectName');
    copyStr('developerName');
    copyStr('city');
    copyStr('locality');
    copyStr('address');
    copyStr('category');
    copyStr('reraNumber');
    copyStr('configurations');
    copyStr('priceNote');
    return out;
  } catch {
    return {};
  }
}

function getAttemptKey(req: Request, emailRaw: unknown): string {
  const ip = getClientIp(req);
  const email = typeof emailRaw === 'string' ? emailRaw.trim().toLowerCase().slice(0, 160) : '';
  return `${ip}:${email}`;
}

async function createServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
    next();
  });

  app.use('/api', createRateLimiter('api_general', 120, 60 * 1000));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'aurelia-estates-server' });
  });

  // Login attempt lockout endpoints (5 consecutive failed attempts -> 15 min lockout)
  const authRateLimiter = createRateLimiter('api_auth', 30, 15 * 60 * 1000);
  const LOCKOUT_MAX_ATTEMPTS = 5;
  const LOCKOUT_DURATION_MS = 15 * 60 * 1000;

  app.post('/api/auth/check-login', authRateLimiter, (req: Request, res: Response) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!email || !email.includes('@')) {
      res.status(400).json({ error: 'Valid email address is required.' });
      return;
    }
    const key = getAttemptKey(req, email);
    const now = Date.now();
    const record = loginAttempts.get(key);
    if (!record) {
      res.json({ allowed: true, remainingAttempts: LOCKOUT_MAX_ATTEMPTS, lockedUntil: 0, retryAfterSeconds: 0 });
      return;
    }
    if (record.lockedUntil > now) {
      const retryAfterSeconds = Math.ceil((record.lockedUntil - now) / 1000);
      res.status(429).json({
        allowed: false,
        remainingAttempts: 0,
        lockedUntil: record.lockedUntil,
        retryAfterSeconds,
        error: `Too many failed sign-in attempts. Locked for ${Math.ceil(retryAfterSeconds / 60)} minute(s).`,
      });
      return;
    }
    if (record.lockedUntil > 0 && record.lockedUntil <= now) {
      loginAttempts.delete(key);
      res.json({ allowed: true, remainingAttempts: LOCKOUT_MAX_ATTEMPTS, lockedUntil: 0, retryAfterSeconds: 0 });
      return;
    }
    res.json({
      allowed: true,
      remainingAttempts: Math.max(0, LOCKOUT_MAX_ATTEMPTS - record.count),
      lockedUntil: 0,
      retryAfterSeconds: 0,
    });
  });

  app.post('/api/auth/record-failure', authRateLimiter, (req: Request, res: Response) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!email || !email.includes('@')) {
      res.status(400).json({ error: 'Valid email address is required.' });
      return;
    }
    const key = getAttemptKey(req, email);
    const now = Date.now();
    const prev = loginAttempts.get(key);
    const nextCount = prev && prev.lockedUntil <= now ? prev.count + 1 : 1;
    const lockedUntil = nextCount >= LOCKOUT_MAX_ATTEMPTS ? now + LOCKOUT_DURATION_MS : 0;
    loginAttempts.set(key, { count: nextCount, lockedUntil, lastAttempt: now });
    res.json({
      allowed: lockedUntil === 0,
      remainingAttempts: Math.max(0, LOCKOUT_MAX_ATTEMPTS - nextCount),
      lockedUntil,
      retryAfterSeconds: lockedUntil ? Math.ceil(LOCKOUT_DURATION_MS / 1000) : 0,
    });
  });

  app.post('/api/auth/clear-attempts', authRateLimiter, (req: Request, res: Response) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (email) {
      loginAttempts.delete(getAttemptKey(req, email));
    }
    res.json({ ok: true });
  });

  // Real session-deduped visitor traffic tracker (no fabricated analytics)
  app.post('/api/analytics/hit', (req: Request, res: Response) => {
    const body = (req.body || {}) as { sessionId?: string };
    const now = new Date();
    const dayKey = now.toISOString().slice(0, 10);
    const monthKey = now.toISOString().slice(0, 7);
    const rawSession =
      typeof body.sessionId === 'string' && body.sessionId.trim()
        ? body.sessionId.trim().slice(0, 80)
        : getClientIp(req);
    const sessionHash = crypto
      .createHash('sha256')
      .update(`${dayKey}:${rawSession}`)
      .digest('hex')
      .slice(0, 20);

    const seenToday = analyticsState.seenDailySessions[dayKey] || [];
    if (!seenToday.includes(sessionHash)) {
      seenToday.push(sessionHash);
      analyticsState.seenDailySessions[dayKey] = seenToday;
      analyticsState.totalVisitors += 1;
      analyticsState.monthlyCounts[monthKey] = (analyticsState.monthlyCounts[monthKey] || 0) + 1;
      analyticsState.dailyCounts[dayKey] = (analyticsState.dailyCounts[dayKey] || 0) + 1;
      persistAnalyticsStore();
    }

    res.json({ ok: true });
  });

  app.get('/api/analytics/traffic', async (req: Request, res: Response) => {
    const verifiedUser = await verifyFirebaseBearerToken(req);
    if (!verifiedUser) {
      res.status(401).json({ error: 'Verified admin authentication required to view traffic metrics.' });
      return;
    }

    const now = new Date();
    const dayKey = now.toISOString().slice(0, 10);
    const monthKey = now.toISOString().slice(0, 7);

    const monthlySeries = Object.entries(analyticsState.monthlyCounts)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12)
      .map(([month, visitors]) => ({ month, visitors }));

    const dailySeries = Object.entries(analyticsState.dailyCounts)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-30)
      .map(([date, visitors]) => ({ date, visitors }));

    res.json({
      totalVisitors: analyticsState.totalVisitors,
      currentMonthVisitors: analyticsState.monthlyCounts[monthKey] || 0,
      todayVisitors: analyticsState.dailyCounts[dayKey] || 0,
      monthlySeries,
      dailySeries,
    });
  });

  // Protected confirmation dispatch helper for scheduled site visits
  app.post('/api/notifications/site-visit-confirmation', async (req: Request, res: Response) => {
    const verifiedUser = await verifyFirebaseBearerToken(req);
    if (!verifiedUser) {
      res.status(401).json({ error: 'Verified staff authentication required.' });
      return;
    }

    const body = (req.body || {}) as {
      visitId?: string;
      visitorName?: string;
      visitorPhone?: string;
      propertyTitle?: string;
      city?: string;
      visitDate?: string;
      visitTimeSlot?: string;
      meetingLocation?: string;
      channel?: 'WhatsApp' | 'Email' | 'Both';
    };

    const visitId = typeof body.visitId === 'string' ? body.visitId.trim().slice(0, 128) : '';
    const visitorName = typeof body.visitorName === 'string' ? body.visitorName.trim().slice(0, 120) : 'Client';
    const propertyTitle = typeof body.propertyTitle === 'string' ? body.propertyTitle.trim().slice(0, 180) : '';
    const city = typeof body.city === 'string' ? body.city.trim().slice(0, 80) : '';
    const visitDate = typeof body.visitDate === 'string' ? body.visitDate.trim().slice(0, 40) : '';
    const visitTimeSlot = typeof body.visitTimeSlot === 'string' ? body.visitTimeSlot.trim().slice(0, 60) : '';
    const meetingLocation = typeof body.meetingLocation === 'string' ? body.meetingLocation.trim().slice(0, 240) : '';
    const channel = body.channel === 'Email' || body.channel === 'Both' ? body.channel : 'WhatsApp';

    if (!visitId || !propertyTitle || !visitDate) {
      res.status(400).json({ error: 'Visit ID, property title, and visit date are required.' });
      return;
    }

    const phoneDigits = typeof body.visitorPhone === 'string' ? body.visitorPhone.replace(/\D/g, '') : '';
    const messageLines = [
      `Dear ${visitorName},`,
      `Your site visit with AURELIA ESTATES is confirmed.`,
      `Property: ${propertyTitle}${city ? ` (${city})` : ''}`,
      `Date & Time: ${visitDate}${visitTimeSlot ? ` · ${visitTimeSlot}` : ''}`,
      meetingLocation ? `Meeting Point: ${meetingLocation}` : '',
      `Director Advisory: Arun Khandelwal · +91 9770015586`,
    ]
      .filter(Boolean)
      .join('\n');

    const whatsappUrl =
      phoneDigits.length >= 10
        ? `https://wa.me/${phoneDigits.length === 10 ? `91${phoneDigits}` : phoneDigits}?text=${encodeURIComponent(messageLines)}`
        : `https://wa.me/919770015586?text=${encodeURIComponent(messageLines)}`;

    res.json({
      ok: true,
      visitId,
      sentAt: new Date().toISOString(),
      channel,
      whatsappUrl,
      emailSubject: `Site Visit Confirmed: ${propertyTitle} — AURELIA ESTATES`,
      emailBody: messageLines,
    });
  });

  const researchLimiter = createRateLimiter('api_research', 20, 15 * 60 * 1000);
  app.post('/api/research/property', researchLimiter, async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as {
        query?: string;
        city?: string;
        category?: string;
      };
      const query = typeof body.query === 'string' ? body.query.trim() : '';
      const city = typeof body.city === 'string' ? body.city.trim() : '';
      const category = typeof body.category === 'string' ? body.category.trim() : '';

      if (!query || query.length < 2 || query.length > 240) {
        res.status(400).json({ error: 'Please enter a valid Indian project, building, or locality name (2–240 characters).' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Property search grounding is unavailable until GEMINI_API_KEY is configured in Settings > Secrets.',
        });
        return;
      }

      const prompt = [
        `Verify authentic public real estate facts in India for: "${query}"`,
        city ? `Target City: ${city}` : '',
        category ? `Target Category: ${category}` : '',
        '',
        'Strictly report ONLY factual information grounded in web search results (never fabricate prices, addresses, or RERA IDs).',
        'If exact live unit price or RERA registration is not confirmed in public records, explicitly state "Price on Request / Verification Pending".',
        '',
        'Provide:',
        '1. Concise factual verification summary (Developer/Builder, Micro-market/Locality, Complete Address if verified, Asset Category, RERA Status, Configurations/Area Range, and Market Status).',
        '2. At the very end, include one ```json block with any confirmed keys among:',
        '   projectName, developerName, city, locality, address, category, reraNumber, configurations, priceNote',
      ]
        .filter(Boolean)
        .join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        tools: [{ type: 'google_search' }],
        store: false,
      });

      const sourcesByUrl = new Map<string, GroundedSource>();
      const steps = (interaction as unknown as { steps?: Array<Record<string, unknown>> }).steps ?? [];
      let fallbackText = '';

      for (const step of steps) {
        if (step.type === 'model_output' && Array.isArray(step.content)) {
          for (const block of step.content as Array<Record<string, unknown>>) {
            if (block.type === 'text' && typeof block.text === 'string') {
              fallbackText += block.text;
              if (Array.isArray(block.annotations)) {
                for (const ann of block.annotations as Array<Record<string, unknown>>) {
                  if (ann.type === 'url_citation' && typeof ann.url === 'string' && ann.url.trim()) {
                    sourcesByUrl.set(ann.url, {
                      url: ann.url,
                      title: typeof ann.title === 'string' ? ann.title : undefined,
                    });
                  }
                }
              }
            }
          }
        }
      }

      const rawOutput =
        (interaction as unknown as { output_text?: string }).output_text?.trim() || fallbackText.trim();
      const cleanedSummary = rawOutput.replace(/```json[\s\S]*?```/i, '').trim();
      const suggestedFields = extractSuggestedFields(rawOutput);

      res.json({
        query,
        summary: cleanedSummary || 'No verified public records found for this query.',
        sources: Array.from(sourcesByUrl.values()),
        suggestedFields,
        checkedAt: new Date().toISOString().slice(0, 10),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete grounded research lookup.';
      res.status(500).json({ error: msg });
    }
  });

  if (!isProduction) {
    // Serve a zero-WebSocket client module in dev preview so Vite 8 never emits
    // "WebSocket closed without opened." when HMR is disabled inside the iframe.
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
const linkSheetsMap = new Map();
let lastInsertedStyle;
if (typeof document !== 'undefined') {
  document.querySelectorAll('style[data-vite-dev-id]').forEach((el) => {
    sheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
}
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement('afterend', style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id="' + CSS.escape(id) + '"]').forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export class ErrorOverlay extends (typeof HTMLElement !== 'undefined' ? HTMLElement : Object) {
  constructor() { super(); }
  close() { this.parentNode?.removeChild(this); }
}
`);
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AURELIA ESTATES server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start AURELIA ESTATES server:', err);
  process.exit(1);
});
