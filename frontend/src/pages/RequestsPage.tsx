import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, ClipboardList, Download, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { api, errorMessage } from '../lib/api'
import { downloadCsv, formatDate } from '../lib/utils'
import { maintenanceTypeLabels, priorityLabels, priorityTone, requestStatusLabels, requestStatusTone } from '../lib/labels'
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, PageLoader, SearchInput, Select, Textarea } from '../components/ui'
import type { Equipment, MaintenanceRequest, Priority, RequestStatus, MaintenanceType } from '../types'

interface FormState {
  title: string
  description: string
  equipmentId: string
  priority: Priority
  type: MaintenanceType
}

const emptyForm: FormState = {
  title: '',
  description: '',
  equipmentId: '',
  priority: 'MEDIUM',
  type: 'CORRECTIVE'
}

export default function RequestsPage() {
  const navigate = useNavigate()
  const [requests, setRequests] = useState<MaintenanceRequest[]>([])
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | RequestStatus>('ALL')
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | Priority>('ALL')
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [saving, setSaving] = useState(false)

  const load = () => {
    setLoading(true)
    Promise.all([api.get<MaintenanceRequest[]>('/requests'), api.get<Equipment[]>('/equipment')])
      .then(([requestsResponse, equipmentResponse]) => {
        setRequests(requestsResponse.data)
        setEquipment(equipmentResponse.data.filter((item) => item.active))
      })
      .catch((error) => toast.error(errorMessage(error)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return requests.filter((request) => {
      const matchesTerm =
        !term ||
        request.folio.toLowerCase().includes(term) ||
        request.title.toLowerCase().includes(term) ||
        request.equipment?.name.toLowerCase().includes(term) ||
        request.requester?.fullName.toLowerCase().includes(term)
      const matchesStatus = statusFilter === 'ALL' || request.status === statusFilter
      const matchesPriority = priorityFilter === 'ALL' || request.priority === priorityFilter
      return matchesTerm && matchesStatus && matchesPriority
    })
  }, [requests, search, statusFilter, priorityFilter])

  const openCreate = () => {
    setForm({ ...emptyForm, equipmentId: equipment[0] ? String(equipment[0].id) : '' })
    setModalOpen(true)
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!form.equipmentId) {
      toast.error('Selecciona un equipo')
      return
    }
    setSaving(true)
    try {
      await api.post('/requests', {
        title: form.title.trim(),
        description: form.description.trim(),
        equipmentId: Number(form.equipmentId),
        priority: form.priority,
        type: form.type
      })
      toast.success('Solicitud creada correctamente')
      setModalOpen(false)
      load()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const exportCsv = () => {
    if (!filtered.length) {
      toast.error('No hay solicitudes para exportar')
      return
    }
    downloadCsv(
      'solicitudes-sigem.csv',
      filtered.map((request) => ({
        Folio: request.folio,
        Titulo: request.title,
        Equipo: request.equipment?.name ?? '',
        Solicitante: request.requester?.fullName ?? '',
        Asignado: request.assignedTo?.fullName ?? 'Sin asignar',
        Prioridad: request.priorityLabel,
        Estado: request.statusLabel,
        Tipo: request.typeLabel,
        Creada: formatDate(request.createdAt)
      }))
    )
    toast.success('Archivo CSV generado')
  }

  return (
    <div>
      <PageHeader
        title="Solicitudes de mantenimiento"
        subtitle="Registra, consulta y da seguimiento a las solicitudes del sistema."
        actions={
          <>
            <Button variant="secondary" icon={<Download className="h-4 w-4" />} onClick={exportCsv}>
              Exportar
            </Button>
            <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
              Nueva solicitud
            </Button>
          </>
        }
      />

      <Card className="mb-5 p-4">
        <div className="grid gap-3 md:grid-cols-[1fr_200px_200px]">
          <SearchInput value={search} onChange={setSearch} placeholder="Buscar por folio, titulo, equipo o solicitante..." />
          <Select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}>
            <option value="ALL">Todos los estados</option>
            {(Object.keys(requestStatusLabels) as RequestStatus[]).map((status) => (
              <option key={status} value={status}>
                {requestStatusLabels[status]}
              </option>
            ))}
          </Select>
          <Select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value as typeof priorityFilter)}>
            <option value="ALL">Todas las prioridades</option>
            {(Object.keys(priorityLabels) as Priority[]).map((priority) => (
              <option key={priority} value={priority}>
                {priorityLabels[priority]}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {loading ? (
        <PageLoader />
      ) : (
        <Card className="overflow-hidden">
          {filtered.length === 0 ? (
            <EmptyState
              icon={<ClipboardList className="h-5 w-5" />}
              title="No hay solicitudes"
              description={requests.length === 0 ? 'Crea la primera solicitud de mantenimiento.' : 'Ajusta los filtros para encontrar resultados.'}
              action={
                requests.length === 0 ? (
                  <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
                    Nueva solicitud
                  </Button>
                ) : null
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="sigem-table min-w-[980px]">
                <thead>
                  <tr>
                    <th>Folio</th>
                    <th>Solicitud</th>
                    <th>Equipo</th>
                    <th>Solicitante</th>
                    <th>Prioridad</th>
                    <th>Estado</th>
                    <th>Creada</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((request) => (
                    <tr key={request.id} className="cursor-pointer" onClick={() => navigate(`/requests/${request.id}`)}>
                      <td className="font-mono text-xs font-semibold text-slate-500">{request.folio}</td>
                      <td>
                        <p className="max-w-[260px] truncate font-semibold text-slate-800">{request.title}</p>
                        <p className="text-[11px] text-slate-400">
                          {request.typeLabel} &middot; {request.equipment?.locationName ?? 'Sin ubicacion'}
                        </p>
                      </td>
                      <td>
                        <p className="max-w-[220px] truncate text-xs text-slate-600">{request.equipment?.name ?? '—'}</p>
                        <p className="text-[11px] text-slate-400">{request.equipment?.code ?? ''}</p>
                      </td>
                      <td className="text-xs text-slate-600">{request.requester?.fullName ?? '—'}</td>
                      <td>
                        <Badge tone={priorityTone[request.priority]}>{request.priorityLabel}</Badge>
                      </td>
                      <td>
                        <Badge tone={requestStatusTone[request.status]}>{request.statusLabel}</Badge>
                      </td>
                      <td className="whitespace-nowrap text-xs text-slate-500">{formatDate(request.createdAt)}</td>
                      <td>
                        <Link
                          to={`/requests/${request.id}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800"
                          onClick={(event) => event.stopPropagation()}
                        >
                          Ver <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="border-t border-slate-100 px-5 py-3 text-[11px] text-slate-400">
            Mostrando {filtered.length} de {requests.length} solicitudes
          </div>
        </Card>
      )}

      <Modal
        open={modalOpen}
        title="Nueva solicitud"
        description="Describe la falla o el mantenimiento requerido."
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="request-form" loading={saving}>
              Registrar solicitud
            </Button>
          </>
        }
      >
        <form id="request-form" onSubmit={submit} className="space-y-4">
          <Input
            label="Titulo"
            required
            maxLength={150}
            placeholder="Ej. Proyector no enciende"
            value={form.title}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
          />
          <Textarea
            label="Descripcion"
            required
            maxLength={2000}
            placeholder="Detalla el problema, cuando inicio y cualquier dato relevante..."
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
          />
          <Select
            label="Equipo"
            required
            value={form.equipmentId}
            onChange={(event) => setForm({ ...form, equipmentId: event.target.value })}
          >
            <option value="">Selecciona un equipo</option>
            {equipment.map((item) => (
              <option key={item.id} value={item.id}>
                {item.code} — {item.name}
              </option>
            ))}
          </Select>
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Prioridad"
              value={form.priority}
              onChange={(event) => setForm({ ...form, priority: event.target.value as Priority })}
            >
              {(Object.keys(priorityLabels) as Priority[]).map((priority) => (
                <option key={priority} value={priority}>
                  {priorityLabels[priority]}
                </option>
              ))}
            </Select>
            <Select
              label="Tipo de mantenimiento"
              value={form.type}
              onChange={(event) => setForm({ ...form, type: event.target.value as MaintenanceType })}
            >
              {(Object.keys(maintenanceTypeLabels) as MaintenanceType[]).map((type) => (
                <option key={type} value={type}>
                  {maintenanceTypeLabels[type]}
                </option>
              ))}
            </Select>
          </div>
        </form>
      </Modal>
    </div>
  )
}
