import { Sprout } from 'lucide-react';

export default function LearningGardenVisual({
  completedMissions = 1,
  themeColor = '#059669',
}) {
  const stage =
    completedMissions >= 8
      ? { level: 4, label: 'Flourishing Bloom', desc: 'Tumbuh mekar penuh percaya diri!' }
      : completedMissions >= 5
        ? { level: 3, label: 'Budding Explorer', desc: 'Mulai berbunga dan siap berkarya lebih jauh.' }
        : completedMissions >= 3
          ? { level: 2, label: 'Leafy Sprout', desc: 'Akar dan daun tumbuh kuat melalui eksperimen.' }
          : { level: 1, label: 'Young Seedling', desc: 'Benih rasa ingin tahu baru mulai bertumbuh.' };

  return (
    <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 via-white to-teal-50 p-5 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Sprout className="w-4 h-4 text-emerald-600" />
            Learning Garden
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Visualisasi pertumbuhan belajar ({completedMissions} misi selesai)
          </p>
        </div>
        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
          Stage {stage.level}/4
        </span>
      </div>

      {/* Custom SVG Plant Growth */}
      <div className="my-4 flex items-center justify-center">
        <svg viewBox="0 0 220 150" className="w-52 h-36">
          {/* Sky sun */}
          <circle cx="185" cy="30" r="14" fill="#fde047" opacity="0.85" />
          {/* Soil */}
          <ellipse cx="110" cy="132" rx="75" ry="12" fill="#92400e" opacity="0.25" />
          <path d="M50 132 Q110 118 170 132 Z" fill="#78350f" opacity="0.7" />

          {/* Main Stem */}
          <path
            d={
              stage.level >= 3
                ? 'M110 128 Q106 85 110 46'
                : stage.level === 2
                  ? 'M110 128 Q108 98 110 72'
                  : 'M110 128 Q110 110 110 95'
            }
            stroke="#16a34a"
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />

          {/* Base Leaves (Stage >= 1) */}
          <path
            d="M110 108 Q86 96 82 108 Q96 118 110 108 Z"
            fill="#22c55e"
          />
          <path
            d="M110 102 Q134 90 138 102 Q124 112 110 102 Z"
            fill="#16a34a"
          />

          {/* Mid Leaves (Stage >= 2) */}
          {stage.level >= 2 && (
            <>
              <path
                d="M110 82 Q80 68 74 82 Q92 94 110 82 Z"
                fill="#4ade80"
              />
              <path
                d="M110 76 Q140 62 146 76 Q128 88 110 76 Z"
                fill="#22c55e"
              />
            </>
          )}

          {/* Bud / Flower (Stage >= 3) */}
          {stage.level === 3 && (
            <circle cx="110" cy="44" r="10" fill={themeColor} opacity="0.9" />
          )}

          {/* Full Bloom (Stage === 4) */}
          {stage.level >= 4 && (
            <g transform="translate(110, 44)">
              <circle cx="0" cy="-12" r="9" fill="#f43f5e" />
              <circle cx="12" cy="0" r="9" fill="#f43f5e" />
              <circle cx="0" cy="12" r="9" fill="#f43f5e" />
              <circle cx="-12" cy="0" r="9" fill="#f43f5e" />
              <circle cx="0" cy="0" r="7" fill="#facc15" />
            </g>
          )}
        </svg>
      </div>

      <div className="rounded-xl bg-white/80 border border-emerald-100 p-3 text-center">
        <p className="text-xs font-bold text-emerald-900">{stage.label}</p>
        <p className="text-[11px] text-emerald-700 mt-0.5">{stage.desc}</p>
      </div>
    </div>
  );
}
