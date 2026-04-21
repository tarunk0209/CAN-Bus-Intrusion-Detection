import { useState, useEffect, useRef } from 'react'
import { api } from '../api/client'
import { Cpu, AlertTriangle, CheckCircle, RotateCcw } from 'lucide-react'
import clsx from 'clsx'
import toast from 'react-hot-toast'
import ThreatIntelPanel from '../components/ThreatIntelPanel'
import VehicleTwin from '../components/VehicleTwin'

const DEFAULT_FEATURES = ['Message_ID','Byte_1','Byte_2','Byte_4','Byte_5','Byte_6','Byte_7','Byte_8','Signal_2']

const FALLBACK_SAMPLES = {
  Attack_free:          { Message_ID:790,  Byte_1:5,   Byte_2:0, Byte_4:8, Byte_5:5,   Byte_6:32,  Byte_7:234, Byte_8:10,  Signal_2:26  },
  DoS_attack:           { Message_ID:2016, Byte_1:0,   Byte_2:0, Byte_4:8, Byte_5:0,   Byte_6:0,   Byte_7:0,   Byte_8:0,   Signal_2:0   },
  Fuzzy_attack:         { Message_ID:1500, Byte_1:173, Byte_2:0, Byte_4:8, Byte_5:89,  Byte_6:201, Byte_7:34,  Byte_8:167, Signal_2:112 },
  Impersonation_attack: { Message_ID:688,  Byte_1:114, Byte_2:0, Byte_4:5, Byte_5:0,   Byte_6:0,   Byte_7:7,   Byte_8:48,  Signal_2:26  },
}

const FIELD_HINTS = {
  Message_ID:'CAN message identifier (0–2047)',
  Byte_1:'Data byte 1', Byte_2:'Data byte 2', Byte_4:'Data byte 4',
  Byte_5:'Data byte 5', Byte_6:'Data byte 6', Byte_7:'Data byte 7',
  Byte_8:'Data byte 8', Signal_2:'Signal value 2',
}

const QUICK_FILL_BTNS = [
  { key:'Attack_free',          label:'🟢 Normal Traffic',  color:'border-green-700 hover:bg-green-900/30'  },
  { key:'DoS_attack',           label:'🔴 DoS Attack',       color:'border-red-700 hover:bg-red-900/30'     },
  { key:'Fuzzy_attack',         label:'🟠 Fuzzy Attack',     color:'border-orange-700 hover:bg-orange-900/30'},
  { key:'Impersonation_attack', label:'🟡 Impersonation',    color:'border-yellow-700 hover:bg-yellow-900/30'},
]

export default function Prediction() {
  const [features,    setFeatures]    = useState({})
  const [featureKeys, setFeatureKeys] = useState(DEFAULT_FEATURES)
  const [demoData,    setDemoData]    = useState({})
  const [result,      setResult]      = useState(null)
  const [loading,     setLoading]     = useState(false)
  const [modelReady,  setModelReady]  = useState(false)
  const [activeType,  setActiveType]  = useState(null)

  // Keep ref so fillSample always has latest featureKeys
  const featureKeysRef = useRef(DEFAULT_FEATURES)
  useEffect(() => { featureKeysRef.current = featureKeys }, [featureKeys])

  useEffect(() => {
    // Load health + features
    api.health().then(r => {
      setModelReady(r.data.model_loaded)
      const keys = r.data.features?.length ? r.data.features : DEFAULT_FEATURES
      setFeatureKeys(keys)
      featureKeysRef.current = keys
      const init = {}
      keys.forEach(f => { init[f] = '' })
      setFeatures(init)
    }).catch(() => {
      const init = {}
      DEFAULT_FEATURES.forEach(f => { init[f] = '' })
      setFeatures(init)
    })

    // Load real demo data from backend
    api.demoData().then(r => {
      if (r.data && Object.keys(r.data).length >= 2) setDemoData(r.data)
    }).catch(() => {})
  }, [])

  function fillSample(type) {
    // Use real demo data from backend if available, else fallback
    const source = demoData[type] || FALLBACK_SAMPLES[type] || {}
    const keys = featureKeysRef.current
    const filled = {}
    keys.forEach(f => {
      filled[f] = source[f] !== undefined ? String(Number(source[f]).toFixed(2)) : '0'
    })
    setFeatures(filled)
    setResult(null)
    setActiveType(type)
    toast.success(`Filled: ${type.replace(/_/g, ' ')}`)
  }

  function clearAll() {
    const empty = {}
    featureKeysRef.current.forEach(f => { empty[f] = '' })
    setFeatures(empty)
    setResult(null)
    setActiveType(null)
  }

  async function handlePredict() {
    if (!modelReady) {
      toast.error('No model trained. Go to Detection page and train first.')
      return
    }

    const keys = featureKeysRef.current
    const missing = keys.filter(f => features[f] === '' || features[f] === undefined || features[f] === null)
    if (missing.length > 0) {
      toast.error(`Fill in: ${missing.slice(0, 3).join(', ')}${missing.length > 3 ? '…' : ''}`)
      return
    }

    const numFeatures = {}
    for (const f of keys) {
      const v = parseFloat(features[f])
      if (isNaN(v)) { toast.error(`Invalid value for ${f}`); return }
      numFeatures[f] = v
    }

    setLoading(true)
    setResult(null)
    try {
      const res = await api.predict(numFeatures)
      setResult(res.data)
      toast.success('✅ Prediction complete!')
    } catch (err) {
      const msg = err.response?.data?.detail || err.message || 'Prediction failed'
      toast.error(`❌ ${msg}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-6 md:p-8 space-y-6 bg-gray-950 min-h-full">

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Cpu size={22} className="text-blue-400"/> Manual Prediction
          </h1>
          <p className="text-gray-400 text-sm mt-1">Enter CAN bus feature values to get a prediction</p>
        </div>
        <div className={clsx('flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm font-medium',
          modelReady ? 'bg-green-900/30 border-green-700 text-green-300' : 'bg-red-900/30 border-red-800 text-red-300')}>
          {modelReady
            ? <><CheckCircle size={14}/>Model Ready</>
            : <><AlertTriangle size={14}/>No Model — Train First</>}
        </div>
      </div>

      {/* Quick fill */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
        <p className="text-xs text-gray-400 mb-3 font-semibold uppercase tracking-wide">
          Quick Fill with Sample Values
        </p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {QUICK_FILL_BTNS.map(({ key, label, color }) => (
            <button
              key={key}
              onClick={() => fillSample(key)}
              className={clsx(
                'border rounded-lg px-3 py-2 text-sm text-gray-300 transition-colors',
                color,
                activeType === key && 'ring-2 ring-white/20'
              )}
            >
              {label}
            </button>
          ))}
        </div>
        {activeType && (
          <p className="text-xs text-gray-500 mt-2">
            Showing: <span className="text-gray-300">{activeType.replace(/_/g,' ')}</span> — click another to switch
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Input form */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-white font-semibold">Feature Input Values</h2>
            <button onClick={clearAll}
              className="text-xs text-gray-500 hover:text-gray-300 flex items-center gap-1 transition-colors">
              <RotateCcw size={12}/> Clear All
            </button>
          </div>

          <form onSubmit={handlePredict} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 max-h-[420px] overflow-y-auto pr-1">
              {featureKeys.map(f => (
                <div key={f}>
                  <label className="block text-xs text-gray-400 mb-1">
                    {f}
                    {FIELD_HINTS[f] && (
                      <span className="text-gray-600 ml-1">— {FIELD_HINTS[f]}</span>
                    )}
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={features[f] ?? ''}
                    onChange={e => setFeatures(prev => ({ ...prev, [f]: e.target.value }))}
                    placeholder="Enter value"
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm font-mono placeholder-gray-600 focus:outline-none focus:border-blue-500 transition-colors"
                  />
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handlePredict}
              disabled={loading || !modelReady}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl py-3 font-semibold flex items-center justify-center gap-2 transition-colors mt-2"
            >
              {loading
                ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/>Analyzing…</>
                : <><Cpu size={16}/>Run Prediction</>}
            </button>
          </form>
        </div>

        {/* Result */}
        <div>
          {!result && !loading && (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 flex flex-col items-center justify-center h-full min-h-64 text-center">
              <Cpu size={40} className="text-gray-700 mb-3"/>
              <p className="text-gray-400 font-medium">No prediction yet</p>
              <p className="text-gray-600 text-sm mt-1">Fill values and click Run Prediction</p>
            </div>
          )}
          {loading && (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 flex flex-col items-center justify-center h-full min-h-64">
              <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-3"/>
              <p className="text-blue-300 text-sm">Running AI model…</p>
            </div>
          )}
          {result && !loading && <ThreatIntelPanel result={result}/>}
        </div>
      </div>

      {result && <VehicleTwin attackLabel={result.label}/>}
    </div>
  )
}
