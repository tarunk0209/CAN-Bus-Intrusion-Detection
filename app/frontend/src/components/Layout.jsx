import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { Shield, Home, Radio, BarChart2, List, Info, LogOut, GitCompare, Database, Settings, Cpu } from 'lucide-react'
import { setToken } from '../api/client'
import clsx from 'clsx'

const nav = [
  { to: '/',             icon: Home,       label: 'Home' },
  { to: '/detection',    icon: Shield,     label: 'Detection' },
  { to: '/prediction',   icon: Cpu,        label: 'Prediction' },
  { to: '/live',         icon: Radio,      label: 'Live Monitor' },
  { to: '/dashboard',    icon: BarChart2,  label: 'Dashboard' },
  { to: '/models',       icon: GitCompare, label: 'AI Models' },
  { to: '/dataview',     icon: Database,   label: 'Data View' },
  { to: '/preprocessing',icon: Settings,   label: 'Preprocessing' },
  { to: '/logs',         icon: List,       label: 'History' },
  { to: '/about',        icon: Info,       label: 'About' },
]

export default function Layout() {
  const navigate = useNavigate()
  const userName = localStorage.getItem('user_name') || 'User'

  function logout() {
    setToken('')
    localStorage.removeItem('user_name')
    localStorage.removeItem('user_email')
    navigate('/login')
  }

  return (
    <div className="flex h-screen bg-gray-950">
      <aside className="w-56 bg-gray-900 border-r border-gray-800 flex flex-col flex-shrink-0">
        <div className="flex items-center gap-2 px-4 py-4 border-b border-gray-800">
          <div className="bg-blue-600 p-1.5 rounded-lg"><Shield size={18} className="text-white"/></div>
          <div>
            <p className="font-bold text-white text-sm leading-tight">Vehicle IDS</p>
            <p className="text-gray-500 text-xs">Security System</p>
          </div>
        </div>

        {/* User info */}
        <div className="px-4 py-2.5 border-b border-gray-800">
          <p className="text-xs text-gray-500">Logged in as</p>
          <p className="text-sm text-white font-medium truncate">{userName}</p>
        </div>

        <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
          {nav.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to} end={to === '/'}
              className={({ isActive }) => clsx(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                isActive ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              )}>
              <Icon size={15}/>{label}
            </NavLink>
          ))}
        </nav>

        <button onClick={logout}
          className="flex items-center gap-3 px-5 py-4 text-gray-500 hover:text-red-400 text-sm border-t border-gray-800 transition-colors">
          <LogOut size={15}/> Logout
        </button>
      </aside>
      <main className="flex-1 overflow-auto"><Outlet/></main>
    </div>
  )
}
