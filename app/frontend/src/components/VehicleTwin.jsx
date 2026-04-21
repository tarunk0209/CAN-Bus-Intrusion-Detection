import clsx from 'clsx'

// Attack type → which car parts are affected
const ATTACK_PARTS = {
  DoS_attack: ['ecu', 'canbus'],
  Fuzzy_attack: ['sensors', 'canbus'],
  Impersonation_attack: ['ecu', 'sensors', 'canbus'],
  Attack_free: [],
}

const PART_POSITIONS = {
  engine:  { x: 18, y: 38, w: 14, h: 10, label: 'Engine' },
  ecu:     { x: 36, y: 35, w: 12, h: 8,  label: 'ECU' },
  canbus:  { x: 50, y: 50, w: 20, h: 6,  label: 'CAN Bus' },
  sensors: { x: 72, y: 38, w: 12, h: 8,  label: 'Sensors' },
  brakes:  { x: 18, y: 58, w: 10, h: 7,  label: 'Brakes' },
  steering:{ x: 72, y: 58, w: 12, h: 7,  label: 'Steering' },
}

export default function VehicleTwin({ attackLabel = 'Attack_free' }) {
  const affected = ATTACK_PARTS[attackLabel] || []
  const isAttack = attackLabel !== 'Attack_free'

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-white font-semibold text-sm">Vehicle Digital Twin</h3>
          <p className="text-gray-500 text-xs mt-0.5">Real-time component status</p>
        </div>
        <span className={clsx('text-xs px-2 py-1 rounded-full font-bold',
          isAttack ? 'bg-red-900 text-red-300' : 'bg-green-900 text-green-300')}>
          {isAttack ? '⚠️ Under Attack' : '✅ All Systems Normal'}
        </span>
      </div>

      {/* SVG Car */}
      <div className="relative w-full" style={{ paddingBottom: '42%' }}>
        <svg viewBox="0 0 100 42" className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
          {/* Car body */}
          <rect x="8" y="18" width="84" height="18" rx="4" fill="#1e293b" stroke="#334155" strokeWidth="0.5" />
          {/* Roof */}
          <path d="M25 18 Q35 8 65 8 Q75 8 82 18Z" fill="#1e293b" stroke="#334155" strokeWidth="0.5" />
          {/* Windows */}
          <path d="M28 18 Q36 11 52 11 L52 18Z" fill="#0f172a" stroke="#3b82f6" strokeWidth="0.3" opacity="0.8" />
          <path d="M54 11 Q68 11 74 18 L54 18Z" fill="#0f172a" stroke="#3b82f6" strokeWidth="0.3" opacity="0.8" />
          {/* Wheels */}
          <circle cx="24" cy="36" r="5" fill="#0f172a" stroke="#475569" strokeWidth="0.8" />
          <circle cx="24" cy="36" r="2.5" fill="#1e293b" stroke="#64748b" strokeWidth="0.5" />
          <circle cx="76" cy="36" r="5" fill="#0f172a" stroke="#475569" strokeWidth="0.8" />
          <circle cx="76" cy="36" r="2.5" fill="#1e293b" stroke="#64748b" strokeWidth="0.5" />
          {/* Headlights */}
          <rect x="8" y="22" width="4" height="3" rx="1" fill={isAttack && affected.includes('ecu') ? '#ef4444' : '#fbbf24'} opacity="0.9" />
          <rect x="88" y="22" width="4" height="3" rx="1" fill="#ef4444" opacity="0.4" />

          {/* Component boxes */}
          {Object.entries(PART_POSITIONS).map(([key, pos]) => {
            const isAffected = affected.includes(key)
            return (
              <g key={key}>
                <rect
                  x={pos.x} y={pos.y} width={pos.w} height={pos.h} rx="1.5"
                  fill={isAffected ? '#7f1d1d' : '#1e3a5f'}
                  stroke={isAffected ? '#ef4444' : '#3b82f6'}
                  strokeWidth={isAffected ? '0.8' : '0.4'}
                  opacity={isAffected ? 1 : 0.7}
                >
                  {isAffected && (
                    <animate attributeName="opacity" values="1;0.4;1" dur="1s" repeatCount="indefinite" />
                  )}
                </rect>
                <text
                  x={pos.x + pos.w / 2} y={pos.y + pos.h / 2 + 1}
                  textAnchor="middle" fontSize="1.8"
                  fill={isAffected ? '#fca5a5' : '#93c5fd'}
                  fontFamily="sans-serif"
                >
                  {pos.label}
                </text>
              </g>
            )
          })}

          {/* CAN bus line */}
          <line x1="30" y1="53" x2="70" y2="53" stroke={affected.includes('canbus') ? '#ef4444' : '#3b82f6'}
            strokeWidth="0.5" strokeDasharray={affected.includes('canbus') ? '2,1' : '0'} opacity="0.6" />
        </svg>
      </div>

      {/* Legend */}
      <div className="flex gap-4 mt-3 text-xs text-gray-400">
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-900 border border-blue-500 inline-block" /> Normal</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-900 border border-red-500 inline-block" /> Under Attack</span>
      </div>
    </div>
  )
}
