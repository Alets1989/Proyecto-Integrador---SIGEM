export type Role = 'SUPER_ADMIN' | 'COORDINATOR' | 'TECHNICIAN' | 'REQUESTER'

export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'

export type RequestStatus = 'PENDING' | 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'

export type WorkOrderStatus = 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'

export type EquipmentStatus = 'OPERATIONAL' | 'UNDER_MAINTENANCE' | 'OUT_OF_SERVICE' | 'RETIRED'

export type MaintenanceType = 'PREVENTIVE' | 'CORRECTIVE'

export type CatalogType =
  | 'DEPARTMENT'
  | 'LOCATION'
  | 'EQUIPMENT_TYPE'
  | 'BRAND'
  | 'SPECIALTY'
  | 'SPARE_PART_CATEGORY'
  | 'SUPPLIER'

export interface UserSummary {
  id: number
  fullName: string
  email: string
}

export interface User {
  id: number
  firstName: string
  lastName: string
  fullName: string
  email: string
  role: Role
  roleLabel: string
  phone?: string | null
  departmentId?: number | null
  departmentName?: string | null
  active: boolean
  createdAt: string
}

export interface CatalogItem {
  id: number
  type: CatalogType
  typeLabel: string
  code: string
  name: string
  description?: string | null
  active: boolean
  sortOrder: number
}

export interface EquipmentSummary {
  id: number
  code: string
  name: string
  locationName?: string | null
}

export interface Equipment {
  id: number
  code: string
  name: string
  typeId: number
  typeName: string
  brandId?: number | null
  brandName?: string | null
  model?: string | null
  serialNumber?: string | null
  locationId: number
  locationName: string
  status: EquipmentStatus
  statusLabel: string
  acquisitionDate?: string | null
  notes?: string | null
  active: boolean
  createdAt: string
}

export interface WorkOrder {
  id: number
  folio: string
  requestId: number
  requestFolio: string
  requestTitle: string
  technician: UserSummary
  diagnosis?: string | null
  solution?: string | null
  status: WorkOrderStatus
  statusLabel: string
  startedAt?: string | null
  closedAt?: string | null
  laborCost?: number | null
  partsCost?: number | null
  createdAt: string
}

export interface MaintenanceRequest {
  id: number
  folio: string
  title: string
  description: string
  equipment: EquipmentSummary
  requester: UserSummary
  assignedTo?: UserSummary | null
  priority: Priority
  priorityLabel: string
  status: RequestStatus
  statusLabel: string
  type: MaintenanceType
  typeLabel: string
  createdAt: string
  updatedAt: string
  closedAt?: string | null
  workOrder?: WorkOrder | null
}

export interface DashboardSummary {
  totalRequests: number
  openRequests: number
  completedRequests: number
  totalEquipment: number
  operationalEquipment: number
  totalUsers: number
  technicians: number
  requestsByStatus: Record<string, number>
  requestsByPriority: Record<string, number>
  monthlyRequests: { month: string; total: number }[]
  topEquipmentTypes: { label: string; total: number }[]
}

export interface AuditLog {
  id: number
  actorName: string
  action: string
  entityType: string
  entityId?: number | null
  details?: string | null
  ipAddress?: string | null
  createdAt: string
}

export interface LoginResponse {
  token: string
  tokenType: string
  expiresIn: number
  user: User
}
