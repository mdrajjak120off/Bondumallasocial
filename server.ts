import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { JWTPayload } from 'jose';
import { createServer as createViteServer } from 'vite';

interface AuthCaller {
  uid: string;
  email: string;
  emailVerified: boolean;
  provider: 'supabase' | 'firebase';
}

interface AuthedRequest extends Request {
  caller?: AuthCaller;
}

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const SUPABASE_URL = (process.env.SUPABASE_URL || '').trim();
const SUPABASE_PUBLISHABLE_KEY = (process.env.SUPABASE_PUBLISHABLE_KEY || '').trim();
const SUPABASE_SECRET_KEY = (process.env.SUPABASE_SECRET_KEY || '').trim();
const SUPABASE_JWKS_URL = (process.env.SUPABASE_JWKS_URL || '').trim();
const SUPABASE_STORAGE_BUCKET = (
  process.env.SUPABASE_STORAGE_BUCKET || 'bondhumela-media'
).trim();
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'rahimspvlogs@gmail.com')
  .trim()
  .toLowerCase();

function loadFirebaseProjectId(): string {
  try {
    const raw = fs.readFileSync(path.resolve(process.cwd(), 'firebase-applet-config.json'), 'utf8');
    const parsed = JSON.parse(raw) as { projectId?: string };
    return typeof parsed.projectId === 'string' ? parsed.projectId.trim() : '';
  } catch {
    return '';
  }
}

const FIREBASE_PROJECT_ID = loadFirebaseProjectId();

function parseSafeHttpsUrl(raw: string): URL | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:') return null;
    const host = u.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host === '169.254.169.254'
    ) {
      return null;
    }
    return u;
  } catch {
    return null;
  }
}

const safeSupabaseUrl = parseSafeHttpsUrl(SUPABASE_URL);
const safeJwksUrl =
  parseSafeHttpsUrl(SUPABASE_JWKS_URL) ||
  (safeSupabaseUrl ? new URL('/auth/v1/.well-known/jwks.json', safeSupabaseUrl.origin) : null);

let supabaseAdmin: SupabaseClient | null = null;
if (safeSupabaseUrl && SUPABASE_SECRET_KEY) {
  supabaseAdmin = createClient(safeSupabaseUrl.origin, SUPABASE_SECRET_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

const supabaseJwks = safeJwksUrl ? createRemoteJWKSet(safeJwksUrl) : null;
const firebaseJwks = FIREBASE_PROJECT_ID
  ? createRemoteJWKSet(
      new URL(
        'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com',
      ),
    )
  : null;

function extractBearerToken(req: Request): string {
  const header = req.headers.authorization || '';
  if (!header.toLowerCase().startsWith('bearer ')) return '';
  return header.slice(7).trim();
}

function getClaimString(payload: JWTPayload, key: string): string {
  const val = payload[key];
  return typeof val === 'string' ? val : '';
}

async function verifyBearerToken(token: string): Promise<AuthCaller | null> {
  if (!token || token.length < 20) return null;

  if (supabaseJwks && safeSupabaseUrl) {
    try {
      const { payload } = await jwtVerify(token, supabaseJwks, {
        issuer: `${safeSupabaseUrl.origin}/auth/v1`,
      });
      const uid = getClaimString(payload, 'sub');
      const email = getClaimString(payload, 'email').toLowerCase();
      if (uid) {
        return {
          uid,
          email,
          emailVerified: Boolean(payload.email_verified ?? payload.email_confirmed_at ?? email),
          provider: 'supabase',
        };
      }
    } catch {
      // Fall through to Firebase ID token verification
    }
  }

  if (firebaseJwks && FIREBASE_PROJECT_ID) {
    try {
      const { payload } = await jwtVerify(token, firebaseJwks, {
        issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
        audience: FIREBASE_PROJECT_ID,
      });
      const uid = getClaimString(payload, 'user_id') || getClaimString(payload, 'sub');
      const email = getClaimString(payload, 'email').toLowerCase();
      if (uid) {
        return {
          uid,
          email,
          emailVerified: payload.email_verified === true,
          provider: 'firebase',
        };
      }
    } catch {
      return null;
    }
  }

  return null;
}

async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const caller = await verifyBearerToken(token);
  if (!caller) {
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
    return;
  }
  req.caller = caller;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const caller = req.caller;
  if (!caller || !caller.emailVerified || caller.email.toLowerCase() !== ADMIN_EMAIL) {
    res.status(403).json({ error: 'Admin access required.' });
    return;
  }
  next();
}

function requireSupabaseAdmin(res: Response): SupabaseClient | null {
  if (!supabaseAdmin) {
    res.status(503).json({
      error:
        'Supabase server credentials are not configured yet. Add SUPABASE_URL and SUPABASE_SECRET_KEY in Secrets.',
    });
    return null;
  }
  return supabaseAdmin;
}

const ALLOWED_FOLDERS = new Set([
  'avatars',
  'covers',
  'posts',
  'shorts',
  'marketplace',
  'ads',
  'documents',
  'general',
]);

const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'audio/mpeg': 'mp3',
  'audio/webm': 'webm',
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024,
    files: 1,
  },
});

const ALLOWLISTED_TABLES = [
  'users',
  'posts',
  'pages',
  'groups',
  'ads',
  'site_features',
  'ads_control_config',
  'ad_network_events',
] as const;

type AllowedTable = (typeof ALLOWLISTED_TABLES)[number];

function isAllowedTable(value: string): value is AllowedTable {
  return (ALLOWLISTED_TABLES as readonly string[]).includes(value);
}

function safeStr(val: unknown, maxLen = 2000): string {
  return typeof val === 'string' ? val.slice(0, maxLen) : '';
}

function safeNum(val: unknown, fallback = 0): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function safeIso(val: unknown): string {
  if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
    return new Date(val).toISOString();
  }
  if (typeof val === 'string' && val.length > 0) {
    const parsed = Date.parse(val);
    if (Number.isFinite(parsed)) return new Date(parsed).toISOString();
  }
  return new Date().toISOString();
}

function safeStrArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val.filter((x): x is string => typeof x === 'string').slice(0, 200);
}

async function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '5mb' }));

  // Non-sensitive status endpoint (never exposes secrets or keys)
  app.get('/api/supabase/status', (_req, res) => {
    res.json({
      configured: Boolean(supabaseAdmin),
      hasUrl: Boolean(safeSupabaseUrl),
      hasPublishableKey: Boolean(SUPABASE_PUBLISHABLE_KEY),
      hasSecretKey: Boolean(SUPABASE_SECRET_KEY),
      hasJwksUrl: Boolean(safeJwksUrl),
      urlHost: safeSupabaseUrl ? safeSupabaseUrl.hostname : null,
      storageBucket: SUPABASE_STORAGE_BUCKET,
      activePrimaryBackend: 'firebase',
      syncEnabled: Boolean(supabaseAdmin),
    });
  });

  // Authenticated media upload to Supabase Storage
  app.post(
    '/api/supabase/storage/upload',
    requireAuth,
    upload.single('file'),
    async (req: AuthedRequest, res: Response) => {
      const client = requireSupabaseAdmin(res);
      if (!client) return;

      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'No file provided.' });
        return;
      }

      const ext = ALLOWED_MIME_EXT[file.mimetype];
      if (!ext) {
        res.status(400).json({ error: `Unsupported file type: ${file.mimetype || 'unknown'}` });
        return;
      }

      const rawFolder = typeof req.body?.folder === 'string' ? req.body.folder.trim() : 'general';
      const folder = ALLOWED_FOLDERS.has(rawFolder) ? rawFolder : 'general';
      const safeOwner = (req.caller?.uid || 'anon').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
      const objectPath = `${folder}/${safeOwner}/${crypto.randomUUID()}.${ext}`;

      const { error } = await client.storage
        .from(SUPABASE_STORAGE_BUCKET)
        .upload(objectPath, file.buffer, {
          contentType: file.mimetype,
          cacheControl: '3600',
          upsert: false,
        });

      if (error) {
        res.status(502).json({ error: error.message || 'Storage upload failed.' });
        return;
      }

      const { data: publicData } = client.storage
        .from(SUPABASE_STORAGE_BUCKET)
        .getPublicUrl(objectPath);

      res.json({
        url: publicData.publicUrl,
        path: objectPath,
        bucket: SUPABASE_STORAGE_BUCKET,
        contentType: file.mimetype,
        size: file.size,
      });
    },
  );

  // Admin: summary row counts for allowlisted Supabase tables
  app.get(
    '/api/supabase/tables/summary',
    requireAuth,
    requireAdmin,
    async (_req: AuthedRequest, res: Response) => {
      const client = requireSupabaseAdmin(res);
      if (!client) return;

      const counts: Record<string, number | null> = {};
      const errors: Record<string, string> = {};

      await Promise.all(
        ALLOWLISTED_TABLES.map(async (table) => {
          const { count, error } = await client
            .from(table)
            .select('*', { count: 'exact', head: true });
          if (error) {
            counts[table] = null;
            errors[table] = error.message;
          } else {
            counts[table] = typeof count === 'number' ? count : 0;
          }
        }),
      );

      res.json({ counts, errors });
    },
  );

  // Admin: preview rows from an allowlisted Supabase table
  app.get(
    '/api/supabase/table/:table',
    requireAuth,
    requireAdmin,
    async (req: AuthedRequest, res: Response) => {
      const client = requireSupabaseAdmin(res);
      if (!client) return;

      const rawTable = String(req.params.table || '').trim();
      if (!isAllowedTable(rawTable)) {
        res.status(400).json({ error: 'Table is not allowed.' });
        return;
      }

      const limitVal = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
      const { data, error } = await client.from(rawTable).select('*').limit(limitVal);
      if (error) {
        res.status(502).json({ error: error.message });
        return;
      }
      res.json({ table: rawTable, rows: data || [] });
    },
  );

  // Admin: sync Ads Control config & recent events
  app.post(
    '/api/supabase/sync/ads-control',
    requireAuth,
    requireAdmin,
    async (req: AuthedRequest, res: Response) => {
      const client = requireSupabaseAdmin(res);
      if (!client) return;

      const config = req.body?.adsControlConfig as Record<string, unknown> | undefined;
      const events = Array.isArray(req.body?.adNetworkEvents)
        ? (req.body.adNetworkEvents as Record<string, unknown>[]).slice(0, 200)
        : [];

      const synced: Record<string, number> = { ads_control_config: 0, ad_network_events: 0 };

      if (config && typeof config === 'object') {
        const { error } = await client.from('ads_control_config').upsert(
          {
            id: 'default',
            networks: config.networks || {},
            placements: config.placements || {},
            monetized_post_rules: config.monetizedPostRules || {},
            rates_and_rewards: config.ratesAndRewards || {},
            updated_at: safeIso(config.updatedAtMs),
          },
          { onConflict: 'id' },
        );
        if (error) {
          res.status(502).json({ error: `ads_control_config sync failed: ${error.message}` });
          return;
        }
        synced.ads_control_config = 1;
      }

      if (events.length > 0) {
        const rows = events
          .filter((e) => typeof e?.id === 'string' && e.id.length > 0)
          .map((e) => ({
            id: safeStr(e.id, 128),
            user_id: safeStr(e.userId, 128),
            event_type: safeStr(e.eventType, 32) || 'impression',
            ad_format: safeStr(e.adFormat, 16) || 'banner',
            placement: safeStr(e.placement, 32) || 'feedBanner',
            network_key: safeStr(e.networkKey, 16) || 'networkA',
            network_name: safeStr(e.networkName, 60),
            target_type: safeStr(e.targetType, 16) || 'platform',
            target_id: safeStr(e.targetId, 128),
            content_id: safeStr(e.contentId, 128),
            credit_amount: Math.min(10, Math.max(0, safeNum(e.creditAmount, 0))),
            created_at: safeIso(e.createdAtMs),
          }));

        if (rows.length > 0) {
          const { error } = await client
            .from('ad_network_events')
            .upsert(rows, { onConflict: 'id' });
          if (error) {
            res.status(502).json({ error: `ad_network_events sync failed: ${error.message}` });
            return;
          }
          synced.ad_network_events = rows.length;
        }
      }

      res.json({ ok: true, synced });
    },
  );

  // Admin: sync core Bondhumela snapshot into Supabase PostgreSQL
  app.post(
    '/api/supabase/sync/snapshot',
    requireAuth,
    requireAdmin,
    async (req: AuthedRequest, res: Response) => {
      const client = requireSupabaseAdmin(res);
      if (!client) return;

      const body = (req.body || {}) as Record<string, unknown>;
      const users = Array.isArray(body.users)
        ? (body.users as Record<string, unknown>[]).slice(0, 500)
        : [];
      const posts = Array.isArray(body.posts)
        ? (body.posts as Record<string, unknown>[]).slice(0, 500)
        : [];
      const pages = Array.isArray(body.pages)
        ? (body.pages as Record<string, unknown>[]).slice(0, 300)
        : [];
      const groups = Array.isArray(body.groups)
        ? (body.groups as Record<string, unknown>[]).slice(0, 300)
        : [];
      const ads = Array.isArray(body.ads)
        ? (body.ads as Record<string, unknown>[]).slice(0, 300)
        : [];
      const siteFeatures = Array.isArray(body.siteFeatures)
        ? (body.siteFeatures as Record<string, unknown>[]).slice(0, 300)
        : [];
      const adNetworkEvents = Array.isArray(body.adNetworkEvents)
        ? (body.adNetworkEvents as Record<string, unknown>[]).slice(0, 300)
        : [];
      const adsControlConfig =
        body.adsControlConfig && typeof body.adsControlConfig === 'object'
          ? (body.adsControlConfig as Record<string, unknown>)
          : null;

      const synced: Record<string, number> = {};
      const tableErrors: Record<string, string> = {};

      if (users.length > 0) {
        const rows = users
          .filter((u) => typeof u?.uid === 'string' && u.uid.length > 0)
          .map((u) => ({
            id: safeStr(u.uid, 128),
            display_name: safeStr(u.displayName, 100),
            bio: safeStr(u.bio, 500),
            city: safeStr(u.city, 100),
            photo_url: safeStr(u.photoUrl, 1000),
            cover_url: safeStr(u.coverUrl, 1000),
            role: ['user', 'moderator', 'admin', 'super_admin'].includes(String(u.role))
              ? String(u.role)
              : 'user',
            is_blocked: Boolean(u.isBlocked),
            is_verified: Boolean(u.isVerified),
            badge_type: safeStr(u.badgeType, 32) || 'none',
            monetization_status: safeStr(u.monetizationStatus, 32) || 'none',
            wallet_balance: safeNum(u.walletBalance, 0),
            ad_wallet_balance: safeNum(u.adWalletBalance, 0),
            followers_count: Math.max(0, Math.round(safeNum(u.followersCount, 0))),
            following_count: Math.max(0, Math.round(safeNum(u.followingCount, 0))),
            created_at: safeIso(u.createdAtMs),
            updated_at: new Date().toISOString(),
          }));
        const { error } = await client.from('users').upsert(rows, { onConflict: 'id' });
        if (error) tableErrors.users = error.message;
        else synced.users = rows.length;
      }

      if (pages.length > 0) {
        const rows = pages
          .filter((p) => typeof p?.id === 'string' && p.id.length > 0)
          .map((p) => ({
            id: safeStr(p.id, 128),
            owner_id: safeStr(p.ownerId, 128),
            name: safeStr(p.name, 120),
            category: safeStr(p.category, 80),
            description: safeStr(p.description, 1000),
            photo_url: safeStr(p.photoUrl, 1000),
            cover_url: safeStr(p.coverUrl, 1000),
            monetization_status: safeStr(p.monetizationStatus, 32) || 'none',
            wallet_balance: safeNum(p.walletBalance, 0),
            admins: safeStrArray(p.admins),
            editors: safeStrArray(p.editors),
            moderators: safeStrArray(p.moderators),
            member_count: Math.max(0, Math.round(safeNum(p.memberCount, 0))),
            created_at: safeIso(p.createdAtMs),
            updated_at: new Date().toISOString(),
          }));
        const { error } = await client.from('pages').upsert(rows, { onConflict: 'id' });
        if (error) tableErrors.pages = error.message;
        else synced.pages = rows.length;
      }

      if (groups.length > 0) {
        const rows = groups
          .filter((g) => typeof g?.id === 'string' && g.id.length > 0)
          .map((g) => ({
            id: safeStr(g.id, 128),
            owner_id: safeStr(g.ownerId, 128),
            name: safeStr(g.name, 120),
            category: safeStr(g.category, 80),
            description: safeStr(g.description, 1000),
            photo_url: safeStr(g.photoUrl, 1000),
            cover_url: safeStr(g.coverUrl, 1000),
            privacy: safeStr(g.privacy, 32) || 'public',
            admins: safeStrArray(g.admins),
            moderators: safeStrArray(g.moderators),
            member_count: Math.max(0, Math.round(safeNum(g.memberCount, 0))),
            created_at: safeIso(g.createdAtMs),
            updated_at: new Date().toISOString(),
          }));
        const { error } = await client.from('groups').upsert(rows, { onConflict: 'id' });
        if (error) tableErrors.groups = error.message;
        else synced.groups = rows.length;
      }

      if (posts.length > 0) {
        const rows = posts
          .filter((p) => typeof p?.id === 'string' && p.id.length > 0)
          .map((p) => ({
            id: safeStr(p.id, 128),
            author_id: safeStr(p.authorId, 128),
            author_name: safeStr(p.authorName, 100),
            author_photo: safeStr(p.authorPhoto, 1000),
            text: safeStr(p.text, 5000),
            photo_url: safeStr(p.photoUrl, 1000),
            link_url: safeStr(p.linkUrl, 1000),
            link_type: safeStr(p.linkType, 32),
            visibility: p.visibility === 'draft' ? 'draft' : 'public',
            community_id: typeof p.communityId === 'string' ? p.communityId.slice(0, 128) : null,
            community_type: safeStr(p.communityType, 16),
            like_count: Math.max(0, Math.round(safeNum(p.likeCount, 0))),
            comment_count: Math.max(0, Math.round(safeNum(p.commentCount, 0))),
            share_count: Math.max(0, Math.round(safeNum(p.shareCount, 0))),
            view_count: Math.max(0, Math.round(safeNum(p.viewCount, 0))),
            created_at: safeIso(p.createdAtMs),
            updated_at: new Date().toISOString(),
          }));
        const { error } = await client.from('posts').upsert(rows, { onConflict: 'id' });
        if (error) tableErrors.posts = error.message;
        else synced.posts = rows.length;
      }

      if (ads.length > 0) {
        const rows = ads
          .filter((a) => typeof a?.id === 'string' && a.id.length > 0)
          .map((a) => ({
            id: safeStr(a.id, 128),
            advertiser_id: safeStr(a.ownerId || a.advertiserId, 128),
            title: safeStr(a.title, 160),
            description: safeStr(a.description, 1000),
            cta_label: safeStr(a.ctaLabel, 60),
            target_url: safeStr(a.targetUrl, 1000),
            image_url: safeStr(a.imageUrl, 1000),
            status: safeStr(a.status, 32) || 'pending',
            source: safeStr(a.source, 40) || 'manual',
            auto_published: Boolean(a.autoPublished),
            budget: Math.max(0, safeNum(a.budget, 0)),
            budget_used: Math.max(0, safeNum(a.budgetUsed, 0)),
            impressions: Math.max(0, Math.round(safeNum(a.impressions, 0))),
            clicks: Math.max(0, Math.round(safeNum(a.clicks, 0))),
            created_at: safeIso(a.createdAtMs),
            updated_at: new Date().toISOString(),
          }));
        const { error } = await client.from('ads').upsert(rows, { onConflict: 'id' });
        if (error) tableErrors.ads = error.message;
        else synced.ads = rows.length;
      }

      if (siteFeatures.length > 0) {
        const rows = siteFeatures
          .filter((f) => typeof f?.id === 'string' && f.id.length > 0)
          .map((f) => ({
            id: safeStr(f.id, 128),
            name: safeStr(f.name, 120),
            description: safeStr(f.description, 500),
            icon: safeStr(f.icon, 60),
            category: safeStr(f.category, 60),
            status: safeStr(f.status, 32) || 'enabled',
            visibility: safeStr(f.visibility, 32) || 'all',
            sort_order: Math.round(safeNum(f.order, 0)),
            parent_feature:
              typeof f.parentFeature === 'string' ? f.parentFeature.slice(0, 128) : null,
            updated_at: new Date().toISOString(),
          }));
        const { error } = await client.from('site_features').upsert(rows, { onConflict: 'id' });
        if (error) tableErrors.site_features = error.message;
        else synced.site_features = rows.length;
      }

      if (adsControlConfig) {
        const { error } = await client.from('ads_control_config').upsert(
          {
            id: 'default',
            networks: adsControlConfig.networks || {},
            placements: adsControlConfig.placements || {},
            monetized_post_rules: adsControlConfig.monetizedPostRules || {},
            rates_and_rewards: adsControlConfig.ratesAndRewards || {},
            updated_at: safeIso(adsControlConfig.updatedAtMs),
          },
          { onConflict: 'id' },
        );
        if (error) tableErrors.ads_control_config = error.message;
        else synced.ads_control_config = 1;
      }

      if (adNetworkEvents.length > 0) {
        const rows = adNetworkEvents
          .filter((e) => typeof e?.id === 'string' && e.id.length > 0)
          .map((e) => ({
            id: safeStr(e.id, 128),
            user_id: safeStr(e.userId, 128),
            event_type: safeStr(e.eventType, 32) || 'impression',
            ad_format: safeStr(e.adFormat, 16) || 'banner',
            placement: safeStr(e.placement, 32) || 'feedBanner',
            network_key: safeStr(e.networkKey, 16) || 'networkA',
            network_name: safeStr(e.networkName, 60),
            target_type: safeStr(e.targetType, 16) || 'platform',
            target_id: safeStr(e.targetId, 128),
            content_id: safeStr(e.contentId, 128),
            credit_amount: Math.min(10, Math.max(0, safeNum(e.creditAmount, 0))),
            created_at: safeIso(e.createdAtMs),
          }));
        const { error } = await client
          .from('ad_network_events')
          .upsert(rows, { onConflict: 'id' });
        if (error) tableErrors.ad_network_events = error.message;
        else synced.ad_network_events = rows.length;
      }

      res.json({
        ok: Object.keys(tableErrors).length === 0,
        synced,
        errors: tableErrors,
      });
    },
  );

  // Unknown API routes return clean JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // Upload error handler (multer limits, etc.)
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if (err?.message?.includes('File too large')) {
      res.status(413).json({ error: 'File exceeds the 25 MB upload limit.' });
      return;
    }
    res.status(500).json({ error: 'Server error handling request.' });
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bondhumela server listening on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
