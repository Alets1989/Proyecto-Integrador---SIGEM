import { useEffect, useMemo, useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { api, errorMessage } from '../lib/api'
import { formatDate } from '../lib/utils'
import { Badge, Card, EmptyState, PageHeader, PageLoader, SearchInput } from '../components/ui'
import type { AuditLog } from '../types'
import type { Tone } from '../lib/labels'

function actionTone(action: string): Tone {
  if (action.includes('DEACTIVATED') || action.includes('CANCELLED')) return 'red'
  if (action.includes('CREATED') || action.includes('ACTIVATED')) return 'emerald'
  if (action.includes('UPDATED') || action.includes('ASSIGNED') || action.includes('STARTED')) return 'blue'
  if (action.includes('LOGIN')) return 'violet'
  return 'slate'
}

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    api
      .get<AuditLog[]>('/audit')
      .then((response) => setLogs(response.data))
      .catch((error) => toast.error(errorMessage(error)))
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return logs
    return logs.filter(
      (log) =>
        log.actorName.toLowerCase().includes(term) ||
        log.action.toLowerCase().includes(term) ||
        log.entityType.toLowerCase().includes(term) ||
        (log.details ?? '').toLowerCase().includes(term)
    )
  }, [logs, search])

  return (
    <div>
      <PageHeader
        title="Auditoria del sistema"
        subtitle="Registro de las acciones realizadas por los usuarios."
      />

      <Card className="mb-5 p-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Buscar por usuario, accion, entidad o detalle..." />
      </Card>

      {loading ? (
        <PageLoader />
      ) : (
        <Card className="overflow-hidden">
          {filtered.length === 0 ? (
            <EmptyState icon={<ShieldCheck className="h-5 w-5" />} title="Sin registros" description="Aun no hay actividad registrada." />
          ) : (
            <div className="overflow-x-auto">
              <table className="sigem-table min-w-[900px]">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Usuario</th>
                    <th>Accion</th>
                    <th>Entidad</th>
                    <th>Detalle</th>
                    <th>IP</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((log) => (
                    <tr key={log.id}>
                      <td className="whitespace-nowrap text-xs text-slate-500">{formatDate(log.createdAt)}</td>
                      <td className="text-xs font-semibold text-slate-700">{log.actorName}</td>
                      <td>
                        <Badge tone={actionTone(log.action)}>{log.action}</Badge>
                      </td>
                      <td className="text-xs text-slate-600">
                        {log.entityType}
                        {log.entityId ? <span className="text-slate-400"> #{log.entityId}</span> : null}
                      </td>
                      <td className="max-w-[360px] truncate text-xs text-slate-500">{log.details ?? '—'}</td>
                      <td className="font-mono text-[11px] text-slate-400">{log.ipAddress ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="border-t border-slate-100 px-5 py-3 text-[11px] text-slate-400">
            Mostrando {filtered.length} de {logs.length} registros (ultimos 200)
          </div>
        </Card>
      )}
    </div>
  )
}
