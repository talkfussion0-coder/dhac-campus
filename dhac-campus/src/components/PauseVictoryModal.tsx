import React from 'react';
import { Award, RotateCcw } from 'lucide-react';
import { LANDMARKS } from '../game/types';

interface PauseVictoryModalProps {
  mode: 'PAUSED' | 'VICTORY';
  delegateName: string;
  stampedCount: number;
  quillCount: number;
  challengesSolved: number;
  score: number;
  onResume: () => void;
  onRestart: () => void;
}

export const PauseVictoryModal: React.FC<PauseVictoryModalProps> = ({
  mode,
  delegateName,
  stampedCount,
  quillCount,
  challengesSolved,
  score,
  onResume,
  onRestart,
}) => {
  const isVictory = mode === 'VICTORY';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-stone-950/75">
      <div className="w-full max-w-md rounded-2xl bg-stone-950 border border-stone-700 p-6 shadow-2xl text-center">
        {isVictory && (
          <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-400/50 text-amber-400 flex items-center justify-center mb-4">
            <Award className="w-7 h-7" />
          </div>
        )}

        <h2 className="text-2xl font-semibold text-stone-100 font-display">
          {isVictory ? 'Assam Campus Tour Complete' : 'Exploration Paused'}
        </h2>
        <p className="text-sm text-stone-400 mt-1.5">
          {isVictory
            ? `Well done ${delegateName || 'Visitor'} — you have stamped every building across the Darul Huda Assam campus.`
            : 'Take a moment to review your campus progress or resume exploring.'}
        </p>

        <div className="mt-5 grid grid-cols-3 gap-2.5 rounded-xl bg-stone-900 border border-stone-800 p-3.5">
          <div>
            <div className="text-[11px] text-stone-400">Stamps</div>
            <div className="font-mono text-lg font-semibold text-emerald-400 tabular-nums mt-0.5">
              {stampedCount}/{LANDMARKS.length}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-stone-400">Quills</div>
            <div className="font-mono text-lg font-semibold text-amber-400 tabular-nums mt-0.5">
              {quillCount}/12
            </div>
          </div>
          <div>
            <div className="text-[11px] text-stone-400">Merit</div>
            <div className="font-mono text-lg font-semibold text-stone-100 tabular-nums mt-0.5">
              {score}
            </div>
          </div>
        </div>

        <div className="mt-2 text-xs text-stone-400">
          Campus Challenges Solved:{' '}
          <span className="font-mono text-stone-200 tabular-nums">{challengesSolved}</span>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex-1 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            {isVictory ? 'Continue Free Roam' : 'Resume Campus'}
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="px-4 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-sm font-medium flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Play Again</span>
          </button>
        </div>
      </div>
    </div>
  );
};
