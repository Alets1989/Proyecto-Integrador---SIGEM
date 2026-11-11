import type {
  CatalogType,
  EquipmentStatus,
  MaintenanceType,
  Priority,
  RequestStatus,
  Role,
  WorkOrderStatus
} from '../types'

export type Tone = 'slate' | 'emerald' | 'amber' | 'red' | 'blue' | 'violet' | 'cyan'

export const roleLabels: Record<Role, string> = {
  SUPER_ADMIN: 'Super Administrador',
  COORDINATOR: 'Coordinador',
  TECHNICIAN: 'Tecnico',
  REQUESTER: 'Solicitante'
}

export const priorityLabels: Record<Priority, string> = {
  LOW: 'Baja',
  MEDIUM: 'Media',
  HIGH: 'Alta',
  CRITICAL: 'Critica'
}

export const requestStatusLabels: Record<RequestStatus, string> = {
  PENDING: 'Pendiente',
  ASSIGNED: 'Asignada',
  IN_PROGRESS: 'En proceso',
  COMPLETED: 'Completada',
  CANCELLED: 'Cancelada'
}

export const workOrderStatusLabels: Record<WorkOrderStatus, string> = {
  OPEN: 'Abierta',
  IN_PROGRESS: 'En proceso',
  COMPLETED: 'Completada',
  CANCELLED: 'Cancelada'
}

export const equipmentStatusLabels: Record<EquipmentStatus, string> = {
  OPERATIONAL: 'Operativo',
  UNDER_MAINTENANCE: 'En mantenimiento',
  OUT_OF_SERVICE: 'Fuera de servicio',
  RETIRED: 'Dado de baja'
}

export const maintenanceTypeLabels: Record<MaintenanceType, string> = {
  PREVENTIVE: 'Preventivo',
  CORRECTIVE: 'Correctivo'
}

export const catalogTypeLabels: Record<CatalogType, string> = {
  DEPARTMENT: 'Departamentos',
  LOCATION: 'Ubicaciones',
  EQUIPMENT_TYPE: 'Tipos de equipo',
  BRAND: 'Marcas',
  SPECIALTY: 'Especialidades',
  SPARE_PART_CATEGORY: 'Categorias de refaccion',
  SUPPLIER: 'Proveedores'
}

export const catalogTypes = Object.keys(catalogTypeLabels) as CatalogType[]

export const requestStatusTone: Record<RequestStatus, Tone> = {
  PENDING: 'amber',
  ASSIGNED: 'blue',
  IN_PROGRESS: 'violet',
  COMPLETED: 'emerald',
  CANCELLED: 'slate'
}

export const workOrderStatusTone: Record<WorkOrderStatus, Tone> = {
  OPEN: 'blue',
  IN_PROGRESS: 'violet',
  COMPLETED: 'emerald',
  CANCELLED: 'slate'
}

export const equipmentStatusTone: Record<EquipmentStatus, Tone> = {
  OPERATIONAL: 'emerald',
  UNDER_MAINTENANCE: 'amber',
  OUT_OF_SERVICE: 'red',
  RETIRED: 'slate'
}

export const priorityTone: Record<Priority, Tone> = {
  LOW: 'slate',
  MEDIUM: 'blue',
  HIGH: 'amber',
  CRITICAL: 'red'
}

export const roleTone: Record<Role, Tone> = {
  SUPER_ADMIN: 'violet',
  COORDINATOR: 'blue',
  TECHNICIAN: 'cyan',
  REQUESTER: 'slate'
}
