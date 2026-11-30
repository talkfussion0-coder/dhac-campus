import React, { useState } from 'react';
import { Award, BookOpen, Check, Clock, Lock, X } from 'lucide-react';
import {
  BADGES,
  BadgeId,
  CAMPUS_SCHEDULE,
  getCurrentScheduleSlot,
  LANDMARKS,
} from '../game/types';

interface CodexBadgesModalProps {
  unlockedBadges: BadgeId[];
  stampedIds: string[];
  timeHours: number;
  bestTimeTrialSec: number | null;
  onFastTravelLandmark: (landmarkId: string) => void;
  onClose: () => void;
}

export const CodexBadgesModal: React.FC<CodexBadgesModalProps> = ({
  unlockedBadges,
  stampedIds,
  timeHours,
  bestTimeTrialSec,
  onFastTravelLandmark,
  onClose,
}) => {
  const [tab, setTab] = useState<'badges' | 'codex'>('badges');
  const currentSlot = getCurrentScheduleSlot(timeHours);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-2.5 sm:p-6 bg-stone-950/85 touch-pan-y">
      <div className="w-full max-w-4xl rounded-2xl bg-stone-950 border border-stone-700 p-3.5 sm:p-6 shadow-2xl max-h-[92dvh] flex flex-col">
        <div className="flex items-start justify-between gap-3 mb-3 shrink-0">
          <div>
            <h2 className="text-lg sm:text-2xl font-semibold text-stone-100 font-display">
              Explorer Codex &amp; Merit Badges
            </h2>
            <p className="text-[11px] sm:text-xs text-stone-400 mt-0.5 tabular-nums">
              {unlockedBadges.length}/{BADGES.length} Badges · {stampedIds.length}/{LANDMARKS.length} Stamped
              {bestTimeTrialSec !== null ? ` · Best ${bestTimeTrialSec.toFixed(1)}s` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Codex & Badges"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-stone-900 hover:bg-stone-800 text-stone-300 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Clean Segmented Tabs */}
        <div className="flex items-center gap-1.5 bg-stone-900 border border-stone-800 rounded-xl p-1 self-start mb-3 shrink-0">
          <button
            type="button"
            onClick={() => setTab('badges')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'badges'
                ? 'bg-amber-500 text-stone-950'
                : 'text-stone-300 hover:text-stone-100'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Badges ({unlockedBadges.length}/{BADGES.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('codex')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'codex'
                ? 'bg-amber-500 text-stone-950'
                : 'text-stone-300 hover:text-stone-100'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Heritage &amp; Schedule</span>
          </button>
        </div>

        <div className="overflow-y-auto overscroll-contain touch-pan-y pr-1 flex-1">
          {tab === 'badges' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {BADGES.map((badge) => {
                const earned = unlockedBadges.includes(badge.id);
                return (
                  <div
                    key={badge.id}
                    className={`rounded-xl border p-3.5 flex items-start gap-3 transition-colors ${
                      earned
                        ? 'bg-emerald-950/35 border-emerald-500/45'
                        : 'bg-stone-900 border-stone-800 opacity-80'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        earned
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-stone-800 text-stone-500'
                      }`}
                    >
                      {earned ? <Check className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-stone-100 truncate">
                          {badge.title}
                        </h3>
                        <span
                          className={`text-xs font-mono font-semibold tabular-nums shrink-0 ${
                            earned ? 'text-amber-300' : 'text-stone-500'
                          }`}
                        >
                          +{badge.merit}
                        </span>
                      </div>
                      <p className="text-xs text-stone-400 mt-1 leading-relaxed">
                        {badge.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Architectural Heritage Notes */}
              <div className="lg:col-span-7 flex flex-col gap-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                  Campus Architecture &amp; Grounds
                </h3>
                {LANDMARKS.map((lm) => {
                  const stamped = stampedIds.includes(lm.id);
                  return (
                    <div
                      key={lm.id}
                      className="rounded-xl bg-stone-900 border border-stone-800 p-3 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-stone-100 flex items-center gap-2">
                          <span>{lm.name}</span>
                          {stamped && (
                            <span className="text-[11px] font-medium text-emerald-400">
                              Stamped
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-amber-300/90 mt-0.5">{lm.subtitle}</div>
                        <p className="text-xs text-stone-400 mt-1 leading-relaxed">
                          {lm.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onFastTravelLandmark(lm.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-stone-800 hover:bg-amber-500 hover:text-stone-950 text-stone-200 text-xs font-medium shrink-0 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Visit
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Daily Residential Campus Bell Schedule */}
              <div className="lg:col-span-5 flex flex-col gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Daily Campus Schedule</span>
                </h3>
                <div className="rounded-xl bg-stone-900 border border-stone-800 divide-y divide-stone-800/80">
                  {CAMPUS_SCHEDULE.map((slot) => {
                    const active = slot.title === currentSlot.title;
                    const fmtHour = (h: number) => {
                      const hh = Math.floor(h) % 24;
                      const mm = Math.round((h - Math.floor(h)) * 60);
                      const ap = hh >= 12 ? 'PM' : 'AM';
                      const h12 = hh % 12 === 0 ? 12 : hh % 12;
                      return `${h12}:${String(mm).padStart(2, '0')} ${ap}`;
                    };
                    return (
                      <div
                        key={slot.title}
                        className={`px-3.5 py-2.5 ${active ? 'bg-emerald-950/45' : ''}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs font-semibold ${
                              active ? 'text-emerald-300' : 'text-stone-200'
                            }`}
                          >
                            {slot.title}
                          </span>
                          <span className="text-[11px] font-mono tabular-nums text-stone-400 shrink-0">
                            {fmtHour(slot.startHour)}
                          </span>
                        </div>
                        <div className="text-[11px] text-stone-400 mt-0.5">{slot.activity}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
