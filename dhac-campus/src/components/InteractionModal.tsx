import React, { useState } from 'react';
import { CheckCircle2, Sparkles, X } from 'lucide-react';
import { LandmarkDef, NpcDef } from '../game/types';

interface InteractionModalProps {
  landmark?: LandmarkDef;
  npc?: NpcDef;
  alreadyStamped: boolean;
  challengeCompleted: boolean;
  onStampLandmark: (landmark: LandmarkDef) => void;
  onCompleteChallenge: (landmark: LandmarkDef, isCorrect: boolean) => void;
  onClose: () => void;
}

export const InteractionModal: React.FC<InteractionModalProps> = ({
  landmark,
  npc,
  alreadyStamped,
  challengeCompleted,
  onStampLandmark,
  onCompleteChallenge,
  onClose,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);

  if (npc) {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-stone-950/65">
        <div className="w-full max-w-md rounded-2xl bg-stone-950 border border-stone-700 p-6 shadow-2xl">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-amber-400">{npc.role}</div>
              <h2 className="text-xl font-semibold text-stone-100 mt-0.5 font-display">
                {npc.name}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialogue"
              className="w-9 h-9 rounded-lg bg-stone-900 hover:bg-stone-800 text-stone-300 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="mt-4 text-sm text-stone-200 leading-relaxed">{npc.greeting}</p>
          <div className="mt-4 rounded-xl bg-stone-900 border border-stone-800 p-3.5 text-xs text-amber-200 leading-relaxed">
            {npc.tip}
          </div>

          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              Continue Exploring
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!landmark) return null;

  const challenge = landmark.challenge;
  const isCorrect =
    submitted && challenge ? selectedIdx === challenge.correctIndex : false;

  const handleSubmitAnswer = () => {
    if (selectedIdx === null || !challenge || submitted) return;
    setSubmitted(true);
    onCompleteChallenge(landmark, selectedIdx === challenge.correctIndex);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-2.5 sm:p-4 bg-stone-950/70 touch-pan-y">
      <div className="w-full max-w-lg rounded-2xl bg-stone-950 border border-stone-700 p-4 sm:p-6 shadow-2xl max-h-[92dvh] overflow-y-auto overscroll-contain touch-pan-y">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-amber-400 font-medium">
              <span>{landmark.subtitle}</span>
              <span aria-hidden="true">·</span>
              <span>{landmark.stampLabel}</span>
            </div>
            <h2 className="text-2xl font-semibold text-stone-100 mt-1 font-display">
              {landmark.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close pavilion panel"
            className="w-9 h-9 rounded-lg bg-stone-900 hover:bg-stone-800 text-stone-300 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-3 text-sm text-stone-300 leading-relaxed">{landmark.description}</p>

        {/* Passport Stamp Action */}
        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-stone-900 border border-stone-800 p-3.5">
          <div className="flex items-center gap-2.5 text-sm">
            <CheckCircle2
              className={`w-5 h-5 shrink-0 ${
                alreadyStamped ? 'text-emerald-400' : 'text-stone-500'
              }`}
            />
            <span className={alreadyStamped ? 'text-emerald-300 font-medium' : 'text-stone-300'}>
              {alreadyStamped ? 'Passport Stamped' : 'Stamp Festival Passport (+100 Merit)'}
            </span>
          </div>

          {!alreadyStamped && (
            <button
              type="button"
              onClick={() => onStampLandmark(landmark)}
              className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-stone-950 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              Stamp Now
            </button>
          )}
        </div>

        {/* Pavilion Cultural Challenge */}
        {challenge && (
          <div className="mt-5 border-t border-stone-800 pt-4">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Pavilion Challenge
              </span>
              <span className="font-mono text-stone-400 tabular-nums">
                +{challenge.bonusPoints} Merit
              </span>
            </div>

            {challengeCompleted && !submitted ? (
              <div className="rounded-xl bg-emerald-950/60 border border-emerald-700/50 p-3.5 text-xs text-emerald-200">
                Challenge already completed at this pavilion. {challenge.explanation}
              </div>
            ) : (
              <>
                <p className="text-sm font-medium text-stone-100 mb-3">{challenge.question}</p>
                <div className="flex flex-col gap-2">
                  {challenge.options.map((opt, idx) => {
                    const isSelected = selectedIdx === idx;
                    let styleClass =
                      'bg-stone-900 border-stone-700 text-stone-200 hover:border-stone-500';
                    if (submitted) {
                      if (idx === challenge.correctIndex) {
                        styleClass = 'bg-emerald-950/80 border-emerald-500 text-emerald-200';
                      } else if (isSelected) {
                        styleClass = 'bg-rose-950/80 border-rose-500 text-rose-200';
                      }
                    } else if (isSelected) {
                      styleClass = 'bg-amber-950/60 border-amber-400 text-amber-100';
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={submitted}
                        onClick={() => setSelectedIdx(idx)}
                        className={`text-left px-3.5 py-2.5 rounded-xl border text-xs md:text-sm transition-colors cursor-pointer ${styleClass}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {submitted ? (
                  <div className="mt-3 rounded-xl bg-stone-900 border border-stone-800 p-3 text-xs text-stone-300 leading-relaxed">
                    <span
                      className={`font-semibold mr-1.5 ${
                        isCorrect ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {isCorrect ? 'Correct!' : 'Good try!'}
                    </span>
                    {challenge.explanation}
                  </div>
                ) : (
                  <div className="mt-3 flex justify-end">
                    <button
                      type="button"
                      disabled={selectedIdx === null}
                      onClick={handleSubmitAnswer}
                      className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-stone-950 text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Submit Answer
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-100 text-sm font-medium cursor-pointer whitespace-nowrap"
          >
            Back to Campus
          </button>
        </div>
      </div>
    </div>
  );
};
