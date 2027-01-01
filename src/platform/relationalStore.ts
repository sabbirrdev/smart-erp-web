import { jwtAuthStore } from './jwtAuthStore'

const API_BASE = 'http://localhost:8080/api/privet/master'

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
  addBuyer: (buyer: Omit<BuyerEntity, 'id'>) => {
    const nextId = dbState.buyers.reduce((m, b) => Math.max(m, b.id), 0) + 1
    const newBuyer: BuyerEntity = { id: nextId, ...buyer }
    dbState = { ...dbState, buyers: [...dbState.buyers, newBuyer] }
    notifyDb()
    fetch(`${API_BASE}/buyers`, {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify(buyer)
    }).then(() => relationalStore.syncFromApi()).catch(() => {})
    return newBuyer
  },
  getBuyer: (id: number) => dbState.buyers.find(b => b.id === id),

  // Styles
  addStyle: (style: Omit<StyleEntity, 'id'>) => {
    const nextId = dbState.styles.reduce((m, s) => Math.max(m, s.id), 0) + 1
    const newStyle: StyleEntity = { id: nextId, ...style }
    dbState = { ...dbState, styles: [...dbState.styles, newStyle] }
    notifyDb()
    fetch(`${API_BASE}/styles`, {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify(style)
    }).then(() => relationalStore.syncFromApi()).catch(() => {})
    return newStyle
  },
  getStyle: (id: number) => dbState.styles.find(s => s.id === id),
  getStylesByBuyer: (buyerId: number) => dbState.styles.filter(s => s.buyerId === buyerId),

  // Factories
  addFactory: (factory: Omit<FactoryEntity, 'id'>) => {
    const nextId = dbState.factories.reduce((m, f) => Math.max(m, f.id), 0) + 1
    const newFactory: FactoryEntity = { id: nextId, ...factory }
    dbState = { ...dbState, factories: [...dbState.factories, newFactory] }
    notifyDb()
    fetch(`${API_BASE}/factories`, {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify(factory)
    }).then(() => relationalStore.syncFromApi()).catch(() => {})
    return newFactory
  },
  getFactory: (id: number) => dbState.factories.find(f => f.id === id),

  // Suppliers
  addSupplier: (supplier: Omit<SupplierEntity, 'id'>) => {
    const nextId = dbState.suppliers.reduce((m, s) => Math.max(m, s.id), 0) + 1
    const newSupplier: SupplierEntity = { id: nextId, ...supplier }
    dbState = { ...dbState, suppliers: [...dbState.suppliers, newSupplier] }
    notifyDb()
    fetch(`${API_BASE}/suppliers`, {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify(supplier)
    }).then(() => relationalStore.syncFromApi()).catch(() => {})
    return newSupplier
  },
  getSupplier: (id: number) => dbState.suppliers.find(s => s.id === id),

  // Ports
  addPort: (port: Omit<PortEntity, 'id'>) => {
    const nextId = dbState.ports.reduce((m, p) => Math.max(m, p.id), 0) + 1
    const newPort: PortEntity = { id: nextId, ...port }
    dbState = { ...dbState, ports: [...dbState.ports, newPort] }
    notifyDb()
    fetch(`${API_BASE}/ports`, {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify(port)
    }).then(() => relationalStore.syncFromApi()).catch(() => {})
    return newPort
  },
  getPort: (id: number) => dbState.ports.find(p => p.id === id),

  // Shipping Lines
  addShippingLine: (line: Omit<ShippingLineEntity, 'id'>) => {
    const nextId = dbState.shippingLines.reduce((m, l) => Math.max(m, l.id), 0) + 1
    const newLine: ShippingLineEntity = { id: nextId, ...line }
    dbState = { ...dbState, shippingLines: [...dbState.shippingLines, newLine] }
    notifyDb()
    fetch(`${API_BASE}/shipping-lines`, {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify(line)
    }).then(() => relationalStore.syncFromApi()).catch(() => {})
    return newLine
  },
  getShippingLine: (id: number) => dbState.shippingLines.find(s => s.id === id),

  // Department
  addDepartment: (dept: Omit<DepartmentEntity, 'id'>) => {
    const nextId = dbState.departments.reduce((m, d) => Math.max(m, d.id), 0) + 1
    const newDept: DepartmentEntity = { id: nextId, ...dept }
    dbState = { ...dbState, departments: [...dbState.departments, newDept] }
    notifyDb()
    fetch(`${API_BASE}/departments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(dept),
    })
      .then(() => relationalStore.syncFromApi())
      .catch(() => {})
    return newDept
  },
  getDepartment: (id: number) => dbState.departments.find(d => d.id === id),

  // Update Operations (CRUD)
  updateBuyer: (id: number, buyer: Partial<BuyerEntity>) => {
    dbState = { ...dbState, buyers: dbState.buyers.map(b => (b.id === id ? { ...b, ...buyer } : b)) }
    notifyDb()
    fetch(`${API_BASE}/buyers/${id}`, {
      method: 'PUT',
      headers: authHeaders(true),
      body: JSON.stringify(buyer)
    }).then(() => relationalStore.syncFromApi()).catch(() => {})
  },
  updateStyle: (id: number, style: Partial<StyleEntity>) => {
    dbState = { ...dbState, styles: dbState.styles.map(s => (s.id === id ? { ...s, ...style } : s)) }
    notifyDb()
    fetch(`${API_BASE}/styles/${id}`, {
      method: 'PUT',
      headers: authHeaders(true),
      body: JSON.stringify(style)
    }).then(() => relationalStore.syncFromApi()).catch(() => {})
  },
  updateFactory: (id: number, factory: Partial<FactoryEntity>) => {
    dbState = { ...dbState, factories: dbState.factories.map(f => (f.id === id ? { ...f, ...factory } : f)) }
    notifyDb()
    fetch(`${API_BASE}/factories/${id}`, {
      method: 'PUT',
      headers: authHeaders(true),
      body: JSON.stringify(factory)
    }).then(() => relationalStore.syncFromApi()).catch(() => {})
  },
  updateSupplier: (id: number, supplier: Partial<SupplierEntity>) => {
    dbState = { ...dbState, suppliers: dbState.suppliers.map(s => (s.id === id ? { ...s, ...supplier } : s)) }
    notifyDb()
    fetch(`${API_BASE}/suppliers/${id}`, {
      method: 'PUT',
      headers: authHeaders(true),
      body: JSON.stringify(supplier)
    }).then(() => relationalStore.syncFromApi()).catch(() => {})
  },
  updateDepartment: (id: number, dept: Partial<DepartmentEntity>) => {
    dbState = { ...dbState, departments: dbState.departments.map(d => (d.id === id ? { ...d, ...dept } : d)) }
    notifyDb()
    fetch(`${API_BASE}/departments/${id}`, {
      method: 'PUT',
      headers: authHeaders(true),
      body: JSON.stringify(dept)
    }).then(() => relationalStore.syncFromApi()).catch(() => {})
  },
  updatePort: (id: number, port: Partial<PortEntity>) => {
    dbState = { ...dbState, ports: dbState.ports.map(p => (p.id === id ? { ...p, ...port } : p)) }
    notifyDb()
    fetch(`${API_BASE}/ports/${id}`, {
      method: 'PUT',
      headers: authHeaders(true),
      body: JSON.stringify(port)
    }).then(() => relationalStore.syncFromApi()).catch(() => {})
  },
  updateShippingLine: (id: number, line: Partial<ShippingLineEntity>) => {
    dbState = { ...dbState, shippingLines: dbState.shippingLines.map(l => (l.id === id ? { ...l, ...line } : l)) }
    notifyDb()
    fetch(`${API_BASE}/shipping-lines/${id}`, {
      method: 'PUT',
      headers: authHeaders(true),
      body: JSON.stringify(line)
    }).then(() => relationalStore.syncFromApi()).catch(() => {})
  },

  // Delete Operations (CRUD)
  deleteBuyer: (id: number) => {
    dbState = { ...dbState, buyers: dbState.buyers.filter(b => b.id !== id) }
    notifyDb()
    fetch(`${API_BASE}/buyers/${id}`, { method: 'DELETE', headers: authHeaders() }).catch(() => {})
  },
  deleteStyle: (id: number) => {
    dbState = { ...dbState, styles: dbState.styles.filter(s => s.id !== id) }
    notifyDb()
    fetch(`${API_BASE}/styles/${id}`, { method: 'DELETE', headers: authHeaders() }).catch(() => {})
  },
  deleteFactory: (id: number) => {
    dbState = { ...dbState, factories: dbState.factories.filter(f => f.id !== id) }
    notifyDb()
    fetch(`${API_BASE}/factories/${id}`, { method: 'DELETE', headers: authHeaders() }).catch(() => {})
  },
  deleteSupplier: (id: number) => {
    dbState = { ...dbState, suppliers: dbState.suppliers.filter(s => s.id !== id) }
    notifyDb()
    fetch(`${API_BASE}/suppliers/${id}`, { method: 'DELETE', headers: authHeaders() }).catch(() => {})
  },
  deleteDepartment: (id: number) => {
    dbState = { ...dbState, departments: dbState.departments.filter(d => d.id !== id) }
    notifyDb()
    fetch(`${API_BASE}/departments/${id}`, { method: 'DELETE', headers: authHeaders() }).catch(() => {})
  },
  deletePort: (id: number) => {
    dbState = { ...dbState, ports: dbState.ports.filter(p => p.id !== id) }
    notifyDb()
    fetch(`${API_BASE}/ports/${id}`, { method: 'DELETE', headers: authHeaders() }).catch(() => {})
  },
  deleteShippingLine: (id: number) => {
    dbState = { ...dbState, shippingLines: dbState.shippingLines.filter(l => l.id !== id) }
    notifyDb()
    fetch(`${API_BASE}/shipping-lines/${id}`, { method: 'DELETE', headers: authHeaders() }).catch(() => {})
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
