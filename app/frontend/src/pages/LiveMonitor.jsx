import { useEffect, useRef, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area, ReferenceLine } from 'recharts'
import { Radio, AlertTriangle, CheckCircle, Bell } from 'lucide-react'
import clsx from 'clsx'
import toast from 'react-hot-toast'

const MAX = 60
const LABELS = ['Normal','DoS Attack','Fuzzy Attack','Impersonation']
const COLORS = { 0:'#22c55e', 1:'#ef4444', 2:'#f97316', 3:'#eab308' }

function AlertPopup({ event, onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 4000); return ()=>clearTimeout(t) }, [])
  if (!event || event.prediction === 0) return null
  return (
    <div className="fixed top-4 right-4 z-50 bg-red-900 border-2 border-red-500 rounded-xl p-4 shadow-2xl max-w-xs animate-bounce">
      <div className="flex items-center gap-2 mb-1">
        <AlertTriangle size={18} className="text-red-300"/>
        <span className="text-red-200 font-bold text-sm">⚠️ Intrusion Detected!</span>
      </div>
      <p className="text-red-300 text-xs">{event.label.replace(/_/g,' ')} — {(event.confidence*100).toFixed(0)}% confidence</p>
      <p className="text-red-400 text-xs mt-1">Threat Level: {event.threat_level.toUpperCase()}</p>
    </div>
  )
}

export default function LiveMonitor() {
  const [events, setEvents] = useState([])
  const [chart, setChart] = useState([])
  const [connected, setConnected] = useState(false)
  const [alert, setAlert] = useState(null)
  const [stats, setStats] = useState({ total:0, attacks:0 })
  const esRef = useRef(null)

  useEffect(() => {
    const es = new EventSource('/api/stream')
    esRef.current = es
    setConnected(true)
    es.onmessage = (e) => {
      const data = JSON.parse(e.data)
      setEvents(prev => [data, ...prev].slice(0, 50))
      setChart(prev => [...prev, {
        t: data.timestamp.slice(14,19),
        pred: data.prediction,
        conf: +(data.confidence*100).toFixed(1),
      }].slice(-MAX))
      setStats(prev => ({
        total: prev.total+1,
        attacks: prev.attacks + (data.prediction!==0?1:0),
      }))
      if (data.prediction !== 0) {
        setAlert(data)
        // browser notification sound via Web Audio
        try {
          const ctx = new (window.AudioContext||window.webkitAudioContext)()
          const osc = ctx.createOscillator()
          osc.connect(ctx.destination)
          osc.frequency.value = 880
          osc.start(); osc.stop(ctx.currentTime+0.15)
        } catch {}
      }
    }
    es.onerror = () => setConnected(false)
    return () => es.close()
  }, [])

  const attackRate = stats.total > 0 ? ((stats.attacks/stats.total)*100).toFixed(1) : '0.0'
  const attackSpikes = chart.reduce((acc,p,i)=>{ if(p.pred!==0) acc.push(p.t); return acc },[])

  return (
    <div className="p-6 md:p-8 space-y-6 bg-gray-950 min-h-full">
      <AlertPopup event={alert} onClose={()=>setAlert(null)}/>

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Live Vehicle Monitor</h1>
          <p className="text-gray-400 text-sm mt-1">Real-time CAN bus traffic analysis</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={clsx('w-2.5 h-2.5 rounded-full', connected?'bg-green-400 animate-pulse':'bg-red-400')}/>
          <span className={clsx('text-sm font-medium', connected?'text-green-400':'text-red-400')}>
            {connected?'Live':'Disconnected'}
          </span>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label:'Frames Analyzed', value: stats.total.toLocaleString(), color:'text-blue-400' },
          { label:'Attacks Detected', value: stats.attacks.toLocaleString(), color:'text-red-400' },
          { label:'Safe Traffic', value: (stats.total-stats.attacks).toLocaleString(), color:'text-green-400' },
          { label:'Attack Rate', value: attackRate+'%', color: parseFloat(attackRate)>20?'text-red-400':'text-yellow-400' },
        ].map(({label,value,color})=>(
          <div key={label} className="bg-gray-900 border border-gray-800 rounded-xl p-4 text-center">
            <p className={clsx('text-2xl font-black', color)}>{value}</p>
            <p className="text-xs text-gray-400 mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Behavior Timeline */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-sm font-semibold text-white">Behavior Timeline</h2>
          <span className="text-xs text-gray-500">Last {MAX} frames</span>
        </div>
        <p className="text-xs text-gray-500 mb-4">Spikes indicate attack events — watch for red zones</p>
        <ResponsiveContainer width="100%" height={160}>
          <AreaChart data={chart}>
            <defs>
              <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <XAxis dataKey="t" tick={{fill:'#6b7280',fontSize:10}} interval={9}/>
            <YAxis domain={[0,3]} ticks={[0,1,2,3]} tick={{fill:'#6b7280',fontSize:10}}
              tickFormatter={v=>['Safe','DoS','Fuzzy','Imp.'][v]||v}/>
            <Tooltip contentStyle={{background:'#1f2937',border:'none',fontSize:12}}
              formatter={v=>[LABELS[v]||v,'Status']}/>
            {attackSpikes.map((t,i)=>(
              <ReferenceLine key={i} x={t} stroke="#ef4444" strokeOpacity={0.4} strokeWidth={2}/>
            ))}
            <Area type="stepAfter" dataKey="pred" stroke="#3b82f6" fill="url(#grad)" strokeWidth={2} dot={false}/>
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Live event feed */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <Bell size={15} className="text-gray-400"/>
          <h2 className="text-sm font-semibold text-white">Live Alert Feed</h2>
          <span className="ml-auto text-xs text-gray-500">{events.length} events</span>
        </div>
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {events.length===0&&(
            <p className="text-gray-500 text-sm text-center py-8">Waiting for vehicle data…</p>
          )}
          {events.map((ev,i)=>(
            <div key={i} className={clsx('flex items-center justify-between px-4 py-2.5 rounded-lg border text-sm transition-all',
              ev.prediction===0
                ?'bg-green-900/10 border-green-900 text-green-300'
                :'bg-red-900/20 border-red-900 text-red-300')}>
              <div className="flex items-center gap-3">
                {ev.prediction===0
                  ?<CheckCircle size={14} className="text-green-400 flex-shrink-0"/>
                  :<AlertTriangle size={14} className="text-red-400 flex-shrink-0"/>}
                <span className="font-mono text-xs text-gray-500">{ev.timestamp.slice(11,19)}</span>
                <span className="font-semibold">{ev.label.replace(/_/g,' ')}</span>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span>{(ev.confidence*100).toFixed(0)}%</span>
                <span className={clsx('uppercase font-bold px-2 py-0.5 rounded-full text-xs',
                  ev.threat_level==='high'?'bg-red-800 text-red-200':
                  ev.threat_level==='medium'?'bg-yellow-800 text-yellow-200':
                  'bg-green-800 text-green-200')}>
                  {ev.threat_level}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
