import { useNavigate } from 'react-router-dom'
import { Shield, Upload, BarChart2, CheckCircle, ArrowRight, Car, Wifi, AlertTriangle } from 'lucide-react'

const steps = [
  {
    number: '01',
    icon: Upload,
    title: 'Upload Vehicle Data',
    desc: 'Upload your vehicle network data file. We support CSV format from CAN bus systems.',
    color: 'text-blue-400',
    bg: 'bg-blue-900/30 border-blue-800',
  },
  {
    number: '02',
    icon: Shield,
    title: 'Run Detection',
    desc: 'Our AI model analyzes the data and checks for any suspicious or unusual activity.',
    color: 'text-purple-400',
    bg: 'bg-purple-900/30 border-purple-800',
  },
  {
    number: '03',
    icon: BarChart2,
    title: 'View Results',
    desc: 'See clear results — is your vehicle safe or under attack? With confidence score.',
    color: 'text-green-400',
    bg: 'bg-green-900/30 border-green-800',
  },
]

const threats = [
  { icon: '🟢', label: 'Normal', desc: 'Vehicle is operating safely. No threats detected.' },
  { icon: '🔴', label: 'DoS Attack', desc: 'Someone is flooding your vehicle network with fake messages.' },
  { icon: '🔴', label: 'Fuzzy Attack', desc: 'Random data is being injected into your vehicle system.' },
  { icon: '🔴', label: 'Impersonation', desc: 'A hacker is pretending to be a trusted vehicle component.' },
]

export default function Home() {
  const navigate = useNavigate()

  return (
    <div className="min-h-full bg-gray-950">
      {/* Hero */}
      <div className="bg-gradient-to-br from-blue-950 via-gray-900 to-gray-950 px-8 py-16 text-center">
        <div className="flex justify-center mb-6">
          <div className="bg-blue-600 p-5 rounded-full">
            <Car size={40} className="text-white" />
          </div>
        </div>
        <h1 className="text-4xl font-bold text-white mb-4">
          Is Your Vehicle Safe?
        </h1>
        <p className="text-gray-300 text-lg max-w-xl mx-auto mb-8">
          Modern cars can be hacked. Our AI system monitors your vehicle's network
          and instantly detects any cyber attacks — keeping you safe on the road.
        </p>
        <div className="flex gap-4 justify-center flex-wrap">
          <button
            onClick={() => navigate('/detection')}
            className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-xl font-semibold flex items-center gap-2 transition-colors"
          >
            Start Detection <ArrowRight size={18} />
          </button>
          <button
            onClick={() => navigate('/about')}
            className="bg-gray-800 hover:bg-gray-700 text-white px-8 py-3 rounded-xl font-semibold transition-colors"
          >
            Learn More
          </button>
        </div>
      </div>

      <div className="px-8 py-12 max-w-5xl mx-auto space-y-16">

        {/* How it works */}
        <div>
          <h2 className="text-2xl font-bold text-white text-center mb-2">How It Works</h2>
          <p className="text-gray-400 text-center mb-8">3 simple steps to protect your vehicle</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {steps.map(({ number, icon: Icon, title, desc, color, bg }) => (
              <div key={number} className={`border rounded-xl p-6 ${bg}`}>
                <div className="flex items-center gap-3 mb-4">
                  <span className={`text-3xl font-black ${color} opacity-40`}>{number}</span>
                  <Icon size={24} className={color} />
                </div>
                <h3 className="text-white font-semibold mb-2">{title}</h3>
                <p className="text-gray-400 text-sm">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* What we detect */}
        <div>
          <h2 className="text-2xl font-bold text-white text-center mb-2">What We Detect</h2>
          <p className="text-gray-400 text-center mb-8">Our system identifies these types of vehicle cyber attacks</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {threats.map(({ icon, label, desc }) => (
              <div key={label} className="bg-gray-900 border border-gray-800 rounded-xl p-5 flex items-start gap-4">
                <span className="text-2xl">{icon}</span>
                <div>
                  <p className="text-white font-semibold">{label}</p>
                  <p className="text-gray-400 text-sm mt-1">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Stats */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8">
          <h2 className="text-2xl font-bold text-white text-center mb-8">Why Trust Our System?</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            {[
              { value: '99%+', label: 'Detection Accuracy' },
              { value: '<1s', label: 'Response Time' },
              { value: '4', label: 'Attack Types Detected' },
              { value: '24/7', label: 'Real-time Monitoring' },
            ].map(({ value, label }) => (
              <div key={label}>
                <p className="text-3xl font-black text-blue-400">{value}</p>
                <p className="text-gray-400 text-sm mt-1">{label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="text-center">
          <button
            onClick={() => navigate('/detection')}
            className="bg-blue-600 hover:bg-blue-700 text-white px-10 py-4 rounded-xl font-bold text-lg flex items-center gap-2 mx-auto transition-colors"
          >
            <Shield size={20} />
            Start Protecting Your Vehicle
            <ArrowRight size={20} />
          </button>
          <p className="text-gray-500 text-sm mt-3">Free to use • No technical knowledge required</p>
        </div>
      </div>
    </div>
  )
}
