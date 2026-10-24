import { useEffect, useMemo, useState } from 'react'
import { Pencil, Plus, ShieldCheck, UserCheck, UserX, Users } from 'lucide-react'
import { toast } from 'sonner'
import { api, errorMessage } from '../lib/api'
import { formatDateOnly, initials } from '../lib/utils'
import { roleLabels, roleTone } from '../lib/labels'
import { useAuth } from '../context/AuthContext'
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, PageLoader, SearchInput, Select } from '../components/ui'
import type { CatalogItem, Role, User } from '../types'

interface FormState {
  firstName: string
  lastName: string
  email: string
  password: string
  role: Role
  departmentId: string
  phone: string
  active: boolean
}

const emptyForm: FormState = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  role: 'TECHNICIAN',
  departmentId: '',
  phone: '',
  active: true
}

export default function UsersPage() {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState<User[]>([])
  const [departments, setDepartments] = useState<CatalogItem[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<'ALL' | Role>('ALL')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<User | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [saving, setSaving] = useState(false)

  const isAdmin = currentUser?.role === 'SUPER_ADMIN'

  const load = () => {
    setLoading(true)
    Promise.all([api.get<User[]>('/users'), api.get<CatalogItem[]>('/catalogs?type=DEPARTMENT')])
      .then(([usersResponse, departmentsResponse]) => {
        setUsers(usersResponse.data)
        setDepartments(departmentsResponse.data.filter((item) => item.active))
      })
      .catch((error) => toast.error(errorMessage(error)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return users.filter((item) => {
      const matchesTerm =
        !term ||
        item.fullName.toLowerCase().includes(term) ||
        item.email.toLowerCase().includes(term) ||
        (item.departmentName ?? '').toLowerCase().includes(term)
      const matchesRole = roleFilter === 'ALL' || item.role === roleFilter
      return matchesTerm && matchesRole
    })
  }, [users, search, roleFilter])

  const openCreate = () => {
    setEditing(null)
    setForm({ ...emptyForm, departmentId: departments[0] ? String(departments[0].id) : '' })
    setModalOpen(true)
  }

  const openEdit = (item: User) => {
    setEditing(item)
    setForm({
      firstName: item.firstName,
      lastName: item.lastName,
      email: item.email,
      password: '',
      role: item.role,
      departmentId: item.departmentId ? String(item.departmentId) : '',
      phone: item.phone ?? '',
      active: item.active
    })
    setModalOpen(true)
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setSaving(true)
    const payload = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      password: form.password || null,
      role: form.role,
      departmentId: form.departmentId ? Number(form.departmentId) : null,
      phone: form.phone || null,
      active: form.active
    }
    try {
      if (editing) {
        await api.put(`/users/${editing.id}`, payload)
        toast.success('Usuario actualizado')
      } else {
        await api.post('/users', payload)
        toast.success('Usuario creado')
      }
      setModalOpen(false)
      load()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const toggle = async (item: User) => {
    try {
      await api.patch(`/users/${item.id}/status`, { active: !item.active })
      toast.success(item.active ? 'Usuario desactivado' : 'Usuario activado')
      load()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <div>
      <PageHeader
        title="Usuarios"
        subtitle="Administra las cuentas, roles y departamentos del sistema."
        actions={
          isAdmin ? (
            <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
              Nuevo usuario
            </Button>
          ) : undefined
        }
      />

      <Card className="mb-5 p-4">
        <div className="grid gap-3 md:grid-cols-[1fr_220px]">
          <SearchInput value={search} onChange={setSearch} placeholder="Buscar por nombre, correo o departamento..." />
          <Select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value as typeof roleFilter)}>
            <option value="ALL">Todos los roles</option>
            {(Object.keys(roleLabels) as Role[]).map((role) => (
              <option key={role} value={role}>
                {roleLabels[role]}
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
            <EmptyState icon={<Users className="h-5 w-5" />} title="No hay usuarios" description="Ajusta la busqueda o los filtros." />
          ) : (
            <div className="overflow-x-auto">
              <table className="sigem-table min-w-[900px]">
                <thead>
                  <tr>
                    <th>Usuario</th>
                    <th>Rol</th>
                    <th>Departamento</th>
                    <th>Telefono</th>
                    <th>Estado</th>
                    <th>Creado</th>
                    <th className="text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => (
                    <tr key={item.id} className={item.active ? '' : 'opacity-60'}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-[11px] font-bold text-white">
                            {initials(item.fullName)}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800">{item.fullName}</p>
                            <p className="text-[11px] text-slate-400">{item.email}</p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <Badge tone={roleTone[item.role]}>{item.roleLabel}</Badge>
                      </td>
                      <td className="text-xs text-slate-600">{item.departmentName ?? '—'}</td>
                      <td className="text-xs text-slate-600">{item.phone ?? '—'}</td>
                      <td>
                        {item.active ? (
                          <Badge tone="emerald">Activo</Badge>
                        ) : (
                          <Badge tone="slate">Inactivo</Badge>
                        )}
                      </td>
                      <td className="whitespace-nowrap text-xs text-slate-500">{formatDateOnly(item.createdAt)}</td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          {isAdmin ? (
                            <>
                              <button
                                type="button"
                                onClick={() => openEdit(item)}
                                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                                title="Editar"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              {item.id !== currentUser?.id ? (
                                <button
                                  type="button"
                                  onClick={() => toggle(item)}
                                  className={
                                    item.active
                                      ? 'rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600'
                                      : 'rounded-lg p-1.5 text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-600'
                                  }
                                  title={item.active ? 'Desactivar' : 'Activar'}
                                >
                                  {item.active ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                                </button>
                              ) : null}
                            </>
                          ) : (
                            <ShieldCheck className="h-4 w-4 text-slate-300" />
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="border-t border-slate-100 px-5 py-3 text-[11px] text-slate-400">
            Mostrando {filtered.length} de {users.length} usuarios
          </div>
        </Card>
      )}

      <Modal
        open={modalOpen}
        title={editing ? 'Editar usuario' : 'Nuevo usuario'}
        description="Los roles determinan los permisos dentro del sistema."
        onClose={() => setModalOpen(false)}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="user-form" loading={saving}>
              {editing ? 'Guardar cambios' : 'Crear usuario'}
            </Button>
          </>
        }
      >
        <form id="user-form" onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Nombre"
              required
              maxLength={80}
              value={form.firstName}
              onChange={(event) => setForm({ ...form, firstName: event.target.value })}
            />
            <Input
              label="Apellidos"
              required
              maxLength={80}
              value={form.lastName}
              onChange={(event) => setForm({ ...form, lastName: event.target.value })}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Correo electronico"
              type="email"
              required
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
            />
            <Input
              label={editing ? 'Nueva contrasena (opcional)' : 'Contrasena'}
              type="password"
              required={!editing}
              minLength={8}
              autoComplete="new-password"
              placeholder={editing ? 'Dejar en blanco para conservar' : 'Minimo 8 caracteres'}
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Rol" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as Role })}>
              {(Object.keys(roleLabels) as Role[]).map((role) => (
                <option key={role} value={role}>
                  {roleLabels[role]}
                </option>
              ))}
            </Select>
            <Select
              label="Departamento"
              value={form.departmentId}
              onChange={(event) => setForm({ ...form, departmentId: event.target.value })}
            >
              <option value="">Sin departamento</option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Telefono"
              maxLength={30}
              value={form.phone}
              onChange={(event) => setForm({ ...form, phone: event.target.value })}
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
          <div className="rounded-xl bg-slate-50 p-3 text-[11px] text-slate-500">
            <p className="font-semibold text-slate-600">Permisos por rol</p>
            <p className="mt-1">Super Administrador: acceso total, catalogos y auditoria. Coordinador: equipos, asignaciones y ordenes. Tecnico: sus ordenes asignadas. Solicitante: sus propias solicitudes.</p>
          </div>
        </form>
      </Modal>
    </div>
  )
}
