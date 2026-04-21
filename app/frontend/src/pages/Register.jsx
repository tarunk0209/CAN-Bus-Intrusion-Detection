import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Shield, UserPlus } from 'lucide-react'
import toast from 'react-hot-toast'
import axios from 'axios'

export default function Register() {
  const [form, setForm] = useState({ name:'', email:'', phone:'', password:'', confirm_password:'' })
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  function set(field, val) { setForm(f => ({ ...f, [field]: val })) }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.name.trim())  { toast.error('Full name is required'); return }
    if (!form.email.trim()) { toast.error('Email is required'); return }
    if (form.password.length < 6) { toast.error('Password must be at least 6 characters'); return }
    if (form.password !== form.confirm_password) { toast.error('Passwords do not match'); return }
    setLoading(true)
    try {
      await axios.post('/api/auth/register', form)
      toast.success('✅ Registration successful! Please login.')
      navigate('/login')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  const fields = [
    { key:'name',             label:'Full Name',        type:'text',     placeholder:'John Doe' },
    { key:'email',            label:'Email Address',    type:'email',    placeholder:'john@example.com' },
    { key:'phone',            label:'Phone Number',     type:'tel',      placeholder:'+1 234 567 8900' },
    { key:'password',         label:'Password',         type:'password', placeholder:'Min. 6 characters' },
    { key:'confirm_password', label:'Confirm Password', type:'password', placeholder:'Re-enter password' },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-blue-950 to-gray-950 flex items-center justify-center p-4">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 w-full max-w-md shadow-2xl">
        <div className="flex flex-col items-center mb-6">
          <div className="bg-blue-600 p-4 rounded-full mb-3">
            <Shield size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">Create Account</h1>
          <p className="text-gray-400 text-sm mt-1">Vehicle Intrusion Detection System</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {fields.map(({ key, label, type, placeholder }) => (
            <div key={key}>
              <label className="block text-xs text-gray-400 mb-1">{label}</label>
              <input
                type={type}
                placeholder={placeholder}
                value={form[key]}
                onChange={e => set(key, e.target.value)}
                required={key !== 'phone'}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-blue-500 transition-colors"
              />
            </div>
          ))}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-lg py-2.5 text-sm font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
          >
            <UserPlus size={15} />
            {loading ? 'Creating Account…' : 'Register'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-5">
          Already have an account?{' '}
          <Link to="/login" className="text-blue-400 hover:text-blue-300 font-medium">Sign In</Link>
        </p>
      </div>
    </div>
  )
}
