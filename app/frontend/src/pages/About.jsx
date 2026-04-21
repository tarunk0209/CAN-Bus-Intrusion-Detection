import { useNavigate } from 'react-router-dom'
import { Shield, Car, Wifi, Lock, ArrowRight, Cpu, Database, BarChart2, Zap } from 'lucide-react'

const SYSTEM_FLOW = [
  { icon: Database, step:'2.1', title:'Working on Dataset',      color:'text-blue-400',   bg:'bg-blue-900/20 border-blue-800',
    desc:'System checks if the CAN bus dataset is available and loads it from CSV files. The dataset contains four classes: Attack_free, DoS_attack, Fuzzy_attack, and Impersonation_attack.' },
  { icon: Settings2, step:'2.2', title:'Pre-processing',          color:'text-purple-400', bg:'bg-purple-900/20 border-purple-800',
    desc:'Data is cleaned by removing duplicates, handling missing values, dropping irrelevant columns, converting hex values to decimal, and applying StandardScaler normalization.' },
  { icon: Split,     step:'2.3', title:'Splitting the Data',      color:'text-orange-400', bg:'bg-orange-900/20 border-orange-800',
    desc:'After preprocessing, the data is split into training and testing sets (default 80/20). Stratified splitting ensures each class is proportionally represented.' },
  { icon: Cpu,       step:'2.4', title:'Model Training',          color:'text-green-400',  bg:'bg-green-900/20 border-green-800',
    desc:'The selected ML algorithm (XGBoost, Random Forest, LightGBM, or Stacking Ensemble) is trained on the training set to learn attack patterns from CAN bus data.' },
  { icon: BarChart2, step:'2.5', title:'Generate the Result',     color:'text-red-400',    bg:'bg-red-900/20 border-red-800',
    desc:'The trained model predicts one of four outcomes: Attack Free, DoS Attack, Fuzzy Attack, or Impersonation Attack — with confidence score and SHAP explanations.' },
]

const USER_FLOW = [
  { step:'1.1', title:'Registration', desc:'New users create an account by providing their full name, email address, password, confirm password, and phone number.' },
  { step:'1.2', title:'Login',        desc:'Registered users securely access the application using their registered email and password.' },
  { step:'1.3', title:'Input Model',  desc:'Users provide input values for each CAN bus feature column (Message_ID, Byte_1–8, Signal_2) to run a prediction.' },
  { step:'1.4', title:'View Results', desc:'Users see the final prediction result: Attack Free, DoS Attack, Fuzzy Attack, or Impersonation Attack — with confidence and threat level.' },
]

const FUTURE = [
  { icon:'🧠', title:'Deep Learning Models',    desc:'CNN and Transformer-based architectures to capture more complex patterns in CAN bus traffic.' },
  { icon:'🔗', title:'Federated Learning',       desc:'Distributed collaborative model training across multiple vehicles, enhancing privacy and reducing data transfer.' },
  { icon:'🔄', title:'Adaptive Threat Detection',desc:'Continuous learning from new attack vectors as cyber threats evolve over time.' },
  { icon:'⚡', title:'Edge Computing',           desc:'Real-time anomaly detection with minimal latency optimized for dynamic driving conditions.' },
  { icon:'📡', title:'Real-time CAN Integration',desc:'Direct integration with vehicle OBD-II ports for live CAN bus monitoring without CSV uploads.' },
]

// Inline icon components since lucide doesn't have these exact names
function Settings2(props) { return <Cpu {...props}/> }
function Split(props) { return <BarChart2 {...props}/> }

const faqs = [
  { q:'What is vehicle intrusion detection?', a:'Modern cars have an internal network called CAN bus connecting all components. Hackers can attack this network to control your vehicle. Our system monitors this network and alerts you when something suspicious happens.' },
  { q:'What types of attacks can it detect?', a:'DoS Attack (flooding the network with fake messages), Fuzzy Attack (injecting random data into vehicle systems), and Impersonation Attack (pretending to be a trusted vehicle component).' },
  { q:'How accurate is the detection?',       a:'Our AI model achieves over 99% accuracy on CAN bus data using XGBoost, Random Forest, LightGBM, and Stacking Ensemble algorithms.' },
  { q:'What is the CAN bus?',                 a:'CAN (Controller Area Network) bus is the internal communication system in modern vehicles. It allows different parts of the car to communicate — like the nervous system of your vehicle.' },
  { q:'What should I do if a threat is detected?', a:'Disconnect from external networks, contact your vehicle manufacturer, and do not drive until the issue is resolved. The system provides specific recommended actions for each attack type.' },
]

export default function About() {
  const navigate = useNavigate()

  return (
    <div className="bg-gray-950 min-h-full">
      {/* Hero */}
      <div className="bg-gradient-to-br from-blue-950 to-gray-900 px-8 py-14 text-center">
        <div className="flex justify-center mb-4">
          <div className="bg-blue-600 p-4 rounded-full">
            <Shield size={36} className="text-white" />
          </div>
        </div>
        <h1 className="text-3xl font-bold text-white mb-3">
          Intrusion Detection System for Smart Vehicles
        </h1>
        <p className="text-gray-300 max-w-2xl mx-auto text-sm leading-relaxed">
          An AI-powered security system that protects modern vehicles from cyber attacks by monitoring
          their CAN bus network in real time using machine learning algorithms.
        </p>
      </div>

      <div className="px-8 py-12 max-w-5xl mx-auto space-y-14">

        {/* User workflow */}
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">User Workflow</h2>
          <p className="text-gray-400 text-sm mb-6">How users interact with the system</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {USER_FLOW.map(({ step, title, desc }) => (
              <div key={step} className="bg-gray-900 border border-gray-800 rounded-xl p-5 flex gap-4">
                <div className="bg-blue-600 text-white text-xs font-black px-2 py-1 rounded-lg h-fit flex-shrink-0">{step}</div>
                <div>
                  <p className="text-white font-semibold">{title}</p>
                  <p className="text-gray-400 text-sm mt-1">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* System workflow */}
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">System Workflow</h2>
          <p className="text-gray-400 text-sm mb-6">How the system processes data and generates results</p>
          <div className="space-y-4">
            {SYSTEM_FLOW.map(({ icon: Icon, step, title, desc, color, bg }) => (
              <div key={step} className={clsx('border rounded-xl p-5 flex gap-4', bg)}>
                <div className="flex-shrink-0">
                  <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center', bg)}>
                    <Icon size={20} className={color}/>
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold text-gray-500 uppercase">{step}</span>
                    <p className={clsx('font-semibold', color)}>{title}</p>
                  </div>
                  <p className="text-gray-400 text-sm">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Attack types */}
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Attack Types Detected</h2>
          <p className="text-gray-400 text-sm mb-6">Four classes the AI model classifies</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { icon:'🟢', label:'Attack Free',          color:'border-green-800 bg-green-900/10',  desc:'Normal vehicle operation. All CAN bus messages are legitimate and within expected patterns.' },
              { icon:'🔴', label:'DoS Attack',           color:'border-red-800 bg-red-900/10',      desc:'Denial of Service — the network is flooded with fake messages, potentially disabling critical systems.' },
              { icon:'🟠', label:'Fuzzy Attack',         color:'border-orange-800 bg-orange-900/10',desc:'Random malicious data is injected into the vehicle network to cause unpredictable behavior.' },
              { icon:'🟡', label:'Impersonation Attack', color:'border-yellow-800 bg-yellow-900/10',desc:'A device pretends to be a trusted vehicle component to send unauthorized commands.' },
            ].map(({ icon, label, desc, color }) => (
              <div key={label} className={clsx('border rounded-xl p-5 flex gap-4', color)}>
                <span className="text-2xl flex-shrink-0">{icon}</span>
                <div>
                  <p className="text-white font-semibold">{label}</p>
                  <p className="text-gray-400 text-sm mt-1">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Future enhancements */}
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Future Enhancements</h2>
          <p className="text-gray-400 text-sm mb-6">Planned improvements to make the system more robust and scalable</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {FUTURE.map(({ icon, title, desc }) => (
              <div key={title} className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                <span className="text-2xl">{icon}</span>
                <p className="text-white font-semibold mt-2">{title}</p>
                <p className="text-gray-400 text-sm mt-1">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* FAQ */}
        <div>
          <h2 className="text-2xl font-bold text-white mb-6">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {faqs.map(({ q, a }) => (
              <div key={q} className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                <p className="text-white font-semibold mb-2">❓ {q}</p>
                <p className="text-gray-400 text-sm">{a}</p>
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
            <Shield size={20}/> Try It Now <ArrowRight size={20}/>
          </button>
        </div>
      </div>
    </div>
  )
}

function clsx(...args) { return args.filter(Boolean).join(' ') }
