import axios from 'axios'

const appBasePath = import.meta.env.BASE_URL.replace(/\/+$/, '')

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || `${import.meta.env.BASE_URL}api`,
  headers: {
    'Content-Type': 'application/json'
  }
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sigem_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const loginPath = `${appBasePath}/login`
    if (error?.response?.status === 401 && !window.location.pathname.startsWith(loginPath)) {
      localStorage.removeItem('sigem_token')
      localStorage.removeItem('sigem_user')
      window.location.href = loginPath
    }
    return Promise.reject(error)
  }
)

export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; fields?: Record<string, string> } | undefined
    if (data?.fields && Object.keys(data.fields).length > 0) {
      return Object.values(data.fields)[0]
    }
    if (data?.message) return data.message
    if (error.code === 'ERR_NETWORK') return 'No se pudo conectar con el servidor.'
    return error.message
  }
  if (error instanceof Error) return error.message
  return 'Ocurrio un error inesperado.'
}
