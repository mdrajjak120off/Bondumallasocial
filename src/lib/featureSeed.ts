import { doc, Firestore, serverTimestamp, writeBatch } from 'firebase/firestore';
import {
  FeatureCategoryId,
  MessengerControlsConfig,
  RolePermissionsConfig,
  SecurityCenterConfig,
  SiteBannerConfig,
  SiteFeature,
  SiteGeneralConfig,
  StorageMediaConfig,
} from '../types/social';

export interface FeatureCategoryMeta {
  id: FeatureCategoryId;
  label: string;
  labelBn: string;
  description: string;
  icon: string;
}

export const FEATURE_CATEGORIES: FeatureCategoryMeta[] = [
  { id: 'main_navigation', label: 'Main Navigation', labelBn: 'প্রধান নেভিগেশন', description: 'Top & sidebar navigation tabs and menu shortcuts', icon: 'Compass' },
  { id: 'post_create', label: 'Post Create', labelBn: 'পোস্ট তৈরি', description: 'Composer tools, formats, privacy, and publishing options', icon: 'PenSquare' },
  { id: 'stories', label: 'Stories', labelBn: 'স্টোরিজ', description: '24-hour stories creation, effects, privacy, and replies', icon: 'Sparkles' },
  { id: 'reels', label: 'Reels / Shorts', labelBn: 'রিলস / শর্টস', description: 'Short-form vertical videos, editing, and monetization', icon: 'Clapperboard' },
  { id: 'messenger', label: 'Messenger', labelBn: 'মেসেঞ্জার', description: 'Private messaging, calls, group chats, and safety controls', icon: 'MessageCircle' },
  { id: 'profile', label: 'Profile', labelBn: 'প্রোফাইল', description: 'User profile layout, professional mode, and lock options', icon: 'User' },
  { id: 'friends_follow', label: 'Friends & Follow', labelBn: 'বন্ধু ও ফলো', description: 'Connections, follow system, lists, and discovery', icon: 'Users' },
  { id: 'groups', label: 'Groups', labelBn: 'গ্রুপ', description: 'Community groups, moderation, events, and roles', icon: 'UsersRound' },
  { id: 'pages', label: 'Pages', labelBn: 'পেজ', description: 'Brand & creator pages, CTA, shop, roles, and inbox', icon: 'Flag' },
  { id: 'marketplace', label: 'Marketplace', labelBn: 'মার্কেটপ্লেস', description: 'Buy & sell listings, categories, ratings, and boosts', icon: 'ShoppingBag' },
  { id: 'events', label: 'Events', labelBn: 'ইভেন্ট', description: 'Public, private, and online events with RSVP', icon: 'Calendar' },
  { id: 'video_live', label: 'Video & Live', labelBn: 'ভিডিও ও লাইভ', description: 'Watch hub, live streams, watch parties, and playlists', icon: 'Tv' },
  { id: 'fundraisers', label: 'Fundraisers & Social Good', labelBn: 'ফান্ডরেইজার ও সমাজসেবা', description: 'Charity drives, blood donation, and crisis response', icon: 'HeartHandshake' },
  { id: 'gaming', label: 'Gaming', labelBn: 'গেমিং', description: 'Gaming hub, instant games, live streams, and tournaments', icon: 'Gamepad2' },
  { id: 'saved_others', label: 'Saved & Others', labelBn: 'সেভড ও অন্যান্য', description: 'Saved items, memories, feeds, ads manager, and extras', icon: 'Bookmark' },
  { id: 'settings_privacy', label: 'Settings & Privacy', labelBn: 'সেটিংস ও প্রাইভেসি', description: 'Account controls, security, notifications, and data export', icon: 'Settings' },
  { id: 'security_safety', label: 'Security & Safety', labelBn: 'নিরাপত্তা ও সুরক্ষা', description: 'Safety checkups, reporting, blocking, and recovery', icon: 'ShieldCheck' },
  { id: 'monetization', label: 'Monetization', labelBn: 'মনিটাইজেশন', description: 'Creator earnings, stars, in-stream ads, and payouts', icon: 'DollarSign' },
  { id: 'language_region', label: 'Language & Region', labelBn: 'ভাষা ও অঞ্চল', description: 'Multi-language UI, auto-translate, and regional flags', icon: 'Globe' },
];

type SeedItem = Omit<SiteFeature, 'updatedAtMs'>;

const item = (
  id: string,
  name: string,
  nameBn: string,
  category: FeatureCategoryId,
  order: number,
  description: string,
  icon: string,
  opts?: Partial<Pick<SeedItem, 'status' | 'visibility' | 'parentId' | 'routePath' | 'countryCode'>>,
): SeedItem => ({
  id,
  name,
  nameBn,
  category,
  order,
  description,
  icon,
  status: opts?.status ?? 'enabled',
  visibility: opts?.visibility ?? 'all',
  parentId: opts?.parentId ?? '',
  routePath: opts?.routePath ?? '',
  countryCode: opts?.countryCode ?? '',
});

export const DEFAULT_SITE_FEATURES: SeedItem[] = [
  // 1. Main Navigation
  item('nav_home', 'Home Feed', 'হোম ফিড', 'main_navigation', 1, 'Main feed with posts from friends, pages, and groups', 'Home', { routePath: '/' }),
  item('nav_reels', 'Shorts / Reels', 'শর্টস / রিলস', 'main_navigation', 2, 'Short-form vertical video feed', 'Clapperboard', { routePath: '/shorts' }),
  item('nav_friends', 'Friends', 'বন্ধুরা', 'main_navigation', 3, 'Friend requests, suggestions, and all friends', 'Users', { routePath: '/friends' }),
  item('nav_marketplace', 'Marketplace', 'মার্কেটপ্লেস', 'main_navigation', 4, 'Local buy and sell listings', 'ShoppingBag', { routePath: '/marketplace' }),
  item('nav_watch', 'Watch / Video', 'ভিডিও ও ওয়াচ', 'main_navigation', 5, 'Long-form videos, live, shows, and saved videos', 'Tv', { routePath: '/watch' }),
  item('nav_notifications', 'Notifications', 'নোটিফিকেশন', 'main_navigation', 6, 'All activity alerts and updates', 'Bell', { routePath: '/notifications' }),
  item('nav_menu', 'Menu', 'মেনু', 'main_navigation', 7, 'Full directory of platform features', 'LayoutGrid', { routePath: '/menu' }),

  // 2. Post Create
  item('post_text', 'Text Post', 'টেক্সট পোস্ট', 'post_create', 1, 'Standard status update with text and mentions', 'Type'),
  item('post_media', 'Photo / Video', 'ছবি / ভিডিও', 'post_create', 2, 'Upload photos or videos to feed posts', 'Image'),
  item('post_album', 'Photo Album', 'অ্যালবাম', 'post_create', 3, 'Create multi-photo albums', 'Images', { status: 'coming_soon' }),
  item('post_feeling', 'Feeling / Activity', 'অনুভূতি / কার্যক্রম', 'post_create', 4, 'Share current mood or activity', 'Smile'),
  item('post_checkin', 'Check-in / Location', 'চেক-ইন / লোকেশন', 'post_create', 5, 'Tag a location on posts', 'MapPin'),
  item('post_tag_people', 'Tag People', 'মানুষ ট্যাগ করুন', 'post_create', 6, 'Mention and tag friends inside posts', 'UserPlus'),
  item('post_gif', 'GIF Picker', 'জিআইএফ', 'post_create', 7, 'Attach animated GIFs to posts', 'Film', { status: 'coming_soon' }),
  item('post_sticker', 'Stickers', 'স্টিকার', 'post_create', 8, 'Add expressive stickers to posts', 'Sticker', { status: 'coming_soon' }),
  item('post_bg_color', 'Colored Background', 'ব্যাকগ্রাউন্ড রঙ', 'post_create', 9, 'Bold text posts with colorful backdrops', 'Palette'),
  item('post_poll', 'Poll', 'পোল', 'post_create', 10, 'Create interactive multi-option polls', 'BarChart3'),
  item('post_live', 'Live Video', 'লাইভ ভিডিও', 'post_create', 11, 'Broadcast live video from composer', 'Radio', { status: 'coming_soon' }),
  item('post_life_event', 'Life Event', 'লাইফ ইভেন্ট', 'post_create', 12, 'Highlight major milestones and achievements', 'Award'),
  item('post_sell', 'Sell Something', 'পণ্য বিক্রি', 'post_create', 13, 'List an item directly to Marketplace from composer', 'Tag'),
  item('post_job', 'Job Post', 'চাকরির পোস্ট', 'post_create', 14, 'Publish job opportunities with role details', 'Briefcase'),
  item('post_audience', 'Audience Selector', 'অডিয়েন্স নির্বাচন', 'post_create', 15, 'Public, Friends, Only Me, and Custom visibility', 'Lock'),
  item('post_schedule', 'Schedule Post', 'পোস্ট শিডিউল', 'post_create', 16, 'Schedule Page posts for later publishing', 'Clock', { status: 'coming_soon' }),
  item('post_boost', 'Boost Post', 'পোস্ট বুস্ট', 'post_create', 17, 'Promote posts directly into Ads Manager', 'Megaphone'),
  item('post_music', 'Add Music', 'মিউজিক যোগ করুন', 'post_create', 18, 'Attach background music tag to posts', 'Music', { status: 'coming_soon' }),
  item('post_to_story', 'Share to Story', 'স্টোরিতে শেয়ার', 'post_create', 19, 'Cross-post updates into 24h stories', 'Share2'),
  item('post_share_community', 'Share to Group / Page', 'গ্রুপ/পেজে শেয়ার', 'post_create', 20, 'Publish directly inside Pages or Groups', 'UsersRound'),

  // 3. Stories
  item('story_media', 'Photo / Video Story', 'ছবি / ভিডিও স্টোরি', 'stories', 1, 'Upload 24-hour visual stories', 'Image'),
  item('story_text', 'Text Story', 'টেক্সট স্টোরি', 'stories', 2, 'Create styled gradient text stories', 'Type'),
  item('story_music', 'Music Story', 'মিউজিক স্টোরি', 'stories', 3, 'Attach song tags to stories', 'Music'),
  item('story_boomerang', 'Boomerang', 'বুমেরাং', 'stories', 4, 'Short looping clip stories', 'Repeat', { status: 'coming_soon' }),
  item('story_layout', 'Collage Layout', 'লেআউট কোলাজ', 'stories', 5, 'Multi-frame story grid layouts', 'Layout', { status: 'coming_soon' }),
  item('story_filters', 'Filters & Effects', 'ফিল্টার ও ইফেক্ট', 'stories', 6, 'Apply visual color filters on stories', 'Sliders'),
  item('story_privacy', 'Story Privacy', 'স্টোরি প্রাইভেসি', 'stories', 7, 'Choose Public, Friends, or Only Me per story', 'Lock'),
  item('story_archive', 'Story Archive', 'স্টোরি আর্কাইভ', 'stories', 8, 'Save expired stories privately', 'Archive'),
  item('story_highlights', 'Story Highlights', 'স্টোরি হাইলাইটস', 'stories', 9, 'Pin favorite stories to your profile', 'Star', { status: 'coming_soon' }),
  item('story_reply', 'Story Replies', 'স্টোরি রিপ্লাই', 'stories', 10, 'Reply directly to friend stories', 'Reply'),
  item('story_reaction', 'Story Reactions', 'স্টোরি রিয়্যাকশন', 'stories', 11, 'Send emoji reactions to stories', 'Heart'),
  item('story_mute', 'Mute Story', 'স্টোরি মিউট', 'stories', 12, 'Mute stories from specific accounts', 'VolumeX'),
  item('story_hide', 'Hide Story From', 'স্টোরি লুকান', 'stories', 13, 'Exclude selected users from viewing your story', 'EyeOff'),

  // 4. Reels / Shorts
  item('reel_create', 'Create Reel / Short', 'রিল তৈরি', 'reels', 1, 'Upload or link vertical short videos', 'PlusCircle'),
  item('reel_edit', 'Trim & Edit', 'এডিট ও ট্রিম', 'reels', 2, 'Basic clip editing before posting', 'Scissors', { status: 'coming_soon' }),
  item('reel_audio', 'Audio / Music', 'অডিও / মিউজিক', 'reels', 3, 'Pick soundtrack or original audio', 'Music'),
  item('reel_speed', 'Speed Controls', 'স্পিড কন্ট্রোল', 'reels', 4, 'Record at 0.5x, 1x, 2x playback speed', 'Gauge', { status: 'coming_soon' }),
  item('reel_timer', 'Countdown Timer', 'টাইমার', 'reels', 5, 'Hands-free recording countdown', 'Timer', { status: 'coming_soon' }),
  item('reel_effects', 'AR Effects', 'ইফেক্টস', 'reels', 6, 'Visual filters and overlays for Shorts', 'Sparkles', { status: 'coming_soon' }),
  item('reel_remix', 'Remix / Duet', 'রিমিক্স', 'reels', 7, 'Respond side-by-side to another Short', 'GitBranch', { status: 'coming_soon' }),
  item('reel_voiceover', 'Voiceover', 'ভয়েসওভার', 'reels', 8, 'Record narration over clips', 'Mic', { status: 'coming_soon' }),
  item('reel_captions', 'Auto Captions', 'ক্যাপশন', 'reels', 9, 'Display subtitles on short videos', 'Subtitles'),
  item('reel_insights', 'Reels Insights', 'রিলস ইনসাইটস', 'reels', 10, 'Track views, likes, and shares per Short', 'TrendingUp'),
  item('reel_monetization', 'Reels Monetization', 'রিলস মনিটাইজেশন', 'reels', 11, 'Creator bonus and 50/50 ad share for Shorts', 'DollarSign'),

  // 5. Messenger
  item('msg_text', 'Text Messaging', 'টেক্সট চ্যাট', 'messenger', 1, 'Real-time 1-to-1 private messaging', 'MessageSquare'),
  item('msg_voice_call', 'Voice Call', 'ভয়েস কল', 'messenger', 2, 'In-app audio calling', 'Phone', { status: 'coming_soon' }),
  item('msg_video_call', 'Video Call', 'ভিডিও কল', 'messenger', 3, 'In-app video calling', 'Video', { status: 'coming_soon' }),
  item('msg_group_chat', 'Group Chat', 'গ্রুপ চ্যাট', 'messenger', 4, 'Multi-member chat rooms', 'Users', { status: 'coming_soon' }),
  item('msg_voice_note', 'Voice Message', 'ভয়েস মেসেজ', 'messenger', 5, 'Send recorded voice notes', 'Mic', { status: 'coming_soon' }),
  item('msg_files', 'File & Media Send', 'ফাইল পাঠানো', 'messenger', 6, 'Send images, documents, and attachments', 'Paperclip'),
  item('msg_reactions', 'Message Reactions', 'রিয়্যাকশন', 'messenger', 7, 'React with emojis to individual messages', 'Smile'),
  item('msg_reply', 'Reply to Message', 'রিপ্লাই', 'messenger', 8, 'Threaded reply quoting a specific message', 'Reply'),
  item('msg_forward', 'Forward Message', 'ফরওয়ার্ড', 'messenger', 9, 'Forward messages across chats', 'Forward'),
  item('msg_unsend', 'Unsend Message', 'আনসেন্ড', 'messenger', 10, 'Remove sent messages for both sides', 'Trash2'),
  item('msg_disappearing', 'Disappearing Messages', 'অদৃশ্য মেসেজ', 'messenger', 11, 'Auto-expire messages after 24h/7d', 'Clock', { status: 'coming_soon' }),
  item('msg_vanish', 'Vanish Mode', 'ভ্যানিশ মোড', 'messenger', 12, 'Ephemeral session chat mode', 'EyeOff', { status: 'coming_soon' }),
  item('msg_e2e', 'E2E Encryption Notice', 'এন্ড-টু-এন্ড এনক্রিপশন', 'messenger', 13, 'Privacy badge inside chat headers', 'Lock'),
  item('msg_themes', 'Chat Themes', 'চ্যাট থিম', 'messenger', 14, 'Custom color gradients per conversation', 'Palette'),
  item('msg_nicknames', 'Nicknames', 'নিকনেম', 'messenger', 15, 'Set custom display nicknames in chat', 'Edit3'),
  item('msg_requests', 'Message Requests', 'মেসেজ রিকোয়েস্ট', 'messenger', 16, 'Filter messages from non-friends', 'Inbox'),
  item('msg_archive', 'Archived Chats', 'আর্কাইভ চ্যাট', 'messenger', 17, 'Hide old threads without deleting', 'Archive'),
  item('msg_active_status', 'Active Status', 'অ্যাক্টিভ স্ট্যাটাস', 'messenger', 18, 'Green dot online indicator and last seen', 'CircleDot'),
  item('msg_block', 'Block in Chat', 'ব্লক', 'messenger', 19, 'Block abusive users from messaging', 'Ban'),
  item('msg_restrict', 'Restrict Account', 'রেস্ট্রিক্ট', 'messenger', 20, 'Silently limit contact without blocking', 'ShieldOff'),
  item('msg_polls', 'Chat Polls', 'চ্যাট পোল', 'messenger', 21, 'Quick polls inside conversations', 'BarChart3', { status: 'coming_soon' }),
  item('msg_location', 'Location Share', 'লোকেশন শেয়ার', 'messenger', 22, 'Share live or static pin location', 'MapPin', { status: 'coming_soon' }),

  // 6. Profile
  item('prof_avatar', 'Profile Photo', 'প্রোফাইল ছবি', 'profile', 1, 'Upload and update profile picture', 'Camera'),
  item('prof_cover', 'Cover Photo', 'কভার ফটো', 'profile', 2, 'Custom banner image on profile', 'Image'),
  item('prof_bio', 'Bio & Intro', 'বায়ো ও পরিচিতি', 'profile', 3, 'Short personal bio displayed under name', 'FileText'),
  item('prof_about', 'About Details', 'সম্পর্কে বিস্তারিত', 'profile', 4, 'Work, education, city, and relationship status', 'Info'),
  item('prof_featured', 'Featured Section', 'ফিচার্ড সেকশন', 'profile', 5, 'Showcase pinned photos and links', 'Star'),
  item('prof_pro_mode', 'Professional Mode', 'প্রফেশনাল মোড', 'profile', 6, 'Turn profile into creator mode with insights', 'Briefcase'),
  item('prof_counts', 'Friends & Followers Count', 'বন্ধু ও ফলোয়ার সংখ্যা', 'profile', 7, 'Display live follower/following/friend metrics', 'Users'),
  item('prof_tabs', 'Photos / Videos / Reels Tabs', 'ছবি/ভিডিও/রিলস ট্যাব', 'profile', 8, 'Organized media galleries on profiles', 'LayoutGrid'),
  item('prof_checkins', 'Check-ins', 'চেক-ইনসমূহ', 'profile', 9, 'History of visited locations', 'MapPin'),
  item('prof_reviews', 'Reviews', 'রিভিউ', 'profile', 10, 'User and Page public recommendations', 'Star'),
  item('prof_lock', 'Profile Lock', 'প্রোফাইল লক', 'profile', 11, 'Restrict full profile viewing to friends', 'Lock'),
  item('prof_activity', 'Activity Log', 'অ্যাক্টিভিটি লগ', 'profile', 12, 'Personal timeline of interactions', 'History'),
  item('prof_view_as', 'View As', 'অন্যদের মতো দেখুন', 'profile', 13, 'Preview profile as a public visitor', 'Eye'),

  // 7. Friends & Follow
  item('fr_add', 'Add Friend', 'বন্ধু যোগ করুন', 'friends_follow', 1, 'Send and accept friend requests', 'UserPlus'),
  item('fr_unfriend', 'Unfriend', 'আনফ্রেন্ড', 'friends_follow', 2, 'Remove existing friend connections', 'UserMinus'),
  item('fr_block', 'Block User', 'ব্লক', 'friends_follow', 3, 'Full mutual visibility block', 'Ban'),
  item('fr_follow', 'Follow / Unfollow', 'ফলো / আনফলো', 'friends_follow', 4, 'One-way creator follow system', 'UserCheck'),
  item('fr_see_first', 'See First', 'প্রথমে দেখুন', 'friends_follow', 5, 'Prioritize selected accounts in feed', 'ArrowUpCircle'),
  item('fr_favorites', 'Favorites', 'ফেভারিটস', 'friends_follow', 6, 'Curate a favorites feed list', 'Star'),
  item('fr_snooze', 'Snooze 30 Days', '৩০ দিন স্নুজ', 'friends_follow', 7, 'Temporarily hide posts from someone', 'Moon'),
  item('fr_close', 'Close Friends', 'ক্লোজ ফ্রেন্ডস', 'friends_follow', 8, 'Special inner-circle audience list', 'Heart'),
  item('fr_acquaintances', 'Acquaintances', 'পরিচিতজন', 'friends_follow', 9, 'Lower-priority acquaintance list', 'Users'),
  item('fr_restricted', 'Restricted List', 'রেস্ট্রিক্টেড লিস্ট', 'friends_follow', 10, 'Show only public posts to restricted friends', 'Shield'),
  item('fr_suggestions', 'People You May Know', 'সাজেশন', 'friends_follow', 11, 'Smart friend discovery cards', 'Sparkles'),
  item('fr_custom_lists', 'Custom Lists', 'কাস্টম লিস্ট', 'friends_follow', 12, 'User-created friend grouping lists', 'List'),

  // 8. Groups
  item('grp_create', 'Create Group', 'গ্রুপ তৈরি', 'groups', 1, 'Allow users to launch new groups', 'PlusCircle'),
  item('grp_privacy', 'Public / Private Groups', 'পাবলিক / প্রাইভেট', 'groups', 2, 'Open or invite-only group modes', 'Lock'),
  item('grp_join', 'Join & Invite', 'জয়েন ও ইনভাইট', 'groups', 3, 'Membership join requests and invitations', 'UserPlus'),
  item('grp_roles', 'Admin & Mod Roles', 'অ্যাডমিন ও মড রোল', 'groups', 4, 'Assign group moderators and admins', 'Shield'),
  item('grp_rules', 'Group Rules', 'গ্রুপের নিয়ম', 'groups', 5, 'Publish community guidelines per group', 'BookOpen'),
  item('grp_questions', 'Membership Questions', 'সদস্যপদের প্রশ্ন', 'groups', 6, 'Screen new members before joining', 'HelpCircle'),
  item('grp_approval', 'Post Approval', 'পোস্ট অ্যাপ্রুভাল', 'groups', 7, 'Moderation queue for group posts', 'CheckSquare'),
  item('grp_announcements', 'Announcements', 'ঘোষণা', 'groups', 8, 'Pin important updates inside groups', 'Megaphone'),
  item('grp_events', 'Group Events', 'গ্রুপ ইভেন্ট', 'groups', 9, 'Schedule meetups tied to a group', 'Calendar'),
  item('grp_rooms', 'Group Rooms', 'রুম', 'groups', 10, 'Audio/video hangout rooms for groups', 'Video', { status: 'coming_soon' }),
  item('grp_files', 'Shared Files', 'ফাইলস', 'groups', 11, 'Upload reference docs inside groups', 'FolderOpen', { status: 'coming_soon' }),
  item('grp_insights', 'Group Insights', 'গ্রুপ ইনসাইটস', 'groups', 12, 'Member growth and activity analytics', 'BarChart2'),
  item('grp_anonymous', 'Anonymous Posting', 'নামহীন পোস্ট', 'groups', 13, 'Allow anonymous posts in supported groups', 'EyeOff', { status: 'coming_soon' }),
  item('grp_subscriptions', 'Subscription Groups', 'সাবস্ক্রিপশন গ্রুপ', 'groups', 14, 'Paid member-only group communities', 'Crown', { status: 'coming_soon' }),

  // 9. Pages
  item('pg_create', 'Create Page', 'পেজ তৈরি', 'pages', 1, 'Launch public business or creator Pages', 'PlusCircle'),
  item('pg_cta', 'Action / CTA Button', 'CTA বাটন', 'pages', 2, 'Custom Call-to-Action button on Pages', 'MousePointerClick'),
  item('pg_roles', 'Page Roles', 'পেজ রোল', 'pages', 3, 'Admin, Editor, and Moderator permissions', 'Shield'),
  item('pg_inbox', 'Page Inbox', 'পেজ ইনবক্স', 'pages', 4, 'Unified customer message inbox', 'Inbox'),
  item('pg_insights', 'Page Insights', 'পেজ ইনসাইটস', 'pages', 5, 'Reach, followers, and earnings analytics', 'BarChart2'),
  item('pg_schedule', 'Schedule Posts', 'পোস্ট শিডিউল', 'pages', 6, 'Plan Page updates in advance', 'Clock', { status: 'coming_soon' }),
  item('pg_boost', 'Boost Page Posts', 'বুস্ট পোস্ট', 'pages', 7, 'Promote Page content with paid reach', 'Megaphone'),
  item('pg_ads', 'Page Ads Manager', 'অ্যাডস ম্যানেজার', 'pages', 8, 'Launch targeted campaigns from Page', 'Target'),
  item('pg_shop', 'Page Shop', 'পেজ শপ', 'pages', 9, 'Sell catalog products from a Page', 'Store', { status: 'coming_soon' }),
  item('pg_services', 'Services Tab', 'সার্ভিসেস', 'pages', 10, 'List professional services and prices', 'Wrench', { status: 'coming_soon' }),
  item('pg_jobs', 'Page Jobs', 'পেজ জবস', 'pages', 11, 'Recruit candidates directly on Pages', 'Briefcase'),
  item('pg_reviews', 'Page Reviews', 'পেজ রিভিউ', 'pages', 12, 'Customer ratings and recommendations', 'Star'),
  item('pg_verify', 'Verification Badge', 'ভেরিফিকেশন ব্যাজ', 'pages', 13, 'Apply for Creator/Blue/Gaming badges', 'BadgeCheck'),
  item('pg_autoreply', 'Auto-Reply', 'অটো রিপ্লাই', 'pages', 14, 'Automated instant welcome messages', 'Bot', { status: 'coming_soon' }),
  item('pg_saved_replies', 'Saved Replies', 'সেভড রিপ্লাই', 'pages', 15, 'Reusable quick response templates', 'MessageSquarePlus', { status: 'coming_soon' }),

  // 10. Marketplace
  item('mkt_sell', 'Sell Items', 'পণ্য বিক্রি', 'marketplace', 1, 'Create new buy/sell product listings', 'PlusCircle'),
  item('mkt_buy', 'Buy / Browse', 'পণ্য কেনাকাটা', 'marketplace', 2, 'Discover and filter Marketplace products', 'ShoppingCart'),
  item('mkt_categories', 'Categories', 'ক্যাটাগরি', 'marketplace', 3, 'Category browsing chips and filters', 'Grid'),
  item('mkt_vehicles', 'Vehicles Category', 'গাড়ি ও বাইক', 'marketplace', 4, 'Dedicated automotive listings', 'Car'),
  item('mkt_property', 'Property Category', 'প্রপার্টি', 'marketplace', 5, 'Rent and sale real estate listings', 'Building2'),
  item('mkt_jobs', 'Jobs Category', 'চাকরি', 'marketplace', 6, 'Local job openings in Marketplace', 'Briefcase'),
  item('mkt_save', 'Save Items', 'পণ্য সেভ', 'marketplace', 7, 'Bookmark favorite listings', 'Bookmark'),
  item('mkt_rating', 'Seller Rating', 'সেলার রেটিং', 'marketplace', 8, 'Trust badges and seller reviews', 'Star'),
  item('mkt_msg', 'Message Seller', 'সেলারকে মেসেজ', 'marketplace', 9, 'Start a chat directly from a product page', 'MessageCircle'),
  item('mkt_boost', 'Boost Listing', 'লিস্টিং বুস্ট', 'marketplace', 10, 'Feature Marketplace items for higher visibility', 'Zap'),

  // 11. Events
  item('ev_create', 'Create Event', 'ইভেন্ট তৈরি', 'events', 1, 'Host public, private, or online events', 'CalendarPlus', { routePath: '/events' }),
  item('ev_invite', 'Invite Friends', 'বন্ধু ইনভাইট', 'events', 2, 'Send event invitations to connections', 'UserPlus'),
  item('ev_rsvp', 'RSVP (Going / Interested)', 'আরএসভিপি', 'events', 3, 'Track attendee headcount live', 'CheckCircle2'),
  item('ev_reminders', 'Event Reminders', 'রিমাইন্ডার', 'events', 4, 'Notify attendees before start time', 'BellRing'),
  item('ev_cohosts', 'Co-Hosts', 'কো-হোস্ট', 'events', 5, 'Add multiple organizers to an event', 'Users'),
  item('ev_tickets', 'Ticketing Link', 'টিকেট', 'events', 6, 'External registration and ticket link', 'Ticket'),
  item('ev_nearby', 'Nearby Events', 'কাছাকাছি ইভেন্ট', 'events', 7, 'Discover events by city/region', 'MapPin'),
  item('ev_birthdays', 'Birthdays', 'জন্মদিন', 'events', 8, 'Celebrate upcoming friend birthdays', 'Cake'),

  // 12. Video & Live
  item('vid_live', 'Live Video', 'লাইভ ভিডিও', 'video_live', 1, 'Stream live video broadcasts', 'Radio', { status: 'coming_soon' }),
  item('vid_schedule_live', 'Schedule Live', 'লাইভ শিডিউল', 'video_live', 2, 'Announce upcoming live streams', 'CalendarClock', { status: 'coming_soon' }),
  item('vid_guests', 'Live with Guests', 'গেস্ট সহ লাইভ', 'video_live', 3, 'Invite co-streamers on screen', 'Users', { status: 'coming_soon' }),
  item('vid_watch_party', 'Watch Party', 'ওয়াচ পার্টি', 'video_live', 4, 'Watch videos synchronously with friends', 'Popcorn', { status: 'coming_soon' }),
  item('vid_playlists', 'Playlists', 'প্লেলিস্ট', 'video_live', 5, 'Group videos into curated series', 'ListVideo'),
  item('vid_insights', 'Video Insights', 'ভিডিও ইনসাইটস', 'video_live', 6, 'Views, watch time, and completion metrics', 'TrendingUp'),
  item('vid_monetization', 'Video Monetization', 'ভিডিও মনিটাইজেশন', 'video_live', 7, 'Earn 50/50 share on long-form videos', 'DollarSign'),
  item('vid_captions', 'Closed Captions', 'সাবটাইটেল', 'video_live', 8, 'Accessibility captions for videos', 'Subtitles'),
  item('vid_autoplay', 'Autoplay', 'অটোপ্লে', 'video_live', 9, 'Automatically play next video in Watch', 'PlayCircle'),

  // 13. Fundraisers & Social Good
  item('fnd_create', 'Create Fundraiser', 'ফান্ডরেইজার তৈরি', 'fundraisers', 1, 'Launch verified social good campaigns', 'HeartHandshake', { routePath: '/fundraisers' }),
  item('fnd_donate', 'Donate Button', 'ডোনেট বাটন', 'fundraisers', 2, 'Accept supporter contributions on drives', 'Heart'),
  item('fnd_crisis', 'Crisis Response', 'জরুরি সাড়া', 'fundraisers', 3, 'Emergency alerts and community coordination', 'AlertTriangle'),
  item('fnd_safety_check', 'Safety Check', 'সেফটি চেক', 'fundraisers', 4, 'Mark yourself safe during disasters', 'ShieldCheck'),
  item('fnd_blood', 'Blood Donation', 'রক্তদান', 'fundraisers', 5, 'Request and match urgent blood donors', 'Droplet'),
  item('fnd_help', 'Community Help', 'কমিউনিটি সহায়তা', 'fundraisers', 6, 'Offer or request neighborhood assistance', 'HandHeart'),

  // 14. Gaming
  item('gam_hub', 'Gaming Videos Hub', 'গেমিং ভিডিও', 'gaming', 1, 'Gameplay clips and gaming community feed', 'Gamepad2', { routePath: '/gaming' }),
  item('gam_instant', 'Instant Games', 'ইনস্ট্যান্ট গেমস', 'gaming', 2, 'Browser-playable Reflex & Memory mini-games', 'Zap'),
  item('gam_live', 'Live Gaming', 'লাইভ গেমিং', 'gaming', 3, 'Live esports and gameplay streams', 'Tv', { status: 'coming_soon' }),
  item('gam_groups', 'Gaming Groups', 'গেমিং গ্রুপ', 'gaming', 4, 'Communities for gamers and squads', 'Users'),
  item('gam_tournaments', 'Tournaments', 'টুর্নামেন্ট', 'gaming', 5, 'Organize competitive gaming brackets', 'Trophy', { status: 'coming_soon' }),

  // 15. Saved & Others
  item('oth_saved', 'Saved Posts', 'সেভড পোস্ট', 'saved_others', 1, 'Bookmark posts, videos, and links', 'Bookmark'),
  item('oth_memories', 'Memories', 'স্মৃতি', 'saved_others', 2, 'On This Day throwback posts', 'Clock', { routePath: '/memories' }),
  item('oth_feeds', 'Feeds (All / Favorites)', 'ফিডস', 'saved_others', 3, 'Chronological Friends, Pages, Groups feeds', 'Newspaper', { routePath: '/feeds' }),
  item('oth_ads_manager', 'Ads Manager', 'অ্যাডস ম্যানেজার', 'saved_others', 4, 'Self-serve ad campaigns and wallet', 'Megaphone', { routePath: '/ads' }),
  item('oth_orders', 'Payments & Orders', 'পেমেন্ট ও অর্ডার', 'saved_others', 5, 'Track ad wallet top-ups and payouts', 'CreditCard'),
  item('oth_jobs', 'Jobs Board', 'চাকরি', 'saved_others', 6, 'Curated career opportunities', 'Briefcase'),
  item('oth_news', 'News Tab', 'সংবাদ', 'saved_others', 7, 'Trending regional and global news', 'Newspaper', { status: 'coming_soon' }),
  item('oth_dating', 'Dating', 'ডেটিং', 'saved_others', 8, 'Optional community matching module', 'Heart', { status: 'hidden' }),
  item('oth_avatars', 'Avatars', 'অ্যাভাটার', 'saved_others', 9, 'Custom illustrated user avatars', 'Smile', { status: 'coming_soon' }),

  // 16. Settings & Privacy
  item('set_accounts', 'Accounts Center', 'অ্যাকাউন্টস সেন্টার', 'settings_privacy', 1, 'Manage linked accounts and identity', 'UserCog'),
  item('set_personal', 'Personal Details', 'ব্যক্তিগত তথ্য', 'settings_privacy', 2, 'Update name, bio, city, and contact info', 'IdCard'),
  item('set_password', 'Password & Security', 'পাসওয়ার্ড ও নিরাপত্তা', 'settings_privacy', 3, 'Change password and session management', 'KeyRound'),
  item('set_2fa', 'Two-Factor Auth (2FA)', '২এফএ নিরাপত্তা', 'settings_privacy', 4, 'Extra sign-in protection layer', 'ShieldCheck'),
  item('set_login_alerts', 'Login Alerts', 'লগইন অ্যালার্ট', 'settings_privacy', 5, 'Alert on unrecognized device sign-ins', 'Bell'),
  item('set_language', 'Language Switcher', 'ভাষা পরিবর্তন', 'settings_privacy', 6, 'Switch between English, Bangla, and more', 'Languages'),
  item('set_darkmode', 'Dark / Light Mode', 'ডার্ক / লাইট মোড', 'settings_privacy', 7, 'Toggle crisp dark-navy and light themes', 'Moon'),
  item('set_notifications', 'Notification Controls', 'নোটিফিকেশন সেটিংস', 'settings_privacy', 8, 'Push, email, SMS, and quiet mode toggles', 'BellRing'),
  item('set_post_privacy', 'Who Can See Posts', 'পোস্ট প্রাইভেসি', 'settings_privacy', 9, 'Default audience visibility preference', 'Eye'),
  item('set_friend_req', 'Friend Request Control', 'ফ্রেন্ড রিকোয়েস্ট কন্ট্রোল', 'settings_privacy', 10, 'Choose who can send friend requests', 'UserPlus'),
  item('set_search_lookup', 'Search Lookup', 'সার্চ লুকআপ', 'settings_privacy', 11, 'Control lookup by email or phone', 'Search'),
  item('set_blocking', 'Blocking Management', 'ব্লক তালিকা', 'settings_privacy', 12, 'View and unblock restricted users', 'Ban'),
  item('set_muted_words', 'Muted Words', 'মিউটেড শব্দ', 'settings_privacy', 13, 'Filter unwanted words from feed/comments', 'Filter'),
  item('set_comments', 'Comment Controls', 'কমেন্ট কন্ট্রোল', 'settings_privacy', 14, 'Limit who can reply to your posts', 'MessageSquare'),
  item('set_tag_review', 'Tag Review', 'ট্যাগ রিভিউ', 'settings_privacy', 15, 'Approve tags before appearing on timeline', 'CheckCircle'),
  item('set_ad_prefs', 'Ad Preferences', 'বিজ্ঞাপন পছন্দ', 'settings_privacy', 16, 'Personalized vs general ad topic controls', 'Sliders'),
  item('set_download_info', 'Download Your Info', 'তথ্য ডাউনলোড', 'settings_privacy', 17, 'Export personal JSON archive', 'Download'),
  item('set_deactivate', 'Deactivate / Delete Account', 'অ্যাকাউন্ট বন্ধ/মুছুন', 'settings_privacy', 18, 'Self-serve account deactivation controls', 'UserX'),
  item('set_legacy', 'Legacy Contact', 'লিগ্যাসি কন্টাক্ট', 'settings_privacy', 19, 'Assign a trusted memorial contact', 'Users', { status: 'coming_soon' }),

  // 17. Security & Safety
  item('sec_checkup', 'Security Checkup', 'সিকিউরিটি চেকআপ', 'security_safety', 1, 'Guided account hardening checklist', 'ShieldCheck'),
  item('sec_privacy_check', 'Privacy Checkup', 'প্রাইভেসি চেকআপ', 'security_safety', 2, 'Quick audit of visibility settings', 'Eye'),
  item('sec_report', 'Report Abuse', 'রিপোর্ট', 'security_safety', 3, 'Report posts, comments, or profiles', 'Flag'),
  item('sec_block', 'Instant Block', 'তাৎক্ষণিক ব্লক', 'security_safety', 4, 'One-click user safety block', 'Ban'),
  item('sec_recovery', 'Hacked Account Recovery', 'অ্যাকাউন্ট রিকভারি', 'security_safety', 5, 'Support flow for compromised accounts', 'LifeBuoy'),
  item('sec_approvals', 'Login Approvals', 'লগইন অনুমোদন', 'security_safety', 6, 'Review recognized sign-in devices', 'Laptop'),
  item('sec_backup_codes', 'Backup Codes', 'ব্যাকআপ কোড', 'security_safety', 7, 'Offline recovery codes for 2FA', 'Key', { status: 'coming_soon' }),

  // 18. Monetization
  item('mon_hub', 'Content Monetization', 'কনটেন্ট মনিটাইজেশন', 'monetization', 1, 'Creator earnings hub and 50/50 split tracking', 'DollarSign', { routePath: '/creator-dashboard' }),
  item('mon_instream', 'In-Stream Ads', 'ইন-স্ট্রিম অ্যাডস', 'monetization', 2, 'Sponsored ad revenue sharing on posts & videos', 'Play'),
  item('mon_subscriptions', 'Fan Subscriptions', 'ফ্যান সাবস্ক্রিপশন', 'monetization', 3, 'Monthly supporter memberships', 'Crown', { status: 'coming_soon' }),
  item('mon_stars', 'Stars Tipping', 'স্টারস', 'monetization', 4, 'Micro-tips from fans on posts and Shorts', 'Star'),
  item('mon_branded', 'Branded Content', 'ব্র্যান্ডেড কনটেন্ট', 'monetization', 5, 'Disclose paid partner collaborations', 'Tag'),
  item('mon_bonus', 'Bonus Programs', 'বোনাস প্রোগ্রাম', 'monetization', 6, 'Milestone incentives for top creators', 'Gift', { status: 'coming_soon' }),
  item('mon_payouts', 'Payout Settings', 'পেআউট সেটিংস', 'monetization', 7, 'bKash, Nagad, Rocket, Upay, and bank payouts', 'Wallet'),

  // 19. Language & Region
  item('lng_multi', 'Multi-Language UI', 'মাল্টি-ল্যাঙ্গুয়েজ', 'language_region', 1, 'Global English default with Bangla and 5+ languages', 'Globe'),
  item('lng_auto_translate', 'Auto-Translate', 'অটো ট্রান্সলেট', 'language_region', 2, 'One-click post translation hints', 'Languages', { status: 'coming_soon' }),
  item('lng_regional', 'Region-Specific Features', 'অঞ্চলভিত্তিক ফিচার', 'language_region', 3, 'Filter feature availability by country code', 'Map'),
];

export const DEFAULT_GENERAL_CONFIG: SiteGeneralConfig = {
  siteName: 'Bondhumela',
  tagline: 'Connect, share stories, watch Shorts, and build communities.',
  logoUrl: '',
  defaultLanguage: 'en',
  maintenanceMode: false,
  maintenanceMessage: 'We are performing scheduled maintenance. Please check back shortly.',
  registrationEnabled: true,
  minAgeLimit: 13,
  seoTitle: 'Bondhumela — Global Social Community',
  seoDescription: 'Connect with friends, creators, Pages, Groups, Shorts, and Marketplace on Bondhumela.',
  updatedAtMs: 0,
};

export const DEFAULT_BANNER_CONFIG: SiteBannerConfig = {
  enabled: false,
  title: 'Welcome to Bondhumela',
  message: '',
  type: 'info',
  ctaLabel: '',
  ctaUrl: '',
  dismissible: true,
  updatedAtMs: 0,
};

export const DEFAULT_MESSENGER_CONFIG: MessengerControlsConfig = {
  voiceCallsEnabled: false,
  videoCallsEnabled: false,
  groupChatsEnabled: false,
  voiceMessagesEnabled: false,
  fileAttachmentsEnabled: true,
  disappearingMessagesEnabled: false,
  vanishModeEnabled: false,
  e2eEncryptionLabel: true,
  messageRequestsEnabled: true,
  pollsEnabled: false,
  locationSharingEnabled: false,
  maxAttachmentMb: 10,
  updatedAtMs: 0,
};

export const DEFAULT_SECURITY_CONFIG: SecurityCenterConfig = {
  blockedIps: [],
  bannedWords: ['spam', 'scam'],
  maxPostsPerHour: 20,
  maxMessagesPerMinute: 30,
  maxReportsBeforeAutoFlag: 5,
  requireEmailVerification: false,
  autoBlockSuspiciousLinks: true,
  updatedAtMs: 0,
};

export const DEFAULT_STORAGE_CONFIG: StorageMediaConfig = {
  maxImageSizeMb: 5,
  maxVideoSizeMb: 50,
  maxShortDurationSec: 90,
  allowedImageTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  allowedVideoTypes: ['video/mp4', 'video/webm'],
  compressionEnabled: true,
  updatedAtMs: 0,
};

export const DEFAULT_ROLE_PERMISSIONS: RolePermissionsConfig = {
  roles: [
    {
      role: 'admin',
      canManageFeatures: true,
      canModerateContent: true,
      canManageUsers: true,
      canApproveMonetization: true,
      canSendBroadcasts: true,
      canManageAds: true,
      canViewAnalytics: true,
    },
    {
      role: 'moderator',
      canManageFeatures: false,
      canModerateContent: true,
      canManageUsers: false,
      canApproveMonetization: false,
      canSendBroadcasts: false,
      canManageAds: false,
      canViewAnalytics: true,
    },
    {
      role: 'creator',
      canManageFeatures: false,
      canModerateContent: false,
      canManageUsers: false,
      canApproveMonetization: false,
      canSendBroadcasts: false,
      canManageAds: true,
      canViewAnalytics: true,
    },
    {
      role: 'user',
      canManageFeatures: false,
      canModerateContent: false,
      canManageUsers: false,
      canApproveMonetization: false,
      canSendBroadcasts: false,
      canManageAds: true,
      canViewAnalytics: false,
    },
  ],
  updatedAtMs: 0,
};

export async function seedDefaultFeatures(db: Firestore): Promise<number> {
  const chunkSize = 350;
  for (let i = 0; i < DEFAULT_SITE_FEATURES.length; i += chunkSize) {
    const batch = writeBatch(db);
    const slice = DEFAULT_SITE_FEATURES.slice(i, i + chunkSize);
    for (const feat of slice) {
      batch.set(doc(db, 'siteFeatures', feat.id), {
        name: feat.name,
        nameBn: feat.nameBn || '',
        description: feat.description,
        icon: feat.icon,
        category: feat.category,
        status: feat.status,
        visibility: feat.visibility,
        countryCode: feat.countryCode || '',
        order: feat.order,
        parentId: feat.parentId || '',
        routePath: feat.routePath || '',
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  }
  return DEFAULT_SITE_FEATURES.length;
}
