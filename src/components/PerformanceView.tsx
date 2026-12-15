import React, { useMemo, useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Clock, AlertCircle, BarChart3 } from 'lucide-react';
import {
  ContentItem,
  Platform,
  Team,
  TeamMember,
  UserProfile,
} from '../types/publika';
import { subscribeTeamMembers } from '../services/publikaService';
import { AvatarDisplay, DottedFlowerOrnament, DottedSwirlCorner } from './WhimsyDecorations';

interface PerformanceViewProps {
  user: UserProfile;
  contents: ContentItem[];
  teams: Team[];
  onBackHome: () => void;
}

const PLATFORMS: Platform[] = ['Instagram', 'TikTok', 'X', 'YouTube'];

export function PerformanceView({
  user,
  contents,
  teams,
  onBackHome,
}: PerformanceViewProps) {
  const [scopeFilter, setScopeFilter] = useState<'all' | 'personal' | string>('all');
  const [selectedTeamMembers, setSelectedTeamMembers] = useState<TeamMember[]>([]);

  useEffect(() => {
    if (scopeFilter === 'all' || scopeFilter === 'personal') {
      setSelectedTeamMembers([]);
      return;
    }
    const unsub = subscribeTeamMembers(scopeFilter, setSelectedTeamMembers);
    return () => unsub();
  }, [scopeFilter]);

  const scopedContents = useMemo(() => {
    if (scopeFilter === 'all') return contents;
    if (scopeFilter === 'personal') return contents.filter((c) => c.scopeType === 'personal');
    return contents.filter((c) => c.teamId === scopeFilter);
  }, [contents, scopeFilter]);

  const metrics = useMemo(() => {
    const total = scopedContents.length;
    const published = scopedContents.filter((c) => c.status === 'published').length;
    const approved = scopedContents.filter((c) => c.status === 'approved').length;
    const review = scopedContents.filter((c) => c.status === 'review').length;
    const revision = scopedContents.filter((c) => c.status === 'revision').length;
    const completionRate = total > 0 ? Math.round(((published + approved) / total) * 100) : 0;
    return { total, published, approved, review, revision, completionRate };
  }, [scopedContents]);

  const platformBreakdown = useMemo(() => {
    return PLATFORMS.map((p) => {
      const list = scopedContents.filter((c) => c.platform === p);
      const done = list.filter((c) => c.status === 'published' || c.status === 'approved').length;
      return {
        platform: p,
        total: list.length,
        done,
        pct: list.length > 0 ? Math.round((done / list.length) * 100) : 0,
      };
    });
  }, [scopedContents]);

  const memberPerformance = useMemo(() => {
    if (scopeFilter === 'personal') {
      return [
        {
          uid: user.uid,
          name: user.name,
          role: 'Individu',
          photoUrl: user.photoUrl,
          total: scopedContents.length,
          done: scopedContents.filter((c) => c.status === 'published' || c.status === 'approved')
            .length,
          revision: scopedContents.filter((c) => c.status === 'revision').length,
        },
      ];
    }

    if (selectedTeamMembers.length > 0) {
      return selectedTeamMembers.map((m) => {
        const assigned = scopedContents.filter((c) => c.assigneeUid === m.uid);
        return {
          uid: m.uid,
          name: m.name,
          role: m.role === 'ketua' ? 'Ketua Tim' : 'Staff',
          photoUrl: m.photoUrl,
          total: assigned.length,
          done: assigned.filter((c) => c.status === 'published' || c.status === 'approved').length,
          revision: assigned.filter((c) => c.status === 'revision').length,
        };
      });
    }

    // Aggregate across all assignees in scoped contents
    const map = new Map<
      string,
      { uid: string; name: string; role: string; photoUrl: string; total: number; done: number; revision: number }
    >();
    for (const c of scopedContents) {
      const prev = map.get(c.assigneeUid) || {
        uid: c.assigneeUid,
        name: c.assigneeName,
        role: c.scopeType === 'team' ? 'Anggota Tim' : 'Individu',
        photoUrl: c.assigneeUid === user.uid ? user.photoUrl : 'preset:man-lime',
        total: 0,
        done: 0,
        revision: 0,
      };
      prev.total += 1;
      if (c.status === 'published' || c.status === 'approved') prev.done += 1;
      if (c.status === 'revision') prev.revision += 1;
      map.set(c.assigneeUid, prev);
    }
    return Array.from(map.values());
  }, [scopeFilter, selectedTeamMembers, scopedContents, user]);

  return (
    <div className="relative w-full min-h-[calc(100vh-132px)] bg-[#FCFFE0] overflow-hidden">
      <DottedSwirlCorner color="#34C2C1" className="w-28 sm:w-36 absolute top-0 left-0 opacity-80" />
      <DottedSwirlCorner color="#34C2C1" flip className="w-28 sm:w-36 absolute top-0 right-0 opacity-80" />

      {/* Folder Tab Banner */}
      <div className="relative z-10 pt-4 max-w-6xl mx-auto px-0 sm:px-6">
        <div className="flex items-end">
          <button
            type="button"
            onClick={onBackHome}
            className="px-6 sm:px-8 py-2.5 bg-[#8BFCFA] rounded-t-[26px] border-t-4 border-[#B5175E]/30 shadow-sm cursor-pointer"
          >
            <span className="font-bwp text-xl sm:text-2xl text-[#E84C98]">
              Performance
            </span>
          </button>
          <div className="h-5 flex-1 bg-[#8BFCFA] rounded-tr-[24px] -ml-3 border-t-4 border-[#B5175E]/30" />
        </div>
      </div>

      {/* Aqua Blue Body */}
      <div className="relative z-10 max-w-6xl mx-auto sm:px-6 pb-8">
        <div className="bg-[#34C2C1] rounded-b-3xl sm:rounded-3xl p-4 sm:p-7 shadow-lg border-t-4 border-[#8BFCFA] relative overflow-hidden">
          <DottedFlowerOrnament
            color="#8BFCFA"
            className="w-20 h-16 absolute top-2 right-3 opacity-60"
          />

          {/* Scope Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5 relative z-10">
            <div>
              <h2 className="font-hellprint text-2xl sm:text-3xl text-[#FCFFE0]">
                Evaluasi Kinerja
              </h2>
              <p className="font-silverstone text-xs text-[#FCFFE0]/90">
                Pantau efektivitas publikasi dan produktivitas setiap anggota tim
              </p>
            </div>
            <select
              value={scopeFilter}
              onChange={(e) => setScopeFilter(e.target.value)}
              aria-label="Filter laporan kinerja"
              className="px-4 py-2 rounded-full bg-[#FCFFE0] text-[#B5175E] font-silverstone text-xs font-extrabold shadow-sm"
            >
              <option value="all">Semua Workspace</option>
              <option value="personal">Mode Pribadi (Individu)</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  Tim: {t.name}
                </option>
              ))}
            </select>
          </div>

          {/* Top 4 KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6 relative z-10">
            <div className="bg-[#FCFFE0] rounded-3xl p-4 shadow-md">
              <div className="flex items-center justify-between text-[#34C2C1] mb-1">
                <span className="font-bwp text-sm">Total Konten</span>
                <BarChart3 className="w-4 h-4" />
              </div>
              <p className="font-hellprint text-3xl text-[#B5175E] tabular-nums">{metrics.total}</p>
            </div>

            <div className="bg-[#FCFFE0] rounded-3xl p-4 shadow-md">
              <div className="flex items-center justify-between text-[#0F766E] mb-1">
                <span className="font-bwp text-sm">Siap & Terbit</span>
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <p className="font-hellprint text-3xl text-[#34C2C1] tabular-nums">
                {metrics.published + metrics.approved}
              </p>
            </div>

            <div className="bg-[#FCFFE0] rounded-3xl p-4 shadow-md">
              <div className="flex items-center justify-between text-[#B5175E] mb-1">
                <span className="font-bwp text-sm">Review & Revisi</span>
                <AlertCircle className="w-4 h-4" />
              </div>
              <p className="font-hellprint text-3xl text-[#E84C98] tabular-nums">
                {metrics.review + metrics.revision}
              </p>
            </div>

            <div className="bg-[#D1E86F] rounded-3xl p-4 shadow-md">
              <div className="flex items-center justify-between text-[#3F6212] mb-1">
                <span className="font-bwp text-sm">Efektivitas</span>
                <Clock className="w-4 h-4" />
              </div>
              <p className="font-hellprint text-3xl text-[#B5175E] tabular-nums">
                {metrics.completionRate}%
              </p>
            </div>
          </div>

          {/* 2-Column Breakdown: Member Performance & Platform Distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 relative z-10">
            <div className="lg:col-span-7 bg-[#FCFFE0] rounded-3xl p-5 shadow-md">
              <h3 className="font-bwp text-2xl text-[#B5175E] mb-3">
                Kinerja Anggota & Kreator
              </h3>

              {memberPerformance.length === 0 ? (
                <p className="font-silverstone text-sm text-[#6E495B] py-4 text-center">
                  Belum ada data kinerja untuk ruang kerja ini.
                </p>
              ) : (
                <div className="space-y-3">
                  {memberPerformance.map((m) => {
                    const pct = m.total > 0 ? Math.round((m.done / m.total) * 100) : 0;
                    return (
                      <motion.div
                        key={m.uid}
                        whileHover={{ y: -2 }}
                        className="bg-white rounded-2xl p-3.5 border border-[#D1E86F]"
                      >
                        <div className="flex items-center justify-between gap-3 mb-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <AvatarDisplay photoUrl={m.photoUrl} name={m.name} size={40} />
                            <div className="min-w-0">
                              <p className="font-lambada text-base font-bold text-[#2B192E] truncate">
                                {m.name}
                              </p>
                              <p className="font-silverstone text-xs text-[#E84C98] font-bold">
                                {m.role} · {m.total} konten · {m.revision} revisi
                              </p>
                            </div>
                          </div>
                          <span className="font-hellprint text-lg text-[#34C2C1] tabular-nums shrink-0">
                            {pct}%
                          </span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-[#ECFAAC] overflow-hidden">
                          <div
                            style={{ width: `${pct}%` }}
                            className="h-full rounded-full bg-[#B5175E] transition-all duration-500"
                          />
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-[#EEFBAC] rounded-3xl p-5 shadow-md">
              <h3 className="font-bwp text-2xl text-[#B5175E] mb-3">
                Distribusi Platform
              </h3>
              <div className="space-y-3">
                {platformBreakdown.map((item) => (
                  <div
                    key={item.platform}
                    className="bg-white rounded-2xl p-3.5 border border-[#D1E86F]"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-bwp text-lg text-[#B5175E]">{item.platform}</span>
                      <span className="font-silverstone text-xs font-bold text-[#4A2538] tabular-nums">
                        {item.done}/{item.total} selesai ({item.pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-[#FCFFE0] border border-[#D1E86F] overflow-hidden">
                      <div
                        style={{ width: `${item.pct}%` }}
                        className="h-full rounded-full bg-[#34C2C1] transition-all duration-500"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
