import { useEffect, useMemo, useState } from 'react'
import { Cpu, Download, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { api, errorMessage } from '../lib/api'
import { downloadCsv, formatDateOnly } from '../lib/utils'
import { equipmentStatusLabels, equipmentStatusTone } from '../lib/labels'
import { useAuth } from '../context/AuthContext'
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, PageLoader, SearchInput, Select, Textarea } from '../components/ui'
import type { CatalogItem, Equipment, EquipmentStatus } from '../types'

interface FormState {
  code: string
  name: string
  typeId: string
  brandId: string
  model: string
  serialNumber: string
  locationId: string
  status: EquipmentStatus
  acquisitionDate: string
  notes: string
}

const emptyForm: FormState = {
  code: '',
  name: '',
  typeId: '',
  brandId: '',
  model: '',
  serialNumber: '',
  locationId: '',
  status: 'OPERATIONAL',
  acquisitionDate: '',
  notes: ''
}

export default function EquipmentPage() {
  const { user } = useAuth()
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [types, setTypes] = useState<CatalogItem[]>([])
  const [brands, setBrands] = useState<CatalogItem[]>([])
  const [locations, setLocations] = useState<CatalogItem[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | EquipmentStatus>('ALL')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Equipment | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Equipment | null>(null)

  const isAdmin = user?.role === 'SUPER_ADMIN'
  const canEdit = isAdmin || user?.role === 'COORDINATOR'

  const load = () => {
    setLoading(true)
    Promise.all([
      api.get<Equipment[]>('/equipment'),
      api.get<CatalogItem[]>('/catalogs?type=EQUIPMENT_TYPE'),
      api.get<CatalogItem[]>('/catalogs?type=BRAND'),
      api.get<CatalogItem[]>('/catalogs?type=LOCATION')
    ])
      .then(([equipmentResponse, typesResponse, brandsResponse, locationsResponse]) => {
        setEquipment(equipmentResponse.data)
        setTypes(typesResponse.data.filter((item) => item.active))
        setBrands(brandsResponse.data.filter((item) => item.active))
        setLocations(locationsResponse.data.filter((item) => item.active))
      })
      .catch((error) => toast.error(errorMessage(error)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return equipment.filter((item) => {
      const matchesTerm =
        !term ||
        item.code.toLowerCase().includes(term) ||
        item.name.toLowerCase().includes(term) ||
        item.typeName.toLowerCase().includes(term) ||
        item.locationName.toLowerCase().includes(term) ||
        (item.serialNumber ?? '').toLowerCase().includes(term)
      const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter
      return matchesTerm && matchesStatus
    })
  }, [equipment, search, statusFilter])

  const openCreate = () => {
    setEditing(null)
    setForm({
      ...emptyForm,
      typeId: types[0] ? String(types[0].id) : '',
      locationId: locations[0] ? String(locations[0].id) : ''
    })
    setModalOpen(true)
  }

  const openEdit = (item: Equipment) => {
    setEditing(item)
    setForm({
      code: item.code,
      name: item.name,
      typeId: String(item.typeId),
      brandId: item.brandId ? String(item.brandId) : '',
      model: item.model ?? '',
      serialNumber: item.serialNumber ?? '',
      locationId: String(item.locationId),
      status: item.status,
      acquisitionDate: item.acquisitionDate ?? '',
      notes: item.notes ?? ''
    })
    setModalOpen(true)
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setSaving(true)
    const payload = {
      code: form.code.trim(),
      name: form.name.trim(),
      typeId: Number(form.typeId),
      brandId: form.brandId ? Number(form.brandId) : null,
      model: form.model || null,
      serialNumber: form.serialNumber || null,
      locationId: Number(form.locationId),
      status: form.status,
      acquisitionDate: form.acquisitionDate || null,
      notes: form.notes || null,
      active: true
    }
    try {
      if (editing) {
        await api.put(`/equipment/${editing.id}`, payload)
        toast.success('Equipo actualizado')
      } else {
        await api.post('/equipment', payload)
        toast.success('Equipo registrado')
      }
      setModalOpen(false)
      load()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const deactivate = async () => {
    if (!deleteTarget) return
    try {
      await api.delete(`/equipment/${deleteTarget.id}`)
      toast.success('Equipo desactivado')
      setDeleteTarget(null)
      load()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  const exportCsv = () => {
    if (!filtered.length) {
      toast.error('No hay equipos para exportar')
      return
    }
    downloadCsv(
      'equipos-sigem.csv',
      filtered.map((item) => ({
        Codigo: item.code,
        Nombre: item.name,
        Tipo: item.typeName,
        Marca: item.brandName ?? '',
        Modelo: item.model ?? '',
        Serie: item.serialNumber ?? '',
        Ubicacion: item.locationName,
        Estado: item.statusLabel,
        Adquisicion: item.acquisitionDate ?? ''
      }))
    )
    toast.success('Archivo CSV generado')
  }

  return (
    <div>
      <PageHeader
        title="Inventario de equipos"
        subtitle="Administra los equipos, su ubicacion y estado operativo."
        actions={
          <>
            <Button variant="secondary" icon={<Download className="h-4 w-4" />} onClick={exportCsv}>
              Exportar
            </Button>
            {canEdit ? (
              <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
                Nuevo equipo
              </Button>
            ) : null}
          </>
        }
      />

      <Card className="mb-5 p-4">
        <div className="grid gap-3 md:grid-cols-[1fr_220px]">
          <SearchInput value={search} onChange={setSearch} placeholder="Buscar por codigo, nombre, tipo, ubicacion o serie..." />
          <Select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}>
            <option value="ALL">Todos los estados</option>
            {(Object.keys(equipmentStatusLabels) as EquipmentStatus[]).map((status) => (
              <option key={status} value={status}>
                {equipmentStatusLabels[status]}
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
              icon={<Cpu className="h-5 w-5" />}
              title="No hay equipos"
              description="Registra el primer equipo del inventario."
              action={
                canEdit ? (
                  <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
                    Nuevo equipo
                  </Button>
                ) : null
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="sigem-table min-w-[1000px]">
                <thead>
                  <tr>
                    <th>Codigo</th>
                    <th>Equipo</th>
                    <th>Tipo / Marca</th>
                    <th>Ubicacion</th>
                    <th>Estado</th>
                    <th>Adquisicion</th>
                    <th className="text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => (
                    <tr key={item.id} className={item.active ? '' : 'opacity-60'}>
                      <td className="font-mono text-xs font-semibold text-slate-500">{item.code}</td>
                      <td>
                        <p className="max-w-[260px] truncate font-semibold text-slate-800">{item.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {item.model || 'Sin modelo'} {item.serialNumber ? `· ${item.serialNumber}` : ''}
                        </p>
                      </td>
                      <td className="text-xs text-slate-600">
                        {item.typeName}
                        <span className="block text-[11px] text-slate-400">{item.brandName ?? 'Sin marca'}</span>
                      </td>
                      <td className="text-xs text-slate-600">{item.locationName}</td>
                      <td>
                        <Badge tone={equipmentStatusTone[item.status]}>{item.statusLabel}</Badge>
                        {!item.active ? <span className="ml-1 text-[10px] font-semibold uppercase text-slate-400">Inactivo</span> : null}
                      </td>
                      <td className="whitespace-nowrap text-xs text-slate-500">{formatDateOnly(item.acquisitionDate)}</td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          {canEdit ? (
                            <button
                              type="button"
                              onClick={() => openEdit(item)}
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                              title="Editar"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          ) : null}
                          {isAdmin && item.active ? (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                              title="Desactivar"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="border-t border-slate-100 px-5 py-3 text-[11px] text-slate-400">
            Mostrando {filtered.length} de {equipment.length} equipos
          </div>
        </Card>
      )}

      <Modal
        open={modalOpen}
        title={editing ? `Editar ${editing.code}` : 'Nuevo equipo'}
        description="Captura los datos del equipo del inventario."
        onClose={() => setModalOpen(false)}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="equipment-form" loading={saving}>
              {editing ? 'Guardar cambios' : 'Registrar equipo'}
            </Button>
          </>
        }
      >
        <form id="equipment-form" onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Codigo"
              required
              maxLength={40}
              placeholder="EQ-001"
              value={form.code}
              onChange={(event) => setForm({ ...form, code: event.target.value })}
            />
            <Select
              label="Tipo de equipo"
              required
              value={form.typeId}
              onChange={(event) => setForm({ ...form, typeId: event.target.value })}
            >
              <option value="">Selecciona un tipo</option>
              {types.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </Select>
          </div>
          <Input
            label="Nombre"
            required
            maxLength={120}
            placeholder="Computadora Dell OptiPlex 7090"
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Marca" value={form.brandId} onChange={(event) => setForm({ ...form, brandId: event.target.value })}>
              <option value="">Sin marca</option>
              {brands.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.name}
                </option>
              ))}
            </Select>
            <Input
              label="Modelo"
              maxLength={80}
              value={form.model}
              onChange={(event) => setForm({ ...form, model: event.target.value })}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Numero de serie"
              maxLength={80}
              value={form.serialNumber}
              onChange={(event) => setForm({ ...form, serialNumber: event.target.value })}
            />
            <Select
              label="Ubicacion"
              required
              value={form.locationId}
              onChange={(event) => setForm({ ...form, locationId: event.target.value })}
            >
              <option value="">Selecciona una ubicacion</option>
              {locations.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Estado"
              value={form.status}
              onChange={(event) => setForm({ ...form, status: event.target.value as EquipmentStatus })}
            >
              {(Object.keys(equipmentStatusLabels) as EquipmentStatus[]).map((status) => (
                <option key={status} value={status}>
                  {equipmentStatusLabels[status]}
                </option>
              ))}
            </Select>
            <Input
              label="Fecha de adquisicion"
              type="date"
              value={form.acquisitionDate}
              onChange={(event) => setForm({ ...form, acquisitionDate: event.target.value })}
            />
          </div>
          <Textarea
            label="Notas"
            maxLength={500}
            value={form.notes}
            onChange={(event) => setForm({ ...form, notes: event.target.value })}
            placeholder="Observaciones del equipo..."
          />
        </form>
      </Modal>

      <Modal
        open={deleteTarget !== null}
        title="Desactivar equipo"
        description="El equipo dejara de estar disponible para nuevas solicitudes."
        onClose={() => setDeleteTarget(null)}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={deactivate}>
              Desactivar
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Confirma que deseas desactivar <span className="font-semibold">{deleteTarget?.name}</span>.
        </p>
      </Modal>
    </div>
  )
}
