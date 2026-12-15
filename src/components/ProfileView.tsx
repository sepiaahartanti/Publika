import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Camera, Check, LogOut, Settings, Users } from 'lucide-react';
import { AVATAR_PRESETS, FriendConnection, UserProfile } from '../types/publika';
import { compressImageToDataUrl, updateUserProfile } from '../services/publikaService';
import { AvatarDisplay, DottedSwirlCorner } from './WhimsyDecorations';

interface ProfileViewProps {
  user: UserProfile;
  friends: FriendConnection[];
  onOpenSettings: () => void;
  onOpenFriendsChat: () => void;
  onLogout: () => Promise<void>;
  onProfileUpdated: (updated: Partial<UserProfile>) => void;
}

export function ProfileView({
  user,
  friends,
  onOpenSettings,
  onOpenFriendsChat,
  onLogout,
  onProfileUpdated,
}: ProfileViewProps) {
  const [name, setName] = useState(user.name);
  const [username, setUsername] = useState(user.username);
  const [bio, setBio] = useState(user.bio || '');
  const [photoUrl, setPhotoUrl] = useState(user.photoUrl || 'preset:woman-pink');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressImageToDataUrl(file, 180);
    setPhotoUrl(dataUrl);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !username.trim()) return;
    setSaving(true);
    setSavedMsg('');
    try {
      const cleanUsername = username
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_.]/g, '');
      await updateUserProfile(user.uid, user.email, {
        name: name.trim(),
        username: cleanUsername,
        bio: bio.trim(),
        photoUrl,
      });
      onProfileUpdated({
        name: name.trim(),
        username: cleanUsername,
        bio: bio.trim(),
        photoUrl,
      });
      setUsername(cleanUsername);
      setSavedMsg('Profil kamu berhasil diperbarui!');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="relative w-full min-h-[calc(100vh-132px)] bg-[#FCFFE0] overflow-hidden">
      <DottedSwirlCorner color="#34C2C1" className="w-28 sm:w-36 absolute top-0 left-0 opacity-80" />
      <DottedSwirlCorner color="#34C2C1" flip className="w-28 sm:w-36 absolute top-0 right-0 opacity-80" />

      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Profile Edit Form */}
          <motion.form
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            onSubmit={handleSave}
            className="lg:col-span-7 bg-white rounded-3xl p-6 shadow-md border-2 border-[#D1E86F] space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-hellprint text-2xl sm:text-3xl text-[#B5175E]">
                Profil Pengguna
              </h2>
              <button
                type="button"
                onClick={onOpenSettings}
                className="px-3.5 py-1.5 rounded-full bg-[#ECFAAC] text-[#B5175E] font-bwp text-sm flex items-center gap-1.5 cursor-pointer"
              >
                <Settings className="w-4 h-4" /> Pengaturan
              </button>
            </div>

            {/* Avatar & Upload */}
            <div className="flex flex-col sm:flex-row items-center gap-4 bg-[#FCFFE0] p-4 rounded-2xl border border-[#D1E86F]">
              <div className="relative">
                <AvatarDisplay photoUrl={photoUrl} name={name} size={84} />
                <label
                  title="Ganti foto profil"
                  className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#B5175E] text-white flex items-center justify-center shadow-md cursor-pointer hover:scale-105 transition-transform"
                >
                  <Camera className="w-4 h-4" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadPhoto}
                    className="hidden"
                  />
                </label>
              </div>
              <div className="flex-1 text-center sm:text-left">
                <p className="font-silverstone text-xs font-bold text-[#4A2538] mb-2">
                  Ganti Foto Profil atau Pilih Avatar Lucu
                </p>
                <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                  {AVATAR_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPhotoUrl(p.id)}
                      style={{ backgroundColor: p.bg }}
                      className={`w-9 h-9 rounded-full flex items-center justify-center text-lg border-2 cursor-pointer transition-transform ${
                        photoUrl === p.id ? 'border-[#B5175E] scale-110' : 'border-white'
                      }`}
                    >
                      {p.emoji}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block font-silverstone text-xs font-bold text-[#4A2538] mb-1">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-[#FCFFE0]/70 border-2 border-[#D1E86F] focus:border-[#34C2C1] focus:outline-none font-silverstone text-sm font-bold text-[#2B192E]"
              />
            </div>

            <div>
              <label className="block font-silverstone text-xs font-bold text-[#4A2538] mb-1">
                Username
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 font-silverstone font-bold text-sm text-[#34C2C1]">
                  @
                </span>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-8 pr-4 py-2.5 rounded-2xl bg-[#FCFFE0]/70 border-2 border-[#D1E86F] focus:border-[#34C2C1] focus:outline-none font-silverstone text-sm font-bold text-[#2B192E]"
                />
              </div>
            </div>

            <div>
              <label className="block font-silverstone text-xs font-bold text-[#4A2538] mb-1">
                Email Terdaftar
              </label>
              <input
                type="email"
                disabled
                value={user.email}
                className="w-full px-4 py-2.5 rounded-2xl bg-slate-100 border border-slate-200 font-silverstone text-sm text-slate-500"
              />
            </div>

            <div>
              <label className="block font-silverstone text-xs font-bold text-[#4A2538] mb-1">
                Bio / Peran
              </label>
              <input
                type="text"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Social Media Specialist"
                className="w-full px-4 py-2.5 rounded-2xl bg-[#FCFFE0]/70 border-2 border-[#D1E86F] focus:border-[#34C2C1] focus:outline-none font-silverstone text-sm text-[#2B192E]"
              />
            </div>

            {savedMsg && (
              <p className="font-silverstone text-xs font-bold text-[#0F766E] bg-[#CCFBF1] p-3 rounded-2xl flex items-center gap-1.5">
                <Check className="w-4 h-4" /> {savedMsg}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={onLogout}
                className="px-4 py-2.5 rounded-full bg-[#FCE7F3] text-[#B5175E] font-bwp text-base flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-4 h-4" /> Keluar
              </button>
              <motion.button
                type="submit"
                disabled={saving}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                className="px-7 py-2.5 rounded-full bg-[#B5175E] text-[#FCFFE0] font-bwp text-lg shadow-md cursor-pointer"
              >
                {saving ? 'Menyimpan...' : 'Simpan Profil'}
              </motion.button>
            </div>
          </motion.form>

          {/* Friends Quick Summary */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-[#34C2C1] rounded-3xl p-5 shadow-md text-[#FCFFE0]">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bwp text-2xl">Teman Terhubung</h3>
                <Users className="w-5 h-5" />
              </div>
              {friends.length === 0 ? (
                <p className="font-silverstone text-xs text-[#FCFFE0]/90 mb-4">
                  Belum ada teman terkoneksi. Undang teman lewat email untuk berkolaborasi dan chatting!
                </p>
              ) : (
                <div className="space-y-2 mb-4">
                  {friends.slice(0, 4).map((f) => (
                    <div
                      key={f.friendUid}
                      className="bg-white/95 text-[#2B192E] rounded-2xl p-2.5 flex items-center gap-3"
                    >
                      <AvatarDisplay photoUrl={f.photoUrl} name={f.name} size={36} />
                      <div className="min-w-0">
                        <p className="font-silverstone text-sm font-bold truncate">{f.name}</p>
                        <p className="font-silverstone text-xs text-[#6E495B] truncate">
                          @{f.username}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={onOpenFriendsChat}
                className="w-full py-2.5 rounded-full bg-[#FCFFE0] text-[#B5175E] font-bwp text-base shadow-sm cursor-pointer"
              >
                Kelola Teman & Chatting
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
