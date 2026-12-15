import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Search, Plus, Sparkles, MessageCircle, MailCheck } from 'lucide-react';
import {
  ContentItem,
  FeatureKey,
  FriendConnection,
  Invitation,
  Team,
  UserProfile,
} from '../types/publika';
import {
  ContentThumbnail,
  DottedFlowerOrnament,
  DottedSwirlCorner,
} from './WhimsyDecorations';

interface DashboardHomeProps {
  user: UserProfile;
  contents: ContentItem[];
  teams: Team[];
  friends: FriendConnection[];
  incomingInvites: Invitation[];
  onSelectFeature: (feature: FeatureKey) => void;
  onOpenCreateContent: () => void;
  onOpenContentDetail: (item: ContentItem) => void;
  onOpenChatHub: () => void;
  onSeedSample: () => Promise<void>;
}

const FOLDER_STACK: {
  key: FeatureKey;
  title: string;
  tabBg: string;
  bodyBg: string;
  titleColor: string;
  ornamentColor: string;
  borderLip: string;
}[] = [
  {
    key: 'calendar',
    title: 'Content Calendar',
    tabBg: '#B5B991',
    bodyBg: '#FCFFE0',
    titleColor: '#FCFFE0',
    ornamentColor: '#D1E86F',
    borderLip: 'border-[#B5B991]/40',
  },
  {
    key: 'deadline',
    title: 'Deadline Reminder',
    tabBg: '#ECFAAC',
    bodyBg: '#D1E86F',
    titleColor: '#E84C98',
    ornamentColor: '#A9BE53',
    borderLip: 'border-[#ECFAAC]',
  },
  {
    key: 'workspace',
    title: 'Team Workspace',
    tabBg: '#E84C98',
    bodyBg: '#B5175E',
    titleColor: '#FCFFE0',
    ornamentColor: '#F48FB1',
    borderLip: 'border-[#E84C98]',
  },
  {
    key: 'performance',
    title: 'Performance',
    tabBg: '#8BFCFA',
    bodyBg: '#34C2C1',
    titleColor: '#E84C98',
    ornamentColor: '#7582C4',
    borderLip: 'border-[#8BFCFA]',
  },
];

export function DashboardHome({
  user,
  contents,
  teams,
  friends,
  incomingInvites,
  onSelectFeature,
  onOpenCreateContent,
  onOpenContentDetail,
  onOpenChatHub,
  onSeedSample,
}: DashboardHomeProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [seeding, setSeeding] = useState(false);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    const matchedContents = contents.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.platform.toLowerCase().includes(q) ||
        c.contentType.toLowerCase().includes(q)
    );
    const matchedTeams = teams.filter((t) => t.name.toLowerCase().includes(q));
    const matchedFriends = friends.filter(
      (f) =>
        f.name.toLowerCase().includes(q) || f.username.toLowerCase().includes(q)
    );
    return { matchedContents, matchedTeams, matchedFriends };
  }, [searchQuery, contents, teams, friends]);

  const upcomingContents = useMemo(() => {
    return [...contents]
      .filter((c) => c.status !== 'published')
      .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))
      .slice(0, 3);
  }, [contents]);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedSample();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="relative w-full overflow-hidden">
      {/* Top Aqua Dotted Corner Swirls matching 2_1b52df82.png */}
      <DottedSwirlCorner
        color="#34C2C1"
        className="w-32 sm:w-40 absolute top-0 left-0 opacity-85"
      />
      <DottedSwirlCorner
        color="#34C2C1"
        flip
        className="w-32 sm:w-40 absolute top-0 right-0 opacity-85"
      />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-8">
        {/* Search Bar matching mockup */}
        <div className="max-w-xl mx-auto lg:mx-0 lg:max-w-2xl mb-6 relative">
          <div className="flex items-center bg-[#D6EA6C] rounded-full px-5 py-2.5 shadow-sm border-2 border-[#ECFAAC] focus-within:border-[#34C2C1] transition-colors">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search"
              aria-label="Cari konten, tim, atau teman"
              className="w-full bg-transparent font-bwp text-xl text-[#B5175E] placeholder:text-[#E84C98] focus:outline-none"
            />
            <Search className="w-6 h-6 text-[#8C5A3C] shrink-0 ml-2" strokeWidth={2.5} />
          </div>

          {/* Live Search Popover */}
          {searchResults && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute left-0 right-0 mt-2 bg-white rounded-3xl p-4 shadow-xl border-2 border-[#D1E86F] z-30 max-h-72 overflow-y-auto space-y-3"
            >
              {searchResults.matchedContents.length === 0 &&
              searchResults.matchedTeams.length === 0 &&
              searchResults.matchedFriends.length === 0 ? (
                <p className="font-silverstone text-sm text-[#6E495B] text-center py-2">
                  Tidak ada hasil untuk &ldquo;{searchQuery}&rdquo;
                </p>
              ) : (
                <>
                  {searchResults.matchedContents.length > 0 && (
                    <div>
                      <p className="font-bwp text-sm text-[#B5175E] mb-1.5">Konten Terjadwal</p>
                      <div className="space-y-1.5">
                        {searchResults.matchedContents.slice(0, 5).map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setSearchQuery('');
                              onOpenContentDetail(item);
                            }}
                            className="w-full text-left px-3 py-2 rounded-2xl bg-[#FCFFE0] hover:bg-[#ECFAAC] flex items-center justify-between transition-colors cursor-pointer"
                          >
                            <span className="font-silverstone font-bold text-sm text-[#2B192E] truncate">
                              {item.title}
                            </span>
                            <span className="font-silverstone text-xs text-[#34C2C1] font-bold shrink-0 ml-2">
                              {item.contentType} · {item.scheduledDate}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {searchResults.matchedTeams.length > 0 && (
                    <div>
                      <p className="font-bwp text-sm text-[#B5175E] mb-1.5">Tim Kerja</p>
                      <div className="space-y-1.5">
                        {searchResults.matchedTeams.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              setSearchQuery('');
                              onSelectFeature('workspace');
                            }}
                            className="w-full text-left px-3 py-2 rounded-2xl bg-[#FCE7F3] hover:bg-[#FBCFE8] font-silverstone font-bold text-sm text-[#B5175E] cursor-pointer"
                          >
                            {t.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {searchResults.matchedFriends.length > 0 && (
                    <div>
                      <p className="font-bwp text-sm text-[#34C2C1] mb-1.5">Teman Terhubung</p>
                      <div className="space-y-1.5">
                        {searchResults.matchedFriends.map((f) => (
                          <button
                            key={f.friendUid}
                            type="button"
                            onClick={() => {
                              setSearchQuery('');
                              onOpenChatHub();
                            }}
                            className="w-full text-left px-3 py-2 rounded-2xl bg-[#CCFBF1] hover:bg-[#99F6E4] font-silverstone font-bold text-sm text-[#0F766E] cursor-pointer"
                          >
                            {f.name} (@{f.username})
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </motion.div>
          )}
        </div>

        {/* Main Responsive Grid: Stacked Whimsical Folders + Desktop Companion Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Iconic 4 Stacked Folder Tabs matching 2_1b52df82.png */}
          <div className="lg:col-span-7 flex flex-col">
            {FOLDER_STACK.map((folder, index) => {
              const countText =
                folder.key === 'calendar'
                  ? `${contents.length} konten terjadwal`
                  : folder.key === 'deadline'
                  ? `${contents.filter((c) => c.status !== 'published').length} aktif dipantau`
                  : folder.key === 'workspace'
                  ? `${teams.length} tim kolaborasi`
                  : `${
                      contents.length > 0
                        ? Math.round(
                            (contents.filter((c) => c.status === 'published' || c.status === 'approved').length /
                              contents.length) *
                              100
                          )
                        : 0
                    }% progres selesai`;

              return (
                <motion.button
                  key={folder.key}
                  type="button"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.06, duration: 0.3 }}
                  whileHover={{ y: -6, scale: 1.01 }}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => onSelectFeature(folder.key)}
                  style={{ zIndex: index + 1 }}
                  className={`group relative w-full text-left focus:outline-none cursor-pointer ${
                    index > 0 ? '-mt-8 sm:-mt-10' : ''
                  }`}
                >
                  {/* Folder Asymmetric Top-Left Tab Notch */}
                  <div className="flex items-end">
                    <div
                      style={{ backgroundColor: folder.tabBg }}
                      className="relative px-5 sm:px-7 pt-2.5 pb-3 rounded-t-[26px] min-w-[205px] sm:min-w-[235px] shadow-sm"
                    >
                      <span
                        style={{ color: folder.titleColor }}
                        className="font-bwp text-xl sm:text-2xl drop-shadow-xs block whitespace-nowrap"
                      >
                        {folder.title}
                      </span>
                    </div>
                    <div
                      style={{ backgroundColor: folder.tabBg }}
                      className="h-4 flex-1 rounded-tr-[24px] -ml-3"
                    />
                  </div>

                  {/* Folder Card Body */}
                  <div
                    style={{ backgroundColor: folder.bodyBg }}
                    className={`relative -mt-2 rounded-3xl px-5 sm:px-7 pt-5 pb-12 sm:pb-14 shadow-md border-t-4 ${folder.borderLip} flex items-center justify-between overflow-hidden transition-shadow group-hover:shadow-xl`}
                  >
                    <div className="pr-4">
                      <p
                        className={`font-silverstone text-xs sm:text-sm font-bold ${
                          folder.key === 'workspace'
                            ? 'text-[#FCFFE0]/90'
                            : folder.key === 'calendar'
                            ? 'text-[#6D7349]'
                            : folder.key === 'deadline'
                            ? 'text-[#4D6A11]'
                            : 'text-[#0C4A4A]'
                        }`}
                      >
                        {countText} · Ketuk untuk pratinjau
                      </p>
                    </div>

                    <DottedFlowerOrnament
                      color={folder.ornamentColor}
                      className="w-20 sm:w-24 h-16 sm:h-20 shrink-0 transition-transform duration-300 group-hover:rotate-6"
                    />
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Companion Panel (Seamless below folders on mobile, side column on desktop 1440px) */}
          <div className="lg:col-span-5 space-y-4">
            {/* Quick Summary & Individual / Team Action Card */}
            <div className="bg-white/90 rounded-3xl p-5 shadow-md border-2 border-[#D1E86F]">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="font-silverstone text-xs font-bold text-[#34C2C1]">
                    Halo, {user.name.split(' ')[0]}!
                  </p>
                  <h2 className="font-hellprint text-xl text-[#B5175E]">
                    Jadwal Terdekat
                  </h2>
                </div>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={onOpenCreateContent}
                  className="font-bwp text-base px-4 py-2 rounded-full bg-[#B5175E] text-[#FCFFE0] shadow-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" /> Buat Konten
                </motion.button>
              </div>

              {upcomingContents.length === 0 ? (
                <div className="bg-[#FCFFE0] rounded-2xl p-4 text-center border border-[#D1E86F]">
                  <p className="font-silverstone text-sm text-[#4A2538] mb-3">
                    Belum ada jadwal konten pribadi atau tim. Mulai buat jadwal konten pertamamu!
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={onOpenCreateContent}
                      className="font-bwp text-base px-4 py-2 rounded-full bg-[#34C2C1] text-[#FCFFE0] cursor-pointer"
                    >
                      + Tambah Konten
                    </button>
                    <button
                      type="button"
                      disabled={seeding}
                      onClick={handleSeed}
                      className="font-bwp text-base px-4 py-2 rounded-full bg-[#ECFAAC] text-[#3F6212] hover:bg-[#D1E86F] cursor-pointer flex items-center gap-1.5"
                    >
                      <Sparkles className="w-4 h-4" />
                      {seeding ? 'Memuat...' : 'Muat Contoh Jadwal'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {upcomingContents.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onOpenContentDetail(item)}
                      className="w-full text-left p-3 rounded-2xl bg-[#FCFFE0] hover:bg-[#ECFAAC]/60 border border-[#D1E86F] flex items-center gap-3 transition-all hover:-translate-y-0.5 cursor-pointer"
                    >
                      <ContentThumbnail
                        thumbnailKey={item.thumbnailKey}
                        platform={item.platform}
                        title={item.title}
                        className="w-14 h-14"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-lambada text-sm text-[#34C2C1] font-bold truncate">
                          {item.contentType}
                        </p>
                        <p className="font-silverstone text-sm font-bold text-[#2B192E] truncate">
                          {item.title}
                        </p>
                        <p className="font-silverstone text-xs text-[#6E495B] tabular-nums">
                          {item.scheduledDate} · {item.scheduledTime} WIB ·{' '}
                          {item.scopeType === 'team' ? item.teamName : 'Pribadi'}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Friends Chat & Email Invitation Quick Card */}
            <div className="bg-[#34C2C1] rounded-3xl p-5 shadow-md text-[#FCFFE0]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-bwp text-2xl text-[#FCFFE0]">
                    Obrolan & Undangan
                  </h3>
                  <p className="font-silverstone text-xs text-[#FCFFE0]/90 mt-0.5">
                    {friends.length} teman terhubung · {incomingInvites.length} undangan masuk
                  </p>
                </div>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={onOpenChatHub}
                  className="px-4 py-2.5 rounded-full bg-[#FCFFE0] text-[#B5175E] font-bwp text-base shadow-sm flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  {incomingInvites.length > 0 ? (
                    <MailCheck className="w-4 h-4" />
                  ) : (
                    <MessageCircle className="w-4 h-4" />
                  )}
                  Buka Chat
                </motion.button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
