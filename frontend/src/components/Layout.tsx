import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  BookOpen,
  ClipboardList,
  Cpu,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UserCircle2,
  Users,
  Wifi,
  WifiOff,
  Wrench,
  X
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useOnlineStatus } from '../hooks/useOnlineStatus'
import { cn, initials } from '../lib/utils'
import { roleLabels, roleTone } from '../lib/labels'
import { Badge } from './ui'

const navigation = [
  { to: '/', label: 'Panel', icon: LayoutDashboard, end: true },
  { to: '/requests', label: 'Solicitudes', icon: ClipboardList },
  { to: '/equipment', label: 'Equipos', icon: Cpu },
  { to: '/work-orders', label: 'Ordenes de trabajo', icon: Wrench },
  { to: '/users', label: 'Usuarios', icon: Users, roles: ['SUPER_ADMIN', 'COORDINATOR'] },
  { to: '/catalogs', label: 'Catalogos', icon: BookOpen, roles: ['SUPER_ADMIN'] },
  { to: '/audit', label: 'Auditoria', icon: ShieldCheck, roles: ['SUPER_ADMIN'] },
  { to: '/profile', label: 'Mi perfil', icon: UserCircle2 }
] as const

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-700 text-white shadow-soft">
        <Wrench className="h-5 w-5" />
        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-slate-900 bg-emerald-400" />
      </div>
      {compact ? null : (
        <div className="leading-tight">
          <p className="text-base font-extrabold tracking-tight text-white">SIGEM</p>
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-slate-400">Gestion de mantenimiento</p>
        </div>
      )}
    </div>
  )
}

export default function Layout() {
  const { user, logout } = useAuth()
  const online = useOnlineStatus()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  const role = user?.role ?? 'REQUESTER'
  const items = navigation.filter((item) => !('roles' in item) || !item.roles || (item.roles as readonly string[]).includes(role))

  return (
    <div className="min-h-screen bg-slate-100 lg:flex">
      {mobileOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-slate-950/50 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Cerrar menu"
        />
      ) : null}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-slate-900 transition-transform duration-200 lg:static lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex items-center justify-between px-5 py-5">
          <Logo />
          <button
            type="button"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Cerrar menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mx-5 mb-4 rounded-2xl border border-slate-800 bg-slate-800/50 p-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-600 to-slate-700 text-xs font-bold text-white">
              {initials(user?.fullName)}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">{user?.fullName}</p>
              <p className="truncate text-[11px] text-slate-400">{user?.email}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={'end' in item ? item.end : false}
              className={({ isActive }) =>
                cn(
                  'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                  isActive
                    ? 'bg-brand-500/15 text-brand-300 ring-1 ring-inset ring-brand-500/20'
                    : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
                )
              }
            >
              <item.icon className="h-4.5 w-4.5 h-[18px] w-[18px]" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-800 px-3 py-3">
          <div className="mb-2 flex items-center gap-2 px-3 text-[11px] text-slate-500">
            {online ? <Wifi className="h-3.5 w-3.5 text-emerald-400" /> : <WifiOff className="h-3.5 w-3.5 text-rose-400" />}
            {online ? 'Conectado' : 'Sin conexion'}
          </div>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-slate-800/70 hover:text-rose-300"
          >
            <LogOut className="h-[18px] w-[18px]" />
            Cerrar sesion
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/85 backdrop-blur">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 shadow-sm hover:bg-slate-50 lg:hidden"
                onClick={() => setMobileOpen(true)}
                aria-label="Abrir menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="hidden sm:block">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">Sistema integral</p>
                <p className="text-sm font-bold text-slate-800">Gestion de mantenimiento</p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <Badge tone={roleTone[role]} className="hidden sm:inline-flex">
                {roleLabels[role]}
              </Badge>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white py-1 pl-1 pr-3 shadow-sm">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-[11px] font-bold text-white">
                  {initials(user?.fullName)}
                </div>
                <div className="hidden leading-tight sm:block">
                  <p className="max-w-[140px] truncate text-xs font-semibold text-slate-800">{user?.fullName}</p>
                  <p className="text-[10px] text-slate-400">{roleLabels[role]}</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-[1400px]">
            <Outlet />
          </div>
        </main>

        <footer className="border-t border-slate-200 bg-white/60 px-4 py-4 text-center text-[11px] text-slate-400 sm:px-6">
          SIGEM v1.0.0 &middot; Proyecto Integrador &middot; Sistema Integral de Gestion de Mantenimiento
        </footer>
      </div>
    </div>
  )
}
