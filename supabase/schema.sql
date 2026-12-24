-- ============================================================================
-- Bondhumela (বন্ধুমেলা) — Supabase PostgreSQL Schema & Row-Level Security
-- Run this script once in Supabase Dashboard -> SQL Editor.
-- All tables preserve clean foreign keys/IDs compatible with Firebase migration.
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Core Users
create table if not exists public.users (
  id text primary key,
  email text,
  display_name text not null default '',
  bio text not null default '',
  city text not null default '',
  photo_url text not null default '',
  cover_url text not null default '',
  role text not null default 'user' check (role in ('user', 'moderator', 'admin', 'super_admin')),
  is_blocked boolean not null default false,
  is_verified boolean not null default false,
  badge_type text not null default 'none',
  monetization_status text not null default 'none',
  wallet_balance numeric(14, 4) not null default 0,
  ad_wallet_balance numeric(14, 4) not null default 0,
  followers_count integer not null default 0,
  following_count integer not null default 0,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Pages & Groups
create table if not exists public.pages (
  id text primary key,
  owner_id text not null,
  name text not null,
  category text not null default '',
  description text not null default '',
  photo_url text not null default '',
  cover_url text not null default '',
  monetization_status text not null default 'none',
  wallet_balance numeric(14, 4) not null default 0,
  admins text[] not null default '{}',
  editors text[] not null default '{}',
  moderators text[] not null default '{}',
  member_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.groups (
  id text primary key,
  owner_id text not null,
  name text not null,
  category text not null default '',
  description text not null default '',
  photo_url text not null default '',
  cover_url text not null default '',
  privacy text not null default 'public',
  admins text[] not null default '{}',
  moderators text[] not null default '{}',
  member_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Posts & Comments
create table if not exists public.posts (
  id text primary key,
  author_id text not null,
  author_name text not null default '',
  author_photo text not null default '',
  text text not null default '',
  photo_url text not null default '',
  link_url text not null default '',
  link_type text not null default '',
  visibility text not null default 'public' check (visibility in ('public', 'draft')),
  community_id text,
  community_type text default '',
  like_count integer not null default 0,
  comment_count integer not null default 0,
  share_count integer not null default 0,
  view_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_posts_author on public.posts(author_id);
create index if not exists idx_posts_created on public.posts(created_at desc);

create table if not exists public.comments (
  id text primary key,
  post_id text not null references public.posts(id) on delete cascade,
  author_id text not null,
  author_name text not null default '',
  author_photo text not null default '',
  parent_comment_id text,
  text text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_comments_post on public.comments(post_id, created_at asc);

-- 4. Shorts / Reels
create table if not exists public.shorts (
  id text primary key,
  author_id text not null,
  author_name text not null default '',
  caption text not null default '',
  video_url text not null default '',
  thumbnail_url text not null default '',
  like_count integer not null default 0,
  comment_count integer not null default 0,
  view_count integer not null default 0,
  created_at timestamptz not null default now()
);

-- 5. Marketplace
create table if not exists public.marketplace_items (
  id text primary key,
  seller_id text not null,
  title text not null,
  description text not null default '',
  price numeric(14, 2) not null default 0,
  currency text not null default 'BDT',
  category text not null default '',
  location text not null default '',
  image_url text not null default '',
  status text not null default 'pending',
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. Ads Campaigns, Multi-Network Ads Control & Events
create table if not exists public.ads (
  id text primary key,
  advertiser_id text not null,
  title text not null,
  description text not null default '',
  cta_label text not null default '',
  target_url text not null default '',
  image_url text not null default '',
  status text not null default 'pending',
  source text not null default 'manual',
  auto_published boolean not null default false,
  budget numeric(14, 2) not null default 0,
  budget_used numeric(14, 4) not null default 0,
  impressions integer not null default 0,
  clicks integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ads_control_config (
  id text primary key default 'default',
  networks jsonb not null default '{}'::jsonb,
  placements jsonb not null default '{}'::jsonb,
  monetized_post_rules jsonb not null default '{}'::jsonb,
  rates_and_rewards jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.ad_network_events (
  id text primary key,
  user_id text not null,
  event_type text not null check (event_type in ('impression', 'click', 'reward_completed', 'fallback_error')),
  ad_format text not null check (ad_format in ('banner', 'video', 'rewarded')),
  placement text not null check (placement in ('feedBanner', 'sidebarBanner', 'postVideo', 'shortsVideo', 'rewardedModal')),
  network_key text not null check (network_key in ('networkA', 'networkB', 'networkC')),
  network_name text not null default '',
  target_type text not null check (target_type in ('profile', 'page', 'viewer', 'platform')),
  target_id text not null default '',
  content_id text not null default '',
  credit_amount numeric(10, 4) not null default 0 check (credit_amount >= 0 and credit_amount <= 10),
  created_at timestamptz not null default now()
);
create index if not exists idx_ad_network_events_created on public.ad_network_events(created_at desc);

-- 7. Dynamic Feature Flags
create table if not exists public.site_features (
  id text primary key,
  name text not null,
  description text not null default '',
  icon text not null default '',
  category text not null default '',
  status text not null default 'enabled',
  visibility text not null default 'all',
  sort_order integer not null default 0,
  parent_feature text,
  updated_at timestamptz not null default now()
);

-- 8. Social Interactions, Moderation & Admin Logs
create table if not exists public.friendships (
  id text primary key,
  requester_id text not null,
  recipient_id text not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id text primary key,
  recipient_id text not null,
  actor_id text not null,
  type text not null,
  message text not null default '',
  target_id text not null default '',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id text primary key,
  conversation_id text not null,
  sender_id text not null,
  text text not null default '',
  media_url text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_messages_convo on public.messages(conversation_id, created_at asc);

create table if not exists public.reports (
  id text primary key,
  reporter_id text not null,
  target_type text not null,
  target_id text not null,
  reason text not null default '',
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists public.support_tickets (
  id text primary key,
  user_id text not null,
  category text not null default 'general',
  subject text not null default '',
  message text not null default '',
  status text not null default 'open',
  admin_reply text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.events (
  id text primary key,
  creator_id text not null,
  title text not null,
  description text not null default '',
  location text not null default '',
  start_date_iso text not null default '',
  visibility text not null default 'public',
  category text not null default 'community',
  created_at timestamptz not null default now()
);

create table if not exists public.fundraisers (
  id text primary key,
  creator_id text not null,
  title text not null,
  description text not null default '',
  category text not null default '',
  target_amount numeric(14, 2) not null default 0,
  raised_amount numeric(14, 2) not null default 0,
  status text not null default 'active',
  created_at timestamptz not null default now()
);

create table if not exists public.admin_audit_logs (
  id text primary key,
  admin_id text not null,
  admin_name text not null default '',
  action text not null,
  target_type text not null default '',
  target_id text not null default '',
  target_name text not null default '',
  details text not null default '',
  source text,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Enable Row-Level Security (RLS) on every table
-- Service role (server.ts SUPABASE_SECRET_KEY) bypasses RLS for admin syncs.
-- Public/browser access is tightly scoped below.
-- ============================================================================
alter table public.users enable row level security;
alter table public.pages enable row level security;
alter table public.groups enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.shorts enable row level security;
alter table public.marketplace_items enable row level security;
alter table public.ads enable row level security;
alter table public.ads_control_config enable row level security;
alter table public.ad_network_events enable row level security;
alter table public.site_features enable row level security;
alter table public.friendships enable row level security;
alter table public.notifications enable row level security;
alter table public.messages enable row level security;
alter table public.reports enable row level security;
alter table public.support_tickets enable row level security;
alter table public.events enable row level security;
alter table public.fundraisers enable row level security;
alter table public.admin_audit_logs enable row level security;

-- Public read policies for non-sensitive social content & site configuration
drop policy if exists "public_read_posts" on public.posts;
create policy "public_read_posts" on public.posts for select using (visibility = 'public');

drop policy if exists "public_read_pages" on public.pages;
create policy "public_read_pages" on public.pages for select using (true);

drop policy if exists "public_read_groups" on public.groups;
create policy "public_read_groups" on public.groups for select using (privacy = 'public');

drop policy if exists "public_read_shorts" on public.shorts;
create policy "public_read_shorts" on public.shorts for select using (true);

drop policy if exists "public_read_features" on public.site_features;
create policy "public_read_features" on public.site_features for select using (true);

drop policy if exists "public_read_ads_control" on public.ads_control_config;
create policy "public_read_ads_control" on public.ads_control_config for select using (true);

drop policy if exists "public_read_active_ads" on public.ads;
create policy "public_read_active_ads" on public.ads for select using (status in ('approved', 'active'));

-- Authenticated owner policies when using Supabase Auth directly
drop policy if exists "own_profile_select" on public.users;
create policy "own_profile_select" on public.users for select using (auth.uid()::text = id);

drop policy if exists "own_profile_update" on public.users;
create policy "own_profile_update" on public.users for update using (auth.uid()::text = id);

drop policy if exists "own_posts_insert" on public.posts;
create policy "own_posts_insert" on public.posts for insert with check (auth.uid()::text = author_id);

drop policy if exists "own_posts_update" on public.posts;
create policy "own_posts_update" on public.posts for update using (auth.uid()::text = author_id);

drop policy if exists "own_posts_delete" on public.posts;
create policy "own_posts_delete" on public.posts for delete using (auth.uid()::text = author_id);

drop policy if exists "own_notifications_select" on public.notifications;
create policy "own_notifications_select" on public.notifications for select using (auth.uid()::text = recipient_id);

drop policy if exists "own_ad_events_insert" on public.ad_network_events;
create policy "own_ad_events_insert" on public.ad_network_events for insert with check (auth.uid()::text = user_id);

drop policy if exists "own_ad_events_select" on public.ad_network_events;
create policy "own_ad_events_select" on public.ad_network_events for select using (auth.uid()::text = user_id);

-- ============================================================================
-- Storage Bucket (bondhumela-media)
-- Creates a public-read media bucket; uploads go through server.ts or auth users.
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'bondhumela-media',
  'bondhumela-media',
  true,
  26214400,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'audio/mpeg', 'audio/webm']
)
on conflict (id) do nothing;

drop policy if exists "bondhumela_media_public_read" on storage.objects;
create policy "bondhumela_media_public_read" on storage.objects
  for select using (bucket_id = 'bondhumela-media');
