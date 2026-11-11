import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Download, Save, Wrench } from 'lucide-react'
import { toast } from 'sonner'
import { api, errorMessage } from '../lib/api'
import { downloadCsv, formatCurrency, formatDate } from '../lib/utils'
import { workOrderStatusLabels, workOrderStatusTone } from '../lib/labels'
import { useAuth } from '../context/AuthContext'
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, PageLoader, SearchInput, Select, Textarea } from '../components/ui'
import type { WorkOrder, WorkOrderStatus } from '../types'

interface FormState {
  diagnosis: string
  solution: string
  status: WorkOrderStatus
  laborCost: string
  partsCost: string
}

export default function WorkOrdersPage() {
  const { user } = useAuth()
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | WorkOrderStatus>('ALL')
  const [selected, setSelected] = useState<WorkOrder | null>(null)
  const [form, setForm] = useState<FormState>({ diagnosis: '', solution: '', status: 'IN_PROGRESS', laborCost: '', partsCost: '' })
  const [saving, setSaving] = useState(false)
  const [confirmClose, setConfirmClose] = useState(false)

  const load = () => {
    setLoading(true)
    api
      .get<WorkOrder[]>('/work-orders')
      .then((response) => setWorkOrders(response.data))
      .catch((error) => toast.error(errorMessage(error)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return workOrders.filter((order) => {
      const matchesTerm =
        !term ||
        order.folio.toLowerCase().includes(term) ||
        order.requestFolio.toLowerCase().includes(term) ||
        order.requestTitle.toLowerCase().includes(term) ||
        order.technician.fullName.toLowerCase().includes(term)
      const matchesStatus = statusFilter === 'ALL' || order.status === statusFilter
      return matchesTerm && matchesStatus
    })
  }, [workOrders, search, statusFilter])

  const openOrder = (order: WorkOrder) => {
    setSelected(order)
    setForm({
      diagnosis: order.diagnosis ?? '',
      solution: order.solution ?? '',
      status: order.status === 'COMPLETED' ? 'COMPLETED' : order.status,
      laborCost: order.laborCost != null ? String(order.laborCost) : '',
      partsCost: order.partsCost != null ? String(order.partsCost) : ''
    })
  }

  const canManage = Boolean(selected) && (user?.role === 'SUPER_ADMIN' || user?.role === 'COORDINATOR' || selected?.technician.id === user?.id)
  const editable = canManage && selected?.status !== 'COMPLETED' && selected?.status !== 'CANCELLED'

  const save = async () => {
    if (!selected) return
    setSaving(true)
    try {
      await api.put(`/work-orders/${selected.id}`, {
        diagnosis: form.diagnosis || null,
        solution: form.solution || null,
        status: form.status,
        laborCost: form.laborCost ? Number(form.laborCost) : 0,
        partsCost: form.partsCost ? Number(form.partsCost) : 0
      })
      toast.success('Orden de trabajo actualizada')
      setSelected(null)
      load()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const closeOrder = async () => {
    if (!selected) return
    setSaving(true)
    try {
      await api.post(`/work-orders/${selected.id}/close`, {
        solution: form.solution || null,
        laborCost: form.laborCost ? Number(form.laborCost) : 0,
        partsCost: form.partsCost ? Number(form.partsCost) : 0
      })
      toast.success('Orden cerrada y solicitud completada')
      setConfirmClose(false)
      setSelected(null)
      load()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const exportCsv = () => {
    if (!filtered.length) {
      toast.error('No hay ordenes para exportar')
      return
    }
    downloadCsv(
      'ordenes-sigem.csv',
      filtered.map((order) => ({
        Folio: order.folio,
        Solicitud: order.requestFolio,
        Titulo: order.requestTitle,
        Tecnico: order.technician.fullName,
        Estado: order.statusLabel,
        Inicio: formatDate(order.startedAt),
        Cierre: formatDate(order.closedAt),
        ManoObra: order.laborCost ?? 0,
        Refacciones: order.partsCost ?? 0
      }))
    )
    toast.success('Archivo CSV generado')
  }

  return (
    <div>
      <PageHeader
        title="Ordenes de trabajo"
        subtitle="Seguimiento del trabajo tecnico, diagnosticos y costos."
        actions={
          <Button variant="secondary" icon={<Download className="h-4 w-4" />} onClick={exportCsv}>
            Exportar
          </Button>
        }
      />

      <Card className="mb-5 p-4">
        <div className="grid gap-3 md:grid-cols-[1fr_220px]">
          <SearchInput value={search} onChange={setSearch} placeholder="Buscar por folio, solicitud, titulo o tecnico..." />
          <Select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}>
            <option value="ALL">Todos los estados</option>
            {(Object.keys(workOrderStatusLabels) as WorkOrderStatus[]).map((status) => (
              <option key={status} value={status}>
                {workOrderStatusLabels[status]}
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
              icon={<Wrench className="h-5 w-5" />}
              title="No hay ordenes de trabajo"
              description="Las ordenes se generan desde el detalle de una solicitud asignada."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="sigem-table min-w-[1000px]">
                <thead>
                  <tr>
                    <th>Folio</th>
                    <th>Solicitud</th>
                    <th>Tecnico</th>
                    <th>Estado</th>
                    <th>Inicio</th>
                    <th>Cierre</th>
                    <th>Costo total</th>
                    <th className="text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((order) => (
                    <tr key={order.id}>
                      <td className="font-mono text-xs font-semibold text-slate-500">{order.folio}</td>
                      <td>
                        <Link to={`/requests/${order.requestId}`} className="block max-w-[280px] truncate font-semibold text-slate-800 hover:text-brand-700">
                          {order.requestTitle}
                        </Link>
                        <p className="font-mono text-[11px] text-slate-400">{order.requestFolio}</p>
                      </td>
                      <td className="text-xs text-slate-600">{order.technician.fullName}</td>
                      <td>
                        <Badge tone={workOrderStatusTone[order.status]}>{order.statusLabel}</Badge>
                      </td>
                      <td className="whitespace-nowrap text-xs text-slate-500">{formatDate(order.startedAt)}</td>
                      <td className="whitespace-nowrap text-xs text-slate-500">{formatDate(order.closedAt)}</td>
                      <td className="whitespace-nowrap text-xs font-semibold text-slate-700">
                        {formatCurrency((order.laborCost ?? 0) + (order.partsCost ?? 0))}
                      </td>
                      <td className="text-right">
                        <Button size="sm" variant="secondary" onClick={() => openOrder(order)}>
                          {user?.role === 'SUPER_ADMIN' || user?.role === 'COORDINATOR' || order.technician.id === user?.id
                            ? 'Gestionar'
                            : 'Ver detalle'}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="border-t border-slate-100 px-5 py-3 text-[11px] text-slate-400">
            Mostrando {filtered.length} de {workOrders.length} ordenes
          </div>
        </Card>
      )}

      <Modal
        open={selected !== null}
        title={selected ? `Orden ${selected.folio}` : ''}
        description={selected ? `${selected.requestFolio} · ${selected.requestTitle}` : undefined}
        onClose={() => setSelected(null)}
        size="lg"
        footer={
          editable ? (
            <>
              <Button variant="secondary" onClick={() => setSelected(null)}>
                Cancelar
              </Button>
              <Button variant="danger" icon={<CheckCircle2 className="h-4 w-4" />} onClick={() => setConfirmClose(true)}>
                Cerrar orden
              </Button>
              <Button icon={<Save className="h-4 w-4" />} loading={saving} onClick={save}>
                Guardar
              </Button>
            </>
          ) : (
            <Button variant="secondary" onClick={() => setSelected(null)}>
              Cerrar
            </Button>
          )
        }
      >
        {selected ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Tecnico</p>
                <p className="mt-1 text-xs font-semibold text-slate-700">{selected.technician.fullName}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Estado</p>
                <div className="mt-1">
                  <Badge tone={workOrderStatusTone[selected.status]}>{selected.statusLabel}</Badge>
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Costo total</p>
                <p className="mt-1 text-xs font-semibold text-slate-700">
                  {formatCurrency((selected.laborCost ?? 0) + (selected.partsCost ?? 0))}
                </p>
              </div>
            </div>

            <Textarea
              label="Diagnostico"
              disabled={!editable}
              value={form.diagnosis}
              onChange={(event) => setForm({ ...form, diagnosis: event.target.value })}
              placeholder="Diagnostico tecnico..."
            />
            <Textarea
              label="Solucion"
              disabled={!editable}
              value={form.solution}
              onChange={(event) => setForm({ ...form, solution: event.target.value })}
              placeholder="Solucion aplicada..."
            />
            <div className="grid gap-4 sm:grid-cols-3">
              <Select
                label="Estado"
                disabled={!editable}
                value={form.status}
                onChange={(event) => setForm({ ...form, status: event.target.value as WorkOrderStatus })}
              >
                <option value="OPEN">Abierta</option>
                <option value="IN_PROGRESS">En proceso</option>
                <option value="CANCELLED">Cancelada</option>
              </Select>
              <Input
                label="Mano de obra"
                type="number"
                min="0"
                step="0.01"
                disabled={!editable}
                value={form.laborCost}
                onChange={(event) => setForm({ ...form, laborCost: event.target.value })}
              />
              <Input
                label="Refacciones"
                type="number"
                min="0"
                step="0.01"
                disabled={!editable}
                value={form.partsCost}
                onChange={(event) => setForm({ ...form, partsCost: event.target.value })}
              />
            </div>
            <div className="grid gap-3 text-xs text-slate-500 sm:grid-cols-2">
              <span>Inicio: {formatDate(selected.startedAt)}</span>
              <span>Cierre: {formatDate(selected.closedAt)}</span>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={confirmClose}
        title="Cerrar orden de trabajo"
        description="La solicitud se marcara como completada y el equipo quedara operativo."
        onClose={() => setConfirmClose(false)}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmClose(false)}>
              Volver
            </Button>
            <Button loading={saving} onClick={closeOrder}>
              Confirmar cierre
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">Verifica la solucion y los costos antes de cerrar la orden.</p>
      </Modal>
    </div>
  )
}
