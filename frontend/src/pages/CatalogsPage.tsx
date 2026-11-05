import { useEffect, useMemo, useState } from 'react'
import { BookOpen, Pencil, Plus, Power } from 'lucide-react'
import { toast } from 'sonner'
import { api, errorMessage } from '../lib/api'
import { catalogTypeLabels, catalogTypes } from '../lib/labels'
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, PageLoader, SearchInput, Select, Textarea } from '../components/ui'
import type { CatalogItem, CatalogType } from '../types'

interface FormState {
  type: CatalogType
  code: string
  name: string
  description: string
  sortOrder: string
  active: boolean
}

export default function CatalogsPage() {
  const [items, setItems] = useState<CatalogItem[]>([])
  const [loading, setLoading] = useState(true)
  const [activeType, setActiveType] = useState<CatalogType>('DEPARTMENT')
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<CatalogItem | null>(null)
  const [form, setForm] = useState<FormState>({ type: 'DEPARTMENT', code: '', name: '', description: '', sortOrder: '0', active: true })
  const [saving, setSaving] = useState(false)
  const [confirmTarget, setConfirmTarget] = useState<CatalogItem | null>(null)

  const load = () => {
    setLoading(true)
    api
      .get<CatalogItem[]>('/catalogs')
      .then((response) => setItems(response.data))
      .catch((error) => toast.error(errorMessage(error)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const counts = useMemo(() => {
    const map = new Map<CatalogType, number>()
    items.forEach((item) => map.set(item.type, (map.get(item.type) ?? 0) + 1))
    return map
  }, [items])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return items
      .filter((item) => item.type === activeType)
      .filter(
        (item) =>
          !term ||
          item.code.toLowerCase().includes(term) ||
          item.name.toLowerCase().includes(term) ||
          (item.description ?? '').toLowerCase().includes(term)
      )
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
  }, [items, activeType, search])

  const openCreate = () => {
    setEditing(null)
    setForm({ type: activeType, code: '', name: '', description: '', sortOrder: '0', active: true })
    setModalOpen(true)
  }

  const openEdit = (item: CatalogItem) => {
    setEditing(item)
    setForm({
      type: item.type,
      code: item.code,
      name: item.name,
      description: item.description ?? '',
      sortOrder: String(item.sortOrder),
      active: item.active
    })
    setModalOpen(true)
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setSaving(true)
    const payload = {
      type: form.type,
      code: form.code.trim(),
      name: form.name.trim(),
      description: form.description || null,
      sortOrder: Number(form.sortOrder) || 0,
      active: form.active
    }
    try {
      if (editing) {
        await api.put(`/catalogs/${editing.id}`, payload)
        toast.success('Elemento actualizado')
      } else {
        await api.post('/catalogs', payload)
        toast.success('Elemento creado')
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
    if (!confirmTarget) return
    try {
      await api.delete(`/catalogs/${confirmTarget.id}`)
      toast.success('Elemento desactivado')
      setConfirmTarget(null)
      load()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <div>
      <PageHeader
        title="Catalogos del sistema"
        subtitle="Administra los valores maestros usados en equipos, usuarios y ubicaciones."
        actions={
          <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            Nuevo elemento
          </Button>
        }
      />

      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {catalogTypes.map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => {
              setActiveType(type)
              setSearch('')
            }}
            className={
              activeType === type
                ? 'flex shrink-0 items-center gap-2 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-sm'
                : 'flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 shadow-sm transition hover:border-slate-300 hover:text-slate-900'
            }
          >
            {catalogTypeLabels[type]}
            <span
              className={
                activeType === type
                  ? 'rounded-full bg-white/15 px-1.5 py-0.5 text-[10px]'
                  : 'rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500'
              }
            >
              {counts.get(type) ?? 0}
            </span>
          </button>
        ))}
      </div>

      <Card className="mb-5 p-4">
        <SearchInput value={search} onChange={setSearch} placeholder={`Buscar en ${catalogTypeLabels[activeType].toLowerCase()}...`} />
      </Card>

      {loading ? (
        <PageLoader />
      ) : (
        <Card className="overflow-hidden">
          {filtered.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-5 w-5" />}
              title="Sin elementos"
              description="Agrega el primer elemento para este catalogo."
              action={
                <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
                  Nuevo elemento
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="sigem-table min-w-[800px]">
                <thead>
                  <tr>
                    <th>Codigo</th>
                    <th>Nombre</th>
                    <th>Descripcion</th>
                    <th>Orden</th>
                    <th>Estado</th>
                    <th className="text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => (
                    <tr key={item.id} className={item.active ? '' : 'opacity-60'}>
                      <td className="font-mono text-xs font-semibold text-slate-500">{item.code}</td>
                      <td className="font-semibold text-slate-800">{item.name}</td>
                      <td className="max-w-[360px] truncate text-xs text-slate-500">{item.description ?? '—'}</td>
                      <td className="text-xs text-slate-500">{item.sortOrder}</td>
                      <td>{item.active ? <Badge tone="emerald">Activo</Badge> : <Badge tone="slate">Inactivo</Badge>}</td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                            title="Editar"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          {item.active ? (
                            <button
                              type="button"
                              onClick={() => setConfirmTarget(item)}
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                              title="Desactivar"
                            >
                              <Power className="h-4 w-4" />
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
            {catalogTypeLabels[activeType]} &middot; {filtered.length} elementos
          </div>
        </Card>
      )}

      <Modal
        open={modalOpen}
        title={editing ? 'Editar elemento' : 'Nuevo elemento de catalogo'}
        description="Los catalogos alimentan los formularios del sistema."
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="catalog-form" loading={saving}>
              {editing ? 'Guardar cambios' : 'Crear elemento'}
            </Button>
          </>
        }
      >
        <form id="catalog-form" onSubmit={submit} className="space-y-4">
          <Select
            label="Tipo de catalogo"
            value={form.type}
            onChange={(event) => setForm({ ...form, type: event.target.value as CatalogType })}
          >
            {catalogTypes.map((type) => (
              <option key={type} value={type}>
                {catalogTypeLabels[type]}
              </option>
            ))}
          </Select>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Codigo"
              required
              maxLength={40}
              placeholder="EDIF-A"
              value={form.code}
              onChange={(event) => setForm({ ...form, code: event.target.value })}
            />
            <Input
              label="Nombre"
              required
              maxLength={120}
              placeholder="Edificio A"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
          </div>
          <Textarea
            label="Descripcion"
            maxLength={300}
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
            placeholder="Descripcion opcional..."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Orden"
              type="number"
              value={form.sortOrder}
              onChange={(event) => setForm({ ...form, sortOrder: event.target.value })}
            />
            <Select
              label="Estado"
              value={form.active ? 'true' : 'false'}
              onChange={(event) => setForm({ ...form, active: event.target.value === 'true' })}
            >
              <option value="true">Activo</option>
              <option value="false">Inactivo</option>
            </Select>
          </div>
        </form>
      </Modal>

      <Modal
        open={confirmTarget !== null}
        title="Desactivar elemento"
        description="El elemento dejara de aparecer en los formularios."
        onClose={() => setConfirmTarget(null)}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmTarget(null)}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={deactivate}>
              Desactivar
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Confirma que deseas desactivar <span className="font-semibold">{confirmTarget?.name}</span>.
        </p>
      </Modal>
    </div>
  )
}
