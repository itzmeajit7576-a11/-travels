import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import {
  createSession,
  db,
  deleteSession,
  getUserBySessionToken,
  hashPassword,
  recordHistory,
  toPublicUser,
  verifyPassword,
} from './server/db.ts';
import type { DbUserRow, PublicUser } from './server/db.ts';
import { generateConsultantResponse, generateTravelItinerary } from './server/gemini.ts';
import { fetchLiveNearbyPlaces, fetchSmartRoute, geocodeLocation } from './server/places.ts';

const PORT = Number(process.env.PORT) || 3000;
const app = express();

app.use(express.json({ limit: '2mb' }));

function getBearerToken(req: express.Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

function getOptionalUser(req: express.Request): PublicUser | null {
  const token = getBearerToken(req);
  if (!token) return null;
  return getUserBySessionToken(token);
}

function requireAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const user = getOptionalUser(req);
  if (!user) {
    res.status(401).json({ error: 'Please sign in to access this feature.' });
    return;
  }
  (req as express.Request & { user: PublicUser }).user = user;
  next();
}

function getRequestUser(req: express.Request): PublicUser {
  return (req as express.Request & { user: PublicUser }).user;
}

function mapWeatherCode(code: number): { label: string; icon: string } {
  if (code === 0) return { label: 'Clear sky', icon: 'sun' };
  if (code === 1 || code === 2) return { label: 'Partly cloudy', icon: 'cloud-sun' };
  if (code === 3) return { label: 'Overcast', icon: 'cloud' };
  if (code === 45 || code === 48) return { label: 'Misty', icon: 'fog' };
  if (code >= 51 && code <= 57) return { label: 'Drizzle', icon: 'drizzle' };
  if (code >= 61 && code <= 67) return { label: 'Rain', icon: 'rain' };
  if (code >= 71 && code <= 77) return { label: 'Snow', icon: 'snow' };
  if (code >= 80 && code <= 82) return { label: 'Rain showers', icon: 'rain' };
  if (code >= 85 && code <= 86) return { label: 'Snow showers', icon: 'snow' };
  if (code >= 95) return { label: 'Thunderstorm', icon: 'storm' };
  return { label: 'Clear', icon: 'sun' };
}

function extractErrorMessage(err: unknown): { status: number; message: string } {
  const e = err as { statusCode?: number; status?: number; message?: string };
  const raw = e?.message || 'An unexpected error occurred.';
  if (raw.includes('GEMINI_API_KEY is not configured')) {
    return { status: 503, message: raw };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || e?.status === 429) {
    return {
      status: 429,
      message: 'AI usage limit reached right now. Please try again in a moment or check your API quota.',
    };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || e?.status === 403) {
    return {
      status: 502,
      message: 'The Gemini API key appears invalid or lacks permission. Please verify it in Settings > Secrets.',
    };
  }
  return {
    status: e?.statusCode || 500,
    message: raw,
  };
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
  });
});

// Authentication routes
const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120),
  password: z.string().min(6).max(128),
  homeCity: z.string().trim().min(2).max(80).optional(),
  preferredStyle: z.string().trim().min(2).max(40).optional(),
  preferredLanguage: z.enum(['en', 'hi', 'kn']).optional(),
});

app.post('/api/auth/register', (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration details.' });
    return;
  }

  const email = parsed.data.email.toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: string } | undefined;
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const passwordHash = hashPassword(parsed.data.password);
  const homeCity = parsed.data.homeCity || 'Bengaluru';
  const preferredStyle = parsed.data.preferredStyle || 'Cultural';
  const preferredLanguage = parsed.data.preferredLanguage || 'en';

  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, home_city, preferred_style, preferred_language, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, parsed.data.name, email, passwordHash, homeCity, preferredStyle, preferredLanguage, now);

  const token = createSession(id);
  const user: PublicUser = {
    id,
    name: parsed.data.name,
    email,
    homeCity,
    preferredStyle,
    preferredLanguage,
    createdAt: now,
  };

  res.status(201).json({ token, user });
});

const loginSchema = z.object({
  email: z.string().trim().email().max(120),
  password: z.string().min(1).max(128),
});

app.post('/api/auth/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid email and password.' });
    return;
  }

  const email = parsed.data.email.toLowerCase();
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as DbUserRow | undefined;
  if (!row || !verifyPassword(parsed.data.password, row.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = createSession(row.id);
  res.json({ token, user: toPublicUser(row) });
});

app.post('/api/auth/logout', (req, res) => {
  const token = getBearerToken(req);
  if (token) {
    deleteSession(token);
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: getRequestUser(req) });
});

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  homeCity: z.string().trim().min(2).max(80),
  preferredStyle: z.string().trim().min(2).max(40),
  preferredLanguage: z.enum(['en', 'hi', 'kn']),
});

app.patch('/api/auth/profile', requireAuth, (req, res) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile fields.' });
    return;
  }

  const user = getRequestUser(req);
  db.prepare(
    `UPDATE users
     SET name = ?, home_city = ?, preferred_style = ?, preferred_language = ?
     WHERE id = ?`
  ).run(
    parsed.data.name,
    parsed.data.homeCity,
    parsed.data.preferredStyle,
    parsed.data.preferredLanguage,
    user.id
  );

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as unknown as DbUserRow;
  res.json({ user: toPublicUser(updated) });
});

// Real Live Weather & Geocoding via Open-Meteo (free, no key needed)
app.get('/api/weather', async (req, res) => {
  const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';
  if (!city || city.length < 2 || city.length > 100) {
    res.status(400).json({ error: 'Please provide a valid city name.' });
    return;
  }

  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      city
    )}&count=1&language=en&format=json`;
    const geoRes = await fetch(geoUrl, { signal: AbortSignal.timeout(8000) });
    if (!geoRes.ok) {
      res.status(502).json({ error: 'Unable to look up city coordinates right now.' });
      return;
    }
    const geoData = (await geoRes.json()) as {
      results?: Array<{
        name: string;
        country?: string;
        admin1?: string;
        latitude: number;
        longitude: number;
        timezone?: string;
      }>;
    };
    const place = geoData.results?.[0];
    if (!place) {
      res.status(404).json({ error: `No weather location found for "${city}".` });
      return;
    }

    const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=5`;
    const wxRes = await fetch(wxUrl, { signal: AbortSignal.timeout(8000) });
    if (!wxRes.ok) {
      res.status(502).json({ error: 'Unable to fetch live weather forecast right now.' });
      return;
    }
    const wxData = (await wxRes.json()) as {
      current?: {
        temperature_2m: number;
        relative_humidity_2m: number;
        wind_speed_10m: number;
        weather_code: number;
      };
      daily?: {
        time: string[];
        weather_code: number[];
        temperature_2m_max: number[];
        temperature_2m_min: number[];
        precipitation_probability_max?: number[];
      };
    };

    const currentCode = wxData.current?.weather_code ?? 0;
    const currentMapped = mapWeatherCode(currentCode);

    const forecast = (wxData.daily?.time ?? []).map((dateStr, idx) => {
      const code = wxData.daily?.weather_code?.[idx] ?? 0;
      const mapped = mapWeatherCode(code);
      return {
        date: dateStr,
        tempMax: Math.round(wxData.daily?.temperature_2m_max?.[idx] ?? 0),
        tempMin: Math.round(wxData.daily?.temperature_2m_min?.[idx] ?? 0),
        rainChance: Math.round(wxData.daily?.precipitation_probability_max?.[idx] ?? 0),
        condition: mapped.label,
        icon: mapped.icon,
      };
    });

    res.json({
      location: [place.name, place.admin1, place.country].filter(Boolean).join(', '),
      latitude: place.latitude,
      longitude: place.longitude,
      current: {
        tempC: Math.round(wxData.current?.temperature_2m ?? 0),
        humidity: Math.round(wxData.current?.relative_humidity_2m ?? 0),
        windKmh: Math.round(wxData.current?.wind_speed_10m ?? 0),
        condition: currentMapped.label,
        icon: currentMapped.icon,
      },
      forecast,
      source: 'Open-Meteo live forecast',
    });
  } catch {
    res.status(502).json({ error: 'Weather service temporarily unreachable. Please retry.' });
  }
});

// AI Itinerary Generator
const itineraryRequestSchema = z.object({
  destination: z.string().trim().min(2).max(100),
  startingLocation: z.string().trim().min(2).max(100),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  travellers: z.number().int().min(1).max(20),
  budgetInr: z.number().int().min(2000).max(5000000),
  travelStyle: z.string().trim().min(2).max(40),
  interests: z.array(z.string().trim().min(1).max(40)).max(12),
  transportPref: z.string().trim().min(2).max(60),
  accommodationPref: z.string().trim().min(2).max(60),
  language: z.enum(['en', 'hi', 'kn']).default('en'),
});

app.post('/api/ai/itinerary', async (req, res) => {
  const parsed = itineraryRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid trip parameters.' });
    return;
  }

  const start = new Date(parsed.data.startDate + 'T00:00:00Z');
  const end = new Date(parsed.data.endDate + 'T00:00:00Z');
  const diffDays = Math.floor((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)) + 1;

  if (Number.isNaN(diffDays) || diffDays < 1) {
    res.status(400).json({ error: 'Return date must be on or after the departure date.' });
    return;
  }
  if (diffDays > 14) {
    res.status(400).json({ error: 'Please select a trip duration of 14 days or fewer.' });
    return;
  }

  try {
    const itinerary = await generateTravelItinerary({
      ...parsed.data,
      daysCount: diffDays,
    });

    const user = getOptionalUser(req);
    if (user) {
      recordHistory(
        user.id,
        parsed.data.destination,
        'generated',
        `${diffDays}-day ${parsed.data.travelStyle} plan from ${parsed.data.startingLocation} (₹${parsed.data.budgetInr.toLocaleString('en-IN')})`
      );
    }

    res.json({
      itinerary,
      meta: {
        ...parsed.data,
        daysCount: diffDays,
      },
    });
  } catch (err) {
    const { status, message } = extractErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

// AI Travel Chatbot
const chatSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().trim().min(1).max(3000),
      })
    )
    .min(1)
    .max(24),
  language: z.enum(['en', 'hi', 'kn']).default('en'),
  tripContext: z.string().max(4000).optional(),
  startingLocation: z.string().trim().max(120).optional(),
});

app.post('/api/ai/chat', async (req, res) => {
  const parsed = chatSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid message.' });
    return;
  }

  try {
    const consultant = await generateConsultantResponse(
      parsed.data.messages,
      parsed.data.language,
      parsed.data.tripContext,
      parsed.data.startingLocation
    );

    const summaryLines = [consultant.title, consultant.summary];
    if (consultant.followUpQuestions.length > 0) {
      summaryLines.push(
        ...consultant.followUpQuestions.map((q, i) => `${i + 1}. ${q}`)
      );
    } else if (consultant.nearbyGuide) {
      const ng = consultant.nearbyGuide;
      summaryLines.push(
        `Found ${ng.totalPlacesFound} live mapped places near ${ng.destinationName}.`
      );
    } else if (consultant.items.length > 0) {
      summaryLines.push(
        ...consultant.items.slice(0, 6).map((it) => `- ${it.name}${it.price ? ` (${it.price})` : ''}`)
      );
    }

    res.json({
      consultant,
      reply: summaryLines.join('\n'),
    });
  } catch (err) {
    const { status, message } = extractErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

// Live Nearby Places & Smart Road Route endpoints
app.get('/api/places/nearby', async (req, res) => {
  const destination = typeof req.query.destination === 'string' ? req.query.destination.trim() : '';
  const origin = typeof req.query.origin === 'string' ? req.query.origin.trim() : undefined;
  if (!destination || destination.length < 2 || destination.length > 100) {
    res.status(400).json({ error: 'Please provide a valid destination name.' });
    return;
  }

  try {
    const bundle = await fetchLiveNearbyPlaces(destination, origin);
    if (!bundle) {
      res.status(404).json({ error: `Could not locate "${destination}" on the map.` });
      return;
    }
    res.json(bundle);
  } catch {
    res.status(502).json({ error: 'Nearby places service is temporarily unavailable.' });
  }
});

app.get('/api/places/route', async (req, res) => {
  const originName = typeof req.query.origin === 'string' ? req.query.origin.trim() : '';
  const destinationName = typeof req.query.destination === 'string' ? req.query.destination.trim() : '';
  if (originName.length < 2 || destinationName.length < 2) {
    res.status(400).json({ error: 'Please provide both a starting location and destination.' });
    return;
  }

  try {
    const [originGeo, destGeo] = await Promise.all([
      geocodeLocation(originName),
      geocodeLocation(destinationName),
    ]);
    if (!originGeo || !destGeo) {
      res.status(404).json({ error: 'Could not find one or both locations to calculate the route.' });
      return;
    }
    const route = await fetchSmartRoute(originGeo, destGeo);
    res.json({ route });
  } catch {
    res.status(502).json({ error: 'Route calculation service is temporarily unavailable.' });
  }
});

// Saved Consultant Responses CRUD (SQLite)
const saveResponseSchema = z.object({
  category: z.string().trim().min(2).max(40),
  title: z.string().trim().min(2).max(160),
  location: z.string().max(120).optional(),
  payload: z.record(z.string(), z.unknown()),
});

app.get('/api/consultant/saved', requireAuth, (req, res) => {
  const user = getRequestUser(req);
  const rows = db
    .prepare(
      'SELECT id, category, title, location, payload_json, created_at as createdAt FROM saved_responses WHERE user_id = ? ORDER BY created_at DESC LIMIT 50'
    )
    .all(user.id) as unknown as Array<{
    id: string;
    category: string;
    title: string;
    location: string;
    payload_json: string;
    createdAt: string;
  }>;

  res.json({
    responses: rows.map((r) => ({
      id: r.id,
      category: r.category,
      title: r.title,
      location: r.location,
      payload: JSON.parse(r.payload_json),
      createdAt: r.createdAt,
    })),
  });
});

app.post('/api/consultant/saved', requireAuth, (req, res) => {
  const parsed = saveResponseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid response payload.' });
    return;
  }

  const user = getRequestUser(req);
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO saved_responses (id, user_id, category, title, location, payload_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    user.id,
    parsed.data.category,
    parsed.data.title,
    parsed.data.location || '',
    JSON.stringify(parsed.data.payload),
    now
  );

  res.status(201).json({
    response: {
      id,
      category: parsed.data.category,
      title: parsed.data.title,
      location: parsed.data.location || '',
      payload: parsed.data.payload,
      createdAt: now,
    },
  });
});

app.delete('/api/consultant/saved/:id', requireAuth, (req, res) => {
  const user = getRequestUser(req);
  const info = db
    .prepare('DELETE FROM saved_responses WHERE id = ? AND user_id = ?')
    .run(req.params.id, user.id);

  if (info.changes === 0) {
    res.status(404).json({ error: 'Saved advisory not found.' });
    return;
  }
  res.json({ ok: true });
});

// Saved Trips CRUD
interface TripRow {
  id: string;
  user_id: string;
  share_id: string;
  title: string;
  destination: string;
  starting_location: string;
  start_date: string;
  end_date: string;
  travellers: number;
  budget_inr: number;
  travel_style: string;
  interests_json: string;
  transport_pref: string;
  accommodation_pref: string;
  language: string;
  itinerary_json: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

function serializeTrip(row: TripRow) {
  return {
    id: row.id,
    shareId: row.share_id,
    title: row.title,
    destination: row.destination,
    startingLocation: row.starting_location,
    startDate: row.start_date,
    endDate: row.end_date,
    travellers: row.travellers,
    budgetInr: row.budget_inr,
    travelStyle: row.travel_style,
    interests: JSON.parse(row.interests_json),
    transportPref: row.transport_pref,
    accommodationPref: row.accommodation_pref,
    language: row.language,
    itinerary: JSON.parse(row.itinerary_json),
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

app.get('/api/trips', requireAuth, (req, res) => {
  const user = getRequestUser(req);
  const rows = db
    .prepare('SELECT * FROM trips WHERE user_id = ? ORDER BY updated_at DESC LIMIT 100')
    .all(user.id) as unknown as TripRow[];
  res.json({ trips: rows.map(serializeTrip) });
});

const createTripSchema = z.object({
  title: z.string().trim().min(2).max(160),
  destination: z.string().trim().min(2).max(100),
  startingLocation: z.string().trim().min(2).max(100),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  travellers: z.number().int().min(1).max(20),
  budgetInr: z.number().int().min(1000).max(10000000),
  travelStyle: z.string().trim().min(2).max(40),
  interests: z.array(z.string().trim().max(40)).max(12),
  transportPref: z.string().trim().max(60),
  accommodationPref: z.string().trim().max(60),
  language: z.enum(['en', 'hi', 'kn']).default('en'),
  itinerary: z.record(z.string(), z.unknown()),
  notes: z.string().max(2000).optional(),
});

app.post('/api/trips', requireAuth, (req, res) => {
  const parsed = createTripSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid trip data.' });
    return;
  }

  const user = getRequestUser(req);
  const id = crypto.randomUUID();
  const shareId = crypto.randomBytes(6).toString('base64url');
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO trips (
      id, user_id, share_id, title, destination, starting_location,
      start_date, end_date, travellers, budget_inr, travel_style,
      interests_json, transport_pref, accommodation_pref, language,
      itinerary_json, notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    user.id,
    shareId,
    parsed.data.title,
    parsed.data.destination,
    parsed.data.startingLocation,
    parsed.data.startDate,
    parsed.data.endDate,
    parsed.data.travellers,
    parsed.data.budgetInr,
    parsed.data.travelStyle,
    JSON.stringify(parsed.data.interests),
    parsed.data.transportPref,
    parsed.data.accommodationPref,
    parsed.data.language,
    JSON.stringify(parsed.data.itinerary),
    parsed.data.notes || '',
    now,
    now
  );

  recordHistory(user.id, parsed.data.destination, 'saved', `Saved trip "${parsed.data.title}"`);

  const row = db.prepare('SELECT * FROM trips WHERE id = ?').get(id) as unknown as TripRow;
  res.status(201).json({ trip: serializeTrip(row) });
});

const updateTripSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  travellers: z.number().int().min(1).max(20).optional(),
  budgetInr: z.number().int().min(1000).max(10000000).optional(),
  notes: z.string().max(2000).optional(),
});

app.patch('/api/trips/:id', requireAuth, (req, res) => {
  const parsed = updateTripSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update fields.' });
    return;
  }

  const user = getRequestUser(req);
  const existing = db
    .prepare('SELECT * FROM trips WHERE id = ? AND user_id = ?')
    .get(req.params.id, user.id) as unknown as TripRow | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Trip not found.' });
    return;
  }

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE trips
     SET title = ?, start_date = ?, end_date = ?, travellers = ?, budget_inr = ?, notes = ?, updated_at = ?
     WHERE id = ? AND user_id = ?`
  ).run(
    parsed.data.title ?? existing.title,
    parsed.data.startDate ?? existing.start_date,
    parsed.data.endDate ?? existing.end_date,
    parsed.data.travellers ?? existing.travellers,
    parsed.data.budgetInr ?? existing.budget_inr,
    parsed.data.notes ?? existing.notes,
    now,
    existing.id,
    user.id
  );

  const updated = db.prepare('SELECT * FROM trips WHERE id = ?').get(existing.id) as unknown as TripRow;
  res.json({ trip: serializeTrip(updated) });
});

app.delete('/api/trips/:id', requireAuth, (req, res) => {
  const user = getRequestUser(req);
  const info = db
    .prepare('DELETE FROM trips WHERE id = ? AND user_id = ?')
    .run(req.params.id, user.id);

  if (info.changes === 0) {
    res.status(404).json({ error: 'Trip not found.' });
    return;
  }
  res.json({ ok: true });
});

app.get('/api/trips/share/:shareId', (req, res) => {
  const row = db
    .prepare('SELECT * FROM trips WHERE share_id = ?')
    .get(req.params.shareId) as unknown as TripRow | undefined;

  if (!row) {
    res.status(404).json({ error: 'Shared itinerary not found.' });
    return;
  }

  res.json({ trip: serializeTrip(row) });
});

app.get('/api/history', requireAuth, (req, res) => {
  const user = getRequestUser(req);
  const rows = db
    .prepare(
      'SELECT id, destination, action_type as actionType, summary, created_at as createdAt FROM travel_history WHERE user_id = ? ORDER BY created_at DESC LIMIT 30'
    )
    .all(user.id);
  res.json({ history: rows });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.use((req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TRAVELMATE AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TRAVELMATE AI server:', err);
  process.exit(1);
});
