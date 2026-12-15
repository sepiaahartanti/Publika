import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Clock, Bell, BellOff, CheckCircle2 } from 'lucide-react';
import { ContentItem, STATUS_LABELS } from '../types/publika';
import { ContentThumbnail, DottedFlowerOrnament, DottedSwirlCorner } from './WhimsyDecorations';

interface DeadlineReminderViewProps {
  contents: ContentItem[];
  onOpenDetail: (item: ContentItem) => void;
  onToggleReminder: (item: ContentItem) => Promise<void>;
  onBackHome: () => void;
}

const REFERENCE_TODAY = '2026-12-15';

function getDaysDiff(dateStr: string): number {
  const a = new Date(`${REFERENCE_TODAY}T00:00:00`);
  const b = new Date(`${dateStr}T00:00:00`);
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

export function DeadlineReminderView({
  contents,
  onOpenDetail,
  onToggleReminder,
  onBackHome,
}: DeadlineReminderViewProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'urgent' | 'overdue'>('all');

  const stats = useMemo(() => {
    const active = contents.filter((c) => c.status !== 'published');
    const overdue = active.filter((c) => getDaysDiff(c.deadlineDate) < 0);
    const soon = active.filter((c) => {
      const diff = getDaysDiff(c.deadlineDate);
      return diff >= 0 && diff <= 3;
    });
    return {
      total: contents.length,
      soonCount: soon.length,
      overdueCount: overdue.length,
    };
  }, [contents]);

  const sortedDeadlines = useMemo(() => {
    return [...contents]
      .filter((c) => c.status !== 'published')
      .filter((c) => {
        const diff = getDaysDiff(c.deadlineDate);
        if (filterMode === 'urgent') return diff >= 0 && diff <= 3;
        if (filterMode === 'overdue') return diff < 0;
        return true;
      })
      .sort((a, b) => a.deadlineDate.localeCompare(b.deadlineDate));
  }, [contents, filterMode]);

  const cardThemes = [
    {
      cardBg: '#34C2C1',
      border: '#E84C98',
      titleColor: '#FCFFE0',
      subColor: '#FCFFE0',
      badgeBg: '#FCFFE0',
      badgeText: '#34C2C1',
      clockColor: '#E84C98',
    },
    {
      cardBg: '#E84C98',
      border: '#34C2C1',
      titleColor: '#FCFFE0',
      subColor: '#FCFFE0',
      badgeBg: '#D1E86F',
      badgeText: '#B5175E',
      clockColor: '#34C2C1',
    },
    {
      cardBg: '#FFFAD7',
      border: '#E84C98',
      titleColor: '#34C2C1',
      subColor: '#B5175E',
      badgeBg: '#8BFCFA',
      badgeText: '#34C2C1',
      clockColor: '#E84C98',
    },
  ];

  const formatCountdown = (deadlineDate: string) => {
    const diff = getDaysDiff(deadlineDate);
    if (diff < 0) return `Terlambat ${Math.abs(diff)} Hari`;
    if (diff === 0) return 'Hari Ini';
    return `${diff} Hari Lagi`;
  };

  return (
    <div className="relative w-full min-h-[calc(100vh-132px)] bg-[#FCFFE0] overflow-hidden">
      <DottedSwirlCorner color="#34C2C1" className="w-28 sm:w-36 absolute top-0 left-0 opacity-80" />
      <DottedSwirlCorner color="#34C2C1" flip className="w-28 sm:w-36 absolute top-0 right-0 opacity-80" />

      {/* Folder Tab Banner matching 4_d3b279d5.png */}
      <div className="relative z-10 pt-4 max-w-6xl mx-auto px-0 sm:px-6">
        <div className="flex items-end">
          <button
            type="button"
            onClick={onBackHome}
            className="px-6 sm:px-8 py-2.5 bg-[#ECFAAC] rounded-t-[26px] border-t-4 border-[#B5B991]/40 shadow-sm cursor-pointer"
          >
            <span className="font-bwp text-xl sm:text-2xl text-[#E84C98]">
              Deadline Reminder
            </span>
          </button>
          <div className="h-5 flex-1 bg-[#ECFAAC] rounded-tr-[24px] -ml-3 border-t-4 border-[#B5B991]/40" />
        </div>
      </div>

      {/* Lime Green Body matching 4_d3b279d5.png */}
      <div className="relative z-10 max-w-6xl mx-auto sm:px-6 pb-8">
        <div className="bg-[#D1E86F] rounded-b-3xl sm:rounded-3xl p-4 sm:p-7 shadow-md border-t-4 border-[#ECFAAC] relative overflow-hidden">
          <DottedFlowerOrnament
            color="#98AD46"
            className="w-20 h-16 absolute top-2 right-3 opacity-50"
          />

          {/* Aqua Blue Ringkasan Card */}
          <div className="bg-[#23B8C2] rounded-3xl p-4 sm:p-6 shadow-md mb-6 relative z-10">
            <h2 className="font-bwp text-2xl sm:text-3xl text-[#FCFFE0] mb-3">
              Ringkasan
            </h2>
            <div className="grid grid-cols-3 gap-3 sm:gap-5">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`bg-[#90FAF9] rounded-2xl p-3 sm:p-4 text-center transition-transform hover:-translate-y-0.5 cursor-pointer ${
                  filterMode === 'all' ? 'ring-3 ring-[#FCFFE0]' : ''
                }`}
              >
                <p className="font-bwp text-xs sm:text-sm text-[#34959C]">Total Konten</p>
                <p className="font-hellprint text-3xl sm:text-4xl text-[#E84C98] mt-1 tabular-nums">
                  {stats.total}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setFilterMode('urgent')}
                className={`bg-[#90FAF9] rounded-2xl p-3 sm:p-4 text-center transition-transform hover:-translate-y-0.5 cursor-pointer ${
                  filterMode === 'urgent' ? 'ring-3 ring-[#FCFFE0]' : ''
                }`}
              >
                <p className="font-bwp text-xs sm:text-sm text-[#34959C]">Segera Deadline</p>
                <p className="font-hellprint text-3xl sm:text-4xl text-[#E84C98] mt-1 tabular-nums">
                  {stats.soonCount}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setFilterMode('overdue')}
                className={`bg-[#90FAF9] rounded-2xl p-3 sm:p-4 text-center transition-transform hover:-translate-y-0.5 cursor-pointer ${
                  filterMode === 'overdue' ? 'ring-3 ring-[#FCFFE0]' : ''
                }`}
              >
                <p className="font-bwp text-xs sm:text-sm text-[#34959C]">Terlambat</p>
                <p className="font-hellprint text-3xl sm:text-4xl text-[#E84C98] mt-1 tabular-nums">
                  {stats.overdueCount}
                </p>
              </button>
            </div>
          </div>

          {/* Deadline Terdekat Section */}
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-hellprint text-2xl sm:text-3xl text-[#E84C98]">
              Deadline Terdekat
            </h3>
            {filterMode !== 'all' && (
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className="font-bwp text-sm px-3 py-1 rounded-full bg-[#FCFFE0] text-[#B5175E] cursor-pointer"
              >
                Tampilkan Semua
              </button>
            )}
          </div>

          {sortedDeadlines.length === 0 ? (
            <div className="bg-[#FCFFE0] rounded-3xl p-6 text-center border-2 border-[#E84C98]/40">
              <CheckCircle2 className="w-10 h-10 text-[#34C2C1] mx-auto mb-2" />
              <p className="font-bwp text-xl text-[#B5175E]">Semua Konten Aman!</p>
              <p className="font-silverstone text-sm text-[#4A2538] mt-1">
                Tidak ada tenggat waktu yang tersisa di kategori ini.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {sortedDeadlines.map((item, idx) => {
                const t = cardThemes[idx % cardThemes.length];
                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    whileHover={{ y: -3 }}
                    style={{ backgroundColor: t.cardBg, borderColor: t.border }}
                    className="rounded-3xl p-4 border-2 shadow-md flex items-center gap-3.5"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenDetail(item)}
                      className="flex items-center gap-3.5 flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <ContentThumbnail
                        thumbnailKey={item.thumbnailKey}
                        platform={item.platform}
                        title={item.title}
                        className="w-20 h-20"
                      />
                      <div className="min-w-0 flex-1">
                        <p
                          style={{ color: t.titleColor }}
                          className="font-lambada text-lg leading-tight truncate"
                        >
                          {item.contentType.toUpperCase()}
                        </p>
                        <p
                          style={{ color: t.subColor }}
                          className="font-lambada text-sm truncate mt-0.5"
                        >
                          {item.title}
                        </p>
                        <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5">
                          <span
                            style={{ color: t.titleColor }}
                            className="inline-flex items-center gap-1.5 font-bwp text-base tabular-nums"
                          >
                            <Clock className="w-4 h-4" style={{ color: t.clockColor }} />
                            {item.scheduledTime.replace(':', '.')} WIB
                          </span>
                          <span
                            style={{ backgroundColor: t.badgeBg, color: t.badgeText }}
                            className="px-3.5 py-1 rounded-full font-bwp text-sm shadow-xs whitespace-nowrap"
                          >
                            {formatCountdown(item.deadlineDate)}
                          </span>
                        </div>
                        <p
                          style={{ color: t.subColor }}
                          className="font-silverstone text-[11px] opacity-85 mt-1"
                        >
                          {STATUS_LABELS[item.status].label} ·{' '}
                          {item.scopeType === 'team' ? item.teamName : 'Pribadi'}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleReminder(item)}
                      title={item.reminderEnabled ? 'Matikan pengingat' : 'Aktifkan pengingat'}
                      aria-label="Toggle pengingat"
                      className="w-10 h-10 rounded-full bg-white/85 text-[#B5175E] flex items-center justify-center shadow-xs hover:scale-105 active:scale-95 transition-transform shrink-0 cursor-pointer"
                    >
                      {item.reminderEnabled ? (
                        <Bell className="w-4 h-4" />
                      ) : (
                        <BellOff className="w-4 h-4 opacity-50" />
                      )}
                    </button>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
