import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import Login from './pages/Login'
import Register from './pages/Register'
import Home from './pages/Home'
import Detection from './pages/Detection'
import Dashboard from './pages/Dashboard'
import Logs from './pages/Logs'
import About from './pages/About'
import LiveMonitor from './pages/LiveMonitor'
import ModelComparison from './pages/ModelComparison'
import DataView from './pages/DataView'
import Preprocessing from './pages/Preprocessing'
import Prediction from './pages/Prediction'
import Layout from './components/Layout'
import { getToken } from './api/client'

function RequireAuth({ children }) {
  const token = getToken()
  if (!token) return <Navigate to="/login" replace />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{ style: { background: '#1f2937', color: '#f9fafb', border: '1px solid #374151' } }}
      />
      <Routes>
        <Route path="/login"    element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/" element={<RequireAuth><Layout /></RequireAuth>}>
          <Route index             element={<Home />} />
          <Route path="detection"  element={<Detection />} />
          <Route path="prediction" element={<Prediction />} />
          <Route path="live"       element={<LiveMonitor />} />
          <Route path="dashboard"  element={<Dashboard />} />
          <Route path="models"     element={<ModelComparison />} />
          <Route path="dataview"   element={<DataView />} />
          <Route path="preprocessing" element={<Preprocessing />} />
          <Route path="logs"       element={<Logs />} />
          <Route path="about"      element={<About />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
