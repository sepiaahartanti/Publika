import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CalendarDays, AlarmClock, Users, BarChart3, X, ArrowRight } from 'lucide-react';
import { FeatureKey, FEATURE_PREVIEW_DATA } from '../types/publika';

interface FeaturePreviewModalProps {
  feature: FeatureKey | null;
  stats: {
    calendarCount: number;
    urgentDeadlines: number;
    teamCount: number;
    completionRate: number;
  };
  onClose: () => void;
  onOpenFeature: (feature: FeatureKey) => void;
}

export function FeaturePreviewModal({
  feature,
  stats,
  onClose,
  onOpenFeature,
}: FeaturePreviewModalProps) {
  const info = feature ? FEATURE_PREVIEW_DATA[feature] : null;

  const renderIllustration = (key: FeatureKey) => {
    switch (key) {
      case 'calendar':
        return (
          <div className="w-24 h-24 rounded-3xl bg-[#B5B991] flex items-center justify-center shadow-lg animate-float-slow border-4 border-white">
            <CalendarDays className="w-12 h-12 text-[#FCFFE0]" strokeWidth={2.2} />
          </div>
        );
      case 'deadline':
        return (
          <div className="w-24 h-24 rounded-3xl bg-[#D1E86F] flex items-center justify-center shadow-lg animate-float-slow border-4 border-white">
            <AlarmClock className="w-12 h-12 text-[#B5175E]" strokeWidth={2.2} />
          </div>
        );
      case 'workspace':
        return (
          <div className="w-24 h-24 rounded-3xl bg-[#B5175E] flex items-center justify-center shadow-lg animate-float-slow border-4 border-white">
            <Users className="w-12 h-12 text-[#FCFFE0]" strokeWidth={2.2} />
          </div>
        );
      case 'performance':
        return (
          <div className="w-24 h-24 rounded-3xl bg-[#34C2C1] flex items-center justify-center shadow-lg animate-float-slow border-4 border-white">
            <BarChart3 className="w-12 h-12 text-[#FCFFE0]" strokeWidth={2.2} />
          </div>
        );
    }
  };

  const getMetricLine = (key: FeatureKey) => {
    switch (key) {
      case 'calendar':
        return `${stats.calendarCount} Konten Terjadwal`;
      case 'deadline':
        return `${stats.urgentDeadlines} Deadline Terdekat`;
      case 'workspace':
        return `${stats.teamCount} Tim Kerja Aktif`;
      case 'performance':
        return `${stats.completionRate}% Tingkat Selesai`;
    }
  };

  return (
    <AnimatePresence>
      {feature && info && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-[#2B192E]/40 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.78, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.84, y: 16 }}
            transition={{
              type: 'spring',
              stiffness: 380,
              damping: 22,
              mass: 0.85,
            }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm bg-[#FCFFE0] rounded-[32px] p-6 sm:p-7 shadow-2xl border-4 border-white text-center overflow-hidden"
          >
            {/* Top colored decorative header strip */}
            <div
              style={{ backgroundColor: info.tabColor }}
              className="absolute top-0 left-0 right-0 h-3"
            />

            {/* Close Button (X) */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau"
              className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/90 hover:bg-[#FCE7F3] text-[#B5175E] flex items-center justify-center shadow-sm transition-transform hover:scale-105 active:scale-95 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="pt-3 flex flex-col items-center">
              {renderIllustration(feature)}

              <p className="font-silverstone text-xs font-bold text-[#34C2C1] mt-4">
                {info.subtitle} · {getMetricLine(feature)}
              </p>

              <h2 className="font-bwp text-3xl text-[#B5175E] mt-1">
                {info.title}
              </h2>

              <p className="font-silverstone text-sm text-[#4A2538] mt-3 leading-relaxed">
                {info.description}
              </p>

              <div className="mt-6 flex items-center gap-3 w-full">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-3 rounded-full bg-white text-[#6E495B] font-bwp text-base border border-[#D1E86F] hover:bg-[#ECFAAC]/50 active:scale-95 transition-all cursor-pointer"
                >
                  Tutup
                </button>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => onOpenFeature(feature)}
                  className="flex-1 py-3 px-5 rounded-full bg-[#B5175E] text-[#FCFFE0] font-bwp text-lg shadow-lg shadow-[#B5175E]/25 hover:bg-[#9E1251] transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  Buka Fitur
                  <ArrowRight className="w-4 h-4" />
                </motion.button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
