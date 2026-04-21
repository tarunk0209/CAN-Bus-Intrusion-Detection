import { useEffect, useState } from 'react'
import { api } from '../api/client'
import clsx from 'clsx'
import { Clock, Shield, AlertTriangle, CheckCircle, Download } from 'lucide-react'

function ThreatBadge({ level }) {
  const s = { low:'bg-green-900 text-green-300', medium:'bg-yellow-900 text-yellow-300', high:'bg-red-900 text-red-300' }
  const ic = { low:'🟢', medium:'🟡', high:'🔴' }
  return (
    <span className={clsx('px-2 py-0.5 rounded-full text-xs font-semibold uppercase flex items-center gap-1 w-fit', s[level])}>
      {ic[level]} {level}
    </span>
  )
}

function exportCSV(logs) {
  const header = 'ID,Time,Label,Confidence,Threat Level\n'
  const rows = logs.map(l =>
    `${l.id},"${l.timestamp.slice(0,19).replace('T',' ')}","${l.label}",${(l.confidence*100).toFixed(1)}%,${l.threat_level}`
  ).join('\n')
  const blob = new Blob([header+rows], { type:'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href=url; a.download='detection_logs.csv'; a.click()
}

export default function Logs() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    api.logs(200).then(r=>setLogs(r.data)).catch(()=>{}).finally(()=>setLoading(false))
  },[])

  const filtered = filter==='all' ? logs
    : filter==='attacks' ? logs.filter(l=>l.prediction!==0)
    : logs.filter(l=>l.prediction===0)

  const attacks = logs.filter(l=>l.prediction!==0).length

  return (
    <div className="p-6 md:p-8 space-y-6 bg-gray-950 min-h-full">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Detection History</h1>
          <p className="text-gray-400 text-sm mt-1">All past vehicle security checks</p>
        </div>
        {logs.length>0&&(
          <button onClick={()=>exportCSV(logs)}
            className="bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-2 transition-colors">
            <Download size={14}/> Export CSV
          </button>
        )}
      </div>

      {/* Summary */}
      {logs.length>0&&(
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-white">{logs.length}</p>
            <p className="text-xs text-gray-400 mt-1">Total Checks</p>
          </div>
          <div className="bg-green-900/30 border border-green-800 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-green-400">{logs.length-attacks}</p>
            <p className="text-xs text-gray-400 mt-1">Safe Results</p>
          </div>
          <div className="bg-red-900/30 border border-red-800 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-red-400">{attacks}</p>
            <p className="text-xs text-gray-400 mt-1">Threats Found</p>
          </div>
        </div>
      )}

      {/* Filter */}
      {logs.length>0&&(
        <div className="flex gap-2">
          {[['all','All'],['attacks','Attacks Only'],['safe','Safe Only']].map(([v,l])=>(
            <button key={v} onClick={()=>setFilter(v)}
              className={clsx('px-4 py-1.5 rounded-lg text-sm transition-colors',
                filter===v?'bg-blue-600 text-white':'bg-gray-800 text-gray-400 hover:text-white')}>
              {l}
            </button>
          ))}
        </div>
      )}

      {/* Log list */}
      {loading?(
        <div className="text-center py-16 text-gray-500">Loading history…</div>
      ):logs.length===0?(
        <div className="text-center py-16">
          <Shield size={48} className="text-gray-700 mx-auto mb-4"/>
          <p className="text-gray-400 font-medium">No detection history yet</p>
          <p className="text-gray-600 text-sm mt-1">Run a detection to see results here</p>
        </div>
      ):(
        <div className="space-y-2">
          {filtered.map(log=>(
            <div key={log.id} className={clsx('bg-gray-900 border rounded-xl p-4 flex items-center justify-between gap-4',
              log.prediction!==0?'border-red-900/50':'border-gray-800')}>
              <div className="flex items-center gap-3">
                {log.prediction===0
                  ?<CheckCircle size={18} className="text-green-400 flex-shrink-0"/>
                  :<AlertTriangle size={18} className="text-red-400 flex-shrink-0"/>}
                <div>
                  <p className="text-white font-semibold text-sm">{log.label.replace(/_/g,' ')}</p>
                  <div className="flex items-center gap-1 text-xs text-gray-500 mt-0.5">
                    <Clock size={10}/>
                    {log.timestamp.slice(0,19).replace('T',' ')}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4 flex-shrink-0">
                <div className="text-right hidden md:block">
                  <p className="text-xs text-gray-500">Confidence</p>
                  <p className="text-white font-bold">{(log.confidence*100).toFixed(0)}%</p>
                </div>
                <ThreatBadge level={log.threat_level}/>
              </div>
            </div>
          ))}
          {filtered.length===0&&(
            <p className="text-center text-gray-500 py-8">No results for this filter</p>
          )}
        </div>
      )}
    </div>
  )
}
