import clsx from 'clsx'
import { AlertTriangle, CheckCircle, ChevronRight, Zap, Shield, Eye } from 'lucide-react'

const ATTACK_INFO = {
  Attack_free: {
    icon: '✅', color: 'green', severity: 0,
    title: 'No Threat Detected',
    what: 'All vehicle systems are communicating normally.',
    cause: 'Normal CAN bus message frequency and patterns.',
    actions: ['Continue normal operation', 'Monitor periodically', 'Keep firmware updated'],
    block: false,
  },
  DoS_attack: {
    icon: '🔴', color: 'red', severity: 85,
    title: 'Denial of Service Attack',
    what: 'Your vehicle network is being flooded with fake messages, potentially disabling critical systems.',
    cause: 'Abnormally high message frequency detected on CAN bus.',
    actions: ['Block incoming CAN messages immediately', 'Disconnect OBD-II port', 'Contact vehicle security team', 'Do not drive until resolved'],
    block: true,
  },
  Fuzzy_attack: {
    icon: '🟠', color: 'orange', severity: 72,
    title: 'Fuzzy / Injection Attack',
    what: 'Random malicious data is being injected into your vehicle network.',
    cause: 'Unusual random patterns detected in CAN frame data bytes.',
    actions: ['Stop vehicle safely', 'Run full ECU diagnostic', 'Check all connected devices', 'Update ECU firmware'],
    block: true,
  },
  Impersonation_attack: {
    icon: '🟡', color: 'yellow', severity: 78,
    title: 'Impersonation Attack',
    what: 'A device is pretending to be a trusted vehicle component to send unauthorized commands.',
    cause: 'Duplicate message IDs detected from unauthorized source.',
    actions: ['Revoke unauthorized device access', 'Check all OBD/Bluetooth connections', 'Update security credentials', 'Monitor ECU behavior'],
    block: true,
  },
}

const severityColor = (s) => {
  if (s === 0) return 'bg-green-500'
  if (s < 50) return 'bg-yellow-500'
  if (s < 75) return 'bg-orange-500'
  return 'bg-red-500'
}

export default function ThreatIntelPanel({ result }) {
  if (!result) return null
  const info = ATTACK_INFO[result.label] || ATTACK_INFO['Attack_free']
  const isAttack = result.prediction !== 0

  const borderColor = {
    green: 'border-green-700', red: 'border-red-700',
    orange: 'border-orange-700', yellow: 'border-yellow-700',
  }[info.color]

  const bgColor = {
    green: 'bg-green-900/20', red: 'bg-red-900/20',
    orange: 'bg-orange-900/20', yellow: 'bg-yellow-900/20',
  }[info.color]

  const textColor = {
    green: 'text-green-400', red: 'text-red-400',
    orange: 'text-orange-400', yellow: 'text-yellow-400',
  }[info.color]

  return (
    <div className={clsx('border-2 rounded-2xl p-6 space-y-5', borderColor, bgColor)}>
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <span className="text-3xl">{info.icon}</span>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold">Threat Intelligence</p>
            <p className={clsx('text-xl font-black', textColor)}>{info.title}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-400 mb-1">Confidence</p>
          <p className={clsx('text-3xl font-black', textColor)}>{(result.confidence * 100).toFixed(0)}%</p>
        </div>
      </div>

      {/* Severity meter */}
      <div>
        <div className="flex justify-between text-xs text-gray-400 mb-1">
          <span>Severity Score</span>
          <span className={clsx('font-bold', textColor)}>{info.severity}/100</span>
        </div>
        <div className="w-full bg-gray-800 rounded-full h-3">
          <div
            className={clsx('h-3 rounded-full transition-all duration-1000', severityColor(info.severity))}
            style={{ width: `${info.severity}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-gray-600 mt-1">
          <span>Low</span><span>Medium</span><span>High</span><span>Critical</span>
        </div>
      </div>

      {/* What happened */}
      <div className="bg-black/20 rounded-xl p-4 space-y-3">
        <div>
          <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1 flex items-center gap-1">
            <Eye size={12} /> What happened?
          </p>
          <p className="text-gray-200 text-sm">{info.what}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1 flex items-center gap-1">
            <Zap size={12} /> Possible cause
          </p>
          <p className="text-gray-200 text-sm">{info.cause}</p>
        </div>
      </div>

      {/* Detection breakdown */}
      <div>
        <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-3">Detection Breakdown</p>
        <div className="space-y-2">
          {Object.entries(result.probabilities).map(([label, prob]) => {
            const isThis = label === result.label
            return (
              <div key={label} className="flex items-center gap-3 text-xs">
                <span className="w-36 text-gray-300 truncate">{label.replace(/_/g, ' ')}</span>
                <div className="flex-1 bg-black/30 rounded-full h-2">
                  <div className={clsx('h-2 rounded-full', isThis ? severityColor(info.severity) : 'bg-gray-600')}
                    style={{ width: `${(prob * 100).toFixed(1)}%` }} />
                </div>
                <span className={clsx('w-10 text-right font-bold', isThis ? textColor : 'text-gray-500')}>
                  {(prob * 100).toFixed(0)}%
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Why detected (SHAP) */}
      {result.shap_top_features?.length > 0 && (
        <div>
          <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-3">Why was this detected?</p>
          <div className="grid grid-cols-2 gap-2">
            {result.shap_top_features.slice(0, 6).map(([feat, val]) => (
              <div key={feat} className="bg-black/20 rounded-lg px-3 py-2 flex items-center justify-between">
                <span className="text-gray-300 text-xs">{feat}</span>
                <span className={clsx('text-xs font-bold px-1.5 py-0.5 rounded', val > 0 ? 'bg-red-900 text-red-300' : 'bg-green-900 text-green-300')}>
                  {val > 0 ? '↑ Suspicious' : '↓ Normal'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommended actions */}
      <div>
        <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-3 flex items-center gap-1">
          <Shield size={12} /> Recommended Actions
        </p>
        <ul className="space-y-2">
          {info.actions.map((action, i) => (
            <li key={i} className={clsx('flex items-center gap-2 text-sm rounded-lg px-3 py-2',
              i === 0 && isAttack ? 'bg-red-900/40 text-red-200 font-semibold' : 'text-gray-300')}>
              <ChevronRight size={14} className={textColor} />
              {i === 0 && isAttack && <span className="text-xs bg-red-700 text-white px-1.5 py-0.5 rounded font-bold mr-1">URGENT</span>}
              {action}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
