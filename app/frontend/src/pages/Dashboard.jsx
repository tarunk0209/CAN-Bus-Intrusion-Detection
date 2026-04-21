import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from 'recharts'
import { Shield, AlertTriangle, CheckCircle, TrendingUp, Activity } from 'lucide-react'
import { useRef } from 'react'
import clsx from 'clsx'

const MAX_STREAM = 50

function StatCard({ icon: Icon, label, value, sub, color }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 flex items-center gap-4">
      <div className={`p-3 rounded-xl ${color}`}><Icon size={20} className="text-white"/></div>
      <div>
        <p className="text-gray-400 text-xs">{label}</p>
        <p className="text-2xl font-bold text-white">{value??'—'}</p>
        {sub&&<p className="text-gray-500 text-xs mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [metrics, setMetrics] = useState(null)
  const [stream, setStream] = useState([])
  const esRef = useRef(null)

  useEffect(() => {
    api.stats().then(r=>setStats(r.data)).catch(()=>{})
    api.metrics().then(r=>setMetrics(r.data)).catch(()=>{})
    const es = new EventSource('/api/stream')
    esRef.current = es
    es.onmessage = (e) => {
      const d = JSON.parse(e.data)
      setStream(prev=>[...prev,{t:d.timestamp.slice(14,19),pred:d.prediction}].slice(-MAX_STREAM))
    }
    return ()=>es.close()
  },[])

  const pieData = stats?[
    {name:'Safe',value:stats.normal||0},
    {name:'Attacks',value:stats.attacks||0},
  ]:[]

  const fiData = metrics?.feature_importance
    ?Object.entries(metrics.feature_importance).sort((a,b)=>b[1]-a[1]).slice(0,6)
      .map(([k,v])=>({name:k,value:+v.toFixed(3)}))
    :[]

  const cmLabels = ['Normal','DoS','Fuzzy','Impersonation']
  const cmData = metrics?.confusion_matrix
    ?metrics.confusion_matrix.map((row,i)=>({
        name:cmLabels[i]||`C${i}`,
        ...Object.fromEntries(row.map((v,j)=>[cmLabels[j]||`C${j}`,v]))
      }))
    :[]

  return (
    <div className="p-6 md:p-8 space-y-6 bg-gray-950 min-h-full">
      <div>
        <h1 className="text-2xl font-bold text-white">Security Dashboard</h1>
        <p className="text-gray-400 text-sm mt-1">Complete overview of your vehicle security system</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Activity} label="Total Analyzed" value={stats?.total?.toLocaleString()} sub="CAN frames" color="bg-blue-600"/>
        <StatCard icon={AlertTriangle} label="Threats Found" value={stats?.attacks?.toLocaleString()} sub="attacks detected" color="bg-red-600"/>
        <StatCard icon={CheckCircle} label="Safe Traffic" value={stats?.normal?.toLocaleString()} sub="normal frames" color="bg-green-600"/>
        <StatCard icon={TrendingUp} label="AI Accuracy" value={metrics?.accuracy?(metrics.accuracy*100).toFixed(1)+'%':null} sub={metrics?.model_type||'not trained'} color="bg-purple-600"/>
      </div>

      {/* Live stream */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"/>
          <h2 className="text-sm font-semibold text-white">Live Traffic Monitor</h2>
          <span className="text-xs text-gray-500 ml-auto">Updates every second</span>
        </div>
        <ResponsiveContainer width="100%" height={140}>
          <AreaChart data={stream}>
            <defs>
              <linearGradient id="lg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <XAxis dataKey="t" tick={{fill:'#6b7280',fontSize:10}} interval={9}/>
            <YAxis domain={[0,3]} ticks={[0,1,2,3]} tick={{fill:'#6b7280',fontSize:10}}
              tickFormatter={v=>['Safe','DoS','Fuzzy','Imp.'][v]||v}/>
            <Tooltip contentStyle={{background:'#1f2937',border:'none',fontSize:12}}
              formatter={v=>[['Normal','DoS Attack','Fuzzy Attack','Impersonation'][v],'Status']}/>
            <Area type="stepAfter" dataKey="pred" stroke="#3b82f6" fill="url(#lg)" strokeWidth={2} dot={false}/>
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-white mb-1">Traffic Breakdown</h2>
          <p className="text-xs text-gray-500 mb-4">Safe vs attack traffic ratio</p>
          {pieData.some(d=>d.value>0)?(
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" outerRadius={75} dataKey="value"
                  label={({name,percent})=>`${name} ${(percent*100).toFixed(0)}%`}>
                  {pieData.map((_,i)=><Cell key={i} fill={['#22c55e','#ef4444'][i]}/>)}
                </Pie>
                <Tooltip contentStyle={{background:'#1f2937',border:'none'}}/>
              </PieChart>
            </ResponsiveContainer>
          ):(
            <div className="flex items-center justify-center h-48 text-gray-500 text-sm">Run detection to see data</div>
          )}
        </div>

        {/* Feature importance */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-white mb-1">Key Detection Signals</h2>
          <p className="text-xs text-gray-500 mb-4">Which vehicle data fields matter most</p>
          {fiData.length>0?(
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={fiData} layout="vertical">
                <XAxis type="number" tick={{fill:'#9ca3af',fontSize:10}}/>
                <YAxis dataKey="name" type="category" width={65} tick={{fill:'#9ca3af',fontSize:11}}/>
                <Tooltip contentStyle={{background:'#1f2937',border:'none'}}/>
                <Bar dataKey="value" fill="#3b82f6" radius={[0,4,4,0]}/>
              </BarChart>
            </ResponsiveContainer>
          ):(
            <div className="flex items-center justify-center h-48 text-gray-500 text-sm">Train system to see signals</div>
          )}
        </div>
      </div>

      {/* Confusion Matrix */}
      {cmData.length>0&&(
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-white mb-1">Detection Accuracy Matrix</h2>
          <p className="text-xs text-gray-500 mb-4">How accurately each attack type is detected</p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-center">
              <thead>
                <tr>
                  <th className="p-2 text-gray-400 text-left">Actual ↓ / Predicted →</th>
                  {cmLabels.map(l=><th key={l} className="p-2 text-gray-400">{l}</th>)}
                </tr>
              </thead>
              <tbody>
                {metrics.confusion_matrix.map((row,i)=>(
                  <tr key={i}>
                    <td className="p-2 text-gray-400 text-left font-medium">{cmLabels[i]}</td>
                    {row.map((val,j)=>(
                      <td key={j} className={clsx('p-2 rounded font-bold',
                        i===j?'bg-green-900 text-green-300':'bg-gray-800 text-gray-400')}>
                        {val}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Model metrics */}
      {metrics&&(
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-white mb-1">AI Performance Metrics</h2>
          <p className="text-xs text-gray-500 mb-4">How well the system detects threats</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              {label:'Accuracy',val:metrics.accuracy,desc:'Overall correct detections'},
              {label:'Detection Rate',val:metrics.recall_weighted,desc:'Attacks successfully caught'},
              {label:'Precision',val:metrics.precision_weighted,desc:'Low false alarm rate'},
              {label:'F1 Score',val:metrics.f1_weighted,desc:'Overall balance score'},
            ].map(({label,val,desc})=>(
              <div key={label} className="bg-gray-800 rounded-xl p-4 text-center">
                <p className="text-xs text-gray-400">{label}</p>
                <p className="text-2xl font-bold text-white mt-1">{val?(val*100).toFixed(1)+'%':'—'}</p>
                <p className="text-xs text-gray-500 mt-1">{desc}</p>
                {val&&(
                  <div className="mt-2 bg-gray-700 rounded-full h-1.5">
                    <div className="bg-blue-500 h-1.5 rounded-full" style={{width:`${(val*100).toFixed(0)}%`}}/>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
