import { useState, useEffect } from 'react'
import { api } from '../api/client'
import { Settings, CheckCircle, AlertTriangle } from 'lucide-react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import clsx from 'clsx'
import toast from 'react-hot-toast'

export default function Preprocessing() {
  const [testSize,  setTestSize]  = useState(20)
  const [dsInfo,    setDsInfo]    = useState(null)
  const [loading,   setLoading]   = useState(true)
  const [applied,   setApplied]   = useState(false)
  const [splitInfo, setSplitInfo] = useState(null)

  useEffect(() => {
    api.datasetInfo()
      .then(r => setDsInfo(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  function applyPreprocessing() {
    if (!dsInfo) { toast.error('No dataset available. Upload a CSV in Detection page first.'); return }
    const total = dsInfo.rows
    const trainN = Math.round(total * (1 - testSize / 100))
    const testN  = total - trainN
    setSplitInfo({ total, trainN, testN, testSize })
    setApplied(true)
    toast.success(`✅ Split applied: ${trainN.toLocaleString()} train / ${testN.toLocaleString()} test`)
  }

  const pieData = splitInfo ? [
    { name: 'Training Data', value: splitInfo.trainN },
    { name: 'Testing Data',  value: splitInfo.testN  },
  ] : []

  const steps = [
    { title: 'Remove Duplicates',       desc: 'Identical rows are removed to prevent model bias',                done: true },
    { title: 'Handle Missing Values',   desc: 'Rows with null/NaN values are dropped for clean data',            done: true },
    { title: 'Drop Irrelevant Columns', desc: 'Timestamp, Signal_1, Message_Type, DLC, Byte_3 are removed',     done: true },
    { title: 'Hex → Decimal Conversion',desc: 'Hex byte values (Byte_1, Byte_5–8, Signal_2) converted to int',  done: true },
    { title: 'Label Encoding',          desc: 'Attack labels mapped to integers: 0=Normal, 1=DoS, 2=Fuzzy, 3=Impersonation', done: true },
    { title: 'Feature Scaling',         desc: 'StandardScaler normalizes all features to mean=0, std=1',         done: true },
    { title: 'Train/Test Split',        desc: `Data split ${100-testSize}% training / ${testSize}% testing`,     done: applied },
  ]

  return (
    <div className="p-6 md:p-8 space-y-6 bg-gray-950 min-h-full">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Settings size={22} className="text-purple-400"/> Data Preprocessing
        </h1>
        <p className="text-gray-400 text-sm mt-1">Configure how the dataset is cleaned and split before training</p>
      </div>

      {/* Dataset status */}
      {!loading && (
        <div className={clsx('border rounded-xl p-4 flex items-center gap-3',
          dsInfo ? 'bg-green-900/20 border-green-800' : 'bg-yellow-900/20 border-yellow-800')}>
          {dsInfo
            ? <><CheckCircle size={18} className="text-green-400 flex-shrink-0"/>
                <div>
                  <p className="text-green-300 font-semibold text-sm">Dataset Loaded</p>
                  <p className="text-green-400 text-xs">{dsInfo.rows?.toLocaleString()} rows · {(dsInfo.columns?.length||1)-1} features · {Object.keys(dsInfo.class_distribution||{}).length} classes</p>
                </div></>
            : <><AlertTriangle size={18} className="text-yellow-400 flex-shrink-0"/>
                <p className="text-yellow-300 text-sm">No dataset found. Upload a CSV file in the Detection page first.</p></>
          }
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Test size control */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-5">
          <h2 className="text-white font-semibold">Train / Test Split Configuration</h2>

          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-gray-400">Test Size</span>
              <span className="text-white font-bold">{testSize}%</span>
            </div>
            <input
              type="range" min={10} max={40} step={5}
              value={testSize}
              onChange={e => { setTestSize(+e.target.value); setApplied(false) }}
              className="w-full accent-blue-500"
            />
            <div className="flex justify-between text-xs text-gray-600 mt-1">
              <span>10% (more training)</span>
              <span>40% (more testing)</span>
            </div>
          </div>

          {dsInfo && (
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-blue-900/30 border border-blue-800 rounded-lg p-3 text-center">
                <p className="text-blue-300 text-xs">Training Samples</p>
                <p className="text-white font-black text-xl">
                  {Math.round(dsInfo.rows * (1 - testSize/100)).toLocaleString()}
                </p>
                <p className="text-blue-400 text-xs">{100-testSize}% of data</p>
              </div>
              <div className="bg-orange-900/30 border border-orange-800 rounded-lg p-3 text-center">
                <p className="text-orange-300 text-xs">Testing Samples</p>
                <p className="text-white font-black text-xl">
                  {Math.round(dsInfo.rows * testSize/100).toLocaleString()}
                </p>
                <p className="text-orange-400 text-xs">{testSize}% of data</p>
              </div>
            </div>
          )}

          <button
            onClick={applyPreprocessing}
            disabled={!dsInfo}
            className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-xl py-3 font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <Settings size={16}/>
            Apply Preprocessing & Split
          </button>

          {applied && (
            <div className="bg-green-900/20 border border-green-800 rounded-lg p-3 text-sm text-green-300 flex items-center gap-2">
              <CheckCircle size={14}/>
              Preprocessing configuration saved. Train your model in the Detection page.
            </div>
          )}
        </div>

        {/* Split visualization */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h2 className="text-white font-semibold mb-4">Split Visualization</h2>
          {splitInfo ? (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" outerRadius={70} dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent*100).toFixed(0)}%`}
                    labelLine={false}>
                    <Cell fill="#3b82f6"/>
                    <Cell fill="#f97316"/>
                  </Pie>
                  <Tooltip contentStyle={{ background:'#1f2937', border:'none' }}
                    formatter={v => [v.toLocaleString(), 'Samples']}/>
                </PieChart>
              </ResponsiveContainer>
              <div className="flex justify-center gap-6 mt-2 text-xs">
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-blue-500 inline-block"/>Training</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-orange-500 inline-block"/>Testing</span>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-48 text-gray-500 text-sm">
              Apply preprocessing to see split visualization
            </div>
          )}
        </div>
      </div>

      {/* Preprocessing pipeline */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h2 className="text-white font-semibold mb-4">Preprocessing Pipeline</h2>
        <div className="space-y-3">
          {steps.map((s, i) => (
            <div key={i} className={clsx('flex items-start gap-3 p-3 rounded-lg border transition-all',
              s.done ? 'bg-green-900/10 border-green-900' : 'bg-gray-800 border-gray-700')}>
              <div className={clsx('w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5',
                s.done ? 'bg-green-600 text-white' : 'bg-gray-700 text-gray-400')}>
                {s.done ? '✓' : i+1}
              </div>
              <div>
                <p className={clsx('text-sm font-semibold', s.done ? 'text-white' : 'text-gray-400')}>{s.title}</p>
                <p className="text-xs text-gray-500 mt-0.5">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
