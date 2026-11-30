import React from 'react';
import { AvatarConfig, ROBE_PRESETS } from '../game/types';

interface TitleScreenProps {
  avatar: AvatarConfig;
  isTouchDevice: boolean;
  onChangeAvatar: (next: AvatarConfig) => void;
  onStart: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  avatar,
  isTouchDevice,
  onChangeAvatar,
  onStart,
}) => {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between gap-4 p-3 sm:p-8 md:p-10 pointer-events-auto h-[100dvh] overflow-y-auto overscroll-contain touch-pan-y">
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(12,10,9,0.72) 0%, rgba(12,10,9,0.18) 45%, rgba(12,10,9,0.84) 100%)',
        }}
      />

      {/* Top Bespoke Inline SVG Title Lockup */}
      <div className="relative z-10 flex flex-col items-center text-center pt-1 sm:pt-4 pointer-events-none shrink-0">
        <svg
          viewBox="0 0 400 112"
          className="w-52 sm:w-80 md:w-[420px] h-auto mb-1 sm:mb-2"
          aria-label="Darul Huda Assam Virtual Campus Crest"
        >
          <path
            d="M160 50 C160 22, 200 7, 200 7 C200 7, 240 22, 240 50"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M170 50 C170 29, 200 16, 200 16 C200 16, 230 29, 230 50"
            fill="none"
            stroke="#fef3c7"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />
          <line x1="138" y1="50" x2="262" y2="50" stroke="#fbbf24" strokeOpacity="0.55" strokeWidth="1.2" />
          <path
            d="M200 22 L204 30 L212 34 L204 38 L200 46 L196 38 L188 34 L196 30 Z"
            fill="#fbbf24"
          />
          <text
            x="200"
            y="82"
            textAnchor="middle"
            fill="#fef3c7"
            fontFamily="Fraunces, Georgia, serif"
            fontSize="26"
            fontWeight="700"
            letterSpacing="2.5"
          >
            DARUL HUDA ASSAM
          </text>
          <text
            x="200"
            y="104"
            textAnchor="middle"
            fill="#fde68a"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontSize="10.5"
            fontWeight="600"
            letterSpacing="3.2"
          >
            3D VIRTUAL CAMPUS EXPLORER
          </text>
        </svg>

        <p className="max-w-lg text-[11px] sm:text-sm md:text-base text-stone-200 leading-relaxed text-balance px-2">
          Explore the Baisha-Barmara Assam campus—from the Main Gate, Sand Volleyball Court and Football Stadium to the Model School, Academic-Hostel, Canteen, and Grand Masjid.
        </p>
      </div>

      {/* Bottom Delegate Setup + Start CTA */}
      <div className="relative z-10 flex flex-col items-center gap-2.5 pb-1 pointer-events-auto shrink-0">
        <div className="w-full max-w-md rounded-2xl bg-stone-950/92 border border-amber-500/30 p-3.5 sm:p-5 shadow-2xl">
          <div className="flex flex-col gap-2.5 sm:gap-4">
            <div>
              <label
                htmlFor="delegate-name"
                className="block text-xs font-medium text-stone-300 mb-1"
              >
                Visitor Name
              </label>
              <input
                id="delegate-name"
                type="text"
                maxLength={22}
                value={avatar.name}
                onChange={(e) => onChangeAvatar({ ...avatar, name: e.target.value })}
                placeholder="Enter your name"
                className="w-full min-h-[40px] sm:min-h-[44px] rounded-lg bg-stone-900 border border-stone-700 px-3.5 py-2 text-sm text-stone-100 placeholder-stone-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-stone-300 mb-1.5">
                <span>Campus Attire</span>
                <span className="text-amber-300 font-medium">{avatar.robeName}</span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {ROBE_PRESETS.map((preset) => {
                  const selected = avatar.robeColor === preset.hex;
                  return (
                    <button
                      key={preset.hex}
                      type="button"
                      onClick={() =>
                        onChangeAvatar({
                          ...avatar,
                          robeColor: preset.hex,
                          robeName: preset.name,
                        })
                      }
                      aria-label={`Select ${preset.name}`}
                      className={`h-10 sm:h-11 rounded-lg border transition-transform flex items-center justify-center cursor-pointer ${
                        selected
                          ? 'border-amber-400 scale-[1.03]'
                          : 'border-stone-700 hover:border-stone-500'
                      }`}
                      style={{ backgroundColor: preset.hex }}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: preset.accent }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={onStart}
              className="w-full min-h-[44px] sm:min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-stone-950 font-semibold text-sm py-2.5 px-6 transition-all cursor-pointer whitespace-nowrap"
            >
              Enter Campus
            </button>
          </div>
        </div>

        <p className="text-[11px] sm:text-xs text-stone-300 text-center tracking-wide">
          {isTouchDevice
            ? 'Joystick Move · Drag Look · Tap Jump, Run & Use · Tap Gear for Settings'
            : 'WASD Move · Drag Look · Space Jump · E Use · V View · M Map · Esc Settings'}
        </p>
      </div>
    </div>
  );
};
