import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Cpu,
  Settings2,
  Users,
  Wrench
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'
import { api, errorMessage } from '../lib/api'
import { monthLabel, formatDate, relativeTime } from '../lib/utils'
import { priorityTone, requestStatusTone, roleLabels } from '../lib/labels'
import { useAuth } from '../context/AuthContext'
import { Badge, Card, CardHeader, EmptyState, PageLoader, StatCard } from '../components/ui'
import type { DashboardSummary, MaintenanceRequest } from '../types'

const PIE_COLORS = ['#f59e0b', '#0ea5e9', '#8b5cf6', '#10b981', '#94a3b8']

export default function DashboardPage() {
  const { user } = useAuth()
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [requests, setRequests] = useState<MaintenanceRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    Promise.all([
      api.get<DashboardSummary>('/dashboard/summary'),
      api.get<MaintenanceRequest[]>('/requests')
    ])
      .then(([summaryResponse, requestsResponse]) => {
        if (!active) return
        setSummary(summaryResponse.data)
        setRequests(requestsResponse.data)
      })
      .catch((requestError) => {
        if (active) setError(errorMessage(requestError))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  if (loading) return <PageLoader />

  if (error || !summary) {
    return (
      <Card>
        <EmptyState
          icon={<Activity className="h-5 w-5" />}
          title="No se pudo cargar el panel"
          description={error ?? 'Intenta nuevamente en unos momentos.'}
        />
      </Card>
    )
  }

  const statusData = Object.entries(summary.requestsByStatus).map(([name, value]) => ({ name, value }))
  const priorityData = Object.entries(summary.requestsByPriority).map(([name, value]) => ({ name, value }))
  const monthlyData = summary.monthlyRequests.map((point) => ({ ...point, label: monthLabel(point.month) }))
  const recent = requests.slice(0, 6)

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-3xl bg-slate-900 p-6 text-white shadow-lift sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-400">
              Panel {roleLabels[user?.role ?? 'REQUESTER']}
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Hola, {user?.firstName ?? 'usuario'}.
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-400">
              Resumen operativo del sistema de mantenimiento. {summary.openRequests} solicitudes abiertas requieren seguimiento.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/requests"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-400"
            >
              <ClipboardList className="h-4 w-4" />
              Ver solicitudes
            </Link>
            <Link
              to="/work-orders"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-800"
            >
              <Wrench className="h-4 w-4" />
              Ordenes
            </Link>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Solicitudes totales"
          value={summary.totalRequests}
          hint={`${summary.openRequests} abiertas`}
          icon={<ClipboardList className="h-5 w-5" />}
          tone="blue"
        />
        <StatCard
          label="Completadas"
          value={summary.completedRequests}
          hint="Historial cerrado"
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          label="Equipos registrados"
          value={summary.totalEquipment}
          hint={`${summary.operationalEquipment} operativos`}
          icon={<Cpu className="h-5 w-5" />}
          tone="violet"
        />
        <StatCard
          label="Tecnicos activos"
          value={summary.technicians}
          hint={`${summary.totalUsers} usuarios activos`}
          icon={<Users className="h-5 w-5" />}
          tone="amber"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Solicitudes por mes"
            description="Ultimos 6 meses"
            actions={
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700">
                <Activity className="h-3.5 w-3.5" /> Tendencia
              </span>
            }
          />
          <div className="h-72 px-2 pb-4 pt-5">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData} margin={{ top: 5, right: 20, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="sigemArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} width={32} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                  labelStyle={{ fontWeight: 600 }}
                  formatter={(value) => [`${value} solicitudes`, 'Total']}
                />
                <Area type="monotone" dataKey="total" stroke="#059669" strokeWidth={2.5} fill="url(#sigemArea)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader title="Estados" description="Distribucion actual" />
          <div className="h-56 px-2 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={78} paddingAngle={3} strokeWidth={0}>
                  {statusData.map((entry, index) => (
                    <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 px-5 pb-5">
            {statusData.map((entry, index) => (
              <div key={entry.name} className="flex items-center gap-2 text-xs text-slate-600">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }} />
                <span className="truncate">{entry.name}</span>
                <span className="ml-auto font-semibold text-slate-800">{entry.value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <Card>
          <CardHeader title="Prioridades" description="Carga por nivel" />
          <div className="h-64 px-4 py-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityData} margin={{ top: 5, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} width={28} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} formatter={(value) => [`${value}`, 'Solicitudes']} />
                <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                  {priorityData.map((entry, index) => (
                    <Cell key={entry.name} fill={['#94a3b8', '#0ea5e9', '#f59e0b', '#f43f5e'][index % 4]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader title="Tipos de equipo" description="Con mas solicitudes" />
          <div className="space-y-3 px-5 py-5">
            {summary.topEquipmentTypes.length === 0 ? (
              <p className="text-xs text-slate-400">Aun no hay datos suficientes.</p>
            ) : (
              summary.topEquipmentTypes.map((item) => {
                const max = summary.topEquipmentTypes[0]?.total || 1
                return (
                  <div key={item.label}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="truncate font-medium text-slate-600">{item.label}</span>
                      <span className="font-semibold text-slate-800">{item.total}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600" style={{ width: `${(item.total / max) * 100}%` }} />
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Solicitudes recientes" description="Ultimos movimientos" />
          <div className="divide-y divide-slate-100">
            {recent.length === 0 ? (
              <EmptyState icon={<Clock3 className="h-5 w-5" />} title="Sin solicitudes" />
            ) : (
              recent.slice(0, 4).map((request) => (
                <Link key={request.id} to={`/requests/${request.id}`} className="block px-5 py-3 transition hover:bg-slate-50">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold tracking-wide text-slate-400">{request.folio}</span>
                    <span className="text-[11px] text-slate-400">{relativeTime(request.createdAt)}</span>
                  </div>
                  <p className="mt-1 truncate text-xs font-semibold text-slate-800">{request.title}</p>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <Badge tone={requestStatusTone[request.status]}>{request.statusLabel}</Badge>
                    <Badge tone={priorityTone[request.priority]}>{request.priorityLabel}</Badge>
                  </div>
                </Link>
              ))
            )}
          </div>
          <div className="border-t border-slate-100 px-5 py-3">
            <Link to="/requests" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800">
              Ver todas <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Resumen del sistema"
          description="Informacion general"
          actions={<Settings2 className="h-4 w-4 text-slate-400" />}
        />
        <div className="grid gap-4 px-5 py-5 text-xs text-slate-500 sm:grid-cols-3">
          <div>
            <p className="font-semibold text-slate-700">Equipos</p>
            <p className="mt-1">{summary.operationalEquipment} de {summary.totalEquipment} equipos operativos.</p>
          </div>
          <div>
            <p className="font-semibold text-slate-700">Usuarios</p>
            <p className="mt-1">{summary.totalUsers} usuarios activos, {summary.technicians} tecnicos disponibles.</p>
          </div>
          <div>
            <p className="font-semibold text-slate-700">Actualizado</p>
            <p className="mt-1">{formatDate(new Date().toISOString())}</p>
          </div>
        </div>
      </Card>
    </div>
  )
}
