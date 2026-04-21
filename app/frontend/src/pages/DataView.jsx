import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { Database, Upload, RefreshCw } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import clsx from 'clsx'

const CLASS_COLORS = {
  Attack_free: '#22c55e', DoS_attack: '#ef4444',
  Fuzzy_attack: '#f97316', Impersonation_attack: '#eab308',
}

export default function DataView() {
  const [info,    setInfo]    = useState(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')
  const [tab,     setTab]     = useState('overview')

  function load() {
    setLoading(true); setError('')
    api.datasetInfo()
      .then(r => setInfo(r.data))
      .catch(e => setError(e.response?.data?.detail || 'No dataset uploaded yet. Please upload a CSV in the Detection page first.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const distData = info?.class_distribution
    ? Object.entries(info.class_distribution).map(([k, v]) => ({ name: k.replace(/_/g,' '), value: v, key: k }))
    : []

  return (
    <div className="p-6 md:p-8 space-y-6 bg-gray-950 min-h-full">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Database size={22} className="text-blue-400"/> Dataset View
          </h1>
          <p className="text-gray-400 text-sm mt-1">Explore the CAN bus intrusion dataset used for training</p>
        </div>
        <button onClick={load} className="bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-2 transition-colors">
          <RefreshCw size={14}/> Refresh
        </button>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"/>
        </div>
      )}

      {error && !loading && (
        <div className="bg-yellow-900/20 border border-yellow-800 rounded-xl p-6 text-center">
          <Upload size={36} className="text-yellow-500 mx-auto mb-3"/>
          <p className="text-yellow-300 font-semibold">Dataset Not Available</p>
          <p className="text-yellow-400 text-sm mt-1">{error}</p>
        </div>
      )}

      {info && !loading && (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label:'Total Rows',    value: info.rows?.toLocaleString(),       color:'text-blue-400' },
              { label:'Features',      value: (info.columns?.length - 1) || 0,   color:'text-purple-400' },
              { label:'Attack Types',  value: Object.keys(info.class_distribution||{}).length, color:'text-orange-400' },
              { label:'Missing Values',value: info.missing_values ?? 0,           color:'text-green-400' },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-gray-900 border border-gray-800 rounded-xl p-4 text-center">
                <p className={clsx('text-2xl font-black', color)}>{value}</p>
                <p className="text-xs text-gray-400 mt-1">{label}</p>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div className="flex gap-2 border-b border-gray-800 pb-0">
            {[['overview','Overview'],['preview','Data Preview'],['stats','Statistics']].map(([v,l]) => (
              <button key={v} onClick={() => setTab(v)}
                className={clsx('px-4 py-2 text-sm font-medium border-b-2 transition-colors -mb-px',
                  tab===v ? 'border-blue-500 text-white' : 'border-transparent text-gray-500 hover:text-gray-300')}>
                {l}
              </button>
            ))}
          </div>

          {/* Overview tab */}
          {tab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Class distribution chart */}
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                <h2 className="text-sm font-semibold text-white mb-1">Class Distribution</h2>
                <p className="text-xs text-gray-500 mb-4">Number of samples per attack type</p>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={distData}>
                    <XAxis dataKey="name" tick={{ fill:'#9ca3af', fontSize:10 }} interval={0}/>
                    <YAxis tick={{ fill:'#9ca3af', fontSize:10 }}/>
                    <Tooltip contentStyle={{ background:'#1f2937', border:'none', fontSize:12 }}
                      formatter={v => [v.toLocaleString(), 'Samples']}/>
                    <Bar dataKey="value" radius={[4,4,0,0]}>
                      {distData.map((d, i) => (
                        <Cell key={i} fill={CLASS_COLORS[d.key] || '#3b82f6'}/>
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Class breakdown */}
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                <h2 className="text-sm font-semibold text-white mb-4">Class Breakdown</h2>
                <div className="space-y-3">
                  {distData.map(({ name, value, key }) => {
                    const pct = info.rows ? ((value / info.rows) * 100).toFixed(1) : 0
                    return (
                      <div key={key}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-gray-300">{name}</span>
                          <span className="text-gray-400">{value?.toLocaleString()} ({pct}%)</span>
                        </div>
                        <div className="w-full bg-gray-800 rounded-full h-2">
                          <div className="h-2 rounded-full transition-all"
                            style={{ width:`${pct}%`, background: CLASS_COLORS[key] || '#3b82f6' }}/>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Columns list */}
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 lg:col-span-2">
                <h2 className="text-sm font-semibold text-white mb-4">Dataset Columns</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {info.columns?.map(col => (
                    <div key={col} className={clsx('rounded-lg px-3 py-2 text-xs font-mono',
                      col === 'Target'
                        ? 'bg-blue-900/40 border border-blue-700 text-blue-300'
                        : 'bg-gray-800 border border-gray-700 text-gray-300')}>
                      {col}
                      {col === 'Target' && <span className="ml-1 text-blue-400">(label)</span>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Preview tab */}
          {tab === 'preview' && (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-white mb-4">First 10 Rows</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-gray-700">
                      {info.columns?.map(col => (
                        <th key={col} className="pb-2 pr-4 text-gray-400 font-semibold whitespace-nowrap">{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800">
                    {info.preview?.map((row, i) => (
                      <tr key={i} className="hover:bg-gray-800/50">
                        {info.columns?.map(col => (
                          <td key={col} className={clsx('py-2 pr-4 whitespace-nowrap font-mono',
                            col === 'Target' ? 'text-blue-300 font-bold' : 'text-gray-300')}>
                            {typeof row[col] === 'number' ? row[col].toFixed ? row[col].toFixed(2) : row[col] : row[col]}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Stats tab */}
          {tab === 'stats' && info.describe && (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-white mb-4">Statistical Summary</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-center">
                  <thead>
                    <tr className="border-b border-gray-700">
                      <th className="pb-2 pr-4 text-gray-400 text-left">Statistic</th>
                      {Object.keys(info.describe).filter(c => c !== 'Target').map(col => (
                        <th key={col} className="pb-2 px-3 text-gray-400 whitespace-nowrap">{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800">
                    {['count','mean','std','min','25%','50%','75%','max'].map(stat => (
                      <tr key={stat} className="hover:bg-gray-800/50">
                        <td className="py-2 pr-4 text-gray-400 font-semibold text-left">{stat}</td>
                        {Object.entries(info.describe).filter(([c]) => c !== 'Target').map(([col, vals]) => (
                          <td key={col} className="py-2 px-3 text-gray-300 font-mono">
                            {vals[stat] !== undefined ? Number(vals[stat]).toFixed(2) : '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
