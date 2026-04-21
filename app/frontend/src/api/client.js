import axios from 'axios'

const BASE = '/api'

export function getToken() { return localStorage.getItem('can_ids_token') || '' }
export function setToken(t) {
  if (t) localStorage.setItem('can_ids_token', t)
  else localStorage.removeItem('can_ids_token')
}

// Attach token automatically to every request
axios.interceptors.request.use((config) => {
  const t = getToken()
  if (t) config.headers['Authorization'] = `Bearer ${t}`
  return config
})

// Auto-logout on 401
axios.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      const url = err.config?.url || ''
      // Don't logout on the login endpoint itself
      if (!url.includes('/auth/token')) {
        setToken('')
        window.location.href = '/login'
      }
    }
    return Promise.reject(err)
  }
)

export const api = {
  login: (username, password) => {
    const form = new URLSearchParams()
    form.append('username', username)
    form.append('password', password)
    return axios.post(`${BASE}/auth/token`, form)
  },
  stats:       () => axios.get(`${BASE}/stats`),
  metrics:     () => axios.get(`${BASE}/metrics`),
  logs:        (limit = 100) => axios.get(`${BASE}/logs?limit=${limit}`),
  predict:     (features) => axios.post(`${BASE}/predict`, { features }, { timeout: 120000 }),
  train:       (file, modelType = 'xgb') => {
    const fd = new FormData()
    fd.append('file', file)
    return axios.post(`${BASE}/train?model_type=${modelType}`, fd, {
      timeout: 600000,
    })
  },
  health:      () => axios.get(`${BASE}/health`),
  demoData:    () => axios.get(`${BASE}/demo-data`),
  trainStatus: () => axios.get(`${BASE}/train-status`),
  datasetInfo: () => axios.get(`${BASE}/dataset-info`),
  compareModels: (file) => {
    const fd = new FormData()
    fd.append('file', file)
    return axios.post(`${BASE}/compare-models`, fd, { timeout: 300000 })
  },
}
