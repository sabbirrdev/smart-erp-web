import { jwtAuthStore } from './jwtAuthStore'

const ROOT_API = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api'
const API_BASE = `${ROOT_API}/privet/master`

async function sendMasterRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options)
  const json = await res.json().catch(() => null)
  if (!res.ok || (json && json.status === false)) {
    throw new Error(json?.message || `Master API error (${res.status})`)
  }
  return (json?.data ?? json) as T
}

function authHeaders(withJson = false): HeadersInit {
  const token = jwtAuthStore.getToken()
  const headers: Record<string, string> = {}
  if (withJson) headers['Content-Type'] = 'application/json'
  if (token) headers['Authorization'] = `Bearer ${token}`
  return headers
}

// Central Relational Database Store backed by PostgreSQL APIs
// Prevents duplicate manual data entry across Marketing, Design, Development, Production, Logistics, and Finance.

export interface DepartmentEntity {
  id: number
  code: string
  name: string
}

export interface BuyerEntity {
  id: number
  code: string
  name: string
  country: string
  contactPerson: string
  email: string
  phone: string
  currency: 'USD' | 'EUR' | 'GBP'
  paymentTerms: string
}

export interface StyleEntity {
  id: number
  styleNo: string
  name: string
  buyerId: number
  departmentId: number
  season: string
  fabricSpec: string
  gsm: number
  targetFob: number
  currency: string
}

export interface FactoryEntity {
  id: number
  code: string
  name: string
  location: string
  totalLines: number
  availableLines: number
  monthlyCapacityPcs: number
  complianceRating: string
  efficiencyRate: number
  contactPerson: string
  phone: string
}

export interface SupplierEntity {
  id: number
  code: string
  name: string
  category: 'Fabric Mill' | 'Trims & Accessories' | 'Yarn Supplier' | 'Packaging' | 'CMT Factory'
  country: string
  contactPerson: string
  phone: string
  defaultLeadDays: number
}

export interface PortEntity {
  id: number
  code: string
  name: string
  country: string
  type: 'Sea Port' | 'Air Port'
}

export interface ShippingLineEntity {
  id: number
  code: string
  name: string
  type: 'Ocean Carrier' | 'Air Carrier' | 'Freight Forwarder'
  contactPerson: string
  phone: string
}

export interface MasterOptionEntity {
  id: number
  optionType: string
  code: string
  name: string
  description?: string
  sortOrder?: number
}

export type Department = DepartmentEntity
export type Buyer = BuyerEntity
export type Style = StyleEntity
export type Factory = FactoryEntity
export type Supplier = SupplierEntity
export type Port = PortEntity
export type ShippingLine = ShippingLineEntity
export type MasterOption = MasterOptionEntity

const initialDepartments: DepartmentEntity[] = []

const initialBuyers: BuyerEntity[] = []
const initialStyles: StyleEntity[] = []
const initialFactories: FactoryEntity[] = []
const initialSuppliers: SupplierEntity[] = []
const initialPorts: PortEntity[] = []
const initialShippingLines: ShippingLineEntity[] = []

export interface RelationalDbState {
  departments: DepartmentEntity[]
  buyers: BuyerEntity[]
  styles: StyleEntity[]
  factories: FactoryEntity[]
  suppliers: SupplierEntity[]
  ports: PortEntity[]
  shippingLines: ShippingLineEntity[]
  masterOptions: MasterOptionEntity[]
}

const STORAGE_KEY = 'msr-smart-erp.relational-db.v2'

function loadRelationalState(): RelationalDbState {
  return {
    departments: initialDepartments,
    buyers: initialBuyers,
    styles: initialStyles,
    factories: initialFactories,
    suppliers: initialSuppliers,
    ports: initialPorts,
    shippingLines: initialShippingLines,
    masterOptions: []
  }
}

let dbState: RelationalDbState = loadRelationalState()
const listeners = new Set<() => void>()

function notifyDb() {
  listeners.forEach(fn => fn())
}

export const relationalStore = {
  getState: () => dbState,
  subscribe: (fn: () => void) => {
    listeners.add(fn)
    return () => {
      listeners.delete(fn)
    }
  },

  syncFromApi: async () => {
    if (!jwtAuthStore.getToken()) return
    try {
      const res = await fetch(`${API_BASE}/all`, { headers: authHeaders() })
      if (res.ok) {
        const json = await res.json()
        if (json.data) {
          dbState = {
            departments: Array.isArray(json.data.departments) ? json.data.departments : [],
            buyers: Array.isArray(json.data.buyers) ? json.data.buyers : [],
            styles: Array.isArray(json.data.styles) ? json.data.styles : [],
            factories: Array.isArray(json.data.factories) ? json.data.factories : [],
            suppliers: Array.isArray(json.data.suppliers) ? json.data.suppliers : [],
            ports: Array.isArray(json.data.ports) ? json.data.ports : [],
            shippingLines: Array.isArray(json.data.shippingLines) ? json.data.shippingLines : [],
            masterOptions: Array.isArray(json.data.masterOptions) ? json.data.masterOptions : []
          }
          notifyDb()
        }
      }
    } catch {
      // ignore network errors
    }
  },

  // Buyers
  addBuyer: async (buyer: Omit<BuyerEntity, 'id'>) => {
    const saved = await sendMasterRequest<BuyerEntity>(`${API_BASE}/buyers`, {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify(buyer),
    })
    await relationalStore.syncFromApi()
    return saved
  },
  getBuyer: (id: number) => dbState.buyers.find(b => b.id === id),

  // Styles
  addStyle: async (style: Omit<StyleEntity, 'id'>) => {
    const saved = await sendMasterRequest<StyleEntity>(`${API_BASE}/styles`, {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify(style),
    })
    await relationalStore.syncFromApi()
    return saved
  },
  getStyle: (id: number) => dbState.styles.find(s => s.id === id),
  getStylesByBuyer: (buyerId: number) => dbState.styles.filter(s => s.buyerId === buyerId),

  // Factories
  addFactory: async (factory: Omit<FactoryEntity, 'id'>) => {
    const saved = await sendMasterRequest<FactoryEntity>(`${API_BASE}/factories`, {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify(factory),
    })
    await relationalStore.syncFromApi()
    return saved
  },
  getFactory: (id: number) => dbState.factories.find(f => f.id === id),

  // Suppliers
  addSupplier: async (supplier: Omit<SupplierEntity, 'id'>) => {
    const saved = await sendMasterRequest<SupplierEntity>(`${API_BASE}/suppliers`, {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify(supplier),
    })
    await relationalStore.syncFromApi()
    return saved
  },
  getSupplier: (id: number) => dbState.suppliers.find(s => s.id === id),

  // Ports
  addPort: async (port: Omit<PortEntity, 'id'>) => {
    const saved = await sendMasterRequest<PortEntity>(`${API_BASE}/ports`, {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify(port),
    })
    await relationalStore.syncFromApi()
    return saved
  },
  getPort: (id: number) => dbState.ports.find(p => p.id === id),

  // Shipping Lines
  addShippingLine: async (line: Omit<ShippingLineEntity, 'id'>) => {
    const saved = await sendMasterRequest<ShippingLineEntity>(`${API_BASE}/shipping-lines`, {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify(line),
    })
    await relationalStore.syncFromApi()
    return saved
  },
  getShippingLine: (id: number) => dbState.shippingLines.find(s => s.id === id),

  // Department
  addDepartment: async (dept: Omit<DepartmentEntity, 'id'>) => {
    const saved = await sendMasterRequest<DepartmentEntity>(`${API_BASE}/departments`, {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify(dept),
    })
    await relationalStore.syncFromApi()
    return saved
  },
  getDepartment: (id: number) => dbState.departments.find(d => d.id === id),

  // Update Operations (CRUD)
  updateBuyer: async (id: number, buyer: Partial<BuyerEntity>) => {
    await sendMasterRequest(`${API_BASE}/buyers/${id}`, {
      method: 'PUT',
      headers: authHeaders(true),
      body: JSON.stringify(buyer),
    })
    await relationalStore.syncFromApi()
  },
  updateStyle: async (id: number, style: Partial<StyleEntity>) => {
    await sendMasterRequest(`${API_BASE}/styles/${id}`, {
      method: 'PUT',
      headers: authHeaders(true),
      body: JSON.stringify(style),
    })
    await relationalStore.syncFromApi()
  },
  updateFactory: async (id: number, factory: Partial<FactoryEntity>) => {
    await sendMasterRequest(`${API_BASE}/factories/${id}`, {
      method: 'PUT',
      headers: authHeaders(true),
      body: JSON.stringify(factory),
    })
    await relationalStore.syncFromApi()
  },
  updateSupplier: async (id: number, supplier: Partial<SupplierEntity>) => {
    await sendMasterRequest(`${API_BASE}/suppliers/${id}`, {
      method: 'PUT',
      headers: authHeaders(true),
      body: JSON.stringify(supplier),
    })
    await relationalStore.syncFromApi()
  },
  updateDepartment: async (id: number, dept: Partial<DepartmentEntity>) => {
    await sendMasterRequest(`${API_BASE}/departments/${id}`, {
      method: 'PUT',
      headers: authHeaders(true),
      body: JSON.stringify(dept),
    })
    await relationalStore.syncFromApi()
  },
  updatePort: async (id: number, port: Partial<PortEntity>) => {
    await sendMasterRequest(`${API_BASE}/ports/${id}`, {
      method: 'PUT',
      headers: authHeaders(true),
      body: JSON.stringify(port),
    })
    await relationalStore.syncFromApi()
  },
  updateShippingLine: async (id: number, line: Partial<ShippingLineEntity>) => {
    await sendMasterRequest(`${API_BASE}/shipping-lines/${id}`, {
      method: 'PUT',
      headers: authHeaders(true),
      body: JSON.stringify(line),
    })
    await relationalStore.syncFromApi()
  },

  // Delete Operations (CRUD)
  deleteBuyer: async (id: number) => {
    await sendMasterRequest(`${API_BASE}/buyers/${id}`, { method: 'DELETE', headers: authHeaders() })
    await relationalStore.syncFromApi()
  },
  deleteStyle: async (id: number) => {
    await sendMasterRequest(`${API_BASE}/styles/${id}`, { method: 'DELETE', headers: authHeaders() })
    await relationalStore.syncFromApi()
  },
  deleteFactory: async (id: number) => {
    await sendMasterRequest(`${API_BASE}/factories/${id}`, { method: 'DELETE', headers: authHeaders() })
    await relationalStore.syncFromApi()
  },
  deleteSupplier: async (id: number) => {
    await sendMasterRequest(`${API_BASE}/suppliers/${id}`, { method: 'DELETE', headers: authHeaders() })
    await relationalStore.syncFromApi()
  },
  deleteDepartment: async (id: number) => {
    await sendMasterRequest(`${API_BASE}/departments/${id}`, { method: 'DELETE', headers: authHeaders() })
    await relationalStore.syncFromApi()
  },
  deletePort: async (id: number) => {
    await sendMasterRequest(`${API_BASE}/ports/${id}`, { method: 'DELETE', headers: authHeaders() })
    await relationalStore.syncFromApi()
  },
  deleteShippingLine: async (id: number) => {
    await sendMasterRequest(`${API_BASE}/shipping-lines/${id}`, { method: 'DELETE', headers: authHeaders() })
    await relationalStore.syncFromApi()
  },

  // Dynamic Master Options (Product Categories, Product Units, Dropdown Values)
  getOptionsByType: (optionType: string) =>
    dbState.masterOptions.filter(o => o.optionType === optionType),

  saveMasterOption: async (option: Partial<MasterOptionEntity>) => {
    const res = await fetch(`${API_BASE}/options`, {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify(option)
    })
    if (!res.ok) throw new Error('Failed to save master option')
    await relationalStore.syncFromApi()
  },

  deleteMasterOption: async (id: number) => {
    dbState = { ...dbState, masterOptions: dbState.masterOptions.filter(o => o.id !== id) }
    notifyDb()
    const res = await fetch(`${API_BASE}/options/${id}`, {
      method: 'DELETE',
      headers: authHeaders()
    })
    if (!res.ok) {
      await relationalStore.syncFromApi()
      throw new Error('Failed to delete master option')
    }
  }
}

// Auto-sync master data from PostgreSQL backend on load and login
relationalStore.syncFromApi()
jwtAuthStore.subscribe(() => {
  if (jwtAuthStore.getToken()) relationalStore.syncFromApi()
})
