export type Platform = 'TikTok' | 'Instagram' | 'X' | 'YouTube';

export type ContentStatus = 'draft' | 'review' | 'revision' | 'approved' | 'published';

export type TeamRole = 'ketua' | 'staff';

export type FeatureKey = 'calendar' | 'deadline' | 'workspace' | 'performance';

export type AppRoute =
  | 'home'
  | 'calendar'
  | 'deadline'
  | 'workspace'
  | 'performance'
  | 'chat'
  | 'profile'
  | 'settings';

export const PLATFORM_CONTENT_TYPES: Record<Platform, string[]> = {
  Instagram: ['Instagram Reels', 'Instagram Carousel', 'Instagram Snapgram', 'Instagram Feed'],
  TikTok: ['TikTok Video', 'TikTok Carousel', 'TikTok Story', 'TikTok Live'],
  X: ['X Post', 'X Thread', 'X Video', 'X Poll'],
  YouTube: ['YouTube Shorts', 'YouTube Video', 'YouTube Community', 'YouTube Live'],
};

export const PLATFORM_COLORS: Record<Platform, { bg: string; text: string; accent: string }> = {
  Instagram: { bg: '#E84C98', text: '#FFFFFF', accent: '#B5175E' },
  TikTok: { bg: '#2B192E', text: '#8BFCFA', accent: '#34C2C1' },
  X: { bg: '#1F2937', text: '#FCFFE0', accent: '#D1E86F' },
  YouTube: { bg: '#B5175E', text: '#FCFFE0', accent: '#FFE152' },
};

export const STATUS_LABELS: Record<ContentStatus, { label: string; color: string; bg: string }> = {
  draft: { label: 'Rancangan', color: '#4B5563', bg: '#F3F4F6' },
  review: { label: 'Menunggu Approval', color: '#92400E', bg: '#FEF3C7' },
  revision: { label: 'Perlu Revisi', color: '#B5175E', bg: '#FCE7F3' },
  approved: { label: 'Disetujui', color: '#0F766E', bg: '#CCFBF1' },
  published: { label: 'Dipublikasikan', color: '#3F6212', bg: '#ECFAAC' },
};

export interface UserProfile {
  uid: string;
  name: string;
  username: string;
  email: string;
  photoUrl: string;
  bio: string;
  reminderLeadHours: number;
  timezone: string;
  defaultPlatform: Platform;
  notificationsEnabled: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Team {
  id: string;
  name: string;
  description: string;
  iconType: 'preset' | 'image' | 'emoji';
  iconValue: string;
  iconBg: string;
  workspaceCount: number;
  ownerUid: string;
  myRole?: TeamRole;
  memberCount?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TeamMember {
  uid: string;
  name: string;
  username: string;
  photoUrl: string;
  role: TeamRole;
  inviteId: string;
  joinedAt?: unknown;
}

export interface FriendConnection {
  friendUid: string;
  name: string;
  username: string;
  photoUrl: string;
  inviteId: string;
  connectedAt?: unknown;
}

export interface ContentItem {
  id: string;
  title: string;
  caption: string;
  platform: Platform;
  contentType: string;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime: string; // HH:MM
  deadlineDate: string; // YYYY-MM-DD
  status: ContentStatus;
  revisionNote: string;
  thumbnailKey: string;
  assigneeUid: string;
  assigneeName: string;
  createdByUid: string;
  reminderEnabled: boolean;
  scopeType: 'personal' | 'team';
  teamId?: string;
  teamName?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContentComment {
  id: string;
  authorUid: string;
  authorName: string;
  text: string;
  createdAt?: unknown;
}

export interface Invitation {
  id: string;
  type: 'team' | 'friend';
  fromUid: string;
  fromName: string;
  fromUsername: string;
  fromPhotoUrl: string;
  toEmail: string;
  teamId: string;
  teamName: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessage {
  id: string;
  senderUid: string;
  senderName: string;
  senderPhotoUrl: string;
  text: string;
  createdAt?: unknown;
}

export interface DirectChat {
  id: string;
  participant1: string;
  participant2: string;
  lastMessage: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const AVATAR_PRESETS = [
  { id: 'preset:woman-pink', label: 'Kreator Pink', bg: '#34C2C1', emoji: '👩‍💻' },
  { id: 'preset:man-lime', label: 'Kreator Lime', bg: '#D1E86F', emoji: '👨‍🎨' },
  { id: 'preset:sparkle-berry', label: 'Social Star', bg: '#B5175E', emoji: '🌟' },
  { id: 'preset:camera-aqua', label: 'Video Maker', bg: '#8BFCFA', emoji: '🎬' },
  { id: 'preset:cat-cream', label: 'Whimsy Cat', bg: '#FFE152', emoji: '🐱' },
  { id: 'preset:bunny-pink', label: 'Bunny Edit', bg: '#E84C98', emoji: '🐰' },
];

export const TEAM_ICON_PRESETS = [
  { id: 'sparkles', emoji: '✨', bg: '#E84C98', label: 'Sparkles' },
  { id: 'megaphone', emoji: '📣', bg: '#34C2C1', label: 'Kampanye' },
  { id: 'camera', emoji: '📸', bg: '#D1E86F', label: 'Visual' },
  { id: 'rocket', emoji: '🚀', bg: '#FFE152', label: 'Launch' },
  { id: 'heart', emoji: '💖', bg: '#B5175E', label: 'Creative' },
  { id: 'crown', emoji: '👑', bg: '#8BFCFA', label: 'VIP Team' },
  { id: 'clover', emoji: '🍀', bg: '#ECFAAC', label: 'Lucky Squad' },
  { id: 'chat', emoji: '💬', bg: '#34C2C1', label: 'Collab' },
];

export const THUMBNAIL_PRESETS = [
  { id: 'thumb:reels-phone', label: 'Mobile Reels' },
  { id: 'thumb:new-year', label: 'Seasonal Celebration' },
  { id: 'thumb:work-life', label: 'Workspace Desk' },
  { id: 'thumb:tiktok-studio', label: 'Creator Studio' },
  { id: 'thumb:x-thread', label: 'Editorial Thread' },
  { id: 'thumb:youtube-play', label: 'Video Production' },
];

export const FEATURE_PREVIEW_DATA: Record<
  FeatureKey,
  {
    title: string;
    subtitle: string;
    description: string;
    accentColor: string;
    bgColor: string;
    tabColor: string;
    route: AppRoute;
  }
> = {
  calendar: {
    title: 'Content Calendar',
    subtitle: 'Jadwal Terpusat & Terstruktur',
    description:
      'Susun seluruh jadwal konten TikTok, Instagram, X, dan YouTube dalam satu kalender visual yang ceria dan mudah dipantau.',
    accentColor: '#6D7349',
    bgColor: '#FCFFE0',
    tabColor: '#B5B991',
    route: 'calendar',
  },
  deadline: {
    title: 'Deadline Reminder',
    subtitle: 'Pengingat Publikasi Tepat Waktu',
    description:
      'Pantau ringkasan konten aktif, tenggat waktu terdekat, serta notifikasi pengingat otomatis sebelum jadwal tayang tiba.',
    accentColor: '#4D6A11',
    bgColor: '#D1E86F',
    tabColor: '#ECFAAC',
    route: 'deadline',
  },
  workspace: {
    title: 'Team Workspace',
    subtitle: 'Kolaborasi Tim, Review & Group Chat',
    description:
      'Kelola tim kerja dengan ikon grup unik, undang anggota via email, review & approve konten, serta chatting langsung bersama tim.',
    accentColor: '#FCFFE0',
    bgColor: '#B5175E',
    tabColor: '#E84C98',
    route: 'workspace',
  },
  performance: {
    title: 'Performance',
    subtitle: 'Pantau Kinerja Tim & Efektivitas',
    description:
      'Evaluasi produktivitas anggota tim, tingkat ketepatan deadline, dan distribusi publikasi di setiap platform media sosial.',
    accentColor: '#0C4A4A',
    bgColor: '#34C2C1',
    tabColor: '#8BFCFA',
    route: 'performance',
  },
};
