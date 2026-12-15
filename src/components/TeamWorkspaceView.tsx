import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus,
  Send,
  Mail,
  Check,
  X,
  Camera,
  UserPlus,
  MessageCircle,
  CalendarDays,
  Settings as SettingsIcon,
  Users,
  Trash2,
  Shield,
} from 'lucide-react';
import {
  ChatMessage,
  ContentItem,
  Invitation,
  STATUS_LABELS,
  Team,
  TEAM_ICON_PRESETS,
  TeamMember,
  UserProfile,
} from '../types/publika';
import {
  compressImageToDataUrl,
  createTeamWorkspace,
  removeTeamMember,
  respondToInvitation,
  sendEmailInvitation,
  sendTeamMessage,
  subscribeTeamMembers,
  subscribeTeamMessages,
  updateMemberRole,
  updateTeamSettings,
} from '../services/publikaService';
import {
  AvatarDisplay,
  ContentThumbnail,
  DottedFlowerOrnament,
  DottedSwirlCorner,
  TeamIconDisplay,
} from './WhimsyDecorations';

interface TeamWorkspaceViewProps {
  user: UserProfile;
  teams: Team[];
  teamContents: ContentItem[];
  incomingInvites: Invitation[];
  onRefreshTeams: () => Promise<void>;
  onOpenCreateContent: (teamId: string) => void;
  onOpenContentDetail: (item: ContentItem) => void;
  onBackHome: () => void;
}

export function TeamWorkspaceView({
  user,
  teams,
  teamContents,
  incomingInvites,
  onRefreshTeams,
  onOpenCreateContent,
  onOpenContentDetail,
  onBackHome,
}: TeamWorkspaceViewProps) {
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<'anggota' | 'konten' | 'obrolan' | 'pengaturan'>('anggota');

  // Create Team Modal
  const [showCreateTeam, setShowCreateTeam] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamDesc, setNewTeamDesc] = useState('');
  const [newIconType, setNewIconType] = useState<'preset' | 'image' | 'emoji'>('preset');
  const [newIconValue, setNewIconValue] = useState(TEAM_ICON_PRESETS[0].emoji);
  const [newIconBg, setNewIconBg] = useState(TEAM_ICON_PRESETS[0].bg);
  const [creatingTeam, setCreatingTeam] = useState(false);

  // Invite Member Modal
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviting, setInviting] = useState(false);
  const [inviteFeedback, setInviteFeedback] = useState('');

  // Team detail live data
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatText, setChatText] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Team settings edit state
  const [editTeamName, setEditTeamName] = useState('');
  const [editTeamDesc, setEditTeamDesc] = useState('');
  const [editIconType, setEditIconType] = useState<'preset' | 'image' | 'emoji'>('preset');
  const [editIconValue, setEditIconValue] = useState('✨');
  const [editIconBg, setEditIconBg] = useState('#34C2C1');
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState('');

  const selectedTeam = teams.find((t) => t.id === selectedTeamId) || null;
  const teamInvites = incomingInvites.filter((inv) => inv.type === 'team');

  useEffect(() => {
    if (!selectedTeamId) {
      setMembers([]);
      setMessages([]);
      return;
    }
    const unsubMem = subscribeTeamMembers(selectedTeamId, setMembers);
    const unsubMsg = subscribeTeamMessages(selectedTeamId, setMessages);
    return () => {
      unsubMem();
      unsubMsg();
    };
  }, [selectedTeamId]);

  useEffect(() => {
    if (selectedTeam) {
      setEditTeamName(selectedTeam.name);
      setEditTeamDesc(selectedTeam.description || '');
      setEditIconType(selectedTeam.iconType || 'preset');
      setEditIconValue(selectedTeam.iconValue || '✨');
      setEditIconBg(selectedTeam.iconBg || '#34C2C1');
      setSettingsMsg('');
    }
  }, [selectedTeam]);

  useEffect(() => {
    if (detailTab === 'obrolan') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, detailTab]);

  const isKetua = selectedTeam?.myRole === 'ketua';
  const currentTeamContents = teamContents.filter((c) => c.teamId === selectedTeamId);

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;
    setCreatingTeam(true);
    try {
      const id = await createTeamWorkspace(user, {
        name: newTeamName.trim(),
        description: newTeamDesc.trim(),
        iconType: newIconType,
        iconValue: newIconValue,
        iconBg: newIconBg,
      });
      setNewTeamName('');
      setNewTeamDesc('');
      setShowCreateTeam(false);
      await onRefreshTeams();
      setSelectedTeamId(id);
      setDetailTab('anggota');
    } finally {
      setCreatingTeam(false);
    }
  };

  const handleUploadTeamIcon = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'new' | 'edit'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressImageToDataUrl(file, 160);
    if (target === 'new') {
      setNewIconType('image');
      setNewIconValue(dataUrl);
    } else {
      setEditIconType('image');
      setEditIconValue(dataUrl);
    }
  };

  const handleSaveTeamSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeam || !editTeamName.trim()) return;
    setSavingSettings(true);
    setSettingsMsg('');
    try {
      await updateTeamSettings(selectedTeam.id, {
        name: editTeamName.trim(),
        description: editTeamDesc.trim(),
        iconType: editIconType,
        iconValue: editIconValue,
        iconBg: editIconBg,
      });
      await onRefreshTeams();
      setSettingsMsg('Profil dan ikon tim berhasil diperbarui!');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeam || !inviteEmail.trim()) return;
    setInviting(true);
    setInviteFeedback('');
    try {
      const res = await sendEmailInvitation(user, inviteEmail, 'team', {
        id: selectedTeam.id,
        name: selectedTeam.name,
      });
      setInviteEmail('');
      setInviteFeedback(
        res.recipientRegistered
          ? 'Undangan terkirim! Penerima bisa menerimanya di kotak masuk Publika mereka.'
          : 'Undangan tersimpan! Ketika pemilik email ini masuk ke Publika, undangan akan muncul otomatis.'
      );
    } catch {
      setInviteFeedback('Gagal mengirim undangan. Periksa format email.');
    } finally {
      setInviting(false);
    }
  };

  const handleRespondInvite = async (inv: Invitation, decision: 'accepted' | 'declined') => {
    await respondToInvitation(inv, user, decision);
    if (decision === 'accepted') {
      await onRefreshTeams();
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeamId || !chatText.trim()) return;
    const msg = chatText.trim();
    setChatText('');
    await sendTeamMessage(selectedTeamId, user, msg);
  };

  return (
    <div className="relative w-full min-h-[calc(100vh-132px)] bg-[#FCFFE0] overflow-hidden">
      <DottedSwirlCorner color="#34C2C1" className="w-28 sm:w-36 absolute top-0 left-0 opacity-80" />
      <DottedSwirlCorner color="#34C2C1" flip className="w-28 sm:w-36 absolute top-0 right-0 opacity-80" />

      {/* Stacked Folder Tab Header matching 6_63c0c49c.png & 5_7c78f738.png */}
      <div className="relative z-10 pt-4 max-w-6xl mx-auto px-0 sm:px-6">
        <div className="flex items-end">
          <button
            type="button"
            onClick={onBackHome}
            className="px-6 sm:px-8 py-2.5 bg-[#E84C98] rounded-t-[26px] border-t-4 border-[#ECFAAC] shadow-sm cursor-pointer"
          >
            <span className="font-bwp text-xl sm:text-2xl text-[#FCFFE0]">
              Team Workspace
            </span>
          </button>
          <div className="h-5 flex-1 bg-[#E84C98] rounded-tr-[24px] -ml-3 border-t-4 border-[#ECFAAC]" />
        </div>
      </div>

      {/* Deep Berry Pink Body */}
      <div className="relative z-10 max-w-6xl mx-auto sm:px-6 pb-8">
        <div className="bg-[#B5175E] rounded-b-3xl sm:rounded-3xl p-4 sm:p-7 shadow-lg border-t-4 border-[#E84C98] relative overflow-hidden min-h-[540px]">
          <DottedFlowerOrnament
            color="#F48FB1"
            className="w-24 h-20 absolute top-3 right-3 opacity-60"
          />

          {!selectedTeam ? (
            /* --- TEAM LIST VIEW (6_63c0c49c.png) --- */
            <div className="relative z-10">
              {/* Incoming Team Invitations */}
              {teamInvites.length > 0 && (
                <div className="mb-5 bg-[#FCFFE0] rounded-3xl p-4 shadow-md border-2 border-[#34C2C1]">
                  <p className="font-bwp text-lg text-[#B5175E] mb-2">
                    Undangan Tim Masuk ({teamInvites.length})
                  </p>
                  <div className="space-y-2">
                    {teamInvites.map((inv) => (
                      <div
                        key={inv.id}
                        className="bg-white rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 border border-[#D1E86F]"
                      >
                        <div>
                          <p className="font-silverstone text-sm font-bold text-[#2B192E]">
                            Undangan gabung ke <span className="text-[#B5175E]">{inv.teamName}</span>
                          </p>
                          <p className="font-silverstone text-xs text-[#6E495B]">
                            Dari {inv.fromName} (@{inv.fromUsername})
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleRespondInvite(inv, 'accepted')}
                            className="px-3.5 py-1.5 rounded-full bg-[#34C2C1] text-white font-bwp text-sm flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" /> Terima
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRespondInvite(inv, 'declined')}
                            className="px-3.5 py-1.5 rounded-full bg-[#FCE7F3] text-[#B5175E] font-bwp text-sm flex items-center gap-1 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" /> Tolak
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tim Kerja Tab Label matching 6_63c0c49c.png */}
              <div className="inline-block bg-[#EEFBAC] px-7 py-2.5 rounded-2xl shadow-sm mb-5">
                <h2 className="font-bwp text-2xl text-[#B5175E]">Tim Kerja</h2>
              </div>

              {teams.length === 0 ? (
                <div className="bg-[#EEFBAC] rounded-3xl p-7 text-center max-w-lg mx-auto my-6 shadow-md">
                  <p className="font-hellprint text-2xl text-[#B5175E] mb-2">
                    Belum Ada Tim Kerja
                  </p>
                  <p className="font-silverstone text-sm text-[#4A2538] mb-5">
                    Buat tim pertamamu untuk berkolaborasi, membagi tugas konten, berdiskusi di grup chat, dan menyetujui publikasi bersama.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowCreateTeam(true)}
                    className="px-6 py-3 rounded-full bg-[#B5175E] text-[#FCFFE0] font-bwp text-lg shadow-md cursor-pointer"
                  >
                    + Buat Tim Pertama
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {teams.map((team, idx) => (
                    <motion.button
                      key={team.id}
                      type="button"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      whileHover={{ y: -3, scale: 1.01 }}
                      whileTap={{ scale: 0.985 }}
                      onClick={() => {
                        setSelectedTeamId(team.id);
                        setDetailTab('anggota');
                      }}
                      className="w-full text-left bg-[#EEFBAC] rounded-3xl px-5 py-4 shadow-md flex items-center gap-4 hover:shadow-xl transition-all cursor-pointer"
                    >
                      <TeamIconDisplay
                        iconType={team.iconType}
                        iconValue={team.iconValue}
                        iconBg={team.iconBg}
                        name={team.name}
                        size={58}
                      />
                      <div className="min-w-0 flex-1">
                        <h3 className="font-hellprint text-xl sm:text-2xl text-[#B5175E] uppercase truncate">
                          {team.name}
                        </h3>
                        <p className="font-lambada text-xs sm:text-sm text-[#E84C98] font-bold tracking-wide mt-0.5 uppercase">
                          {team.memberCount || 1} ANGGOTA • {team.workspaceCount || 1} RUANG KERJA
                        </p>
                      </div>
                    </motion.button>
                  ))}
                </div>
              )}

              {/* Tambah Tim White Button matching 6_63c0c49c.png */}
              <div className="mt-7 flex justify-end">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setShowCreateTeam(true)}
                  className="px-8 py-3 rounded-full bg-white text-[#B5175E] font-bwp text-xl shadow-lg hover:bg-[#FCFFE0] cursor-pointer"
                >
                  Tambah Tim
                </motion.button>
              </div>
            </div>
          ) : (
            /* --- TEAM DETAIL VIEW (5_7c78f738.png) --- */
            <div className="relative z-10">
              {/* Yellow BACK Button matching 5_7c78f738.png */}
              <motion.button
                type="button"
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedTeamId(null)}
                className="px-5 py-1.5 rounded-full bg-[#FFE152] text-[#1E293B] font-silverstone font-extrabold text-sm tracking-wider shadow-sm mb-4 inline-flex items-center gap-1 cursor-pointer"
              >
                BACK ◀
              </motion.button>

              {/* Team Summary Banner with customizable group-chat icon */}
              <div className="bg-[#EEFBAC] rounded-3xl p-4 sm:p-5 shadow-md flex items-center gap-4 mb-5">
                <button
                  type="button"
                  onClick={() => {
                    if (isKetua) setDetailTab('pengaturan');
                  }}
                  title={isKetua ? 'Ubah ikon grup tim' : selectedTeam.name}
                  className="relative group shrink-0 cursor-pointer"
                >
                  <TeamIconDisplay
                    iconType={selectedTeam.iconType}
                    iconValue={selectedTeam.iconValue}
                    iconBg={selectedTeam.iconBg}
                    name={selectedTeam.name}
                    size={64}
                  />
                  {isKetua && (
                    <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#B5175E] text-white flex items-center justify-center shadow-sm">
                      <Camera className="w-3.5 h-3.5" />
                    </span>
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  <h2 className="font-hellprint text-2xl sm:text-3xl text-[#B5175E] uppercase truncate">
                    {selectedTeam.name}
                  </h2>
                  <p className="font-lambada text-xs sm:text-sm text-[#E84C98] font-bold uppercase">
                    {members.length} ANGGOTA • {selectedTeam.workspaceCount || 1} RUANG KERJA
                    {selectedTeam.myRole === 'ketua' ? ' • KETUA TIM' : ' • STAFF'}
                  </p>
                  {selectedTeam.description && (
                    <p className="font-silverstone text-xs text-[#4A2538] mt-1 truncate">
                      {selectedTeam.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Navigation Tabs (Anggota, Konten, Obrolan, Pengaturan) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
                {[
                  { id: 'anggota', label: 'Anggota', icon: Users },
                  { id: 'konten', label: 'Konten', icon: CalendarDays },
                  { id: 'obrolan', label: 'Obrolan Tim', icon: MessageCircle },
                  { id: 'pengaturan', label: 'Pengaturan', icon: SettingsIcon },
                ].map((t) => {
                  const Icon = t.icon;
                  const active = detailTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setDetailTab(t.id as typeof detailTab)}
                      className={`py-2.5 px-3 rounded-t-2xl rounded-b-lg font-bwp text-lg sm:text-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        active
                          ? 'bg-[#EEFBAC] text-[#B5175E] shadow-md -translate-y-0.5'
                          : 'bg-[#EEFBAC]/75 text-[#B5175E]/80 hover:bg-[#EEFBAC]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Tab Content Area */}
              {detailTab === 'anggota' && (
                <div>
                  <div className="bg-[#EEFBAC] rounded-3xl p-4 sm:p-5 shadow-md space-y-3">
                    {members.map((m) => (
                      <div
                        key={m.uid}
                        className="flex items-center justify-between gap-3 py-2 border-b border-[#B5175E]/10 last:border-b-0"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <AvatarDisplay photoUrl={m.photoUrl} name={m.name} size={48} />
                          <div className="min-w-0">
                            <p className="font-lambada text-lg sm:text-xl text-[#2B192E] truncate">
                              {m.name}
                            </p>
                            <p className="font-lambada text-xs sm:text-sm text-[#E84C98] font-bold uppercase">
                              {m.role === 'ketua' ? 'Ketua Tim' : 'Staff'} · @{m.username}
                            </p>
                          </div>
                        </div>

                        {isKetua && m.uid !== selectedTeam.ownerUid && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                updateMemberRole(
                                  selectedTeam.id,
                                  m.uid,
                                  m.role === 'ketua' ? 'staff' : 'ketua'
                                )
                              }
                              title="Ubah peran"
                              className="px-2.5 py-1 rounded-full bg-white text-[#B5175E] font-silverstone text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Shield className="w-3 h-3" />
                              {m.role === 'ketua' ? 'Jadikan Staff' : 'Jadikan Ketua'}
                            </button>
                            <button
                              type="button"
                              onClick={() => removeTeamMember(selectedTeam.id, m.uid)}
                              title="Keluarkan anggota"
                              className="w-8 h-8 rounded-full bg-[#FCE7F3] text-[#B5175E] flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {isKetua && (
                    <div className="mt-5 flex justify-end">
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => {
                          setInviteFeedback('');
                          setShowInviteModal(true);
                        }}
                        className="px-7 py-3 rounded-full bg-white text-[#B5175E] font-bwp text-xl shadow-lg flex items-center gap-2 cursor-pointer"
                      >
                        <UserPlus className="w-5 h-5" />
                        Tambah Anggota
                      </motion.button>
                    </div>
                  )}
                </div>
              )}

              {detailTab === 'konten' && (
                <div className="bg-[#EEFBAC] rounded-3xl p-4 sm:p-5 shadow-md">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                      <h3 className="font-hellprint text-xl text-[#B5175E]">
                        Konten & Approval Tim
                      </h3>
                      <p className="font-silverstone text-xs text-[#4A2538]">
                        {isKetua
                          ? 'Sebagai Ketua Tim, kamu dapat memberi revisi, menyetujui, dan mempublikasikan konten.'
                          : 'Buat rancangan konten dan kirim ke Ketua Tim untuk direview.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenCreateContent(selectedTeam.id)}
                      className="px-4 py-2 rounded-full bg-[#B5175E] text-[#FCFFE0] font-bwp text-base flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> Buat Konten Tim
                    </button>
                  </div>

                  {currentTeamContents.length === 0 ? (
                    <p className="font-silverstone text-sm text-[#4A2538] text-center py-6">
                      Belum ada konten di tim ini. Mulai buat konten bersama!
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {currentTeamContents.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onOpenContentDetail(item)}
                          className="text-left bg-white rounded-2xl p-3.5 border-2 border-[#34C2C1]/40 hover:border-[#B5175E] flex items-center gap-3 shadow-xs transition-all cursor-pointer"
                        >
                          <ContentThumbnail
                            thumbnailKey={item.thumbnailKey}
                            platform={item.platform}
                            title={item.title}
                            className="w-16 h-16"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-lambada text-xs font-bold text-[#34C2C1] truncate">
                                {item.contentType}
                              </span>
                              <span
                                style={{
                                  backgroundColor: STATUS_LABELS[item.status].bg,
                                  color: STATUS_LABELS[item.status].color,
                                }}
                                className="px-2 py-0.5 rounded-full font-silverstone text-[10px] font-bold shrink-0"
                              >
                                {STATUS_LABELS[item.status].label}
                              </span>
                            </div>
                            <p className="font-silverstone text-sm font-bold text-[#2B192E] truncate mt-0.5">
                              {item.title}
                            </p>
                            <p className="font-silverstone text-xs text-[#6E495B] mt-0.5 tabular-nums">
                              PJ: {item.assigneeName} · {item.scheduledDate} {item.scheduledTime}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {detailTab === 'obrolan' && (
                <div className="bg-[#FCFFE0] rounded-3xl p-4 sm:p-5 shadow-md flex flex-col h-[390px]">
                  <div className="flex items-center gap-3 pb-3 border-b border-[#D1E86F]">
                    <TeamIconDisplay
                      iconType={selectedTeam.iconType}
                      iconValue={selectedTeam.iconValue}
                      iconBg={selectedTeam.iconBg}
                      name={selectedTeam.name}
                      size={38}
                    />
                    <div>
                      <h3 className="font-bwp text-lg text-[#B5175E] leading-none">
                        Grup Chat {selectedTeam.name}
                      </h3>
                      <p className="font-silverstone text-[11px] text-[#6E495B] mt-0.5">
                        {members.length} anggota terhubung
                      </p>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto py-3 space-y-2.5 pr-1">
                    {messages.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center text-[#6E495B]">
                        <MessageCircle className="w-8 h-8 text-[#34C2C1] mb-1.5" />
                        <p className="font-silverstone text-sm">
                          Belum ada obrolan tim. Sapa rekan timmu sekarang!
                        </p>
                      </div>
                    ) : (
                      messages.map((m) => {
                        const isMine = m.senderUid === user.uid;
                        return (
                          <div
                            key={m.id}
                            className={`flex items-end gap-2 ${isMine ? 'justify-end' : 'justify-start'}`}
                          >
                            {!isMine && (
                              <AvatarDisplay
                                photoUrl={m.senderPhotoUrl}
                                name={m.senderName}
                                size={30}
                              />
                            )}
                            <div
                              className={`max-w-[75%] rounded-2xl px-3.5 py-2 shadow-xs ${
                                isMine
                                  ? 'bg-[#B5175E] text-[#FCFFE0] rounded-br-sm'
                                  : 'bg-white text-[#2B192E] border border-[#D1E86F] rounded-bl-sm'
                              }`}
                            >
                              {!isMine && (
                                <p className="font-silverstone text-[11px] font-bold text-[#34C2C1]">
                                  {m.senderName}
                                </p>
                              )}
                              <p className="font-silverstone text-sm break-words">{m.text}</p>
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  <form onSubmit={handleSendChat} className="pt-2 flex items-center gap-2">
                    <input
                      type="text"
                      value={chatText}
                      onChange={(e) => setChatText(e.target.value)}
                      placeholder="Tulis pesan ke grup tim..."
                      className="flex-1 px-4 py-2.5 rounded-full bg-white border-2 border-[#D1E86F] focus:border-[#34C2C1] focus:outline-none font-silverstone text-sm"
                    />
                    <button
                      type="submit"
                      aria-label="Kirim pesan tim"
                      className="w-11 h-11 rounded-full bg-[#34C2C1] text-white flex items-center justify-center shadow-md hover:brightness-95 active:scale-95 transition-transform cursor-pointer shrink-0"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </div>
              )}

              {detailTab === 'pengaturan' && (
                <form
                  onSubmit={handleSaveTeamSettings}
                  className="bg-[#EEFBAC] rounded-3xl p-5 shadow-md space-y-4"
                >
                  <h3 className="font-hellprint text-xl text-[#B5175E]">
                    Pengaturan & Ikon Grup Tim
                  </h3>

                  {/* Group Icon Picker like Group Chat */}
                  <div className="bg-white/80 rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-4">
                    <TeamIconDisplay
                      iconType={editIconType}
                      iconValue={editIconValue}
                      iconBg={editIconBg}
                      name={editTeamName}
                      size={72}
                    />
                    <div className="flex-1 space-y-2 w-full">
                      <p className="font-silverstone text-xs font-bold text-[#4A2538]">
                        Pilih Ikon Grup atau Upload Foto Tim
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {TEAM_ICON_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            disabled={!isKetua}
                            onClick={() => {
                              setEditIconType('preset');
                              setEditIconValue(preset.emoji);
                              setEditIconBg(preset.bg);
                            }}
                            style={{ backgroundColor: preset.bg }}
                            className={`w-9 h-9 rounded-full flex items-center justify-center text-lg border-2 cursor-pointer ${
                              editIconType !== 'image' && editIconValue === preset.emoji
                                ? 'border-[#B5175E] scale-110'
                                : 'border-white'
                            }`}
                          >
                            {preset.emoji}
                          </button>
                        ))}
                        {isKetua && (
                          <label className="px-3 py-1.5 rounded-full bg-[#34C2C1] text-white font-silverstone text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
                            <Camera className="w-3.5 h-3.5" /> Upload Foto
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleUploadTeamIcon(e, 'edit')}
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-silverstone text-xs font-bold text-[#4A2538] mb-1">
                        Nama Tim
                      </label>
                      <input
                        type="text"
                        disabled={!isKetua}
                        value={editTeamName}
                        onChange={(e) => setEditTeamName(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-2xl bg-white border-2 border-[#D1E86F] font-silverstone text-sm font-bold text-[#2B192E]"
                      />
                    </div>
                    <div>
                      <label className="block font-silverstone text-xs font-bold text-[#4A2538] mb-1">
                        Deskripsi Singkat
                      </label>
                      <input
                        type="text"
                        disabled={!isKetua}
                        value={editTeamDesc}
                        onChange={(e) => setEditTeamDesc(e.target.value)}
                        placeholder="Contoh: Tim sosial media kampanye Q1"
                        className="w-full px-4 py-2.5 rounded-2xl bg-white border-2 border-[#D1E86F] font-silverstone text-sm text-[#2B192E]"
                      />
                    </div>
                  </div>

                  {settingsMsg && (
                    <p className="font-silverstone text-xs font-bold text-[#0F766E] bg-[#CCFBF1] p-3 rounded-2xl">
                      {settingsMsg}
                    </p>
                  )}

                  {isKetua ? (
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={savingSettings}
                        className="px-6 py-2.5 rounded-full bg-[#B5175E] text-[#FCFFE0] font-bwp text-lg shadow-md cursor-pointer"
                      >
                        {savingSettings ? 'Menyimpan...' : 'Simpan Perubahan'}
                      </button>
                    </div>
                  ) : (
                    <p className="font-silverstone text-xs text-[#6E495B]">
                      Hanya Ketua Tim yang dapat mengubah nama dan ikon tim.
                    </p>
                  )}
                </form>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Create Team Modal */}
      <AnimatePresence>
        {showCreateTeam && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowCreateTeam(false)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2B192E]/45 backdrop-blur-sm"
          >
            <motion.form
              initial={{ scale: 0.86, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleCreateTeam}
              className="w-full max-w-md bg-[#FCFFE0] rounded-3xl p-6 shadow-2xl border-4 border-white space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-hellprint text-2xl text-[#B5175E]">Buat Tim Kerja Baru</h3>
                <button
                  type="button"
                  onClick={() => setShowCreateTeam(false)}
                  className="w-9 h-9 rounded-full bg-white text-[#B5175E] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-4 bg-white p-3.5 rounded-2xl border border-[#D1E86F]">
                <TeamIconDisplay
                  iconType={newIconType}
                  iconValue={newIconValue}
                  iconBg={newIconBg}
                  name={newTeamName}
                  size={60}
                />
                <div className="flex-1">
                  <p className="font-silverstone text-xs font-bold text-[#4A2538] mb-1.5">
                    Ikon Grup Tim
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {TEAM_ICON_PRESETS.slice(0, 6).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setNewIconType('preset');
                          setNewIconValue(p.emoji);
                          setNewIconBg(p.bg);
                        }}
                        style={{ backgroundColor: p.bg }}
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-sm border-2 cursor-pointer ${
                          newIconType !== 'image' && newIconValue === p.emoji
                            ? 'border-[#B5175E]'
                            : 'border-white'
                        }`}
                      >
                        {p.emoji}
                      </button>
                    ))}
                    <label className="px-2.5 py-1 rounded-full bg-[#34C2C1] text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1">
                      <Camera className="w-3 h-3" /> Foto
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleUploadTeamIcon(e, 'new')}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-silverstone text-xs font-bold text-[#4A2538] mb-1">
                  Nama Tim
                </label>
                <input
                  type="text"
                  required
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  placeholder="Contoh: Tim Mafia Imut"
                  className="w-full px-4 py-2.5 rounded-2xl bg-white border-2 border-[#D1E86F] font-silverstone text-sm font-bold"
                />
              </div>

              <div>
                <label className="block font-silverstone text-xs font-bold text-[#4A2538] mb-1">
                  Deskripsi (Opsional)
                </label>
                <input
                  type="text"
                  value={newTeamDesc}
                  onChange={(e) => setNewTeamDesc(e.target.value)}
                  placeholder="Contoh: Pengelola konten Reels & TikTok"
                  className="w-full px-4 py-2.5 rounded-2xl bg-white border-2 border-[#D1E86F] font-silverstone text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={creatingTeam}
                className="w-full py-3 rounded-full bg-[#B5175E] text-[#FCFFE0] font-bwp text-lg shadow-md cursor-pointer"
              >
                {creatingTeam ? 'Membuat Tim...' : 'Buat Tim Sekarang'}
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Invite Member Modal */}
      <AnimatePresence>
        {showInviteModal && selectedTeam && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowInviteModal(false)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2B192E]/45 backdrop-blur-sm"
          >
            <motion.form
              initial={{ scale: 0.86, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSendInvite}
              className="w-full max-w-md bg-[#FCFFE0] rounded-3xl p-6 shadow-2xl border-4 border-white space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-hellprint text-2xl text-[#B5175E]">Undang Anggota via Email</h3>
                <button
                  type="button"
                  onClick={() => setShowInviteModal(false)}
                  className="w-9 h-9 rounded-full bg-white text-[#B5175E] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="font-silverstone text-xs text-[#4A2538]">
                Masukkan email rekanmu untuk mengundangnya bergabung ke{' '}
                <strong>{selectedTeam.name}</strong> dan terhubung untuk chatting.
              </p>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#34C2C1] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="rekan@email.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border-2 border-[#D1E86F] font-silverstone text-sm"
                />
              </div>

              {inviteFeedback && (
                <p className="font-silverstone text-xs font-bold text-[#0F766E] bg-[#CCFBF1] p-3 rounded-2xl">
                  {inviteFeedback}
                </p>
              )}

              <button
                type="submit"
                disabled={inviting}
                className="w-full py-3 rounded-full bg-[#B5175E] text-[#FCFFE0] font-bwp text-lg shadow-md cursor-pointer"
              >
                {inviting ? 'Mengirim Undangan...' : 'Kirim Undangan Email'}
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
