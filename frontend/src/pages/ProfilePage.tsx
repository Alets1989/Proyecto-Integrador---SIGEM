import { CheckCircle2, Mail, Phone, ShieldCheck, Smartphone, UserRound } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { formatDate, initials } from '../lib/utils'
import { roleLabels, roleTone } from '../lib/labels'
import { Badge, Card, CardHeader, PageHeader } from '../components/ui'

const rolePermissions: Record<string, string[]> = {
  SUPER_ADMIN: [
    'Acceso completo a todos los modulos',
    'Gestion de usuarios, roles y catalogos',
    'Consulta de auditoria del sistema',
    'Administracion de equipos y solicitudes'
  ],
  COORDINATOR: [
    'Asignacion de tecnicos y ordenes de trabajo',
    'Administracion del inventario de equipos',
    'Seguimiento de todas las solicitudes',
    'Cierre de ordenes de trabajo'
  ],
  TECHNICIAN: [
    'Consulta de solicitudes asignadas',
    'Gestion de sus ordenes de trabajo',
    'Registro de diagnosticos y soluciones',
    'Cierre de ordenes asignadas'
  ],
  REQUESTER: [
    'Registro de solicitudes de mantenimiento',
    'Seguimiento de sus propias solicitudes',
    'Consulta del estado de sus equipos',
    'Cancelacion de solicitudes pendientes'
  ]
}

export default function ProfilePage() {
  const { user } = useAuth()

  if (!user) return null

  const permissions = rolePermissions[user.role] ?? []

  return (
    <div>
      <PageHeader title="Mi perfil" subtitle="Informacion de tu cuenta y permisos dentro de SIGEM." />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 px-6 py-6">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-800 to-slate-950 text-lg font-bold text-white shadow-soft">
              {initials(user.fullName)}
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">{user.fullName}</h2>
              <p className="text-sm text-slate-500">{user.email}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Badge tone={roleTone[user.role]}>{roleLabels[user.role]}</Badge>
                {user.active ? <Badge tone="emerald">Cuenta activa</Badge> : <Badge tone="red">Cuenta inactiva</Badge>}
              </div>
            </div>
          </div>
          <div className="grid gap-5 px-6 py-6 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-slate-100 p-2 text-slate-500">
                <UserRound className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Departamento</p>
                <p className="text-sm font-semibold text-slate-800">{user.departmentName ?? 'Sin departamento'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-slate-100 p-2 text-slate-500">
                <Phone className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Telefono</p>
                <p className="text-sm font-semibold text-slate-800">{user.phone ?? 'Sin registrar'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-slate-100 p-2 text-slate-500">
                <Mail className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Correo</p>
                <p className="text-sm font-semibold text-slate-800">{user.email}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-slate-100 p-2 text-slate-500">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Miembro desde</p>
                <p className="text-sm font-semibold text-slate-800">{formatDate(user.createdAt)}</p>
              </div>
            </div>
          </div>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Permisos del rol" description={roleLabels[user.role]} />
            <ul className="space-y-3 px-5 py-5">
              {permissions.map((permission) => (
                <li key={permission} className="flex items-start gap-2.5 text-xs text-slate-600">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                  {permission}
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardHeader title="Aplicacion instalable" description="PWA" />
            <div className="flex items-start gap-3 px-5 py-5 text-xs text-slate-600">
              <div className="rounded-xl bg-brand-50 p-2 text-brand-700">
                <Smartphone className="h-4 w-4" />
              </div>
              <p>
                SIGEM puede instalarse como aplicacion en tu dispositivo. Usa la opcion <span className="font-semibold">Agregar a pantalla de inicio</span> del navegador para acceder mas rapido.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
