import React, { useState } from 'react';
import { Check, MapPin, Navigation, Trash2, X } from 'lucide-react';
import { CustomWaypoint, LANDMARKS, LandmarkDef } from '../game/types';
import { AssamMapSvg } from './AssamMapSvg';

interface CampusMapModalProps {
  playerNormPos: { x: number; z: number; yaw?: number };
  stampedIds: string[];
  customWaypoint: CustomWaypoint | null;
  onSetWaypoint: (wp: CustomWaypoint | null) => void;
  onFastTravel: (landmark: LandmarkDef) => void;
  onClose: () => void;
}

export const CampusMapModal: React.FC<CampusMapModalProps> = ({
  playerNormPos,
  stampedIds,
  customWaypoint,
  onSetWaypoint,
  onFastTravel,
  onClose,
}) => {
  const [pinMode, setPinMode] = useState(false);

  const handleMapCoordinateClick = (worldX: number, worldZ: number) => {
    onSetWaypoint({
      x: worldX,
      z: worldZ,
      label: `Custom Pin (${Math.round(worldX)}, ${Math.round(worldZ)})`,
    });
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-2.5 sm:p-6 bg-stone-950/85 touch-pan-y">
      <div className="w-full max-w-5xl rounded-2xl bg-stone-950 border border-stone-700 p-3.5 sm:p-6 shadow-2xl max-h-[94dvh] overflow-y-auto overscroll-contain touch-pan-y">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold text-stone-100 font-display">
              Assam Campus Map
            </h2>
            <p className="text-xs text-stone-400 mt-0.5">
              {pinMode
                ? 'Tap anywhere on the satellite map to drop an emerald 3D beacon and lock your compass.'
                : 'Tap any amber/green pin to fast-travel, or click empty ground to drop a 3D waypoint pin.'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPinMode((v) => !v)}
              className={`h-10 px-3 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                pinMode
                  ? 'bg-emerald-500 border-emerald-400 text-stone-950'
                  : 'bg-stone-900 border-stone-700 hover:border-emerald-400 text-emerald-300'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{pinMode ? 'Pin Mode On' : 'Drop 3D Pin'}</span>
            </button>

            {customWaypoint && (
              <button
                type="button"
                onClick={() => onSetWaypoint(null)}
                className="h-10 px-3 rounded-xl bg-stone-900 border border-stone-700 hover:border-red-400 text-stone-300 hover:text-red-300 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Pin</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Campus Map"
              className="w-10 h-10 rounded-xl bg-stone-900 hover:bg-stone-800 text-stone-300 flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-7 rounded-xl bg-stone-900 border border-stone-800 p-3 flex flex-col items-center justify-center gap-2">
            <AssamMapSvg
              stampedIds={stampedIds}
              playerPos={playerNormPos}
              interactive
              customWaypoint={customWaypoint}
              onMapClick={handleMapCoordinateClick}
              onSelectLandmark={(lm) => {
                if (pinMode) {
                  onSetWaypoint({ x: lm.x, z: lm.z, label: lm.name });
                } else {
                  onFastTravel(lm);
                }
              }}
              className="w-full max-w-[520px] h-auto"
            />
            {customWaypoint && (
              <div className="text-[11px] text-emerald-300 font-mono tabular-nums">
                Active 3D Pin: {customWaypoint.label}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 flex flex-col gap-2 max-h-[380px] overflow-y-auto pr-1">
            {LANDMARKS.map((lm) => {
              const stamped = stampedIds.includes(lm.id);
              return (
                <div
                  key={lm.id}
                  className="w-full min-h-[48px] rounded-xl bg-stone-900 border border-stone-800 hover:border-amber-500/50 px-3 py-2 flex items-center justify-between gap-2 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onFastTravel(lm)}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <div className="text-xs sm:text-sm font-semibold text-stone-100 truncate">
                      {lm.name}
                    </div>
                    <div className="text-[11px] text-stone-400 truncate">{lm.subtitle}</div>
                  </button>
                  <div className="shrink-0 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSetWaypoint({ x: lm.x, z: lm.z, label: lm.name })}
                      title={`Lock 3D Compass Pin on ${lm.name}`}
                      aria-label={`Pin ${lm.name}`}
                      className="w-7 h-7 rounded-lg bg-stone-800 hover:bg-emerald-500/20 text-emerald-300 flex items-center justify-center cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onFastTravel(lm)}
                      title={`Fast Travel to ${lm.name}`}
                      aria-label={`Fast Travel to ${lm.name}`}
                      className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer ${
                        stamped
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-amber-500/20 text-amber-400'
                      }`}
                    >
                      {stamped ? <Check className="w-4 h-4" /> : <Navigation className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
