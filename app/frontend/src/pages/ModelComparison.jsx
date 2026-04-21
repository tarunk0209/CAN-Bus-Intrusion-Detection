import { useState } from 'react'
import { api } from '../api/client'
import toast from 'react-hot-toast'
import { Upload, GitCompare, CheckCircle, Trophy, Zap } from 'lucide-react'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip } from 'recharts'
import clsx from 'clsx'

const MODELS = [
  { value:'rf',       label:'Random Forest',     color:'bg-blue-600',   dot:'bg-blue-500',   desc:'Many decision trees working together' },
  { value:'xgb',      label:'XGBoost',           color:'bg-purple-600', dot:'bg-purple-500', desc:'Gradient boosting — industry standard' },
  { value:'lgb',      label:'LightGBM',          color:'bg-orange-600', dot:'bg-orange-500', desc:'Microsoft fast gradient boosting' },
  { value:'stacking', label:'Stacking Ensemble', color:'bg-green-600',  dot:'bg-green-500',  desc:'RF + XGB combined (best accuracy)' },
]

const METRIC_COLORS = { rf:'#3b82f6', xgb:'#a855f7', lgb:'#f97316', stacking:'#22c55e' }

export default function ModelComparison() {
  const [file,    setFile]    = useState(null)
  const [results, setResults] = useState({})
  const [loading, setLoading] = useState(false)
  const [sample,  setSample]  = useState(null)

  async function runComparison() {
    if (!file) return toast.error('Please upload a CSV file first')
    setResults({})
    setSample(null)
    setLoading(true)
    try {
      const r = await api.compareModels(file)
      setResults(r.data.results || {})
      setSample(r.data.sample_size)
      toast.success('✅ Comparison complete!')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Comparison failed')
    } finally {
      setLoading(false)
    }
  }

  const completed = MODELS.filter(m => results[m.value]?.status === 'ok')
  const best = completed.length > 0
    ? completed.reduce((a, b) =>
        (results[a.value]?.metrics?.f1_weighted || 0) > (results[b.value]?.metrics?.f1_weighted || 0) ? a : b)
    : null

  // Radar chart data
  const radarData = ['Accuracy','F1 Score','Precision','Recall'].map((metric, i) => {
    const keys = ['accuracy','f1_weighted','precision_weighted','recall_weighted']
    const entry = { metric }
    MODELS.forEach(m => {
      const v = results[m.value]?.metrics?.[keys[i]]
      entry[m.value] = v ? +(v * 100).toFixed(1) : 0
    })
    return entry
  })

  return (
    <div className="p-6 md:p-8 space-y-6 bg-gray-950 min-h-full">
      <div>
        <h1 className="text-2xl font-bold text-white">AI Model Comparison</h1>
        <p className="text-gray-400 text-sm mt-1">Compare all 4 models at once — results in ~2 minutes</p>
      </div>

      {/* Upload + Run */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-4">
        <label className={clsx('flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-6 cursor-pointer transition-colors',
          file ? 'border-green-500 bg-green-900/10' : 'border-gray-700 hover:border-blue-500')}>
          <Upload size={24} className={file ? 'text-green-400' : 'text-gray-500'}/>
          <span className="text-sm text-gray-300 mt-2">{file ? `✅ ${file.name}` : 'Click to upload your CSV file'}</span>
          <input type="file" accept=".csv" className="hidden" onChange={e => setFile(e.target.files[0])}/>
        </label>

        <button onClick={runComparison} disabled={loading || !file}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl py-3 font-semibold flex items-center justify-center gap-2 transition-colors">
          {loading
            ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/>Comparing all models…</>
            : <><GitCompare size={18}/>Compare All 4 Models</>}
        </button>

        {loading && (
          <div className="bg-blue-900/20 border border-blue-800 rounded-xl p-4 space-y-2">
            <div className="flex items-center gap-2 text-blue-300 text-sm font-semibold">
              <Zap size={14} className="animate-pulse"/>
              Training all 4 models in parallel on a fast sample…
            </div>
            <div className="w-full bg-gray-800 rounded-full h-1.5">
              <div className="h-1.5 bg-blue-500 rounded-full animate-pulse w-full"/>
            </div>
            <p className="text-xs text-blue-400">Using 3,000 samples per class for speed. Usually done in 1–3 minutes.</p>
          </div>
        )}

        {sample && (
          <p className="text-xs text-gray-500 text-center">
            Trained on {sample.toLocaleString()} balanced samples (fast comparison mode)
          </p>
        )}
      </div>

      {/* Model cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {MODELS.map(m => {
          const r = results[m.value]
          const isBest = best?.value === m.value && completed.length === MODELS.length
          const metrics = r?.metrics
          return (
            <div key={m.value} className={clsx('bg-gray-900 border rounded-xl p-5 transition-all',
              isBest ? 'border-yellow-500 shadow-lg shadow-yellow-900/20' : 'border-gray-800')}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className={clsx('w-3 h-3 rounded-full', m.dot)}/>
                  <span className="text-white font-semibold">{m.label}</span>
                  {isBest && (
                    <span className="bg-yellow-600 text-yellow-100 text-xs px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Trophy size={10}/>Best
                    </span>
                  )}
                </div>
                {loading && !metrics && <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin"/>}
                {metrics && <CheckCircle size={16} className="text-green-400"/>}
                {r?.status === 'error' && <span className="text-red-400 text-xs">Failed</span>}
              </div>
              <p className="text-gray-500 text-xs mb-4">{m.desc}</p>

              {metrics ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      ['Accuracy',  metrics.accuracy],
                      ['F1 Score',  metrics.f1_weighted],
                      ['Precision', metrics.precision_weighted],
                      ['Recall',    metrics.recall_weighted],
                    ].map(([label, val]) => (
                      <div key={label} className="bg-gray-800 rounded-lg p-2 text-center">
                        <p className="text-xs text-gray-400">{label}</p>
                        <p className="text-sm font-bold text-white">{val ? (val*100).toFixed(1)+'%' : '—'}</p>
                      </div>
                    ))}
                  </div>
                  {/* Accuracy bar */}
                  <div>
                    <div className="flex justify-between text-xs text-gray-500 mb-1">
                      <span>Accuracy</span>
                      <span className="text-white font-bold">{(metrics.accuracy*100).toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-gray-800 rounded-full h-1.5">
                      <div className="h-1.5 rounded-full transition-all duration-1000"
                        style={{ width:`${(metrics.accuracy*100).toFixed(0)}%`, background: METRIC_COLORS[m.value] }}/>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-24 flex items-center justify-center text-gray-600 text-sm">
                  {loading ? 'Training…' : 'Waiting'}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Radar chart */}
      {completed.length === MODELS.length && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-white mb-1">Performance Radar</h2>
          <p className="text-xs text-gray-500 mb-4">All metrics compared visually</p>
          <ResponsiveContainer width="100%" height={280}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="#374151"/>
              <PolarAngleAxis dataKey="metric" tick={{ fill:'#9ca3af', fontSize:12 }}/>
              {MODELS.map(m => (
                <Radar key={m.value} name={m.label} dataKey={m.value}
                  stroke={METRIC_COLORS[m.value]} fill={METRIC_COLORS[m.value]}
                  fillOpacity={0.1} strokeWidth={2}/>
              ))}
              <Tooltip contentStyle={{ background:'#1f2937', border:'none', fontSize:12 }}
                formatter={v => [`${v}%`]}/>
            </RadarChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap justify-center gap-4 mt-2">
            {MODELS.map(m => (
              <span key={m.value} className="flex items-center gap-1.5 text-xs text-gray-400">
                <span className="w-3 h-3 rounded-full inline-block" style={{ background: METRIC_COLORS[m.value] }}/>
                {m.label}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Comparison table */}
      {completed.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-white mb-4">Side-by-Side Comparison</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-center">
              <thead>
                <tr className="text-xs text-gray-400 border-b border-gray-800">
                  <th className="pb-3 text-left">Model</th>
                  <th className="pb-3">Accuracy</th>
                  <th className="pb-3">F1 Score</th>
                  <th className="pb-3">Precision</th>
                  <th className="pb-3">Recall</th>
                  {completed.some(m => results[m.value]?.metrics?.roc_auc) && <th className="pb-3">ROC-AUC</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {MODELS.filter(m => results[m.value]?.metrics).map(m => {
                  const met = results[m.value].metrics
                  const isBest = best?.value === m.value && completed.length === MODELS.length
                  return (
                    <tr key={m.value} className={isBest ? 'bg-yellow-900/10' : ''}>
                      <td className="py-3 text-left">
                        <div className="flex items-center gap-2">
                          <div className="w-2.5 h-2.5 rounded-full" style={{ background: METRIC_COLORS[m.value] }}/>
                          <span className="text-white font-medium">{m.label}</span>
                          {isBest && <span className="text-yellow-400 text-xs">🏆</span>}
                        </div>
                      </td>
                      {[met.accuracy, met.f1_weighted, met.precision_weighted, met.recall_weighted].map((v, i) => (
                        <td key={i} className={clsx('py-3 font-bold', isBest ? 'text-yellow-300' : 'text-white')}>
                          {v ? (v*100).toFixed(1)+'%' : '—'}
                        </td>
                      ))}
                      {completed.some(m => results[m.value]?.metrics?.roc_auc) && (
                        <td className={clsx('py-3 font-bold', isBest ? 'text-yellow-300' : 'text-white')}>
                          {met.roc_auc ? (met.roc_auc*100).toFixed(1)+'%' : '—'}
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {best && completed.length === MODELS.length && (
            <div className="mt-4 bg-yellow-900/20 border border-yellow-800 rounded-lg p-3 text-sm text-yellow-300 flex items-center gap-2">
              <Trophy size={14}/>
              <strong>{best.label}</strong> is the best model with {(results[best.value].metrics.f1_weighted*100).toFixed(1)}% F1 Score.
              Go to Detection page and select it for training.
            </div>
          )}
        </div>
      )}
    </div>
  )
}
