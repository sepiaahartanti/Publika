import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Clock, Plus } from 'lucide-react';
import { ContentItem, Platform, STATUS_LABELS, Team } from '../types/publika';
import {
  CalendarGarland,
  ContentThumbnail,
  DottedSwirlCorner,
  StarSparkles,
} from './WhimsyDecorations';

interface ContentCalendarViewProps {
  contents: ContentItem[];
  teams: Team[];
  onOpenCreate: (dateStr: string) => void;
  onOpenDetail: (item: ContentItem) => void;
  onBackHome: () => void;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const DAY_HEADERS = ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'];

function formatYMD(y: number, mZero: number, d: number): string {
  const mm = String(mZero + 1).padStart(2, '0');
  const dd = String(d).padStart(2, '0');
  return `${y}-${mm}-${dd}`;
}

export function ContentCalendarView({
  contents,
  teams,
  onOpenCreate,
  onOpenDetail,
  onBackHome,
}: ContentCalendarViewProps) {
  const [year, setYear] = useState(2026);
  const [month, setMonth] = useState(11); // December 2026 matching mockup
  const [selectedDate, setSelectedDate] = useState('2026-12-16');
  const [platformFilter, setPlatformFilter] = useState<'ALL' | Platform>('ALL');
  const [scopeFilter, setScopeFilter] = useState<'ALL' | 'personal' | string>('ALL');

  const filteredContents = useMemo(() => {
    return contents.filter((c) => {
      if (platformFilter !== 'ALL' && c.platform !== platformFilter) return false;
      if (scopeFilter === 'personal' && c.scopeType !== 'personal') return false;
      if (scopeFilter !== 'ALL' && scopeFilter !== 'personal' && c.teamId !== scopeFilter) {
        return false;
      }
      return true;
    });
  }, [contents, platformFilter, scopeFilter]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay(); // 0=Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevDays = new Date(year, month, 0).getDate();
    const cells: { day: number; inMonth: boolean; ymd: string }[] = [];

    for (let i = firstDay - 1; i >= 0; i--) {
      const d = prevDays - i;
      const prevM = month === 0 ? 11 : month - 1;
      const prevY = month === 0 ? year - 1 : year;
      cells.push({ day: d, inMonth: false, ymd: formatYMD(prevY, prevM, d) });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, inMonth: true, ymd: formatYMD(year, month, d) });
    }
    const rem = 35 - cells.length > 0 ? 35 - cells.length : 42 - cells.length;
    const totalNeeded = cells.length <= 35 ? 35 : 42;
    let nextD = 1;
    while (cells.length < totalNeeded && rem >= 0) {
      const nextM = month === 11 ? 0 : month + 1;
      const nextY = month === 11 ? year + 1 : year;
      cells.push({ day: nextD, inMonth: false, ymd: formatYMD(nextY, nextM, nextD) });
      nextD++;
    }
    return cells;
  }, [year, month]);

  const countByDate = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of filteredContents) {
      map[c.scheduledDate] = (map[c.scheduledDate] || 0) + 1;
    }
    return map;
  }, [filteredContents]);

  const selectedDayContents = useMemo(() => {
    return filteredContents
      .filter((c) => c.scheduledDate === selectedDate)
      .sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime));
  }, [filteredContents, selectedDate]);

  const prevMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  return (
    <div className="relative w-full min-h-[calc(100vh-132px)] bg-[#FCFFE0] overflow-hidden">
      {/* Top Aqua Dotted Swirls */}
      <DottedSwirlCorner color="#34C2C1" className="w-28 sm:w-36 absolute top-0 left-0 opacity-80" />
      <DottedSwirlCorner color="#34C2C1" flip className="w-28 sm:w-36 absolute top-0 right-0 opacity-80" />

      {/* Folder Tab Banner matching 3_6773f73b.png */}
      <div className="relative z-10 pt-4">
        <div className="flex items-end max-w-6xl mx-auto px-0 sm:px-6">
          <button
            type="button"
            onClick={onBackHome}
            className="px-6 sm:px-8 py-2.5 bg-[#B5B991] rounded-t-[26px] shadow-sm cursor-pointer"
          >
            <span className="font-bwp text-xl sm:text-2xl text-[#FCFFE0]">
              Content Calendar
            </span>
          </button>
          <div className="h-5 flex-1 bg-[#B5B991] rounded-tr-[24px] -ml-3" />
        </div>
        <div className="max-w-6xl mx-auto px-0 sm:px-6">
          <div className="h-6 bg-[#B5B991]/25 rounded-b-3xl border-t-4 border-[#B5B991]" />
        </div>
      </div>

      {/* Main Content Container */}
      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-3 pb-10">
        {/* Filters Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['ALL', 'Instagram', 'TikTok', 'X', 'YouTube'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPlatformFilter(p)}
                className={`px-3.5 py-1.5 rounded-full font-bwp text-sm transition-all cursor-pointer ${
                  platformFilter === p
                    ? 'bg-[#B5175E] text-[#FCFFE0] shadow-sm'
                    : 'bg-white text-[#6E495B] border border-[#D1E86F] hover:border-[#34C2C1]'
                }`}
              >
                {p === 'ALL' ? 'Semua Platform' : p}
              </button>
            ))}
          </div>

          <select
            value={scopeFilter}
            onChange={(e) => setScopeFilter(e.target.value)}
            aria-label="Filter ruang kerja"
            className="px-3.5 py-1.5 rounded-full bg-white border-2 border-[#D1E86F] font-silverstone text-xs font-bold text-[#4A2538]"
          >
            <option value="ALL">Semua Jadwal (Pribadi & Tim)</option>
            <option value="personal">Jadwal Pribadi (Individu)</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                Tim: {t.name}
              </option>
            ))}
          </select>
        </div>

        {/* Desktop 2-Column Layout / Mobile Single Column matching mockup */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Calendar Widget */}
          <div className="lg:col-span-7 relative flex flex-col items-center">
            <StarSparkles className="w-12 sm:w-14 absolute -left-2 top-8 opacity-90 hidden sm:block animate-float-slow" />
            <StarSparkles className="w-12 sm:w-14 absolute -right-2 top-8 opacity-90 hidden sm:block animate-float-slow" />

            <CalendarGarland />

            {/* Aqua Blue Rounded Month Header matching 3_6773f73b.png */}
            <div className="w-full max-w-md bg-[#34C2C1] border-2 border-[#2B192E] rounded-full px-4 py-2 flex items-center justify-between shadow-md mb-4">
              <button
                type="button"
                onClick={prevMonth}
                aria-label="Bulan sebelumnya"
                className="w-9 h-9 rounded-full bg-[#E84C98] text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <h2 className="font-bwp text-2xl sm:text-3xl text-[#FCFFE0] tracking-wide">
                {MONTH_NAMES[month]} {year}
              </h2>
              <button
                type="button"
                onClick={nextMonth}
                aria-label="Bulan berikutnya"
                className="w-9 h-9 rounded-full bg-[#E84C98] text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {/* Day Headers */}
            <div className="w-full max-w-md grid grid-cols-7 gap-2 mb-2 text-center">
              {DAY_HEADERS.map((d) => (
                <div
                  key={d}
                  className="font-bwp text-base sm:text-lg text-[#E84C98] border-b-2 border-[#B5175E]/30 pb-1"
                >
                  {d}
                </div>
              ))}
            </div>

            {/* Pink Rounded Date Tiles matching 3_6773f73b.png */}
            <div className="w-full max-w-md grid grid-cols-7 gap-2">
              {calendarCells.map((cell) => {
                const count = countByDate[cell.ymd] || 0;
                const isSelected = cell.ymd === selectedDate;
                return (
                  <motion.button
                    key={cell.ymd}
                    type="button"
                    whileHover={{ scale: 1.07 }}
                    whileTap={{ scale: 0.94 }}
                    onClick={() => setSelectedDate(cell.ymd)}
                    className={`relative aspect-square rounded-2xl border-2 border-[#2B192E] flex flex-col items-center justify-center transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#B5175E] ring-4 ring-[#34C2C1] shadow-lg'
                        : cell.inMonth
                        ? 'bg-[#E54695] hover:bg-[#D63686]'
                        : 'bg-[#E54695]/65'
                    }`}
                  >
                    <span
                      className={`font-bwp text-lg sm:text-xl tabular-nums ${
                        isSelected
                          ? 'text-[#FCFFE0]'
                          : cell.inMonth
                          ? 'text-[#8BFCFA]'
                          : 'text-[#34C2C1]'
                      }`}
                    >
                      {cell.day}
                    </span>
                    {count > 0 && (
                      <span className="mt-0.5 px-1.5 rounded-full bg-[#FCFFE0] text-[#B5175E] font-silverstone text-[10px] font-extrabold leading-tight tabular-nums">
                        {count}
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Konten Hari Ini List matching 3_6773f73b.png */}
          <div className="lg:col-span-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-bwp text-2xl sm:text-3xl text-[#E84C98]">
                  Konten Hari Ini
                </h3>
                <p className="font-silverstone text-xs font-bold text-[#6E495B] tabular-nums">
                  Tanggal dipilih: {selectedDate}
                </p>
              </div>
              <motion.button
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => onOpenCreate(selectedDate)}
                className="px-4 py-2 rounded-full bg-[#B5175E] text-[#FCFFE0] font-bwp text-base shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Tambah
              </motion.button>
            </div>

            {selectedDayContents.length === 0 ? (
              <div className="bg-white/85 rounded-3xl p-6 border-2 border-dashed border-[#E84C98]/50 text-center">
                <p className="font-silverstone text-sm text-[#4A2538] mb-3">
                  Belum ada konten dijadwalkan pada {selectedDate}.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenCreate(selectedDate)}
                  className="px-5 py-2 rounded-full bg-[#34C2C1] text-[#FCFFE0] font-bwp text-base shadow-sm cursor-pointer"
                >
                  + Jadwalkan Konten
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {selectedDayContents.map((item) => (
                  <motion.button
                    key={item.id}
                    type="button"
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onOpenDetail(item)}
                    className="w-full text-left bg-[#34C2C1] rounded-3xl p-4 border-2 border-[#E84C98] shadow-md flex items-center gap-4 cursor-pointer"
                  >
                    <ContentThumbnail
                      thumbnailKey={item.thumbnailKey}
                      platform={item.platform}
                      title={item.title}
                      className="w-20 h-20"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-lambada text-lg text-[#FCFFE0] leading-tight truncate">
                        {item.contentType.toUpperCase()}
                      </p>
                      <p className="font-lambada text-sm text-[#FCFFE0]/90 truncate mt-0.5">
                        {item.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-2.5">
                        <span className="inline-flex items-center gap-1.5 font-bwp text-base text-[#FCFFE0] tabular-nums">
                          <Clock className="w-4 h-4 text-[#E84C98]" />
                          {item.scheduledTime.replace(':', '.')} WIB
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#FCFFE0] text-[#B5175E] font-silverstone text-[11px] font-bold">
                          {STATUS_LABELS[item.status].label}
                        </span>
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
