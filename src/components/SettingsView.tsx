import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Bell, Globe, Layers, Check, LogOut, BookOpen } from 'lucide-react';
import { Platform, UserProfile } from '../types/publika';
import { updateUserProfile } from '../services/publikaService';
import { DottedSwirlCorner } from './WhimsyDecorations';

interface SettingsViewProps {
  user: UserProfile;
  onSettingsUpdated: (updated: Partial<UserProfile>) => void;
  onLogout: () => Promise<void>;
}

export function SettingsView({
  user,
  onSettingsUpdated,
  onLogout,
}: SettingsViewProps) {
  const [notificationsEnabled, setNotificationsEnabled] = useState(user.notificationsEnabled);
  const [reminderLeadHours, setReminderLeadHours] = useState(user.reminderLeadHours || 24);
  const [timezone, setTimezone] = useState(user.timezone || 'WIB');
  const [defaultPlatform, setDefaultPlatform] = useState<Platform>(
    user.defaultPlatform || 'Instagram'
  );
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      await updateUserProfile(user.uid, user.email, {
        notificationsEnabled,
        reminderLeadHours,
        timezone,
        defaultPlatform,
      });
      onSettingsUpdated({
        notificationsEnabled,
        reminderLeadHours,
        timezone,
        defaultPlatform,
      });
      setSavedMsg('Pengaturan aplikasi berhasil disimpan!');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="relative w-full min-h-[calc(100vh-132px)] bg-[#FCFFE0] overflow-hidden">
      <DottedSwirlCorner color="#34C2C1" className="w-28 sm:w-36 absolute top-0 left-0 opacity-80" />
      <DottedSwirlCorner color="#34C2C1" flip className="w-28 sm:w-36 absolute top-0 right-0 opacity-80" />

      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-10 space-y-6">
        <motion.form
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleSave}
          className="bg-white rounded-3xl p-6 shadow-md border-2 border-[#D1E86F] space-y-5"
        >
          <div>
            <h2 className="font-hellprint text-2xl sm:text-3xl text-[#B5175E]">
              Pengaturan Aplikasi
            </h2>
            <p className="font-silverstone text-xs sm:text-sm text-[#6E495B]">
              Sesuaikan pengingat deadline, zona waktu, dan preferensi publikasi Publika.
            </p>
          </div>

          {/* Notification Toggle */}
          <div className="bg-[#FCFFE0] rounded-2xl p-4 border border-[#D1E86F] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#34C2C1] text-white flex items-center justify-center shrink-0">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <p className="font-silverstone text-sm font-bold text-[#2B192E]">
                  Notifikasi Deadline Reminder
                </p>
                <p className="font-silverstone text-xs text-[#6E495B]">
                  Tampilkan pengingat otomatis saat jadwal publikasi mendekati tenggat waktu
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={notificationsEnabled}
              onChange={(e) => setNotificationsEnabled(e.target.checked)}
              aria-label="Aktifkan notifikasi deadline"
              className="w-5 h-5 accent-[#B5175E] cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="flex items-center gap-1.5 font-silverstone text-xs font-bold text-[#4A2538] mb-1.5">
                <Bell className="w-3.5 h-3.5 text-[#B5175E]" /> Waktu Pengingat
              </label>
              <select
                value={reminderLeadHours}
                onChange={(e) => setReminderLeadHours(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FCFFE0] border-2 border-[#D1E86F] font-silverstone text-sm font-bold"
              >
                <option value={1}>1 Jam Sebelumnya</option>
                <option value={12}>12 Jam Sebelumnya</option>
                <option value={24}>1 Hari Sebelumnya</option>
                <option value={72}>3 Hari Sebelumnya</option>
              </select>
            </div>

            <div>
              <label className="flex items-center gap-1.5 font-silverstone text-xs font-bold text-[#4A2538] mb-1.5">
                <Globe className="w-3.5 h-3.5 text-[#34C2C1]" /> Zona Waktu
              </label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FCFFE0] border-2 border-[#D1E86F] font-silverstone text-sm font-bold"
              >
                <option value="WIB">WIB (UTC+7)</option>
                <option value="WITA">WITA (UTC+8)</option>
                <option value="WIT">WIT (UTC+9)</option>
              </select>
            </div>

            <div>
              <label className="flex items-center gap-1.5 font-silverstone text-xs font-bold text-[#4A2538] mb-1.5">
                <Layers className="w-3.5 h-3.5 text-[#E84C98]" /> Platform Default
              </label>
              <select
                value={defaultPlatform}
                onChange={(e) => setDefaultPlatform(e.target.value as Platform)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FCFFE0] border-2 border-[#D1E86F] font-silverstone text-sm font-bold"
              >
                <option value="Instagram">Instagram</option>
                <option value="TikTok">TikTok</option>
                <option value="X">X</option>
                <option value="YouTube">YouTube</option>
              </select>
            </div>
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
              <LogOut className="w-4 h-4" /> Keluar Akun
            </button>
            <motion.button
              type="submit"
              disabled={saving}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              className="px-7 py-2.5 rounded-full bg-[#B5175E] text-[#FCFFE0] font-bwp text-lg shadow-md cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
            </motion.button>
          </div>
        </motion.form>

        {/* Quick Flowchart Guide Card matching the user's attached flowcharts */}
        <div className="bg-[#EEFBAC] rounded-3xl p-5 shadow-md border-2 border-[#D1E86F]">
          <div className="flex items-center gap-2 mb-3">
            <BookOpen className="w-5 h-5 text-[#B5175E]" />
            <h3 className="font-bwp text-2xl text-[#B5175E]">
              Alur Penggunaan Publika
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-silverstone text-xs text-[#2B192E]">
            <div className="bg-white rounded-2xl p-3.5">
              <p className="font-bold text-[#B5175E] mb-1">1. Mode Individu & Kalender</p>
              <p>Buat konten baru lewat tombol (+), pilih platform (TikTok, Instagram, X, YouTube) dan jenis kontennya, lalu pantau di Content Calendar.</p>
            </div>
            <div className="bg-white rounded-2xl p-3.5">
              <p className="font-bold text-[#34C2C1] mb-1">2. Pengingat Deadline</p>
              <p>Cek ringkasan jadwal di Deadline Reminder agar setiap konten dipublikasikan tepat waktu tanpa terlewat.</p>
            </div>
            <div className="bg-white rounded-2xl p-3.5">
              <p className="font-bold text-[#E84C98] mb-1">3. Team Workspace & Undangan</p>
              <p>Buat tim dengan ikon grup unik, undang rekan lewat email, dan diskusi langsung di Obrolan Tim maupun Chat Teman.</p>
            </div>
            <div className="bg-white rounded-2xl p-3.5">
              <p className="font-bold text-[#4D6A11] mb-1">4. Revisi & Approval</p>
              <p>Staff mengirim rancangan konten untuk direview, Ketua Tim memberi catatan revisi atau menyetujui hingga siap publikasi.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
