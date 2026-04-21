import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Shield, Lock } from 'lucide-react'
import toast from 'react-hot-toast'
import { api, setToken } from '../api/client'

export default function Login() {
  const [email,    setEmail]    = useState('admin@ids.com')
  const [password, setPassword] = useState('secret')
  const [loading,  setLoading]  = useState(false)
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await api.login(email.trim().toLowerCase(), password)
      localStorage.removeItem('token')
      setToken(res.data.access_token)
      if (res.data.user_name) localStorage.setItem('user_name', res.data.user_name)
      if (res.data.user_email) localStorage.setItem('user_email', res.data.user_email)
      toast.success(`Welcome back, ${res.data.user_name || 'User'}!`)
      navigate('/')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Wrong email or password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-blue-950 to-gray-950 flex items-center justify-center p-4">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 w-full max-w-sm shadow-2xl">
        <div className="flex flex-col items-center mb-8">
          <div className="bg-blue-600 p-4 rounded-full mb-4">
            <Shield size={32} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">Vehicle Security</h1>
          <p className="text-gray-400 text-sm mt-1 text-center">Intrusion Detection System</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-gray-400 mb-1">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="your@email.com"
              required
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Your password"
              required
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-lg py-2.5 text-sm font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Lock size={14} />
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-5">
          Don't have an account?{' '}
          <Link to="/register" className="text-blue-400 hover:text-blue-300 font-medium">Register</Link>
        </p>
        <p className="text-center text-xs text-gray-600 mt-2">Default: admin@ids.com / secret</p>
      </div>
    </div>
  )
}
