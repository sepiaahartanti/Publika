import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Calendar,
  Clock,
  Bell,
  Trash2,
  Send,
  CheckCircle2,
  RotateCcw,
  Upload,
} from 'lucide-react';
import {
  ContentComment,
  ContentItem,
  ContentStatus,
  Platform,
  PLATFORM_CONTENT_TYPES,
  STATUS_LABELS,
  Team,
  TeamMember,
  THUMBNAIL_PRESETS,
  UserProfile,
} from '../types/publika';
import {
  addContentComment,
  compressImageToDataUrl,
  deletePersonalContent,
  deleteTeamContent,
  savePersonalContent,
  saveTeamContent,
  subscribeContentComments,
  subscribeTeamMembers,
} from '../services/publikaService';
import { ContentThumbnail } from './WhimsyDecorations';

interface ContentModalProps {
  open: boolean;
  user: UserProfile;
  teams: Team[];
  initialContent: ContentItem | null;
  defaultDate?: string;
  defaultTeamId?: string;
  onClose: () => void;
}

const PLATFORMS: Platform[] = ['Instagram', 'TikTok', 'X', 'YouTube'];

export function ContentModal({
  open,
  user,
  teams,
  initialContent,
  defaultDate,
  defaultTeamId,
  onClose,
}: ContentModalProps) {
  const isEditing = Boolean(initialContent);
  const todayStr = '2026-12-16';

  const [scopeType, setScopeType] = useState<'personal' | 'team'>('personal');
  const [teamId, setTeamId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [platform, setPlatform] = useState<Platform>(user.defaultPlatform || 'Instagram');
  const [contentType, setContentType] = useState<string>(
    PLATFORM_CONTENT_TYPES[user.defaultPlatform || 'Instagram'][0]
  );
  const [scheduledDate, setScheduledDate] = useState(defaultDate || todayStr);
  const [scheduledTime, setScheduledTime] = useState('17:00');
  const [deadlineDate, setDeadlineDate] = useState(defaultDate || todayStr);
  const [status, setStatus] = useState<ContentStatus>('draft');
  const [revisionNote, setRevisionNote] = useState('');
  const [thumbnailKey, setThumbnailKey] = useState('thumb:reels-phone');
  const [assigneeUid, setAssigneeUid] = useState(user.uid);
  const [assigneeName, setAssigneeName] = useState(user.name);
  const [reminderEnabled, setReminderEnabled] = useState(true);

  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [comments, setComments] = useState<ContentComment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    if (initialContent) {
      setScopeType(initialContent.scopeType);
      setTeamId(initialContent.teamId || '');
      setTitle(initialContent.title);
      setCaption(initialContent.caption || '');
      setPlatform(initialContent.platform);
      setContentType(initialContent.contentType);
      setScheduledDate(initialContent.scheduledDate);
      setScheduledTime(initialContent.scheduledTime);
      setDeadlineDate(initialContent.deadlineDate);
      setStatus(initialContent.status);
      setRevisionNote(initialContent.revisionNote || '');
      setThumbnailKey(initialContent.thumbnailKey || 'thumb:reels-phone');
      setAssigneeUid(initialContent.assigneeUid);
      setAssigneeName(initialContent.assigneeName);
      setReminderEnabled(initialContent.reminderEnabled);
    } else {
      const useTeam = Boolean(defaultTeamId && teams.some((t) => t.id === defaultTeamId));
      setScopeType(useTeam ? 'team' : 'personal');
      setTeamId(useTeam ? defaultTeamId! : teams[0]?.id || '');
      setTitle('');
      setCaption('');
      const defPlat = user.defaultPlatform || 'Instagram';
      setPlatform(defPlat);
      setContentType(PLATFORM_CONTENT_TYPES[defPlat][0]);
      setScheduledDate(defaultDate || todayStr);
      setScheduledTime('17:00');
      setDeadlineDate(defaultDate || todayStr);
      setStatus('draft');
      setRevisionNote('');
      setThumbnailKey('thumb:reels-phone');
      setAssigneeUid(user.uid);
      setAssigneeName(user.name);
      setReminderEnabled(true);
    }
  }, [open, initialContent, defaultDate, defaultTeamId, teams, user]);

  useEffect(() => {
    if (!open || scopeType !== 'team' || !teamId) {
      setTeamMembers([]);
      return;
    }
    const unsub = subscribeTeamMembers(teamId, setTeamMembers);
    return () => unsub();
  }, [open, scopeType, teamId]);

  useEffect(() => {
    if (!open || !initialContent || initialContent.scopeType !== 'team' || !initialContent.teamId) {
      setComments([]);
      return;
    }
    const unsub = subscribeContentComments(initialContent.teamId, initialContent.id, setComments);
    return () => unsub();
  }, [open, initialContent]);

  const currentTeam = teams.find((t) => t.id === teamId);
  const isKetua = scopeType === 'personal' || currentTeam?.myRole === 'ketua';

  const handlePlatformChange = (p: Platform) => {
    setPlatform(p);
    setContentType(PLATFORM_CONTENT_TYPES[p][0]);
  };

  const handleUploadThumbnail = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 200);
      setThumbnailKey(dataUrl);
    } catch {
      setErrorMsg('Gagal mengunggah thumbnail. Gunakan gambar JPG/PNG.');
    }
  };

  const handleSave = async (overrideStatus?: ContentStatus) => {
    if (!title.trim()) {
      setErrorMsg('Judul konten wajib diisi.');
      return;
    }
    if (scopeType === 'team' && !teamId) {
      setErrorMsg('Pilih tim terlebih dahulu atau ubah ke Jadwal Pribadi.');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    const nextStatus = overrideStatus || status;

    try {
      if (scopeType === 'personal') {
        await savePersonalContent(
          user.uid,
          user.name,
          {
            id: initialContent?.id,
            title,
            caption,
            platform,
            contentType,
            scheduledDate,
            scheduledTime,
            deadlineDate,
            status: nextStatus,
            revisionNote,
            thumbnailKey,
            reminderEnabled,
          },
          !isEditing
        );
      } else {
        const chosenMember = teamMembers.find((m) => m.uid === assigneeUid);
        await saveTeamContent(
          teamId,
          user.uid,
          {
            id: initialContent?.id,
            title,
            caption,
            platform,
            contentType,
            scheduledDate,
            scheduledTime,
            deadlineDate,
            status: nextStatus,
            revisionNote,
            thumbnailKey,
            assigneeUid: chosenMember?.uid || assigneeUid || user.uid,
            assigneeName: chosenMember?.name || assigneeName || user.name,
            reminderEnabled,
          },
          !isEditing,
          Boolean(isKetua)
        );
      }
      onClose();
    } catch {
      setErrorMsg('Gagal menyimpan konten. Pastikan koneksi aktif dan kolom valid.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!initialContent) return;
    setSaving(true);
    try {
      if (initialContent.scopeType === 'personal') {
        await deletePersonalContent(user.uid, initialContent.id);
      } else if (initialContent.teamId) {
        await deleteTeamContent(initialContent.teamId, initialContent.id);
      }
      onClose();
    } catch {
      setErrorMsg('Tidak dapat menghapus konten ini.');
    } finally {
      setSaving(false);
    }
  };

  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || !initialContent?.teamId) return;
    const text = commentText.trim();
    setCommentText('');
    await addContentComment(initialContent.teamId, initialContent.id, user, text);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#2B192E]/45 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 12 }}
            transition={{ type: 'spring', stiffness: 360, damping: 25 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#FCFFE0] rounded-[30px] p-5 sm:p-7 shadow-2xl border-4 border-white"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between mb-4 pb-3 border-b-2 border-[#D1E86F]">
              <div>
                <h2 className="font-hellprint text-2xl text-[#B5175E]">
                  {isEditing ? 'Detail & Jadwal Konten' : 'Buat Jadwal Konten'}
                </h2>
                {isEditing && (
                  <span
                    style={{
                      backgroundColor: STATUS_LABELS[status].bg,
                      color: STATUS_LABELS[status].color,
                    }}
                    className="inline-block mt-1 px-3 py-0.5 rounded-full font-silverstone text-xs font-bold"
                  >
                    {STATUS_LABELS[status].label}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-10 h-10 rounded-full bg-white text-[#B5175E] flex items-center justify-center shadow-sm hover:bg-[#FCE7F3] cursor-pointer"
                aria-label="Tutup modal konten"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Mode: Pribadi (Individu) vs Tim */}
              {!isEditing && (
                <div className="grid grid-cols-2 gap-2 p-1.5 bg-white rounded-full border-2 border-[#D1E86F]">
                  <button
                    type="button"
                    onClick={() => setScopeType('personal')}
                    className={`py-2 rounded-full font-bwp text-base transition-all cursor-pointer ${
                      scopeType === 'personal'
                        ? 'bg-[#34C2C1] text-[#FCFFE0] shadow-sm'
                        : 'text-[#6E495B]'
                    }`}
                  >
                    Jadwal Pribadi
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setScopeType('team');
                      if (!teamId && teams[0]) setTeamId(teams[0].id);
                    }}
                    className={`py-2 rounded-full font-bwp text-base transition-all cursor-pointer ${
                      scopeType === 'team'
                        ? 'bg-[#B5175E] text-[#FCFFE0] shadow-sm'
                        : 'text-[#6E495B]'
                    }`}
                  >
                    Team Workspace ({teams.length})
                  </button>
                </div>
              )}

              {scopeType === 'team' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white/80 p-3.5 rounded-2xl border border-[#E84C98]/40">
                  <div>
                    <label className="block font-silverstone text-xs font-bold text-[#B5175E] mb-1">
                      Pilih Tim Kerja
                    </label>
                    {teams.length === 0 ? (
                      <p className="font-silverstone text-xs text-[#6E495B]">
                        Belum ada tim. Buat tim dulu di menu Team Workspace.
                      </p>
                    ) : (
                      <select
                        disabled={isEditing}
                        value={teamId}
                        onChange={(e) => setTeamId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#FCFFE0] border border-[#D1E86F] font-silverstone text-sm font-semibold text-[#2B192E]"
                      >
                        {teams.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                  <div>
                    <label className="block font-silverstone text-xs font-bold text-[#B5175E] mb-1">
                      Penanggung Jawab
                    </label>
                    <select
                      disabled={!isKetua && isEditing}
                      value={assigneeUid}
                      onChange={(e) => {
                        const m = teamMembers.find((x) => x.uid === e.target.value);
                        setAssigneeUid(e.target.value);
                        if (m) setAssigneeName(m.name);
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-[#FCFFE0] border border-[#D1E86F] font-silverstone text-sm font-semibold text-[#2B192E]"
                    >
                      {teamMembers.length === 0 ? (
                        <option value={user.uid}>{user.name}</option>
                      ) : (
                        teamMembers.map((m) => (
                          <option key={m.uid} value={m.uid}>
                            {m.name} ({m.role === 'ketua' ? 'Ketua Tim' : 'Staff'})
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                </div>
              )}

              {/* Platform Selection: TikTok, Instagram, X, YouTube */}
              <div>
                <label className="block font-silverstone text-xs font-bold text-[#4A2538] mb-1.5">
                  Platform Media Sosial
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {PLATFORMS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => handlePlatformChange(p)}
                      className={`py-2.5 px-2 rounded-2xl font-bwp text-base transition-all cursor-pointer border-2 ${
                        platform === p
                          ? 'bg-[#B5175E] text-[#FCFFE0] border-[#B5175E] shadow-md scale-[1.02]'
                          : 'bg-white text-[#4A2538] border-[#D1E86F] hover:border-[#34C2C1]'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dynamic Content Type Selection */}
              <div>
                <label className="block font-silverstone text-xs font-bold text-[#4A2538] mb-1.5">
                  Jenis Konten ({platform})
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PLATFORM_CONTENT_TYPES[platform].map((ct) => (
                    <button
                      key={ct}
                      type="button"
                      onClick={() => setContentType(ct)}
                      className={`py-2 px-2.5 rounded-xl font-silverstone text-xs font-bold transition-all cursor-pointer border ${
                        contentType === ct
                          ? 'bg-[#34C2C1] text-[#FCFFE0] border-[#34C2C1] shadow-sm'
                          : 'bg-white text-[#4A2538] border-[#D1E86F] hover:bg-[#ECFAAC]/50'
                      }`}
                    >
                      {ct.replace(`${platform} `, '')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Title & Caption */}
              <div className="space-y-3">
                <div>
                  <label className="block font-silverstone text-xs font-bold text-[#4A2538] mb-1">
                    Judul Konten
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Contoh: Tips Produktif ala Gen Z"
                    className="w-full px-4 py-2.5 rounded-2xl bg-white border-2 border-[#D1E86F] focus:border-[#34C2C1] focus:outline-none font-silverstone text-sm font-semibold text-[#2B192E]"
                  />
                </div>
                <div>
                  <label className="block font-silverstone text-xs font-bold text-[#4A2538] mb-1">
                    Konsep / Caption / Brief
                  </label>
                  <textarea
                    rows={3}
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    placeholder="Tulis rincian naskah, hook, atau catatan produksi..."
                    className="w-full px-4 py-2.5 rounded-2xl bg-white border-2 border-[#D1E86F] focus:border-[#34C2C1] focus:outline-none font-silverstone text-sm text-[#2B192E]"
                  />
                </div>
              </div>

              {/* Dates & Time */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="flex items-center gap-1 font-silverstone text-xs font-bold text-[#4A2538] mb-1">
                    <Calendar className="w-3.5 h-3.5 text-[#B5175E]" /> Tanggal Publikasi
                  </label>
                  <input
                    type="date"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-2xl bg-white border-2 border-[#D1E86F] font-silverstone text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1 font-silverstone text-xs font-bold text-[#4A2538] mb-1">
                    <Clock className="w-3.5 h-3.5 text-[#34C2C1]" /> Jam Tayang
                  </label>
                  <input
                    type="time"
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-2xl bg-white border-2 border-[#D1E86F] font-silverstone text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1 font-silverstone text-xs font-bold text-[#4A2538] mb-1">
                    <Bell className="w-3.5 h-3.5 text-[#E84C98]" /> Batas Deadline
                  </label>
                  <input
                    type="date"
                    value={deadlineDate}
                    onChange={(e) => setDeadlineDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-2xl bg-white border-2 border-[#D1E86F] font-silverstone text-sm tabular-nums"
                  />
                </div>
              </div>

              {/* Thumbnail Picker & Reminder */}
              <div className="bg-white/80 rounded-2xl p-3.5 border border-[#D1E86F] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <ContentThumbnail
                    thumbnailKey={thumbnailKey}
                    platform={platform}
                    title={title || contentType}
                    className="w-14 h-14"
                  />
                  <div>
                    <p className="font-silverstone text-xs font-bold text-[#4A2538] mb-1">
                      Visual Sampul Konten
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {THUMBNAIL_PRESETS.slice(0, 4).map((tp) => (
                        <button
                          key={tp.id}
                          type="button"
                          onClick={() => setThumbnailKey(tp.id)}
                          className={`px-2 py-1 rounded-lg text-[11px] font-silverstone font-bold cursor-pointer ${
                            thumbnailKey === tp.id
                              ? 'bg-[#B5175E] text-white'
                              : 'bg-[#FCFFE0] text-[#4A2538]'
                          }`}
                        >
                          {tp.label}
                        </button>
                      ))}
                      <label className="px-2 py-1 rounded-lg text-[11px] font-silverstone font-bold bg-[#34C2C1] text-white cursor-pointer inline-flex items-center gap-1">
                        <Upload className="w-3 h-3" /> Upload
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleUploadThumbnail}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <label className="flex items-center gap-2 font-silverstone text-xs font-bold text-[#4A2538] cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={reminderEnabled}
                    onChange={(e) => setReminderEnabled(e.target.checked)}
                    className="w-4 h-4 accent-[#B5175E]"
                  />
                  Aktifkan Pengingat
                </label>
              </div>

              {/* Ketua Tim Revision Note (if Team) */}
              {scopeType === 'team' && isKetua && (
                <div>
                  <label className="block font-silverstone text-xs font-bold text-[#B5175E] mb-1">
                    Catatan Revisi / Masukan Ketua Tim
                  </label>
                  <input
                    type="text"
                    value={revisionNote}
                    onChange={(e) => setRevisionNote(e.target.value)}
                    placeholder="Contoh: Perbaiki hook 3 detik pertama agar lebih menarik"
                    className="w-full px-3.5 py-2 rounded-2xl bg-white border border-[#E84C98]/50 font-silverstone text-sm"
                  />
                </div>
              )}

              {scopeType === 'team' && !isKetua && revisionNote && (
                <div className="rounded-2xl bg-[#FCE7F3] border border-[#E84C98] p-3">
                  <p className="font-silverstone text-xs font-bold text-[#B5175E]">
                    Catatan Revisi Ketua Tim:
                  </p>
                  <p className="font-silverstone text-sm text-[#4A2538]">{revisionNote}</p>
                </div>
              )}

              {errorMsg && (
                <p className="font-silverstone text-xs font-bold text-[#B5175E] bg-[#FCE7F3] p-3 rounded-2xl">
                  {errorMsg}
                </p>
              )}

              {/* Action Buttons (Flowchart 4: Role-Aware Actions) */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <div className="flex items-center gap-2">
                  {isEditing && (isKetua || initialContent?.status !== 'published') && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleDelete}
                      className="px-3.5 py-2.5 rounded-full bg-[#FCE7F3] text-[#B5175E] font-bwp text-sm hover:bg-[#FBCFE8] flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" /> Hapus
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {scopeType === 'personal' ? (
                    <>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSave('draft')}
                        className="px-4 py-2.5 rounded-full bg-white border-2 border-[#D1E86F] text-[#4A2538] font-bwp text-base cursor-pointer"
                      >
                        Simpan Draft
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          handleSave(status === 'published' ? 'published' : 'approved')
                        }
                        className="px-5 py-2.5 rounded-full bg-[#B5175E] text-[#FCFFE0] font-bwp text-base shadow-md cursor-pointer"
                      >
                        {saving ? 'Menyimpan...' : 'Simpan Jadwal'}
                      </button>
                      {isEditing && status !== 'published' && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleSave('published')}
                          className="px-4 py-2.5 rounded-full bg-[#34C2C1] text-[#FCFFE0] font-bwp text-base shadow-sm cursor-pointer"
                        >
                          Tandai Terbit
                        </button>
                      )}
                    </>
                  ) : isKetua ? (
                    <>
                      {isEditing && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleSave('revision')}
                          className="px-3.5 py-2.5 rounded-full bg-[#FCE7F3] text-[#B5175E] font-bwp text-sm flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Minta Revisi
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSave('approved')}
                        className="px-4 py-2.5 rounded-full bg-[#34C2C1] text-[#FCFFE0] font-bwp text-base flex items-center gap-1 shadow-sm cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Setujui
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSave('published')}
                        className="px-4 py-2.5 rounded-full bg-[#B5175E] text-[#FCFFE0] font-bwp text-base shadow-md cursor-pointer"
                      >
                        Publikasikan
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSave('draft')}
                        className="px-4 py-2.5 rounded-full bg-white border-2 border-[#D1E86F] text-[#4A2538] font-bwp text-base cursor-pointer"
                      >
                        Simpan Draft
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSave('review')}
                        className="px-5 py-2.5 rounded-full bg-[#B5175E] text-[#FCFFE0] font-bwp text-base shadow-md cursor-pointer"
                      >
                        Kirim ke Ketua Tim
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Team Content Comments / Discussion Thread */}
              {isEditing && scopeType === 'team' && (
                <div className="pt-4 mt-2 border-t-2 border-[#D1E86F]">
                  <h3 className="font-bwp text-lg text-[#B5175E] mb-2">
                    Diskusi & Masukan Konten
                  </h3>
                  <div className="space-y-2 max-h-40 overflow-y-auto mb-3">
                    {comments.length === 0 ? (
                      <p className="font-silverstone text-xs text-[#6E495B]">
                        Belum ada komentar. Mulai diskusi dengan anggota tim!
                      </p>
                    ) : (
                      comments.map((c) => (
                        <div
                          key={c.id}
                          className="bg-white rounded-2xl px-3.5 py-2 border border-[#D1E86F]"
                        >
                          <p className="font-silverstone text-xs font-bold text-[#B5175E]">
                            {c.authorName}
                          </p>
                          <p className="font-silverstone text-sm text-[#2B192E]">{c.text}</p>
                        </div>
                      ))
                    )}
                  </div>
                  <form onSubmit={handleSendComment} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Tulis komentar atau catatan revisi..."
                      className="flex-1 px-3.5 py-2 rounded-full bg-white border-2 border-[#D1E86F] focus:border-[#34C2C1] focus:outline-none font-silverstone text-sm"
                    />
                    <button
                      type="submit"
                      className="w-10 h-10 rounded-full bg-[#34C2C1] text-white flex items-center justify-center shadow-sm cursor-pointer shrink-0"
                      aria-label="Kirim komentar"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
