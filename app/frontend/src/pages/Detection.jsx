import { useState, useRef, useEffect } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { Upload, Shield, CheckCircle, Play, RotateCcw, AlertTriangle, Cpu } from 'lucide-react'
import clsx from 'clsx'
import VehicleTwin from '../components/VehicleTwin'
import ThreatIntelPanel from '../components/ThreatIntelPanel'

const BASE = '/api'

const MODEL_TYPES = [
  { value:'xgb',      label:'XGBoost (Recommended)', desc:'Fast & highly accurate (~30 sec)' },
  { value:'rf',       label:'Random Forest',          desc:'Reliable baseline model (~40 sec)' },
  { value:'lgb',      label:'LightGBM',               desc:'Microsoft fast boosting (~30 sec)' },
  { value:'stacking', label:'Best Accuracy',          desc:'Ensemble of 3 models (~3 min)' },
]

const DEMOS = [
  { key:'Attack_free',          label:'🟢 Normal Traffic',  desc:'Safe vehicle operation' },
  { key:'DoS_attack',           label:'🔴 DoS Attack',       desc:'Network flood attack' },
  { key:'Fuzzy_attack',         label:'🟠 Fuzzy Attack',     desc:'Data injection attack' },
  { key:'Impersonation_attack', label:'🟡 Impersonation',    desc:'Identity spoofing' },
]

export default function Detection() {
  const [step,       setStep]       = useState(1)
  const [file,       setFile]       = useState(null)
  const [mtype,      setMtype]      = useState('xgb')
  const [training,   setTraining]   = useState(false)
  const [trainPct,   setTrainPct]   = useState(0)
  const [trainStep,  setTrainStep]  = useState('')
  const [result,     setResult]     = useState(null)
  const [predicting, setPredicting] = useState(false)
  const [demoData,   setDemoData]   = useState({})
  const [dsInfo,     setDsInfo]     = useState(null)
  const [replayIdx,  setReplayIdx]  = useState(0)
  const [replaying,  setReplaying]  = useState(false)
  const [modelReady, setModelReady] = useState(false)
  const fileRef  = useRef()
  const esRef    = useRef(null)

  const replaySteps = [
    'Receiving CAN Frame data',
    'Normalizing feature values',
    `Running ${mtype.toUpperCase()} model`,
    'Calculating SHAP explanations',
    'Generating threat assessment',
  ]

  // Check if model already loaded on mount
  useEffect(() => {
    axios.get(`${BASE}/health`)
      .then(r => {
        if (r.data.model_loaded) {
          setModelReady(true)
          setStep(2)
          loadDemoData()
        }
      })
      .catch(() => {})
  }, [])

  function loadDemoData() {
    axios.get(`${BASE}/demo-data`)
      .then(r => {
        if (r.data && Object.keys(r.data).length >= 2) {
          setDemoData(r.data)
        }
      })
      .catch(() => {})
  }

  function stopProgressStream() {
    if (esRef.current) { esRef.current.close(); esRef.current = null }
  }

  function startProgressStream() {
    stopProgressStream()
    const es = new EventSource(`${BASE}/train-progress`)
    esRef.current = es
    es.onmessage = (e) => {
      try {
        const d = JSON.parse(e.data)
        setTrainPct(d.pct || 0)
        setTrainStep(d.step || '')
        if (d.status === 'done' || d.status === 'error') {
          es.close()
          esRef.current = null
        }
      } catch {}
    }
    es.onerror = () => { es.close(); esRef.current = null }
  }

  async function handleTrain() {
    if (!file) { toast.error('Please select a CSV file first'); return }
    setTraining(true)
    setTrainPct(0)
    setTrainStep('Starting…')
    startProgressStream()

    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await axios.post(
        `${BASE}/train?model_type=${mtype}`, fd,
        { timeout: 600000 }
      )
      const data = res.data
      setDsInfo({
        total_rows: data.total_rows,
        class_distribution: data.class_distribution,
        accuracy: data.metrics?.accuracy,
        f1: data.metrics?.f1_weighted,
        roc_auc: data.metrics?.roc_auc,
        model_type: data.metrics?.model_type,
      })
      setModelReady(true)
      loadDemoData()
      setStep(2)
      toast.success('✅ AI system trained and ready!')
    } catch (err) {
      stopProgressStream()
      const detail = err.response?.data?.detail || err.message || 'Training failed'
      toast.error(`❌ ${detail}`)
      setTrainStep(`Error: ${detail}`)
    } finally {
      setTraining(false)
    }
  }

  async function handleDetect(features) {
    if (!features || !Object.keys(features).length) {
      toast.error('Demo data not available. Please wait a moment and try again.')
      loadDemoData()
      return
    }
    setPredicting(true); setResult(null)
    try {
      const res = await axios.post(
        `${BASE}/predict`, { features },
        { timeout: 120000 }
      )
      setResult(res.data)
      setStep(3)
      setReplayIdx(0)
    } catch (err) {
      const detail = err.response?.data?.detail || err.message || 'Prediction failed'
      toast.error(`❌ ${detail}`)
    } finally {
      setPredicting(false)
    }
  }

  async function startReplay() {
    setReplaying(true); setReplayIdx(0)
    for (let i = 1; i <= replaySteps.length; i++) {
      await new Promise(r => setTimeout(r, 600))
      setReplayIdx(i)
    }
    setReplaying(false)
  }

  function reset() {
    setStep(1); setResult(null); setDsInfo(null)
    setFile(null); setTrainPct(0); setTrainStep('')
    stopProgressStream()
  }

  return (
    <div className="min-h-full bg-gray-950 p-6 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-3xl font-bold text-white">Vehicle Threat Detection</h1>
            <p className="text-gray-400 mt-1">Upload CAN bus data, train the AI, and detect attacks</p>
          </div>
          {modelReady && (
            <div className="flex items-center gap-2 bg-green-900/30 border border-green-700 rounded-lg px-3 py-1.5">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"/>
              <span className="text-green-300 text-sm font-medium">Model Ready</span>
            </div>
          )}
        </div>

        {/* Step bar */}
        <div className="flex items-center gap-2">
          {[{n:1,l:'Setup AI'},{n:2,l:'Run Detection'},{n:3,l:'View Results'}].map(({n,l},i,arr) => (
            <div key={n} className="flex items-center gap-2 flex-1">
              <div className={clsx('w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0',
                step>n?'bg-green-600 text-white':step===n?'bg-blue-600 text-white':'bg-gray-800 text-gray-500')}>
                {step>n ? <CheckCircle size={15}/> : n}
              </div>
              <span className={clsx('text-sm hidden md:block', step>=n?'text-white':'text-gray-500')}>{l}</span>
              {i<arr.length-1 && <div className={clsx('flex-1 h-0.5', step>n?'bg-blue-600':'bg-gray-800')}/>}
            </div>
          ))}
        </div>

        {/* ── STEP 1 ── */}
        <div className={clsx('bg-gray-900 border rounded-2xl p-6', step===1?'border-blue-600':'border-gray-800')}>
          <div className="flex items-center gap-3 mb-4">
            <div className={clsx('w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold',
              step>1?'bg-green-600':'bg-blue-600')}>
              {step>1 ? <CheckCircle size={15} className="text-white"/> : <span className="text-white">1</span>}
            </div>
            <div>
              <h2 className="text-white font-bold">Setup AI Detection System</h2>
              <p className="text-gray-400 text-sm">Upload CAN_Intrusion.csv and train the model</p>
            </div>
          </div>

          {step===1 && (
            <div className="space-y-4">
              {/* Upload */}
              <div
                onClick={() => fileRef.current?.click()}
                onDragOver={e => e.preventDefault()}
                onDrop={e => { e.preventDefault(); const f=e.dataTransfer.files[0]; if(f) setFile(f) }}
                className={clsx('flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-10 cursor-pointer transition-colors',
                  file?'border-green-500 bg-green-900/10':'border-gray-700 hover:border-blue-500 hover:bg-blue-900/10')}>
                <Upload size={32} className={file?'text-green-400':'text-gray-500'}/>
                <p className="text-gray-200 mt-3 font-medium">
                  {file ? `✅ ${file.name}` : 'Click here or drag & drop CSV file'}
                </p>
                <p className="text-gray-500 text-sm mt-1">Upload your CSV file (e.g. CAN_Intrusion.csv)</p>
                <input ref={fileRef} type="file" accept=".csv" className="hidden"
                  onChange={e => { const f=e.target.files?.[0]; if(f) setFile(f); e.target.value='' }}/>
              </div>

              {/* Model select */}
              <div>
                <p className="text-sm text-gray-300 mb-2">⚙️ Detection Mode</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {MODEL_TYPES.map(m => (
                    <button key={m.value} onClick={() => setMtype(m.value)}
                      className={clsx('border rounded-xl p-3 text-left transition-colors',
                        mtype===m.value?'border-blue-500 bg-blue-900/30':'border-gray-700 hover:border-gray-600')}>
                      <p className={clsx('text-sm font-semibold', mtype===m.value?'text-white':'text-gray-300')}>
                        {mtype===m.value&&'✓ '}{m.label}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">{m.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Train button */}
              <button onClick={handleTrain} disabled={training||!file}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl py-3 font-semibold flex items-center justify-center gap-2 transition-colors">
                {training
                  ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/>Training… Please Wait</>
                  : <><Shield size={18}/>Train Detection System</>}
              </button>

              {/* Real-time progress */}
              {training && (
                <div className="bg-blue-900/20 border border-blue-800 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-blue-300 font-semibold flex items-center gap-2">
                      <Cpu size={14} className="animate-pulse"/>
                      {trainStep || 'Initializing…'}
                    </p>
                    <span className="text-blue-400 font-bold text-sm">{trainPct}%</span>
                  </div>
                  <div className="w-full bg-gray-800 rounded-full h-2.5">
                    <div
                      className="h-2.5 bg-blue-500 rounded-full transition-all duration-500"
                      style={{ width: `${trainPct}%` }}
                    />
                  </div>
                  <p className="text-xs text-blue-400">Do not close this page while training…</p>
                </div>
              )}

              {/* Error state */}
              {!training && trainStep.startsWith('Error') && (
                <div className="bg-red-900/20 border border-red-800 rounded-xl p-4">
                  <p className="text-red-300 text-sm font-semibold flex items-center gap-2">
                    <AlertTriangle size={14}/>{trainStep}
                  </p>
                  <p className="text-red-400 text-xs mt-1">Check your CSV has a Target column with correct labels.</p>
                </div>
              )}
            </div>
          )}

          {step>1 && (
            <div className="space-y-3">
              <div className="bg-green-900/20 border border-green-800 rounded-xl p-3 text-sm text-green-300 flex items-center gap-2">
                <CheckCircle size={16}/>AI system is ready for detection
              </div>
              {dsInfo && (
                <div className="bg-gray-800 border border-gray-700 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-white font-semibold text-sm">📊 Dataset Summary</p>
                    <span className="bg-blue-900 text-blue-300 px-2 py-0.5 rounded-full text-xs font-bold">
                      {dsInfo.total_rows?.toLocaleString()} total rows
                    </span>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
                    {dsInfo.class_distribution && Object.entries(dsInfo.class_distribution).map(([label,count]) => {
                      const colors = {
                        'Attack_free':'border-green-700 bg-green-900/20 text-green-400',
                        'DoS_attack':'border-red-700 bg-red-900/20 text-red-400',
                        'Fuzzy_attack':'border-orange-700 bg-orange-900/20 text-orange-400',
                        'Impersonation_attack':'border-yellow-700 bg-yellow-900/20 text-yellow-400',
                      }
                      const icons = {'Attack_free':'🟢','DoS_attack':'🔴','Fuzzy_attack':'🟠','Impersonation_attack':'🟡'}
                      return (
                        <div key={label} className={clsx('border rounded-xl p-3 text-center', colors[label]||'border-gray-700 bg-gray-800 text-gray-300')}>
                          <p className="text-lg font-black">{count?.toLocaleString()}</p>
                          <p className="text-xs mt-1 opacity-80">{icons[label]||'⚪'} {label.replace(/_/g,' ')}</p>
                          <p className="text-xs opacity-60 mt-0.5">
                            {dsInfo.total_rows?((count/dsInfo.total_rows)*100).toFixed(1)+'%':''}
                          </p>
                        </div>
                      )
                    })}
                  </div>
                  <div className="flex flex-wrap gap-4 text-sm">
                    {dsInfo.accuracy && (
                      <span className="text-gray-400">Accuracy: <strong className="text-white">{(dsInfo.accuracy*100).toFixed(2)}%</strong></span>
                    )}
                    {dsInfo.f1 && (
                      <span className="text-gray-400">F1 Score: <strong className="text-white">{(dsInfo.f1*100).toFixed(2)}%</strong></span>
                    )}
                    {dsInfo.roc_auc && (
                      <span className="text-gray-400">ROC-AUC: <strong className="text-white">{(dsInfo.roc_auc*100).toFixed(2)}%</strong></span>
                    )}
                  </div>
                </div>
              )}
              <button onClick={reset}
                className="text-xs text-gray-500 hover:text-gray-300 underline transition-colors">
                Retrain with different file / model
              </button>
            </div>
          )}
        </div>

        {/* ── STEP 2 ── */}
        <div className={clsx('bg-gray-900 border rounded-2xl p-6',
          step===2?'border-blue-600':'border-gray-800',
          step<2&&'opacity-40 pointer-events-none')}>
          <div className="flex items-center gap-3 mb-4">
            <div className={clsx('w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold',
              step>2?'bg-green-600':step===2?'bg-blue-600':'bg-gray-700')}>
              {step>2 ? <CheckCircle size={15} className="text-white"/> : <span className="text-white">2</span>}
            </div>
            <div>
              <h2 className="text-white font-bold">Run Detection</h2>
              <p className="text-gray-400 text-sm">Select a scenario to test the AI</p>
            </div>
          </div>

          {step>=2 && (
            <div className="space-y-4">
              {Object.keys(demoData).length === 0 && (
                <div className="bg-yellow-900/20 border border-yellow-800 rounded-xl p-3 text-sm text-yellow-300 flex items-center gap-2">
                  <AlertTriangle size={14}/>
                  Demo data loading… If buttons don't work, train the model first.
                </div>
              )}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {DEMOS.map(d => (
                  <button key={d.key} onClick={() => handleDetect(demoData[d.key] || FALLBACK_FEATURES[d.key])}
                    disabled={predicting}
                    className="bg-gray-800 hover:bg-gray-700 border border-gray-700 hover:border-gray-500 rounded-xl p-4 text-left transition-colors disabled:opacity-50">
                    <p className="text-sm font-semibold text-white">{d.label}</p>
                    <p className="text-xs text-gray-500 mt-1">{d.desc}</p>
                  </button>
                ))}
              </div>
              {predicting && (
                <div className="bg-blue-900/20 border border-blue-800 rounded-xl p-4 text-sm text-blue-300 flex items-center gap-3">
                  <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin flex-shrink-0"/>
                  Analyzing vehicle network data…
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── STEP 3 ── */}
        {step>=3 && result && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-green-600 flex items-center justify-center">
                <CheckCircle size={15} className="text-white"/>
              </div>
              <h2 className="text-white font-bold text-lg">Detection Results</h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <VehicleTwin attackLabel={result.label}/>
              <ThreatIntelPanel result={result}/>
            </div>

            {/* Replay */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-white font-semibold">🔁 Detection Process Replay</h3>
                  <p className="text-gray-400 text-xs mt-0.5">Watch how the AI detected this step-by-step</p>
                </div>
                <button onClick={startReplay} disabled={replaying}
                  className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-2">
                  <Play size={14}/>{replaying?'Replaying…':'Replay'}
                </button>
              </div>
              <div className="space-y-2">
                {replaySteps.map((s,i) => (
                  <div key={i} className={clsx('flex items-center gap-3 p-3 rounded-lg transition-all duration-500',
                    i<replayIdx?'bg-green-900/20 border border-green-800':'bg-gray-800 border border-gray-700')}>
                    <div className={clsx('w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0',
                      i<replayIdx?'bg-green-600 text-white':'bg-gray-700 text-gray-400')}>
                      {i<replayIdx?'✓':i+1}
                    </div>
                    <p className={clsx('text-sm', i<replayIdx?'text-white':'text-gray-400')}>{s}</p>
                  </div>
                ))}
              </div>
            </div>

            <button onClick={() => { setStep(2); setResult(null) }}
              className="w-full bg-gray-800 hover:bg-gray-700 text-white rounded-xl py-3 text-sm font-medium flex items-center justify-center gap-2">
              <RotateCcw size={15}/>Run Another Detection
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// Fallback features if demo-data endpoint not ready
const FALLBACK_FEATURES = {
  Attack_free:          {Message_ID:790,Byte_2:0,Byte_4:8,Byte_1:5,Byte_5:5,Byte_6:32,Byte_7:234,Byte_8:10,Signal_2:26},
  DoS_attack:           {Message_ID:2016,Byte_2:0,Byte_4:8,Byte_1:0,Byte_5:0,Byte_6:0,Byte_7:0,Byte_8:0,Signal_2:0},
  Fuzzy_attack:         {Message_ID:1500,Byte_2:0,Byte_4:8,Byte_1:173,Byte_5:89,Byte_6:201,Byte_7:34,Byte_8:167,Signal_2:112},
  Impersonation_attack: {Message_ID:688,Byte_2:0,Byte_4:5,Byte_1:114,Byte_5:0,Byte_6:0,Byte_7:7,Byte_8:48,Signal_2:26},
}
