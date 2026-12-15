import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';
import {
  Home,
  Users,
  Plus,
  Bell,
  MessageCircle,
  Settings,
  CalendarDays,
  AlarmClock,
  BarChart3,
  X,
} from 'lucide-react';
import { auth, signOut } from './firebase';
import {
  AppRoute,
  ContentItem,
  FeatureKey,
  FriendConnection,
  Invitation,
  Team,
  TeamRole,
  UserProfile,
} from './types/publika';
import {
  ensureUserProfile,
  fetchTeamsByIds,
  savePersonalContent,
  saveTeamContent,
  seedPersonalSampleContents,
  subscribeFriends,
  subscribeIncomingInvitations,
  subscribePersonalContents,
  subscribeSentInvitations,
  subscribeTeamContents,
  subscribeUserTeamRefs,
} from './services/publikaService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SplashScreen } from './components/SplashScreen';
import { OnboardingScreen } from './components/OnboardingScreen';
import { DashboardHome } from './components/DashboardHome';
import { FeaturePreviewModal } from './components/FeaturePreviewModal';
import { ContentCalendarView } from './components/ContentCalendarView';
import { DeadlineReminderView } from './components/DeadlineReminderView';
import { TeamWorkspaceView } from './components/TeamWorkspaceView';
import { PerformanceView } from './components/PerformanceView';
import { FriendsChatView } from './components/FriendsChatView';
import { ProfileView } from './components/ProfileView';
import { SettingsView } from './components/SettingsView';
import { ContentModal } from './components/ContentModal';
import { AvatarDisplay, PUBLIKA_LOGO_PATH } from './components/WhimsyDecorations';

function MainApp() {
  const [showSplash, setShowSplash] = useState(true);
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [route, setRoute] = useState<AppRoute>('home');

  // Data collections
  const [personalContents, setPersonalContents] = useState<ContentItem[]>([]);
  const [teamRefs, setTeamRefs] = useState<{ teamId: string; role: TeamRole }[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [teamContentsMap, setTeamContentsMap] = useState<Record<string, ContentItem[]>>({});
  const [friends, setFriends] = useState<FriendConnection[]>([]);
  const [incomingInvites, setIncomingInvites] = useState<Invitation[]>([]);
  const [sentInvites, setSentInvites] = useState<Invitation[]>([]);

  // Interactive Pop-up States
  const [previewFeature, setPreviewFeature] = useState<FeatureKey | null>(null);
  const [showNotifModal, setShowNotifModal] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  // Content Modal State
  const [contentModalOpen, setContentModalOpen] = useState(false);
  const [editingContent, setEditingContent] = useState<ContentItem | null>(null);
  const [modalDefaultDate, setModalDefaultDate] = useState<string | undefined>(undefined);
  const [modalDefaultTeamId, setModalDefaultTeamId] = useState<string | undefined>(undefined);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setFirebaseUser(u);
      if (u && u.emailVerified && u.email) {
        try {
          const prof = await ensureUserProfile(
            u.uid,
            u.displayName || u.email.split('@')[0],
            u.email,
            u.photoURL || undefined
          );
          setUserProfile(prof);
        } catch (err) {
          console.error('Failed loading profile:', err);
        }
      } else {
        setUserProfile(null);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const refreshUserVerification = useCallback(async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    const u = auth.currentUser;
    setFirebaseUser({ ...u } as User);
    if (u.emailVerified && u.email) {
      const prof = await ensureUserProfile(
        u.uid,
        u.displayName || u.email.split('@')[0],
        u.email,
        u.photoURL || undefined
      );
      setUserProfile(prof);
    }
  }, []);

  // Subscribe to user's personal contents, teamRefs, friends, and invitations
  useEffect(() => {
    if (!authReady || !userProfile) {
      setPersonalContents([]);
      setTeamRefs([]);
      setTeams([]);
      setTeamContentsMap({});
      setFriends([]);
      setIncomingInvites([]);
      setSentInvites([]);
      return;
    }

    const unsubPersonal = subscribePersonalContents(userProfile.uid, setPersonalContents);
    const unsubRefs = subscribeUserTeamRefs(userProfile.uid, setTeamRefs);
    const unsubFriends = subscribeFriends(userProfile.uid, setFriends);
    const unsubIncInv = subscribeIncomingInvitations(userProfile.email, setIncomingInvites);
    const unsubSentInv = subscribeSentInvitations(userProfile.uid, setSentInvites);

    return () => {
      unsubPersonal();
      unsubRefs();
      unsubFriends();
      unsubIncInv();
      unsubSentInv();
    };
  }, [authReady, userProfile?.uid, userProfile?.email]);

  const loadTeams = useCallback(async () => {
    if (teamRefs.length === 0) {
      setTeams([]);
      return;
    }
    const loaded = await fetchTeamsByIds(teamRefs);
    setTeams(loaded);
  }, [teamRefs]);

  useEffect(() => {
    loadTeams();
  }, [loadTeams]);

  // Subscribe to contents for all joined teams
  useEffect(() => {
    if (!authReady || !userProfile || teams.length === 0) {
      setTeamContentsMap({});
      return;
    }
    const unsubs = teams.map((t) =>
      subscribeTeamContents(t.id, t.name, (items) => {
        setTeamContentsMap((prev) => ({ ...prev, [t.id]: items }));
      })
    );
    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, userProfile?.uid, teams]);

  const allContents = useMemo(() => {
    const teamAll = Object.values(teamContentsMap).flat();
    return [...personalContents, ...teamAll];
  }, [personalContents, teamContentsMap]);

  const allTeamContents = useMemo(() => {
    return Object.values(teamContentsMap).flat();
  }, [teamContentsMap]);

  const urgentDeadlines = useMemo(() => {
    const refToday = new Date('2026-12-15T00:00:00');
    return allContents.filter((c) => {
      if (c.status === 'published') return false;
      const d = new Date(`${c.deadlineDate}T00:00:00`);
      const diffDays = Math.round((d.getTime() - refToday.getTime()) / (1000 * 60 * 60 * 24));
      return diffDays <= 3;
    });
  }, [allContents]);

  const notificationCount = incomingInvites.length + urgentDeadlines.length;

  const previewStats = useMemo(() => {
    const done = allContents.filter(
      (c) => c.status === 'published' || c.status === 'approved'
    ).length;
    return {
      calendarCount: allContents.length,
      urgentDeadlines: urgentDeadlines.length,
      teamCount: teams.length,
      completionRate: allContents.length > 0 ? Math.round((done / allContents.length) * 100) : 0,
    };
  }, [allContents, urgentDeadlines.length, teams.length]);

  const handleOpenCreateContent = (dateStr?: string, teamId?: string) => {
    setEditingContent(null);
    setModalDefaultDate(dateStr);
    setModalDefaultTeamId(teamId);
    setContentModalOpen(true);
  };

  const handleOpenContentDetail = (item: ContentItem) => {
    setEditingContent(item);
    setModalDefaultDate(undefined);
    setModalDefaultTeamId(undefined);
    setContentModalOpen(true);
  };

  const handleToggleReminder = async (item: ContentItem) => {
    if (!userProfile) return;
    if (item.scopeType === 'personal') {
      await savePersonalContent(
        userProfile.uid,
        userProfile.name,
        {
          ...item,
          reminderEnabled: !item.reminderEnabled,
        },
        false
      );
    } else if (item.teamId) {
      const t = teams.find((x) => x.id === item.teamId);
      await saveTeamContent(
        item.teamId,
        userProfile.uid,
        {
          ...item,
          reminderEnabled: !item.reminderEnabled,
        },
        false,
        t?.myRole === 'ketua'
      );
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setRoute('home');
  };

  if (showSplash) {
    return <SplashScreen onContinue={() => setShowSplash(false)} />;
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FCFFE0] flex flex-col items-center justify-center p-6">
        <img
          src={PUBLIKA_LOGO_PATH}
          alt="Logo Publika"
          className="w-16 h-16 rounded-full animate-bounce shadow-lg mb-3"
        />
        <p className="font-bwp text-2xl text-[#B5175E]">Menyiapkan Publika...</p>
      </div>
    );
  }

  if (!firebaseUser || !firebaseUser.emailVerified || !userProfile) {
    return (
      <OnboardingScreen
        pendingVerificationUser={firebaseUser && !firebaseUser.emailVerified ? firebaseUser : null}
        onVerificationChecked={refreshUserVerification}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FCFFE0] flex flex-col pb-20">
      {/* Consistent Top Deep Berry Pink Header Bar with Top-Left Logo */}
      <header className="sticky top-0 z-30 bg-[#B5175E] rounded-b-2xl px-4 sm:px-6 py-3 shadow-md">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setRoute('home')}
            className="flex items-center gap-2.5 sm:gap-3 focus:outline-none cursor-pointer group"
          >
            <img
              src={PUBLIKA_LOGO_PATH}
              alt="Logo Publika"
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full object-cover border-2 border-[#FCFFE0] shadow-sm transition-transform group-hover:scale-105"
            />
            <span className="font-hellprint-shadow text-2xl sm:text-3xl text-[#FCFFE0] tracking-wide whitespace-nowrap">
              HI PUBLIKA!
            </span>
          </button>

          {/* Desktop Quick Nav Links (hidden on mobile where bottom nav leads) */}
          <nav className="hidden lg:flex items-center gap-5 font-bwp text-lg text-[#FCFFE0]/90">
            <button
              type="button"
              onClick={() => setRoute('home')}
              className={`hover:text-[#D1E86F] transition-colors cursor-pointer ${
                route === 'home' ? 'text-[#D1E86F] underline underline-offset-4' : ''
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => setRoute('calendar')}
              className={`hover:text-[#D1E86F] transition-colors cursor-pointer ${
                route === 'calendar' ? 'text-[#D1E86F] underline underline-offset-4' : ''
              }`}
            >
              Content Calendar
            </button>
            <button
              type="button"
              onClick={() => setRoute('deadline')}
              className={`hover:text-[#D1E86F] transition-colors cursor-pointer ${
                route === 'deadline' ? 'text-[#D1E86F] underline underline-offset-4' : ''
              }`}
            >
              Deadline Reminder
            </button>
            <button
              type="button"
              onClick={() => setRoute('workspace')}
              className={`hover:text-[#D1E86F] transition-colors cursor-pointer ${
                route === 'workspace' ? 'text-[#D1E86F] underline underline-offset-4' : ''
              }`}
            >
              Team Workspace
            </button>
            <button
              type="button"
              onClick={() => setRoute('performance')}
              className={`hover:text-[#D1E86F] transition-colors cursor-pointer ${
                route === 'performance' ? 'text-[#D1E86F] underline underline-offset-4' : ''
              }`}
            >
              Performance
            </button>
          </nav>

          {/* Aqua Notification Bell with Badge */}
          <div className="flex items-center gap-2 shrink-0">
            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              onClick={() => setShowNotifModal(true)}
              aria-label="Notifikasi"
              className="relative w-11 h-11 rounded-full flex items-center justify-center text-[#34C2C1] hover:bg-white/10 transition-colors cursor-pointer animate-wiggle-hover"
            >
              <Bell className="w-7 h-7 fill-[#34C2C1] text-[#34C2C1]" />
              {notificationCount > 0 && (
                <span className="absolute top-1 right-1 min-w-[20px] h-5 px-1 rounded-full bg-red-600 text-white font-silverstone text-[11px] font-extrabold flex items-center justify-center shadow-sm tabular-nums">
                  {notificationCount}
                </span>
              )}
            </motion.button>
          </div>
        </div>
      </header>

      {/* Main Active Screen with Smooth Transition */}
      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={route}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            {route === 'home' && (
              <DashboardHome
                user={userProfile}
                contents={allContents}
                teams={teams}
                friends={friends}
                incomingInvites={incomingInvites}
                onSelectFeature={(f) => setPreviewFeature(f)}
                onOpenCreateContent={() => handleOpenCreateContent()}
                onOpenContentDetail={handleOpenContentDetail}
                onOpenChatHub={() => setRoute('chat')}
                onSeedSample={() =>
                  seedPersonalSampleContents(userProfile.uid, userProfile.name)
                }
              />
            )}

            {route === 'calendar' && (
              <ContentCalendarView
                contents={allContents}
                teams={teams}
                onOpenCreate={(dateStr) => handleOpenCreateContent(dateStr)}
                onOpenDetail={handleOpenContentDetail}
                onBackHome={() => setRoute('home')}
              />
            )}

            {route === 'deadline' && (
              <DeadlineReminderView
                contents={allContents}
                onOpenDetail={handleOpenContentDetail}
                onToggleReminder={handleToggleReminder}
                onBackHome={() => setRoute('home')}
              />
            )}

            {route === 'workspace' && (
              <TeamWorkspaceView
                user={userProfile}
                teams={teams}
                teamContents={allTeamContents}
                incomingInvites={incomingInvites}
                onRefreshTeams={loadTeams}
                onOpenCreateContent={(tId) => handleOpenCreateContent(undefined, tId)}
                onOpenContentDetail={handleOpenContentDetail}
                onBackHome={() => setRoute('home')}
              />
            )}

            {route === 'performance' && (
              <PerformanceView
                user={userProfile}
                contents={allContents}
                teams={teams}
                onBackHome={() => setRoute('home')}
              />
            )}

            {route === 'chat' && (
              <FriendsChatView
                user={userProfile}
                friends={friends}
                teams={teams}
                incomingInvites={incomingInvites}
                sentInvites={sentInvites}
                onRefreshTeams={loadTeams}
                onOpenTeamChat={() => setRoute('workspace')}
              />
            )}

            {route === 'profile' && (
              <ProfileView
                user={userProfile}
                friends={friends}
                onOpenSettings={() => setRoute('settings')}
                onOpenFriendsChat={() => setRoute('chat')}
                onLogout={handleLogout}
                onProfileUpdated={(upd) =>
                  setUserProfile((prev) => (prev ? { ...prev, ...upd } : prev))
                }
              />
            )}

            {route === 'settings' && (
              <SettingsView
                user={userProfile}
                onSettingsUpdated={(upd) =>
                  setUserProfile((prev) => (prev ? { ...prev, ...upd } : prev))
                }
                onLogout={handleLogout}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Consistent Lime Green Bottom Navigation Bar matching all Canva mockups */}
      <nav
        aria-label="Navigasi utama"
        className="fixed bottom-0 left-0 right-0 z-40 bg-[#D1E86F] border-t-2 border-[#ECFAAC] shadow-[0_-4px_14px_rgba(43,25,46,0.08)]"
      >
        <div className="max-w-xl mx-auto grid grid-cols-5 items-center h-16 px-2">
          {/* 1. Home */}
          <button
            type="button"
            onClick={() => setRoute('home')}
            aria-label="Beranda"
            className={`min-h-[44px] flex flex-col items-center justify-center transition-transform active:scale-90 cursor-pointer ${
              route === 'home' ? 'scale-110' : 'opacity-90 hover:opacity-100'
            }`}
          >
            <Home
              className="w-8 h-8"
              color="#34C2C1"
              fill={route === 'home' ? '#34C2C1' : 'none'}
              strokeWidth={2.3}
            />
          </button>

          {/* 2. Team Workspace */}
          <button
            type="button"
            onClick={() => setRoute('workspace')}
            aria-label="Team Workspace"
            className={`min-h-[44px] flex flex-col items-center justify-center transition-transform active:scale-90 cursor-pointer ${
              route === 'workspace' ? 'scale-110' : 'opacity-90 hover:opacity-100'
            }`}
          >
            <Users
              className="w-8 h-8"
              color="#34C2C1"
              fill={route === 'workspace' ? '#34C2C1' : 'none'}
              strokeWidth={2.3}
            />
          </button>

          {/* 3. Plus (+) Create Content */}
          <button
            type="button"
            onClick={() => handleOpenCreateContent()}
            aria-label="Buat Konten Baru"
            className="min-h-[44px] flex items-center justify-center transition-transform hover:scale-110 active:scale-90 cursor-pointer"
          >
            <div className="w-11 h-11 rounded-full bg-[#B5175E] text-[#FCFFE0] flex items-center justify-center shadow-md border-2 border-white">
              <Plus className="w-7 h-7" strokeWidth={3} />
            </div>
          </button>

          {/* 4. More (...) -> Chat, Settings & Features Menu */}
          <button
            type="button"
            onClick={() => setShowMoreMenu(true)}
            aria-label="Menu Lainnya, Obrolan & Pengaturan"
            className={`min-h-[44px] flex items-center justify-center transition-transform active:scale-90 cursor-pointer ${
              route === 'chat' || route === 'settings' ? 'scale-110' : ''
            }`}
          >
            <div className="w-9 h-9 rounded-full bg-[#34C2C1] flex items-center justify-center gap-1 shadow-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D1E86F]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#D1E86F]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#D1E86F]" />
            </div>
          </button>

          {/* 5. Profile Avatar */}
          <button
            type="button"
            onClick={() => setRoute('profile')}
            aria-label="Profil Pengguna"
            className={`min-h-[44px] flex items-center justify-center transition-transform active:scale-90 cursor-pointer ${
              route === 'profile' ? 'scale-110' : ''
            }`}
          >
            <AvatarDisplay
              photoUrl={userProfile.photoUrl}
              name={userProfile.name}
              size={38}
              className={route === 'profile' ? 'ring-2 ring-[#B5175E]' : ''}
            />
          </button>
        </div>
      </nav>

      {/* Interactive Feature Preview Pop-up Modal (Dashboard Folder Clicks) */}
      <FeaturePreviewModal
        feature={previewFeature}
        stats={previewStats}
        onClose={() => setPreviewFeature(null)}
        onOpenFeature={(feat) => {
          setPreviewFeature(null);
          if (feat === 'calendar') setRoute('calendar');
          if (feat === 'deadline') setRoute('deadline');
          if (feat === 'workspace') setRoute('workspace');
          if (feat === 'performance') setRoute('performance');
        }}
      />

      {/* Content Create / Edit / Review Modal */}
      <ContentModal
        open={contentModalOpen}
        user={userProfile}
        teams={teams}
        initialContent={editingContent}
        defaultDate={modalDefaultDate}
        defaultTeamId={modalDefaultTeamId}
        onClose={() => setContentModalOpen(false)}
      />

      {/* More Menu Pop-up (Obrolan & Teman, Pengaturan, Pintasan Fitur) */}
      <AnimatePresence>
        {showMoreMenu && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowMoreMenu(false)}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-[#2B192E]/40 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.88, y: 28 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 18 }}
              transition={{ type: 'spring', stiffness: 360, damping: 24 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-[#FCFFE0] rounded-[30px] p-5 shadow-2xl border-4 border-white space-y-2.5"
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-hellprint text-2xl text-[#B5175E]">Menu Publika</h3>
                <button
                  type="button"
                  onClick={() => setShowMoreMenu(false)}
                  className="w-9 h-9 rounded-full bg-white text-[#B5175E] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {[
                {
                  label: 'Obrolan & Teman (Email)',
                  sub: `${friends.length} teman · ${incomingInvites.length} undangan`,
                  icon: MessageCircle,
                  color: '#34C2C1',
                  target: 'chat' as AppRoute,
                },
                {
                  label: 'Content Calendar',
                  sub: 'Lihat jadwal kalender konten',
                  icon: CalendarDays,
                  color: '#B5B991',
                  target: 'calendar' as AppRoute,
                },
                {
                  label: 'Deadline Reminder',
                  sub: 'Pengingat tenggat publikasi',
                  icon: AlarmClock,
                  color: '#D1E86F',
                  target: 'deadline' as AppRoute,
                },
                {
                  label: 'Performance',
                  sub: 'Pantau produktivitas tim & konten',
                  icon: BarChart3,
                  color: '#34C2C1',
                  target: 'performance' as AppRoute,
                },
                {
                  label: 'Pengaturan Aplikasi',
                  sub: 'Notifikasi, zona waktu & panduan',
                  icon: Settings,
                  color: '#E84C98',
                  target: 'settings' as AppRoute,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.target}
                    type="button"
                    onClick={() => {
                      setShowMoreMenu(false);
                      setRoute(item.target);
                    }}
                    className="w-full text-left p-3 rounded-2xl bg-white hover:bg-[#ECFAAC]/60 border border-[#D1E86F] flex items-center gap-3.5 transition-transform hover:scale-[1.01] cursor-pointer"
                  >
                    <div
                      style={{ backgroundColor: item.color }}
                      className="w-10 h-10 rounded-full text-white flex items-center justify-center shrink-0 shadow-xs"
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-bwp text-lg text-[#B5175E] leading-tight">
                        {item.label}
                      </p>
                      <p className="font-silverstone text-xs text-[#6E495B]">{item.sub}</p>
                    </div>
                  </button>
                );
              })}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Notification Pop-up Modal */}
      <AnimatePresence>
        {showNotifModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowNotifModal(false)}
            className="fixed inset-0 z-50 flex items-start justify-end p-4 pt-16 bg-[#2B192E]/35 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: -12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: -10 }}
              transition={{ type: 'spring', stiffness: 360, damping: 24 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-[#FCFFE0] rounded-3xl p-5 shadow-2xl border-4 border-white space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-hellprint text-xl text-[#B5175E]">
                  Notifikasi ({notificationCount})
                </h3>
                <button
                  type="button"
                  onClick={() => setShowNotifModal(false)}
                  className="w-8 h-8 rounded-full bg-white text-[#B5175E] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {notificationCount === 0 ? (
                <p className="font-silverstone text-sm text-[#6E495B] py-4 text-center">
                  Semua beres! Tidak ada pengingat atau undangan baru saat ini.
                </p>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {incomingInvites.map((inv) => (
                    <button
                      key={inv.id}
                      type="button"
                      onClick={() => {
                        setShowNotifModal(false);
                        setRoute(inv.type === 'team' ? 'workspace' : 'chat');
                      }}
                      className="w-full text-left p-3 rounded-2xl bg-[#ECFAAC] border border-[#B5175E]/30 cursor-pointer"
                    >
                      <p className="font-silverstone text-xs font-bold text-[#B5175E]">
                        Undangan {inv.type === 'team' ? `Tim ${inv.teamName}` : 'Pertemanan'}
                      </p>
                      <p className="font-silverstone text-xs text-[#2B192E]">
                        Dari {inv.fromName} (@{inv.fromUsername})
                      </p>
                    </button>
                  ))}

                  {urgentDeadlines.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setShowNotifModal(false);
                        setRoute('deadline');
                      }}
                      className="w-full text-left p-3 rounded-2xl bg-white border border-[#34C2C1]/50 cursor-pointer"
                    >
                      <p className="font-silverstone text-xs font-bold text-[#34C2C1]">
                        Pengingat Deadline · {item.deadlineDate}
                      </p>
                      <p className="font-silverstone text-sm font-bold text-[#2B192E] truncate">
                        {item.title}
                      </p>
                      <p className="font-silverstone text-[11px] text-[#6E495B]">
                        {item.contentType} · {item.scheduledTime} WIB
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
