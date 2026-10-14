import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Eye, EyeOff, Lock, Mail, ShieldCheck, Sparkles, Wrench } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from '../lib/api'
import { Button } from '../components/ui'

const demoAccounts = [
  { role: 'Super Admin', email: 'admin@sigem.local', password: 'Admin123!', tone: 'from-violet-500 to-violet-700' },
  { role: 'Coordinador', email: 'coordinador@sigem.local', password: 'Coord123!', tone: 'from-sky-500 to-sky-700' },
  { role: 'Tecnico', email: 'tecnico@sigem.local', password: 'Tecnico123!', tone: 'from-cyan-500 to-cyan-700' },
  { role: 'Solicitante', email: 'solicitante@sigem.local', password: 'Solicita123!', tone: 'from-slate-500 to-slate-700' }
]

const features = [
  'Registro y seguimiento de solicitudes de mantenimiento',
  'Asignacion de tecnicos y control de ordenes de trabajo',
  'Inventario de equipos, ubicaciones y catalogos',
  'Panel con indicadores, graficas y auditoria'
]

export default function LoginPage() {
  const { login, token, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('admin@sigem.local')
  const [password, setPassword] = useState('Admin123!')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  if (token && user) {
    return <Navigate to="/" replace />
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setLoading(true)
    try {
      await login(email.trim(), password)
      const from = (location.state as { from?: string } | null)?.from
      navigate(from && from !== '/login' ? from : '/', { replace: true })
      toast.success('Bienvenido a SIGEM')
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  const quickFill = (account: (typeof demoAccounts)[number]) => {
    setEmail(account.email)
    setPassword(account.password)
  }

  return (
    <div className="flex min-h-screen bg-slate-950">
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-slate-950 p-10 lg:flex xl:p-14">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.18),transparent_45%),radial-gradient(circle_at_bottom_right,rgba(59,130,246,0.16),transparent_45%)]" />
        <div className="absolute -left-24 top-24 h-72 w-72 rounded-full bg-brand-500/10 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-700 text-white shadow-lg">
            <Wrench className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xl font-extrabold tracking-tight text-white">SIGEM</p>
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">Sistema Integral de Gestion</p>
          </div>
        </div>

        <div className="relative max-w-lg">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-400/30 bg-brand-400/10 px-3 py-1 text-xs font-semibold text-brand-300">
            <Sparkles className="h-3.5 w-3.5" />
            Gestion de mantenimiento centralizada
          </span>
          <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight text-white xl:text-5xl">
            Mantenimiento organizado, <span className="text-brand-400">operaciones sin pausas.</span>
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-400">
            Administra solicitudes, asignaciones, ordenes de trabajo y equipos desde una sola plataforma con control de acceso por roles.
          </p>

          <ul className="mt-8 space-y-3">
            {features.map((feature) => (
              <li key={feature} className="flex items-start gap-3 text-sm text-slate-300">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" />
                {feature}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-center gap-2 text-[11px] text-slate-500">
          <ShieldCheck className="h-4 w-4 text-brand-500" />
          Acceso protegido con autenticacion JWT, BCrypt y control de permisos.
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center bg-slate-100 px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-700 text-white shadow-lg">
              <Wrench className="h-5 w-5" />
            </div>
            <div>
              <p className="text-lg font-extrabold tracking-tight text-slate-900">SIGEM</p>
              <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">Gestion de mantenimiento</p>
            </div>
          </div>

          <div className="sigem-card p-6 sm:p-8">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Iniciar sesion</h2>
            <p className="mt-1 text-sm text-slate-500">Ingresa con tu cuenta institucional para continuar.</p>

            <form onSubmit={submit} className="mt-6 space-y-4">
              <label className="block">
                <span className="sigem-label">Correo electronico</span>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="sigem-input pl-10"
                    placeholder="usuario@sigem.local"
                  />
                </div>
              </label>

              <label className="block">
                <span className="sigem-label">Contrasena</span>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="sigem-input pl-10 pr-10"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    aria-label={showPassword ? 'Ocultar contrasena' : 'Mostrar contrasena'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              <Button type="submit" size="lg" loading={loading} className="w-full" icon={<ArrowRight className="h-4 w-4" />}>
                Entrar al sistema
              </Button>
            </form>

            <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/80 p-4">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Cuentas de demostracion</p>
              <div className="grid grid-cols-2 gap-2">
                {demoAccounts.map((account) => (
                  <button
                    key={account.email}
                    type="button"
                    onClick={() => quickFill(account)}
                    className="group rounded-xl border border-slate-200 bg-white px-3 py-2 text-left transition hover:border-brand-300 hover:shadow-sm"
                  >
                    <span className={`mb-1 inline-block h-1.5 w-6 rounded-full bg-gradient-to-r ${account.tone}`} />
                    <span className="block text-xs font-semibold text-slate-700">{account.role}</span>
                    <span className="block truncate text-[10px] text-slate-400">{account.email}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <p className="mt-5 text-center text-[11px] text-slate-400">
            SIGEM v1.0.0 &middot; Proyecto Integrador &middot; 2026
          </p>
        </div>
      </div>
    </div>
  )
}
