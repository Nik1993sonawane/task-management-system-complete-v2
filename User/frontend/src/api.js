const getToken = () => localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token')
export async function api(path, options = {}) {
  const token = getToken()
  const apiBase = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')
  const response = await fetch(`${apiBase}${path}`, { ...options, headers: { Accept: 'application/json', ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers } })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.message || Object.values(result.errors || {}).flat()[0] || `Request failed (${response.status})`)
  return result
}
