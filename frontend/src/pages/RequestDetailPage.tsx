import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Circle,
  ClipboardList,
  Cpu,
  MapPin,
  Play,
  Plus,
  Save,
  UserRound,
  Wrench,
  XCircle
} from 'lucide-react'
import { toast } from 'sonner'
import { api, errorMessage } from '../lib/api'
import { formatCurrency, formatDate, formatDateOnly } from '../lib/utils'
import {
  equipmentStatusTone,
  maintenanceTypeLabels,
  priorityTone,
  requestStatusTone,
  roleLabels
} from '../lib/labels'
import { useAuth } from '../context/AuthContext'
import { Badge, Button, Card, CardHeader, Input, Modal, PageLoader, Select, Textarea } from '../components/ui'
import type { MaintenanceRequest, User, WorkOrderStatus } from '../types'

interface WorkOrderForm {
  diagnosis: string
  solution: string
  status: WorkOrderStatus
  laborCost: string
  partsCost: string
}

export default function RequestDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [request, setRequest] = useState<MaintenanceRequest | null>(null)
  const [technicians, setTechnicians] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<'cancel' | 'close' | null>(null)
  const [assignOpen, setAssignOpen] = useState(false)
  const [technicianId, setTechnicianId] = useState('')
  const [woForm, setWoForm] = useState<WorkOrderForm>({ diagnosis: '', solution: '', status: 'IN_PROGRESS', laborCost: '', partsCost: '' })

  const load = useCallback(async () => {
    if (!id) return
    try {
      const { data } = await api.get<MaintenanceRequest>(`/requests/${id}`)
      setRequest(data)
      if (data.workOrder) {
        setWoForm({
          diagnosis: data.workOrder.diagnosis ?? '',
          solution: data.workOrder.solution ?? '',
          status: data.workOrder.status,
          laborCost: data.workOrder.laborCost != null ? String(data.workOrder.laborCost) : '',
          partsCost: data.workOrder.partsCost != null ? String(data.workOrder.partsCost) : ''
        })
      }
      setTechnicianId(data.assignedTo ? String(data.assignedTo.id) : '')
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (user?.role === 'SUPER_ADMIN' || user?.role === 'COORDINATOR') {
      api
        .get<User[]>('/users/technicians')
        .then((response) => setTechnicians(response.data))
        .catch(() => undefined)
    }
  }, [user?.role])

  if (loading) return <PageLoader />

  if (!request) {
    return (
      <div className="sigem-card p-10 text-center">
        <p className="text-sm font-semibold text-slate-800">Solicitud no encontrada</p>
        <Button className="mt-4" variant="secondary" onClick={() => navigate('/requests')}>
          Volver a solicitudes
        </Button>
      </div>
    )
  }

  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'COORDINATOR'
  const isRequester = request.requester?.id === user?.id
  const isAssignedTech = request.assignedTo?.id === user?.id
  const isClosed = request.status === 'COMPLETED' || request.status === 'CANCELLED'
  const workOrder = request.workOrder
  const canManageWorkOrder = Boolean(workOrder) && (isAdmin || workOrder?.technician.id === user?.id)

  const canStart = !isClosed && Boolean(request.assignedTo) && (isAdmin || isAssignedTech) && (request.status === 'ASSIGNED' || request.status === 'PENDING')
  const canCancel = !isClosed && (isAdmin || (isRequester && request.status === 'PENDING'))
  const canCreateWorkOrder = !workOrder && !isClosed && Boolean(request.assignedTo) && (isAdmin || isAssignedTech)
  const canAssign = isAdmin && !isClosed

  const run = async (key: string, action: () => Promise<unknown>, success: string) => {
    setBusy(key)
    try {
      await action()
      toast.success(success)
      await load()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setBusy(null)
    }
  }

  const assign = () => {
    if (!technicianId) {
      toast.error('Selecciona un tecnico')
      return
    }
    run('assign', () => api.post(`/requests/${request.id}/assign`, { technicianId: Number(technicianId) }), 'Solicitud asignada')
      .then(() => setAssignOpen(false))
  }

  const start = () =>
    run('start', () => api.post(`/requests/${request.id}/start`), 'Solicitud iniciada')

  const cancel = () =>
    run('cancel', () => api.post(`/requests/${request.id}/cancel`), 'Solicitud cancelada').then(() => setConfirm(null))

  const createWorkOrder = () =>
    run(
      'create-wo',
      () => api.post('/work-orders', { requestId: request.id, technicianId: request.assignedTo?.id }),
      'Orden de trabajo creada'
    )

  const saveWorkOrder = () => {
    if (!workOrder) return
    run(
      'save-wo',
      () =>
        api.put(`/work-orders/${workOrder.id}`, {
          diagnosis: woForm.diagnosis || null,
          solution: woForm.solution || null,
          status: woForm.status,
          laborCost: woForm.laborCost ? Number(woForm.laborCost) : 0,
          partsCost: woForm.partsCost ? Number(woForm.partsCost) : 0
        }),
      'Orden de trabajo actualizada'
    )
  }

  const closeWorkOrder = () => {
    if (!workOrder) return
    run(
      'close-wo',
      () =>
        api.post(`/work-orders/${workOrder.id}/close`, {
          solution: woForm.solution || null,
          laborCost: woForm.laborCost ? Number(woForm.laborCost) : 0,
          partsCost: woForm.partsCost ? Number(woForm.partsCost) : 0
        }),
      'Orden de trabajo cerrada y solicitud completada'
    ).then(() => setConfirm(null))
  }

  const steps = [
    { label: 'Solicitud registrada', done: true, date: request.createdAt },
    {
      label: 'Tecnico asignado',
      done: Boolean(request.assignedTo),
      date: request.assignedTo ? request.updatedAt : null
    },
    {
      label: 'Trabajo en proceso',
      done: request.status === 'IN_PROGRESS' || request.status === 'COMPLETED',
      date: workOrder?.startedAt ?? null
    },
    {
      label: request.status === 'CANCELLED' ? 'Solicitud cancelada' : 'Solicitud completada',
      done: isClosed,
      date: request.closedAt
    }
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/requests" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-800">
          <ArrowLeft className="h-4 w-4" /> Volver a solicitudes
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {canStart ? (
            <Button size="sm" icon={<Play className="h-4 w-4" />} loading={busy === 'start'} onClick={start}>
              Iniciar trabajo
            </Button>
          ) : null}
          {canAssign ? (
            <Button size="sm" variant="secondary" icon={<UserRound className="h-4 w-4" />} onClick={() => setAssignOpen(true)}>
              {request.assignedTo ? 'Reasignar' : 'Asignar tecnico'}
            </Button>
          ) : null}
          {canCreateWorkOrder ? (
            <Button size="sm" variant="secondary" icon={<Plus className="h-4 w-4" />} loading={busy === 'create-wo'} onClick={createWorkOrder}>
              Crear orden
            </Button>
          ) : null}
          {canCancel ? (
            <Button size="sm" variant="danger" icon={<XCircle className="h-4 w-4" />} onClick={() => setConfirm('cancel')}>
              Cancelar
            </Button>
          ) : null}
        </div>
      </div>

      <div className="overflow-hidden rounded-3xl bg-slate-900 p-6 text-white shadow-lift sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-slate-800 px-2 py-1 font-mono text-xs font-semibold text-slate-300">{request.folio}</span>
              <Badge tone={requestStatusTone[request.status]}>{request.statusLabel}</Badge>
              <Badge tone={priorityTone[request.priority]}>{request.priorityLabel}</Badge>
              <span className="rounded-full bg-slate-800/80 px-2.5 py-1 text-[11px] font-medium text-slate-300">
                {maintenanceTypeLabels[request.type]}
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">{request.title}</h1>
            <p className="mt-2 max-w-3xl whitespace-pre-line text-sm leading-relaxed text-slate-400">{request.description}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader title="Informacion general" description="Datos de la solicitud" />
            <div className="grid gap-5 px-5 py-5 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-slate-100 p-2 text-slate-500">
                  <Cpu className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Equipo</p>
                  <p className="text-sm font-semibold text-slate-800">{request.equipment?.name ?? '—'}</p>
                  <p className="text-xs text-slate-500">{request.equipment?.code ?? ''}</p>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-400">
                    <MapPin className="h-3 w-3" /> {request.equipment?.locationName ?? 'Sin ubicacion'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-slate-100 p-2 text-slate-500">
                  <UserRound className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Solicitante</p>
                  <p className="text-sm font-semibold text-slate-800">{request.requester?.fullName ?? '—'}</p>
                  <p className="text-xs text-slate-500">{request.requester?.email ?? ''}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-slate-100 p-2 text-slate-500">
                  <Wrench className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Tecnico asignado</p>
                  <p className="text-sm font-semibold text-slate-800">{request.assignedTo?.fullName ?? 'Sin asignar'}</p>
                  <p className="text-xs text-slate-500">{request.assignedTo?.email ?? 'Pendiente de asignacion'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-slate-100 p-2 text-slate-500">
                  <CalendarDays className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Fechas</p>
                  <p className="text-sm font-semibold text-slate-800">Creada {formatDate(request.createdAt)}</p>
                  <p className="text-xs text-slate-500">Actualizada {formatDate(request.updatedAt)}</p>
                </div>
              </div>
            </div>
          </Card>

          {workOrder ? (
            <Card>
              <CardHeader
                title={`Orden de trabajo ${workOrder.folio}`}
                description={`Tecnico: ${workOrder.technician.fullName}`}
                actions={<Badge tone={workOrder.status === 'COMPLETED' ? 'emerald' : 'violet'}>{workOrder.statusLabel}</Badge>}
              />
              {canManageWorkOrder && workOrder.status !== 'COMPLETED' ? (
                <div className="space-y-4 px-5 py-5">
                  <Textarea
                    label="Diagnostico"
                    placeholder="Describe el diagnostico tecnico..."
                    value={woForm.diagnosis}
                    onChange={(event) => setWoForm({ ...woForm, diagnosis: event.target.value })}
                  />
                  <Textarea
                    label="Solucion aplicada"
                    placeholder="Describe la solucion o refacciones utilizadas..."
                    value={woForm.solution}
                    onChange={(event) => setWoForm({ ...woForm, solution: event.target.value })}
                  />
                  <div className="grid gap-4 sm:grid-cols-3">
                    <Select
                      label="Estado"
                      value={woForm.status}
                      onChange={(event) => setWoForm({ ...woForm, status: event.target.value as WorkOrderStatus })}
                    >
                      <option value="OPEN">Abierta</option>
                      <option value="IN_PROGRESS">En proceso</option>
                      <option value="CANCELLED">Cancelada</option>
                    </Select>
                    <Input
                      label="Costo mano de obra"
                      type="number"
                      min="0"
                      step="0.01"
                      value={woForm.laborCost}
                      onChange={(event) => setWoForm({ ...woForm, laborCost: event.target.value })}
                    />
                    <Input
                      label="Costo refacciones"
                      type="number"
                      min="0"
                      step="0.01"
                      value={woForm.partsCost}
                      onChange={(event) => setWoForm({ ...woForm, partsCost: event.target.value })}
                    />
                  </div>
                  <div className="flex flex-wrap justify-end gap-2">
                    <Button variant="secondary" icon={<Save className="h-4 w-4" />} loading={busy === 'save-wo'} onClick={saveWorkOrder}>
                      Guardar cambios
                    </Button>
                    <Button icon={<CheckCircle2 className="h-4 w-4" />} onClick={() => setConfirm('close')}>
                      Cerrar orden
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 px-5 py-5 text-sm">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Diagnostico</p>
                    <p className="mt-1 whitespace-pre-line text-slate-700">{workOrder.diagnosis || 'Sin registrar'}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Solucion</p>
                    <p className="mt-1 whitespace-pre-line text-slate-700">{workOrder.solution || 'Sin registrar'}</p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Inicio</p>
                      <p className="mt-1 text-xs font-semibold text-slate-700">{formatDate(workOrder.startedAt)}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Cierre</p>
                      <p className="mt-1 text-xs font-semibold text-slate-700">{formatDate(workOrder.closedAt)}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Costo total</p>
                      <p className="mt-1 text-xs font-semibold text-slate-700">
                        {formatCurrency((workOrder.laborCost ?? 0) + (workOrder.partsCost ?? 0))}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </Card>
          ) : (
            <Card>
              <CardHeader title="Orden de trabajo" description="Aun no se ha generado una orden para esta solicitud." />
              <div className="px-5 py-8 text-center text-sm text-slate-400">
                {isClosed
                  ? 'La solicitud esta cerrada.'
                  : request.assignedTo
                    ? 'Puedes crear la orden de trabajo para comenzar el registro tecnico.'
                    : 'Asigna un tecnico para poder crear la orden de trabajo.'}
              </div>
            </Card>
          )}
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Linea de tiempo" description="Avance de la solicitud" />
            <div className="px-5 py-5">
              <ol className="relative space-y-5 border-l border-slate-200 pl-6">
                {steps.map((step) => (
                  <li key={step.label} className="relative">
                    <span className="absolute -left-[31px] flex h-6 w-6 items-center justify-center rounded-full bg-white">
                      {step.done ? (
                        <CheckCircle2 className={step.label.includes('cancelada') ? 'h-5 w-5 text-rose-500' : 'h-5 w-5 text-brand-600'} />
                      ) : (
                        <Circle className="h-4 w-4 text-slate-300" />
                      )}
                    </span>
                    <p className={step.done ? 'text-sm font-semibold text-slate-800' : 'text-sm font-medium text-slate-400'}>{step.label}</p>
                    <p className="text-[11px] text-slate-400">{step.date ? formatDate(step.date) : 'Pendiente'}</p>
                  </li>
                ))}
              </ol>
            </div>
          </Card>

          <Card>
            <CardHeader title="Detalles" />
            <div className="space-y-3 px-5 py-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Tipo</span>
                <span className="font-semibold text-slate-800">{request.typeLabel}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Prioridad</span>
                <Badge tone={priorityTone[request.priority]}>{request.priorityLabel}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Estado</span>
                <Badge tone={requestStatusTone[request.status]}>{request.statusLabel}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Creada</span>
                <span className="font-semibold text-slate-800">{formatDateOnly(request.createdAt)}</span>
              </div>
              {request.closedAt ? (
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Cerrada</span>
                  <span className="font-semibold text-slate-800">{formatDateOnly(request.closedAt)}</span>
                </div>
              ) : null}
            </div>
          </Card>

          <Card>
            <CardHeader title="Equipo" />
            <div className="space-y-2 px-5 py-4 text-xs">
              <p className="text-sm font-semibold text-slate-800">{request.equipment?.name}</p>
              <p className="text-slate-500">{request.equipment?.code}</p>
              <p className="inline-flex items-center gap-1 text-slate-500">
                <MapPin className="h-3.5 w-3.5" /> {request.equipment?.locationName ?? 'Sin ubicacion'}
              </p>
              <Link to="/equipment" className="mt-2 inline-flex items-center gap-1 font-semibold text-brand-700 hover:text-brand-800">
                Ver inventario <ClipboardList className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Card>
        </div>
      </div>

      <Modal
        open={assignOpen}
        title={request.assignedTo ? 'Reasignar tecnico' : 'Asignar tecnico'}
        description="Selecciona al tecnico responsable de atender la solicitud."
        onClose={() => setAssignOpen(false)}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAssignOpen(false)}>
              Cancelar
            </Button>
            <Button loading={busy === 'assign'} onClick={assign}>
              Guardar asignacion
            </Button>
          </>
        }
      >
        <Select label="Tecnico" value={technicianId} onChange={(event) => setTechnicianId(event.target.value)}>
          <option value="">Selecciona un tecnico</option>
          {technicians.map((technician) => (
            <option key={technician.id} value={technician.id}>
              {technician.fullName} — {roleLabels[technician.role]}
            </option>
          ))}
        </Select>
        {technicians.length === 0 ? <p className="mt-2 text-xs text-slate-400">No hay tecnicos activos disponibles.</p> : null}
      </Modal>

      <Modal
        open={confirm !== null}
        title={confirm === 'cancel' ? 'Cancelar solicitud' : 'Cerrar orden de trabajo'}
        description={
          confirm === 'cancel'
            ? 'La solicitud quedara marcada como cancelada. Esta accion no se puede revertir.'
            : 'Se marcara la orden y la solicitud como completadas, y el equipo quedara operativo.'
        }
        onClose={() => setConfirm(null)}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)}>
              Volver
            </Button>
            {confirm === 'cancel' ? (
              <Button variant="danger" loading={busy === 'cancel'} onClick={cancel}>
                Si, cancelar
              </Button>
            ) : (
              <Button loading={busy === 'close-wo'} onClick={closeWorkOrder}>
                Cerrar orden
              </Button>
            )}
          </>
        }
      >
        <p className="text-sm text-slate-600">
          {confirm === 'cancel'
            ? 'Confirma que deseas cancelar esta solicitud de mantenimiento.'
            : 'Verifica que la solucion y los costos esten capturados antes de cerrar.'}
        </p>
      </Modal>
    </div>
  )
}
