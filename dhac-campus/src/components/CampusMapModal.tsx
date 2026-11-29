import React from 'react';
import { Check, Navigation, X } from 'lucide-react';
import { LANDMARKS, LandmarkDef } from '../game/types';
import { AssamMapSvg } from './AssamMapSvg';

interface CampusMapModalProps {
  playerNormPos: { x: number; z: number; yaw?: number };
  stampedIds: string[];
  onFastTravel: (landmark: LandmarkDef) => void;
  onClose: () => void;
}

export const CampusMapModal: React.FC<CampusMapModalProps> = ({
  playerNormPos,
  stampedIds,
  onFastTravel,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-stone-950/85">
      <div className="w-full max-w-5xl rounded-2xl bg-stone-950 border border-stone-700 p-4 sm:p-6 shadow-2xl max-h-[94dvh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold text-stone-100 font-display">
              Assam Campus Map
            </h2>
            <p className="text-xs text-stone-400 mt-0.5">
              Tap any pin or building below to fast-travel across the campus.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Campus Map"
            className="w-11 h-11 rounded-xl bg-stone-900 hover:bg-stone-800 text-stone-300 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-7 rounded-xl bg-stone-900 border border-stone-800 p-3 flex items-center justify-center">
            <AssamMapSvg
              stampedIds={stampedIds}
              playerPos={playerNormPos}
              interactive
              onSelectLandmark={onFastTravel}
              className="w-full max-w-[520px] h-auto"
            />
          </div>

          <div className="lg:col-span-5 flex flex-col gap-2 max-h-[380px] overflow-y-auto pr-1">
            {LANDMARKS.map((lm) => {
              const stamped = stampedIds.includes(lm.id);
              return (
                <button
                  key={lm.id}
                  type="button"
                  onClick={() => onFastTravel(lm)}
                  className="w-full min-h-[48px] text-left rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-800 hover:border-amber-500/50 px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-semibold text-stone-100 truncate">
                      {lm.name}
                    </div>
                    <div className="text-[11px] text-stone-400 truncate">{lm.subtitle}</div>
                  </div>
                  <div className="shrink-0 flex items-center gap-1.5">
                    {stamped ? (
                      <span className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                        <Check className="w-4 h-4" />
                      </span>
                    ) : (
                      <span className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
                        <Navigation className="w-4 h-4" />
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
