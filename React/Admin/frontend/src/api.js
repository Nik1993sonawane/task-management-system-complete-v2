const token = () => localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token')

export async function api(path, options = {}) {
  const apiBase = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')
  const response = await fetch(`${apiBase}${path}`, {
    ...options,
    headers: { Accept: 'application/json', ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(token() ? { Authorization: `Bearer ${token()}` } : {}), ...options.headers },
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(payload.message || Object.values(payload.errors || {}).flat()[0] || `Request failed (${response.status})`)
  return payload
}

export const apiData = response => response.data ?? []
