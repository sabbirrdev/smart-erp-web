import { AppUserDto, AuthResponseModel, UserRoleAssignModel, UserRoleModel, MenuItemDto } from '../types/auth'
import {
  DepartmentEntity, BuyerEntity, StyleEntity, FactoryEntity, SupplierEntity,
  PortEntity, ShippingLineEntity
} from '../platform/relationalStore'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api'
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '')

export function resolveBackendUrl(path?: string | null): string | null {
  if (!path) return null
  if (/^https?:\/\//i.test(path) || path.startsWith('data:')) return path
  return `${API_ORIGIN}${path.startsWith('/') ? path : '/' + path}`
}

export interface BaseApiResponse<T> {
  status: boolean
  statusCode: number
  message: string
  messageBn?: string
  data: T
}

export async function apiRequest<T>(endpoint: string, init: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('msr_auth_token')
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(init.headers as Record<string, string>)
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...init,
    headers
  })

  if (!response.ok) {
    let errorMsg = `API Error (${response.status})`
    try {
      const errJson = await response.json()
      if (errJson && errJson.message) {
        errorMsg = errJson.message
      }
    } catch {
      const text = await response.text().catch(() => '')
      if (text) errorMsg = text
    }
    throw new Error(errorMsg)
  }

  const result: BaseApiResponse<T> = await response.json()
  if (result && result.status === false) {
    throw new Error(result.message || 'Request failed')
  }
  return result.data
}

// ==============================================================================
// 1. MASTER DATA API (/api/privet/master/*)
// ==============================================================================
export interface MasterDataBundle {
  departments: DepartmentEntity[]
  buyers: BuyerEntity[]
  styles: StyleEntity[]
  factories: FactoryEntity[]
  suppliers: SupplierEntity[]
  ports: PortEntity[]
  shippingLines: ShippingLineEntity[]
}

export const masterDataApi = {
  getAll: async (): Promise<MasterDataBundle> => {
    return await apiRequest<MasterDataBundle>('/privet/master/all')
  },
  saveBuyer: async (buyer: Partial<BuyerEntity>): Promise<BuyerEntity> => {
    return await apiRequest<BuyerEntity>('/privet/master/buyers', {
      method: 'POST',
      body: JSON.stringify(buyer)
    })
  },
  saveStyle: async (style: Partial<StyleEntity>): Promise<StyleEntity> => {
    return await apiRequest<StyleEntity>('/privet/master/styles', {
      method: 'POST',
      body: JSON.stringify(style)
    })
  },
  saveFactory: async (factory: Partial<FactoryEntity>): Promise<FactoryEntity> => {
    return await apiRequest<FactoryEntity>('/privet/master/factories', {
      method: 'POST',
      body: JSON.stringify(factory)
    })
  },
  saveSupplier: async (supplier: Partial<SupplierEntity>): Promise<SupplierEntity> => {
    return await apiRequest<SupplierEntity>('/privet/master/suppliers', {
      method: 'POST',
      body: JSON.stringify(supplier)
    })
  },
  savePort: async (port: Partial<PortEntity>): Promise<PortEntity> => {
    return await apiRequest<PortEntity>('/privet/master/ports', {
      method: 'POST',
      body: JSON.stringify(port)
    })
  },
  saveShippingLine: async (line: Partial<ShippingLineEntity>): Promise<ShippingLineEntity> => {
    return await apiRequest<ShippingLineEntity>('/privet/master/shipping-lines', {
      method: 'POST',
      body: JSON.stringify(line)
    })
  },
  deleteBuyer: async (id: number): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/master/buyers/${id}`, { method: 'DELETE' })
  },
  deleteStyle: async (id: number): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/master/styles/${id}`, { method: 'DELETE' })
  },
  deleteFactory: async (id: number): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/master/factories/${id}`, { method: 'DELETE' })
  },
  deleteSupplier: async (id: number): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/master/suppliers/${id}`, { method: 'DELETE' })
  },
  deleteDepartment: async (id: number): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/master/departments/${id}`, { method: 'DELETE' })
  }
}

// ==============================================================================
// 2. MARKETING & CRM API (/api/privet/marketing/*)
// ==============================================================================
export interface BackendLead {
  id?: number
  buyerId?: number
  buyerName: string
  contactPerson: string
  email: string
  country: string
  source: string
  targetCategory: string
  estimatedQty: number
  estimatedValue: string
  stage: string
  assignedOwner: string
  nextFollowUp: string
  notes: string
}

export interface BackendCampaign {
  id?: number
  title: string
  channel: string
  targetAudience: string
  budget: string
  leadsGenerated: number
  status: string
  startDate: string
  endDate: string
}

export interface BackendInquiry {
  id?: number
  inquiryNo: string
  companyName: string
  contactPerson: string
  email: string
  country: string
  subject: string
  productInterest?: string
  message: string
  status: string
  receivedAt: string
}

export interface BackendMarketingProject {
  id?: number
  projectNo: string
  projectName: string
  buyerId?: number
  buyerName: string
  leadId?: number
  inquiryId?: number
  season: string
  targetCategory: string
  estimatedQty: number
  targetFob: string
  totalBudget: string
  startDate: string
  targetDeliveryDate: string
  status: string
  assignedDeptHead: string
  notes: string
}

export interface BackendCustomerCommunication {
  id?: number
  buyerId?: number
  buyerName: string
  leadId?: number
  communicationType: string
  subject: string
  details: string
  communicatedBy: string
  communicationDate: string
  followUpDate: string
}

export interface BackendCustomer {
  id?: number
  name: string
  customerCode?: string
  category?: string
  contactPerson?: string
  email?: string
  phone?: string
  country?: string
  address?: string
  website?: string
  currency?: string
  paymentTerms?: string
  creditLimit?: number
  status?: string
  notes?: string
  active?: boolean
}

export const customerApi = {
  getAll: async (): Promise<BackendCustomer[]> => {
    return await apiRequest<BackendCustomer[]>('/privet/marketing/customers')
  },
  getById: async (id: number): Promise<BackendCustomer> => {
    return await apiRequest<BackendCustomer>(`/privet/marketing/customers/${id}`)
  },
  save: async (customer: Partial<BackendCustomer>): Promise<BackendCustomer> => {
    return await apiRequest<BackendCustomer>('/privet/marketing/customers', {
      method: 'POST',
      body: JSON.stringify(customer)
    })
  },
  delete: async (id: number): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/marketing/customers/${id}`, {
      method: 'DELETE'
    })
  }
}

export const marketingApi = {
  getLeads: async (): Promise<BackendLead[]> => {
    return await apiRequest<BackendLead[]>('/privet/marketing/leads')
  },
  saveLead: async (lead: Partial<BackendLead>): Promise<BackendLead> => {
    return await apiRequest<BackendLead>('/privet/marketing/leads', {
      method: 'POST',
      body: JSON.stringify(lead)
    })
  },
  deleteLead: async (id: number): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/marketing/leads/${id}`, {
      method: 'DELETE'
    })
  },
  getCampaigns: async (): Promise<BackendCampaign[]> => {
    return await apiRequest<BackendCampaign[]>('/privet/marketing/campaigns')
  },
  saveCampaign: async (c: Partial<BackendCampaign>): Promise<BackendCampaign> => {
    return await apiRequest<BackendCampaign>('/privet/marketing/campaigns', {
      method: 'POST',
      body: JSON.stringify(c)
    })
  },
  getInquiries: async (): Promise<BackendInquiry[]> => {
    return await apiRequest<BackendInquiry[]>('/privet/marketing/inquiries')
  },
  saveInquiry: async (inq: Partial<BackendInquiry>): Promise<BackendInquiry> => {
    return await apiRequest<BackendInquiry>('/privet/marketing/inquiries', {
      method: 'POST',
      body: JSON.stringify(inq)
    })
  },
  getProjects: async (): Promise<BackendMarketingProject[]> => {
    return await apiRequest<BackendMarketingProject[]>('/privet/marketing/projects')
  },
  saveProject: async (p: Partial<BackendMarketingProject>): Promise<BackendMarketingProject> => {
    return await apiRequest<BackendMarketingProject>('/privet/marketing/projects', {
      method: 'POST',
      body: JSON.stringify(p)
    })
  },
  getCommunications: async (buyerId?: number, leadId?: number): Promise<BackendCustomerCommunication[]> => {
    const params = new URLSearchParams()
    if (buyerId) params.append('buyerId', String(buyerId))
    if (leadId) params.append('leadId', String(leadId))
    const q = params.toString() ? `?${params.toString()}` : ''
    return await apiRequest<BackendCustomerCommunication[]>(`/privet/marketing/communications${q}`)
  },
  saveCommunication: async (c: Partial<BackendCustomerCommunication>): Promise<BackendCustomerCommunication> => {
    return await apiRequest<BackendCustomerCommunication>('/privet/marketing/communications', {
      method: 'POST',
      body: JSON.stringify(c)
    })
  },
  convertInquiryToLead: async (inquiryId: number): Promise<BackendLead> => {
    return await apiRequest<BackendLead>(`/privet/marketing/inquiries/${inquiryId}/convert-to-lead`, {
      method: 'POST'
    })
  },
  convertLeadToProject: async (leadId: number, projectName?: string, season?: string): Promise<BackendMarketingProject> => {
    return await apiRequest<BackendMarketingProject>(`/privet/marketing/leads/${leadId}/convert-to-project`, {
      method: 'POST',
      body: JSON.stringify({ projectName, season })
    })
  }
}

// ==============================================================================
// 3. DESIGN STUDIO API (/api/privet/design/*)
// ==============================================================================
export interface BackendDesignMockup {
  id?: number
  mockupNo: string
  title: string
  buyerId?: number
  buyerName: string
  styleId?: number
  styleRef: string
  designerName: string
  season: string
  cadUrl: string
  approvalStatus: string
  version: string
  submittedDate: string
}

export interface BackendTechPack {
  id?: number
  techPackNo: string
  styleId?: number
  styleNo: string
  styleName: string
  buyerId?: number
  buyerName: string
  designerName: string
  season: string
  version: string
  fabricDetails: string
  measurementsSummary: string
  status: string
  approvalNotes: string
  specFileUrl: string
  updatedAt?: string
}

export interface BackendArtwork {
  id?: number
  artworkCode: string
  title: string
  styleNo: string
  styleName: string
  buyerName: string
  technique: string
  placement: string
  designerName: string
  version: string
  colorsCount: number
  status: string
  fileUrl: string
}

export const designApi = {
  getMockups: async (): Promise<BackendDesignMockup[]> => {
    return await apiRequest<BackendDesignMockup[]>('/privet/design/mockups')
  },
  saveMockup: async (mockup: Partial<BackendDesignMockup>): Promise<BackendDesignMockup> => {
    return await apiRequest<BackendDesignMockup>('/privet/design/mockups', {
      method: 'POST',
      body: JSON.stringify(mockup)
    })
  },
  updateApproval: async (id: number, status: string): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/design/mockups/${id}/approval?status=${encodeURIComponent(status)}`, {
      method: 'PATCH'
    })
  },
  getTechPacks: async (): Promise<BackendTechPack[]> => {
    return await apiRequest<BackendTechPack[]>('/privet/design/tech-packs')
  },
  saveTechPack: async (tp: Partial<BackendTechPack>): Promise<BackendTechPack> => {
    return await apiRequest<BackendTechPack>('/privet/design/tech-packs', {
      method: 'POST',
      body: JSON.stringify(tp)
    })
  },
  updateTechPackApproval: async (id: number, status: string, notes?: string): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/design/tech-packs/${id}/approval`, {
      method: 'PATCH',
      body: JSON.stringify({ status, notes })
    })
  },
  getArtworks: async (): Promise<BackendArtwork[]> => {
    return await apiRequest<BackendArtwork[]>('/privet/design/artworks')
  },
  saveArtwork: async (art: Partial<BackendArtwork>): Promise<BackendArtwork> => {
    return await apiRequest<BackendArtwork>('/privet/design/artworks', {
      method: 'POST',
      body: JSON.stringify(art)
    })
  },
  updateArtworkStatus: async (id: number, status: string): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/design/artworks/${id}/status?status=${encodeURIComponent(status)}`, {
      method: 'PATCH'
    })
  }
}

// ==============================================================================
// 4. PRODUCT DEVELOPMENT API (/api/privet/development/*)
// ==============================================================================
export interface BackendDevSample {
  id?: number
  sampleNo: string
  styleId?: number
  styleNo: string
  styleName: string
  buyerId?: number
  buyerName: string
  roundType: string
  status: string
  merchandiser: string
  submissionDate: string
  buyerComments: string
  targetFob?: string
  costingSummary?: string
  handoverToProduction: boolean
}

export const developmentApi = {
  getSamples: async (): Promise<BackendDevSample[]> => {
    return await apiRequest<BackendDevSample[]>('/privet/development/samples')
  },
  saveSample: async (sample: Partial<BackendDevSample>): Promise<BackendDevSample> => {
    return await apiRequest<BackendDevSample>('/privet/development/samples', {
      method: 'POST',
      body: JSON.stringify(sample)
    })
  },
  handoverToProduction: async (id: number): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/development/samples/${id}/handover`, {
      method: 'POST'
    })
  }
}

// ==============================================================================
// 5. PRODUCTION MANAGEMENT API (/api/privet/production/*)
// ==============================================================================
export interface BackendProductionOrder {
  id?: number
  poNumber: string
  styleId?: number
  styleNo: string
  itemName: string
  buyerId?: number
  buyerName: string
  factoryId?: number
  factoryName: string
  orderQty: number
  cuttingQty: number
  sewingQty: number
  finishingQty: number
  packedQty: number
  targetShipDate: string
  status: string
  aqlStatus: string
  notes: string
  producedQty?: number
  qcPendingQty?: number
  readyForPackingQty?: number
  reworkQty?: number
  scrapQty?: number
  destinationCountry?: string
  deliveryPriority?: string
  unitWeightKg?: number
  isFragile?: boolean
  unitPrice?: number
}

export interface BackendBomItem {
  id?: number
  styleId?: number
  poId?: number
  rawMaterialProductId?: number
  rawMaterialName: string
  qtyPerUnit: number
  wastagePct?: number
  unit: string
}

export interface BackendPipelineEventLog {
  id?: number
  poId: number
  poNumber: string
  stage: string
  eventType: string
  summary: string
  triggeredBy?: string
  entryDate?: string
}

export interface BackendQcReport {
  id?: number
  reportNo: string
  poId?: number
  poNumber: string
  buyerName: string
  factoryName: string
  inspectionType: string
  inspectorName: string
  inspectionDate: string
  inspectedQty: number
  sampleSize: number
  criticalDefects: number
  majorDefects: number
  minorDefects: number
  aqlStandard: string
  result: string
  remarks: string
  passedQty?: number
  reworkQty?: number
  rejectedQty?: number
  status?: string
}

export interface BackendPackingList {
  id?: number
  packingListNo: string
  poId?: number
  poNumber: string
  buyerName: string
  factoryName: string
  totalCartons: number
  totalUnits: number
  grossWeightKg: number
  netWeightKg: number
  cbm: number
  dispatchDate: string
  status: string
  notes: string
  batchNumber?: string
  barcodeValue?: string
  recommendedMaterialCode?: string
  recommendedMaterialName?: string
  materialQtyUsed?: number
  inventoryStatus?: string
}

export const productionApi = {
  getOrders: async (): Promise<BackendProductionOrder[]> => {
    return await apiRequest<BackendProductionOrder[]>('/privet/production/orders')
  },
  saveOrder: async (po: Partial<BackendProductionOrder>): Promise<BackendProductionOrder> => {
    return await apiRequest<BackendProductionOrder>('/privet/production/orders', {
      method: 'POST',
      body: JSON.stringify(po)
    })
  },
  updateProgress: async (id: number, data: { cutting?: number; sewing?: number; finishing?: number; packed?: number; status?: string }): Promise<boolean> => {
    const params = new URLSearchParams()
    if (data.cutting !== undefined) params.append('cutting', String(data.cutting))
    if (data.sewing !== undefined) params.append('sewing', String(data.sewing))
    if (data.finishing !== undefined) params.append('finishing', String(data.finishing))
    if (data.packed !== undefined) params.append('packed', String(data.packed))
    if (data.status) params.append('status', data.status)
    return await apiRequest<boolean>(`/privet/production/orders/${id}/progress?${params.toString()}`, {
      method: 'PUT'
    })
  },
  getQcReports: async (): Promise<BackendQcReport[]> => {
    return await apiRequest<BackendQcReport[]>('/privet/production/qc-reports')
  },
  saveQcReport: async (report: Partial<BackendQcReport>): Promise<BackendQcReport> => {
    return await apiRequest<BackendQcReport>('/privet/production/qc-reports', {
      method: 'POST',
      body: JSON.stringify(report)
    })
  },
  getPackingLists: async (): Promise<BackendPackingList[]> => {
    return await apiRequest<BackendPackingList[]>('/privet/production/packing-lists')
  },
  savePackingList: async (pl: Partial<BackendPackingList>): Promise<BackendPackingList> => {
    return await apiRequest<BackendPackingList>('/privet/production/packing-lists', {
      method: 'POST',
      body: JSON.stringify(pl)
    })
  }
}

export const pipelineApi = {
  getBomItems: async (styleId?: number, poId?: number): Promise<BackendBomItem[]> => {
    const params = new URLSearchParams()
    if (styleId) params.append('styleId', String(styleId))
    if (poId) params.append('poId', String(poId))
    const q = params.toString() ? `?${params.toString()}` : ''
    return await apiRequest<BackendBomItem[]>(`/privet/pipeline/bom${q}`)
  },
  saveBomItem: async (item: Partial<BackendBomItem>): Promise<BackendBomItem> => {
    return await apiRequest<BackendBomItem>('/privet/pipeline/bom', {
      method: 'POST',
      body: JSON.stringify(item)
    })
  },
  getOrderEvents: async (poId: number): Promise<BackendPipelineEventLog[]> => {
    return await apiRequest<BackendPipelineEventLog[]>(`/privet/pipeline/orders/${poId}/events`)
  },
  completeProduction: async (poId: number, body?: { producedQty?: number; warehouseId?: number }): Promise<Record<string, unknown>> => {
    return await apiRequest<Record<string, unknown>>(`/privet/pipeline/orders/${poId}/complete`, {
      method: 'POST',
      body: JSON.stringify(body || {})
    })
  },
  recordQcInspection: async (
    poId: number,
    body: {
      passedQty: number
      reworkQty: number
      rejectedQty: number
      inspectorName: string
      inspectionType: string
      aqlStandard: string
      remarks?: string
    }
  ): Promise<Record<string, unknown>> => {
    return await apiRequest<Record<string, unknown>>(`/privet/pipeline/orders/${poId}/qc`, {
      method: 'POST',
      body: JSON.stringify(body)
    })
  },
  executeSmartPackaging: async (
    poId: number,
    body?: { unitsPerCarton?: number; warehouseId?: number; notes?: string }
  ): Promise<Record<string, unknown>> => {
    return await apiRequest<Record<string, unknown>>(`/privet/pipeline/orders/${poId}/pack`, {
      method: 'POST',
      body: JSON.stringify(body || {})
    })
  },
  automateShipmentAndInvoice: async (
    poId: number,
    body?: {
      destinationCountry?: string
      deliveryPriority?: string
      polPortName?: string
      podPortName?: string
      currency?: string
    }
  ): Promise<Record<string, unknown>> => {
    return await apiRequest<Record<string, unknown>>(`/privet/pipeline/orders/${poId}/ship-and-invoice`, {
      method: 'POST',
      body: JSON.stringify(body || {})
    })
  },
  scanCodeLookup: async (code: string): Promise<Record<string, unknown>> => {
    return await apiRequest<Record<string, unknown>>(`/privet/pipeline/scan?code=${encodeURIComponent(code)}`)
  }
}

export interface BackendFileAsset {
  id: number
  entityType: string
  entityId: string
  originalFileName: string
  storedFileName: string
  contentType: string
  fileSize: number
  uploadedBy?: string
  notes?: string
  entryDate?: string
}

export const fileAssetApi = {
  listFiles: async (entityType: string, entityId: string): Promise<BackendFileAsset[]> => {
    return await apiRequest<BackendFileAsset[]>(
      `/privet/files?entityType=${encodeURIComponent(entityType)}&entityId=${encodeURIComponent(entityId)}`
    )
  },
  uploadFile: async (
    file: File,
    entityType: string,
    entityId: string,
    notes?: string
  ): Promise<BackendFileAsset> => {
    const token = localStorage.getItem('msr_auth_token')
    const formData = new FormData()
    formData.append('file', file)
    formData.append('entityType', entityType)
    formData.append('entityId', entityId)
    if (notes) formData.append('notes', notes)

    const res = await fetch(`${API_BASE_URL}/privet/files/upload`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    })
    const json = await res.json()
    if (!res.ok || json.status === false) {
      throw new Error(json.message || 'File upload failed')
    }
    return json.data as BackendFileAsset
  },
  fetchBlobUrl: async (fileId: number, inline = false): Promise<string> => {
    const token = localStorage.getItem('msr_auth_token')
    const res = await fetch(`${API_BASE_URL}/privet/files/${fileId}/download?inline=${inline}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    if (!res.ok) throw new Error('Failed to load file')
    const blob = await res.blob()
    return URL.createObjectURL(blob)
  },
  deleteFile: async (fileId: number): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/files/${fileId}`, { method: 'DELETE' })
  },
}

// ==============================================================================
// 6. LOGISTICS & SHIPMENT API (/api/privet/logistics/*)
// ==============================================================================
export interface BackendShipment {
  id?: number
  shipmentRef: string
  poId?: number
  poNumber: string
  packingListId?: number
  packingListNo?: string
  buyerId?: number
  buyerName: string
  containerNo: string
  carrierId?: number
  carrierName: string
  polPortId?: number
  polPortName: string
  podPortId?: number
  podPortName: string
  etd: string
  eta: string
  customsStatus: string
  status: string
  blNumber?: string
  commercialInvoiceNo?: string
}

export interface BackendShippingDocument {
  id?: number
  docNumber: string
  docType: string
  shipmentId?: number
  shipmentRef: string
  buyerName: string
  issueDate: string
  status: string
  fileUrl?: string
}

export const logisticsApi = {
  getShipments: async (): Promise<BackendShipment[]> => {
    return await apiRequest<BackendShipment[]>('/privet/logistics/shipments')
  },
  saveShipment: async (s: Partial<BackendShipment>): Promise<BackendShipment> => {
    return await apiRequest<BackendShipment>('/privet/logistics/shipments', {
      method: 'POST',
      body: JSON.stringify(s)
    })
  },
  updateShipmentStatus: async (id: number, status: string, customsStatus?: string): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/logistics/shipments/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, customsStatus })
    })
  },
  getDocuments: async (shipmentId?: number, shipmentRef?: string): Promise<BackendShippingDocument[]> => {
    const params = new URLSearchParams()
    if (shipmentId) params.append('shipmentId', String(shipmentId))
    if (shipmentRef) params.append('shipmentRef', shipmentRef)
    const q = params.toString() ? `?${params.toString()}` : ''
    return await apiRequest<BackendShippingDocument[]>(`/privet/logistics/documents${q}`)
  },
  saveDocument: async (doc: Partial<BackendShippingDocument>): Promise<BackendShippingDocument> => {
    return await apiRequest<BackendShippingDocument>('/privet/logistics/documents', {
      method: 'POST',
      body: JSON.stringify(doc)
    })
  },
  updateDocumentStatus: async (id: number, status: string): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/logistics/documents/${id}/status?status=${encodeURIComponent(status)}`, {
      method: 'PATCH'
    })
  }
}

// ==============================================================================
// 7. FINANCE & ACCOUNTS API (/api/privet/finance/*)
// ==============================================================================
export interface BackendFinancialVoucher {
  id?: number
  voucherNo: string
  type: string
  subCategory: string
  partyName: string
  referenceNo: string
  invoiceId?: number
  invoiceNo?: string
  supplierId?: number
  supplierName?: string
  departmentId?: number
  departmentName?: string
  payrollId?: number
  payrollPeriod?: string
  amount: number
  currency: string
  flowDirection?: string
  expenseCategory?: string
  stage?: string
  projectId?: number
  projectNo?: string
  projectName?: string
  productionOrderId?: number
  poNumber?: string
  subtotalAmount?: number
  vatPercent?: number
  vatAmount?: number
  exchangeRate?: number
  baseCurrencyAmount?: number
  paymentMethod: string
  paymentDate: string
  status: string
  approvedByName?: string
  notes: string
}

export interface BackendBuyerInvoiceItem {
  id?: number
  invoiceId?: number
  description: string
  quantity: number
  unitPrice: number
  totalAmount: number
}

export interface BackendBuyerInvoice {
  id?: number
  invoiceNo: string
  buyerId?: number
  buyerName: string
  poId?: number
  poNumber: string
  invoiceDate: string
  dueDate: string
  paymentTerms: string
  currency: string
  totalAmount: number
  paidAmount: number
  balanceDue: number
  status: string
  notes: string
}

export interface BackendFinancialSummary {
  totalInvoiced: number
  totalCollected: number
  totalReceivable: number
  totalExpenses: number
  buyerPaymentsRealized: number
  netProfit: number
  profitMargin: string
  invoicesCount: number
  vouchersCount: number
}

export interface FinanceLedgerCategoryRow {
  category: string
  count: number
  amount: number
  vatAmount: number
  percentage?: number
}

export interface FinanceLedgerProjectRow {
  key: string
  projectId?: number
  projectNo: string
  projectName: string
  productionOrderId?: number
  poNumber: string
  income: number
  sampleCost: number
  materialCost: number
  logisticsCost: number
  vatTaxCost: number
  otherCost: number
  totalExpense: number
  netProfit: number
}

export interface FinanceLedgerMonthlyPoint {
  month: string
  monthNumber: number
  income: number
  expense: number
  vatTax: number
  netProfit: number
}

export interface FinanceLedgerTransactionRow {
  id: number
  voucherNo: string
  flowDirection: 'IN' | 'OUT'
  type: string
  expenseCategory: string
  subCategory?: string
  stage: string
  partyName: string
  projectId?: number
  projectNo?: string
  projectName?: string
  productionOrderId?: number
  poNumber?: string
  invoiceNo?: string
  currency: string
  subtotalAmount: number
  vatPercent: number
  vatAmount: number
  amount: number
  convertedSubtotal: number
  convertedVat: number
  convertedAmount: number
  targetCurrency: string
  paymentMethod: string
  paymentDate: string
  referenceNo?: string
  status: string
  approvedByName?: string
  notes?: string
}

export interface BackendFinanceLedgerReport {
  baseCurrency: string
  targetCurrency: string
  targetSymbol: string
  exchangeRate: number
  totalIncome: number
  totalExpense: number
  totalVatTax: number
  netProfit: number
  profitMargin: string
  pendingIncome: number
  pendingExpense: number
  expenseByCategory: FinanceLedgerCategoryRow[]
  incomeByCategory: FinanceLedgerCategoryRow[]
  projectBreakdown: FinanceLedgerProjectRow[]
  monthlyTrend: FinanceLedgerMonthlyPoint[]
  transactions: FinanceLedgerTransactionRow[]
}

export const financeApi = {
  getVouchers: async (type?: string): Promise<BackendFinancialVoucher[]> => {
    const q = type ? `?type=${encodeURIComponent(type)}` : ''
    return await apiRequest<BackendFinancialVoucher[]>(`/privet/finance/vouchers${q}`)
  },
  saveVoucher: async (v: Partial<BackendFinancialVoucher>): Promise<BackendFinancialVoucher> => {
    return await apiRequest<BackendFinancialVoucher>('/privet/finance/vouchers', {
      method: 'POST',
      body: JSON.stringify(v)
    })
  },
  approveVoucher: async (id: number, approver?: string): Promise<boolean> => {
    const q = approver ? `?approver=${encodeURIComponent(approver)}` : ''
    return await apiRequest<boolean>(`/privet/finance/vouchers/${id}/approve${q}`, {
      method: 'PATCH'
    })
  },
  getInvoices: async (): Promise<BackendBuyerInvoice[]> => {
    return await apiRequest<BackendBuyerInvoice[]>('/privet/finance/invoices')
  },
  getInvoiceById: async (id: number): Promise<BackendBuyerInvoice> => {
    return await apiRequest<BackendBuyerInvoice>(`/privet/finance/invoices/${id}`)
  },
  getInvoiceItems: async (id: number): Promise<BackendBuyerInvoiceItem[]> => {
    return await apiRequest<BackendBuyerInvoiceItem[]>(`/privet/finance/invoices/${id}/items`)
  },
  saveInvoice: async (invoice: Partial<BackendBuyerInvoice>, items?: BackendBuyerInvoiceItem[]): Promise<BackendBuyerInvoice> => {
    return await apiRequest<BackendBuyerInvoice>('/privet/finance/invoices', {
      method: 'POST',
      body: JSON.stringify({ invoice, items })
    })
  },
  getFinancialSummary: async (): Promise<BackendFinancialSummary> => {
    return await apiRequest<BackendFinancialSummary>('/privet/finance/summary')
  },
  getLedgerReport: async (params?: {
    periodType?: 'MONTHLY' | 'YEARLY' | 'ALL'
    year?: number
    month?: number
    flowDirection?: string
    expenseCategory?: string
    projectId?: number
    productionOrderId?: number
    targetCurrency?: string
  }): Promise<BackendFinanceLedgerReport> => {
    const search = new URLSearchParams()
    if (params?.periodType) search.set('periodType', params.periodType)
    if (params?.year) search.set('year', String(params.year))
    if (params?.month) search.set('month', String(params.month))
    if (params?.flowDirection && params.flowDirection !== 'ALL') search.set('flowDirection', params.flowDirection)
    if (params?.expenseCategory && params.expenseCategory !== 'ALL') search.set('expenseCategory', params.expenseCategory)
    if (params?.projectId) search.set('projectId', String(params.projectId))
    if (params?.productionOrderId) search.set('productionOrderId', String(params.productionOrderId))
    if (params?.targetCurrency) search.set('targetCurrency', params.targetCurrency)
    const qs = search.toString()
    return await apiRequest<BackendFinanceLedgerReport>(`/privet/finance/ledger${qs ? `?${qs}` : ''}`)
  }
}

// ==============================================================================
// 8. CEO EXECUTIVE DASHBOARD API (/api/privet/dashboard/overview)
// ==============================================================================
export interface DashboardApprovalItem {
  id: string
  type: string
  rawId: number
  title: string
  team: string
  requestedBy: string
  amountOrScope: string
  date: string
  urgency: 'Critical' | 'High' | 'Normal'
  description: string
  status: string
}

export interface MonthlyRevenuePoint {
  month: string
  actual: number
  target: number
  qty: number
  margin: number
}

export interface BuyerSharePoint {
  name: string
  share: number
  value: string
  color: string
}

export interface FactoryEfficiencyPoint {
  name: string
  lines: number
  efficiency: number
  target: number
  aql: string
  outputToday: string
  status: string
}

export interface BackendDashboardOverview {
  turnover: string
  turnoverDelta: string
  grossMargin: string
  otifRate: string
  pendingApprovals: number
  activeOrders: number
  totalUnitsInProduction: number
  totalCutting: number
  totalSewing: number
  totalFinishing: number
  totalPacked: number
  teamCrossFeed: Record<string, any>
  financialSummary?: BackendFinancialSummary
  pendingApprovalsList?: DashboardApprovalItem[]
  monthlyRevenue?: MonthlyRevenuePoint[]
  buyerShare?: BuyerSharePoint[]
  factoryEfficiency?: FactoryEfficiencyPoint[]
  departmentPerformance?: Record<string, any>
}

export const dashboardApi = {
  getOverview: async (department?: string, dateRange?: string): Promise<BackendDashboardOverview> => {
    const params = new URLSearchParams()
    if (department && department !== 'ALL') params.append('department', department)
    if (dateRange && dateRange !== 'ALL') params.append('dateRange', dateRange)
    const q = params.toString() ? `?${params.toString()}` : ''
    return await apiRequest<BackendDashboardOverview>(`/privet/dashboard/overview${q}`)
  },
  processApproval: async (type: string, id: number, action: 'approve' | 'reject', notes?: string): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/dashboard/approvals/${type}/${id}/action`, {
      method: 'POST',
      body: JSON.stringify({ action, notes })
    })
  }
}

// ==============================================================================
// 8B. OPERATIONS MANAGEMENT API (/api/privet/operations/*)
// ==============================================================================
export interface BackendOperationalActivity {
  id?: number
  activityCode: string
  title: string
  activityType: string
  targetModule: string
  referenceId?: number
  referenceNo?: string
  departmentId?: number
  departmentName: string
  assignedEmployeeId?: number
  assignedEmployeeName: string
  priority: string
  deadline: string
  status: string
  description: string
  followUpNotes?: string
  resolutionNotes?: string
}

export const operationsApi = {
  getActivities: async (department?: string, status?: string, module?: string): Promise<BackendOperationalActivity[]> => {
    const params = new URLSearchParams()
    if (department && department !== 'ALL') params.append('department', department)
    if (status && status !== 'ALL') params.append('status', status)
    if (module && module !== 'ALL') params.append('module', module)
    const q = params.toString() ? `?${params.toString()}` : ''
    return await apiRequest<BackendOperationalActivity[]>(`/privet/operations/activities${q}`)
  },
  saveActivity: async (act: Partial<BackendOperationalActivity>): Promise<BackendOperationalActivity> => {
    return await apiRequest<BackendOperationalActivity>('/privet/operations/activities', {
      method: 'POST',
      body: JSON.stringify(act)
    })
  },
  updateStatus: async (id: number, status: string, note?: string): Promise<BackendOperationalActivity> => {
    return await apiRequest<BackendOperationalActivity>(`/privet/operations/activities/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note })
    })
  },
  deleteActivity: async (id: number): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/operations/activities/${id}`, {
      method: 'DELETE'
    })
  }
}

// ==============================================================================
// 9. IDENTITY & ACCESS CONTROL APIS (/api/privet/sya/*)
// ==============================================================================
export const appUserApi = {
  getAll: async (): Promise<AppUserDto[]> => {
    return await apiRequest<AppUserDto[]>('/privet/sya/app-user')
  },
  getById: async (id: number): Promise<AppUserDto> => {
    return await apiRequest<AppUserDto>(`/privet/sya/app-user/get-by-id/${id}`)
  },
  save: async (user: Partial<AppUserDto>): Promise<AppUserDto> => {
    return await apiRequest<AppUserDto>('/privet/sya/app-user', {
      method: 'POST',
      body: JSON.stringify(user)
    })
  },
  update: async (user: AppUserDto): Promise<AppUserDto> => {
    return await apiRequest<AppUserDto>('/privet/sya/app-user', {
      method: 'PUT',
      body: JSON.stringify(user)
    })
  },
  delete: async (user: AppUserDto): Promise<boolean> => {
    await apiRequest<boolean>('/privet/sya/app-user', {
      method: 'DELETE',
      body: JSON.stringify(user)
    })
    return true
  }
}

export const userRoleApi = {
  getAll: async (): Promise<UserRoleModel[]> => {
    return await apiRequest<UserRoleModel[]>('/privet/sya/user-role')
  },
  getById: async (id: number): Promise<UserRoleModel> => {
    return await apiRequest<UserRoleModel>(`/privet/sya/user-role/get-by-id/${id}`)
  },
  save: async (roleModel: UserRoleModel): Promise<UserRoleModel> => {
    return await apiRequest<UserRoleModel>('/privet/sya/user-role', {
      method: 'POST',
      body: JSON.stringify(roleModel)
    })
  },
  update: async (roleModel: UserRoleModel): Promise<UserRoleModel> => {
    return await apiRequest<UserRoleModel>('/privet/sya/user-role', {
      method: 'PUT',
      body: JSON.stringify(roleModel)
    })
  },
  delete: async (roleModel: UserRoleModel): Promise<boolean> => {
    await apiRequest<boolean>('/privet/sya/user-role', {
      method: 'DELETE',
      body: JSON.stringify(roleModel)
    })
    return true
  }
}

export const userRoleAssignApi = {
  getAll: async (): Promise<UserRoleAssignModel[]> => {
    return await apiRequest<UserRoleAssignModel[]>('/privet/sya/user-role-assign')
  },
  save: async (assignModel: UserRoleAssignModel): Promise<UserRoleAssignModel> => {
    return await apiRequest<UserRoleAssignModel>('/privet/sya/user-role-assign', {
      method: 'POST',
      body: JSON.stringify(assignModel)
    })
  },
  update: async (assignModel: UserRoleAssignModel): Promise<UserRoleAssignModel> => {
    return await apiRequest<UserRoleAssignModel>('/privet/sya/user-role-assign', {
      method: 'PUT',
      body: JSON.stringify(assignModel)
    })
  }
}

export const menuItemApi = {
  getAll: async (): Promise<MenuItemDto[]> => {
    return await apiRequest<MenuItemDto[]>('/privet/sya/menu-item')
  }
}

export const authApi = {
  signIn: async (credentials: { username: string; password: string }): Promise<AuthResponseModel> => {
    return await apiRequest<AuthResponseModel>('/auth/signin', {
      method: 'POST',
      body: JSON.stringify(credentials)
    })
  }
}


// ==============================================================================
// 10. HRM APIS (/api/privet/hrm/*)
// ==============================================================================
export interface BackendEmployee {
  id?: number
  empCode: string
  name: string
  email?: string
  phone: string
  department: string
  designation: string
  joiningDate?: string
  location?: string
  salary?: number
  status: string
  gender?: string
  bloodGroup?: string
  category?: string
  nid: string
  address: string
  salaryStructureId?: number
  salaryStructureName?: string
  leavePolicyId?: number
}

export interface BackendDesignation {
  id?: number
  code: string
  name: string
  department?: string
  description?: string
  active?: boolean
}

export interface AttendancePunchLog {
  id?: number
  attendanceId: number
  employeeId: number
  empCode?: string
  attDate: string
  punchType: 'IN' | 'OUT'
  punchTime: string
  reason?: string
  location?: string
  entryMode?: string
  latitude?: number
  longitude?: number
  biometricType?: string
  deviceId?: string
  cardUid?: string
}

export interface BackendAttendance {
  id?: number
  employeeId?: number
  employeeName: string
  empCode: string
  department: string
  attDate: string
  checkIn: string
  checkOut: string
  workHours: string
  location: string
  status: string
  entryMode?: string // 'Biometric Device' | 'Web Punch' | 'Manual Entry'
  manualReason?: string // 'Bank Visit' | 'Buyer Meeting' | 'Outdoor Duty' | 'Missed Punch' | 'Regular Shift'
  approvalStatus?: string // 'Approved' | 'Pending' | 'Rejected'
  approvedBy?: string
  remarks?: string
  lateMinutes?: number
  earlyDepartureMinutes?: number
  netWorkingMinutes?: number
  overtimeMinutes?: number
  policyCode?: string
  shift?: string
  currentlyIn?: boolean
  punchCount?: number
  latitude?: number
  longitude?: number
  checkoutLatitude?: number
  checkoutLongitude?: number
  biometricType?: string
  deviceId?: string
  cardUid?: string
}

export interface BackendLeaveRequest {
  id?: number
  employeeId?: number
  employeeName: string
  department: string
  leaveType: string
  startDate: string
  endDate: string
  daysCount: number
  reason: string
  status: string
  approvedBy?: string
}

export interface BackendPayrollRecord {
  id?: number
  employeeId?: number
  employeeName: string
  empCode: string
  department: string
  designation: string
  basicSalary: number
  allowances: number
  deductions: number
  netSalary: number
  payPeriod: string
  status: string
  paymentDate?: string
  paidAmount?: number
  dueAmount?: number
  paymentMode?: string
  paymentReference?: string
  disbursedBy?: string
  acknowledgementStatus?: string
  acknowledgedBy?: string
  acknowledgedAt?: string
  salaryStructureName?: string
  houseRentAllowance?: number
  medicalAllowance?: number
  transportAllowance?: number
  otherAllowances?: number
  overtimePay?: number
  grossSalary?: number
  taxDeduction?: number
  taxDeductionPercent?: number
  taxDeductionBasis?: string
  pfDeduction?: number
  pfDeductionPercent?: number
  pfDeductionBasis?: string
  lateDeduction?: number
  absentDeduction?: number
  workingDays?: number
  presentDays?: number
  lateDays?: number
  totalLateMinutes?: number
  absentDays?: number
  paidLeaveDays?: number
  unpaidLeaveDays?: number
  overtimeMinutes?: number
  calculationNotes?: string
}

export interface BackendAcknowledgement {
  id?: number
  title: string
  description: string
  category: string
  targetDepartment: string
  acknowledgedCount: number
  totalTarget: number
  status: string
  dueDate: string
}

export const hrmApi = {
  getEmployees: async (): Promise<BackendEmployee[]> => {
    return await apiRequest<BackendEmployee[]>('/privet/hrm/employees')
  },
  getDesignations: async (): Promise<BackendDesignation[]> => {
    return await apiRequest<BackendDesignation[]>('/privet/hrm/designations')
  },
  saveDesignation: async (des: Partial<BackendDesignation>): Promise<BackendDesignation> => {
    return await apiRequest<BackendDesignation>('/privet/hrm/designations', {
      method: 'POST',
      body: JSON.stringify(des)
    })
  },
  deleteDesignation: async (id: number): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/hrm/designations/${id}`, {
      method: 'DELETE'
    })
  },
  saveEmployee: async (emp: Partial<BackendEmployee>): Promise<BackendEmployee> => {
    return await apiRequest<BackendEmployee>('/privet/hrm/employees', {
      method: 'POST',
      body: JSON.stringify(emp)
    })
  },
  getEmployeeById: async (id: number): Promise<BackendEmployee> => {
    return await apiRequest<BackendEmployee>(`/privet/hrm/employees/${id}`)
  },
  updateEmployee: async (id: number, emp: Partial<BackendEmployee>): Promise<BackendEmployee> => {
    return await apiRequest<BackendEmployee>(`/privet/hrm/employees/${id}`, {
      method: 'PUT',
      body: JSON.stringify(emp)
    })
  },
  toggleEmployeeStatus: async (id: number, status: string): Promise<BackendEmployee> => {
    return await apiRequest<BackendEmployee>(`/privet/hrm/employees/${id}/status?status=${encodeURIComponent(status)}`, {
      method: 'PATCH'
    })
  },
  deleteEmployee: async (id: number): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/hrm/employees/${id}`, {
      method: 'DELETE'
    })
  },
  assignSalaryStructure: async (employeeId: number, structureId: number): Promise<BackendEmployee> => {
    return await apiRequest<BackendEmployee>(`/privet/hrm/employees/${employeeId}/assign-salary`, {
      method: 'POST',
      body: JSON.stringify({ structureId })
    })
  },
  assignLeavePolicy: async (employeeId: number, policyId: number, year?: number): Promise<BackendEmployee> => {
    return await apiRequest<BackendEmployee>(`/privet/hrm/employees/${employeeId}/assign-leave-policy`, {
      method: 'POST',
      body: JSON.stringify({ policyId, year })
    })
  },
  getLeaveBalance: async (employeeId: number): Promise<EmployeeLeaveLedger[]> => {
    return await apiRequest<EmployeeLeaveLedger[]>(`/privet/hrm/leave/balance/${employeeId}`)
  },
  getAttendance: async (dateOrFilter?: string | { date?: string; fromDate?: string; toDate?: string }): Promise<BackendAttendance[]> => {
    const params = new URLSearchParams()
    if (typeof dateOrFilter === 'string' && dateOrFilter) {
      params.set('date', dateOrFilter)
    } else if (dateOrFilter && typeof dateOrFilter === 'object') {
      if (dateOrFilter.date) params.set('date', dateOrFilter.date)
      if (dateOrFilter.fromDate) params.set('fromDate', dateOrFilter.fromDate)
      if (dateOrFilter.toDate) params.set('toDate', dateOrFilter.toDate)
    }
    const qs = params.toString()
    return await apiRequest<BackendAttendance[]>(`/privet/hrm/attendance${qs ? '?' + qs : ''}`)
  },
  saveAttendance: async (att: Partial<BackendAttendance>): Promise<BackendAttendance> => {
    return await apiRequest<BackendAttendance>('/privet/hrm/attendance', {
      method: 'POST',
      body: JSON.stringify(att)
    })
  },
  checkIn: async (payload: {
    employeeId?: number; employeeName?: string; empCode?: string; department?: string; shift?: string; notes?: string;
    attDate?: string; checkInTime?: string; location?: string; entryMode?: string; manualReason?: string;
    latitude?: number; longitude?: number; biometricType?: string; deviceId?: string; cardUid?: string;
  }): Promise<BackendAttendance> => {
    return await apiRequest<BackendAttendance>('/privet/hrm/attendance/check-in', {
      method: 'POST',
      body: JSON.stringify(payload)
    })
  },
  checkOut: async (payload: {
    attendanceId?: number; employeeId?: number; empCode?: string; reason?: string; notes?: string; attDate?: string; checkOutTime?: string;
    latitude?: number; longitude?: number; biometricType?: string; deviceId?: string; cardUid?: string;
  }): Promise<BackendAttendance> => {
    return await apiRequest<BackendAttendance>('/privet/hrm/attendance/check-out', {
      method: 'POST',
      body: JSON.stringify(payload)
    })
  },
  biometricPunch: async (payload: {
    employeeId?: number; empCode?: string; cardUid?: string; punchType?: 'IN' | 'OUT';
    deviceId?: string; biometricType?: 'FINGERPRINT' | 'ID_CARD'; location?: string;
    latitude?: number; longitude?: number;
  }): Promise<BackendAttendance> => {
    return await apiRequest<BackendAttendance>('/privet/hrm/attendance/biometric-punch', {
      method: 'POST',
      body: JSON.stringify(payload)
    })
  },
  getMissingCheckouts: async (): Promise<BackendAttendance[]> => {
    return await apiRequest<BackendAttendance[]>('/privet/hrm/attendance/missing-checkouts')
  },
  updateAttendanceStatus: async (id: number, status: string, approvedBy?: string): Promise<boolean> => {
    const q = approvedBy ? `&approvedBy=${encodeURIComponent(approvedBy)}` : ''
    return await apiRequest<boolean>(`/privet/hrm/attendance/${id}/status?status=${encodeURIComponent(status)}${q}`, {
      method: 'PATCH'
    })
  },
  getPunchLogs: async (attendanceId: number): Promise<AttendancePunchLog[]> => {
    return await apiRequest<AttendancePunchLog[]>(`/privet/hrm/attendance/${attendanceId}/punches`)
  },
  getPunchHistory: async (fromDate?: string, toDate?: string): Promise<AttendancePunchLog[]> => {
    const params = new URLSearchParams()
    if (fromDate) params.set('fromDate', fromDate)
    if (toDate) params.set('toDate', toDate)
    const qs = params.toString()
    return await apiRequest<AttendancePunchLog[]>(`/privet/hrm/attendance/punches${qs ? '?' + qs : ''}`)
  },
  getLeaves: async (): Promise<BackendLeaveRequest[]> => {
    return await apiRequest<BackendLeaveRequest[]>('/privet/hrm/leave')
  },
  saveLeave: async (req: Partial<BackendLeaveRequest>): Promise<BackendLeaveRequest> => {
    return await apiRequest<BackendLeaveRequest>('/privet/hrm/leave', {
      method: 'POST',
      body: JSON.stringify(req)
    })
  },
  updateLeaveStatus: async (id: number, status: string, approvedBy?: string): Promise<boolean> => {
    const q = approvedBy ? `&approvedBy=${encodeURIComponent(approvedBy)}` : ''
    return await apiRequest<boolean>(`/privet/hrm/leave/${id}/status?status=${encodeURIComponent(status)}${q}`, {
      method: 'PATCH'
    })
  },
  getPayroll: async (payPeriod?: string): Promise<BackendPayrollRecord[]> => {
    const q = payPeriod ? `?payPeriod=${encodeURIComponent(payPeriod)}` : ''
    return await apiRequest<BackendPayrollRecord[]>(`/privet/hrm/payroll${q}`)
  },
  savePayroll: async (record: Partial<BackendPayrollRecord>): Promise<BackendPayrollRecord> => {
    return await apiRequest<BackendPayrollRecord>('/privet/hrm/payroll', {
      method: 'POST',
      body: JSON.stringify(record)
    })
  },
  updatePayrollStatus: async (id: number, status: string): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/hrm/payroll/${id}/status?status=${encodeURIComponent(status)}`, {
      method: 'PATCH'
    })
  },
  deletePayroll: async (id: number): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/hrm/payroll/${id}`, {
      method: 'DELETE'
    })
  },
  processPayroll: async (payPeriod?: string): Promise<boolean> => {
    const q = payPeriod ? `?payPeriod=${encodeURIComponent(payPeriod)}` : ''
    return await apiRequest<boolean>(`/privet/hrm/payroll/process${q}`, {
      method: 'POST'
    })
  },
  disbursePayroll: async (id: number, payload: { amount?: number; paymentMode: string; reference?: string; remarks?: string; paymentDate?: string; disbursedBy?: string }): Promise<BackendPayrollRecord> => {
    return await apiRequest<BackendPayrollRecord>(`/privet/hrm/payroll/${id}/disburse`, {
      method: 'POST',
      body: JSON.stringify(payload)
    })
  },
  acknowledgePayroll: async (id: number, acknowledgedBy?: string): Promise<BackendPayrollRecord> => {
    const q = acknowledgedBy ? `?acknowledgedBy=${encodeURIComponent(acknowledgedBy)}` : ''
    return await apiRequest<BackendPayrollRecord>(`/privet/hrm/payroll/${id}/acknowledge${q}`, {
      method: 'POST'
    })
  },
  getPaymentHistory: async (payrollRecordId?: number): Promise<PayrollPaymentLog[]> => {
    const q = payrollRecordId ? `?payrollRecordId=${payrollRecordId}` : ''
    return await apiRequest<PayrollPaymentLog[]>(`/privet/hrm/payroll/payments${q}`)
  },
  acknowledgePaymentLog: async (paymentLogId: number, acknowledgedBy?: string): Promise<PayrollPaymentLog> => {
    const q = acknowledgedBy ? `?acknowledgedBy=${encodeURIComponent(acknowledgedBy)}` : ''
    return await apiRequest<PayrollPaymentLog>(`/privet/hrm/payroll/payments/${paymentLogId}/acknowledge${q}`, {
      method: 'POST'
    })
  },
  getAcknowledgements: async (): Promise<BackendAcknowledgement[]> => {
    return await apiRequest<BackendAcknowledgement[]>('/privet/hrm/acknowledgements')
  },
  saveAcknowledgement: async (ack: Partial<BackendAcknowledgement>): Promise<BackendAcknowledgement> => {
    return await apiRequest<BackendAcknowledgement>('/privet/hrm/acknowledgements', {
      method: 'POST',
      body: JSON.stringify(ack)
    })
  },
  acknowledge: async (id: number): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/hrm/acknowledgements/${id}/acknowledge`, {
      method: 'POST'
    })
  }
}

// ==============================================================================
// 7. TASK MANAGEMENT API (/api/privet/task/*)
// ==============================================================================

export interface PayrollPaymentLog {
  id?: number
  payrollRecordId: number
  employeeId?: number
  empCode?: string
  employeeName?: string
  payPeriod?: string
  amountPaid: number
  paymentType?: string
  paymentDate?: string
  paymentMode?: string
  referenceNo?: string
  remarks?: string
  disbursedBy?: string
  acknowledgementStatus?: string
  acknowledgedBy?: string
  acknowledgedAt?: string
}

export interface SysAuditLog {
  id?: number
  actionType: string
  moduleName: string
  entityName?: string
  entityId?: string
  performedBy: string
  userRole?: string
  description?: string
  oldValue?: string
  newValue?: string
  ipAddress?: string
  status?: string
  entryDate?: string
}

export interface AuditLogPageResponse {
  content: SysAuditLog[]
  totalElements: number
  totalPages: number
  page: number
  size: number
  modules: string[]
  actions: string[]
  stats: {
    total: number
    security: number
    approvals: number
    payroll: number
  }
}

export const auditApi = {
  getLogs: async (filters?: { module?: string; action?: string; user?: string }): Promise<SysAuditLog[]> => {
    const params = new URLSearchParams()
    if (filters?.module) params.set('module', filters.module)
    if (filters?.action) params.set('action', filters.action)
    if (filters?.user) params.set('user', filters.user)
    const qs = params.toString()
    return await apiRequest<SysAuditLog[]>(`/privet/admin/audit-logs${qs ? '?' + qs : ''}`)
  },
  getLogsPage: async (filters: {
    module?: string
    action?: string
    status?: string
    search?: string
    fromDate?: string
    toDate?: string
    page?: number
    size?: number
  }): Promise<AuditLogPageResponse> => {
    const params = new URLSearchParams()
    if (filters.module) params.set('module', filters.module)
    if (filters.action) params.set('action', filters.action)
    if (filters.status) params.set('status', filters.status)
    if (filters.search) params.set('search', filters.search)
    if (filters.fromDate) params.set('fromDate', filters.fromDate)
    if (filters.toDate) params.set('toDate', filters.toDate)
    params.set('page', String(filters.page ?? 1))
    params.set('size', String(filters.size ?? 15))
    return await apiRequest<AuditLogPageResponse>(`/privet/admin/audit-logs/page?${params.toString()}`)
  },
}

export interface ChecklistItem {
  id: string
  text: string
  done: boolean
}

export interface BackendTaskItem {
  id?: number
  taskCode?: string
  title: string
  description?: string
  assignedEmployeeId?: number
  assignedEmployeeName?: string
  assignedEmployeeCode?: string
  assignedEmployeesJson?: string
  assignedEmployeeIds?: string
  department?: string
  priority?: string
  category?: string
  status?: string
  estimatedHours?: number
  actualMinutesLogged?: number
  activeStartTime?: string | null
  firstStartTime?: string | null
  lastEndTime?: string | null
  dueDate?: string
  checklistJson?: string
  kpiScore?: number
  moduleRef?: string
  referenceNo?: string
  completedAt?: string | null
  active?: boolean
}

export interface BackendTaskSession {
  id?: number
  taskId: number
  employeeId?: number
  startTime: string
  endTime?: string
  durationMinutes?: number
  sessionNotes?: string
}

export interface BackendTaskComment {
  id?: number
  taskId: number
  authorId?: number
  authorName: string
  commentText: string
  createdDate?: string
}

export const taskApi = {
  getAll: async (): Promise<BackendTaskItem[]> => {
    return await apiRequest<BackendTaskItem[]>('/privet/task/all')
  },

  getById: async (id: number): Promise<BackendTaskItem> => {
    return await apiRequest<BackendTaskItem>(`/privet/task/${id}`)
  },

  getActiveRunning: async (employeeName?: string, employeeCode?: string): Promise<BackendTaskItem[]> => {
    const params = new URLSearchParams()
    if (employeeName) params.set('employeeName', employeeName)
    if (employeeCode) params.set('employeeCode', employeeCode)
    const qs = params.toString()
    return await apiRequest<BackendTaskItem[]>(`/privet/task/active${qs ? '?' + qs : ''}`)
  },

  saveTask: async (task: Partial<BackendTaskItem>): Promise<BackendTaskItem> => {
    return await apiRequest<BackendTaskItem>('/privet/task', {
      method: 'POST',
      body: JSON.stringify(task)
    })
  },

  startTask: async (id: number): Promise<BackendTaskItem> => {
    return await apiRequest<BackendTaskItem>(`/privet/task/${id}/start`, { method: 'POST' })
  },

  endTask: async (id: number, markCompleted: boolean = false): Promise<BackendTaskItem> => {
    return await apiRequest<BackendTaskItem>(`/privet/task/${id}/end?markCompleted=${markCompleted}`, { method: 'POST' })
  },

  transitionStatus: async (id: number, status: string, notes?: string): Promise<BackendTaskItem> => {
    return await apiRequest<BackendTaskItem>(`/privet/task/${id}/transition`, {
      method: 'POST',
      body: JSON.stringify({ status, notes })
    })
  },

  getComments: async (id: number): Promise<BackendTaskComment[]> => {
    return await apiRequest<BackendTaskComment[]>(`/privet/task/${id}/comments`)
  },

  addComment: async (id: number, commentText: string, authorName?: string): Promise<BackendTaskComment> => {
    return await apiRequest<BackendTaskComment>(`/privet/task/${id}/comments`, {
      method: 'POST',
      body: JSON.stringify({ commentText, authorName })
    })
  },

  getSessions: async (id: number): Promise<BackendTaskSession[]> => {
    return await apiRequest<BackendTaskSession[]>(`/privet/task/${id}/sessions`)
  },

  updateChecklist: async (id: number, checklistJson: string): Promise<BackendTaskItem> => {
    return await apiRequest<BackendTaskItem>(`/privet/task/${id}/checklist`, {
      method: 'PATCH',
      body: JSON.stringify({ checklistJson })
    })
  },

  deleteTask: async (id: number): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/task/${id}`, { method: 'DELETE' })
  }
}

// ==============================================================================
// 8. CENTRALIZED ADMINISTRATION SETUP API (/api/privet/admin/*)
// ==============================================================================

export interface OrganizationSettings {
  id?: number
  companyName: string
  companyCode?: string
  legalName?: string
  taxId?: string
  email?: string
  phone?: string
  website?: string
  address?: string
  timeZone?: string
  fiscalYear?: string
  currency?: string
  dateFormat?: string
  workingDays?: string
  weeklyHolidays?: string
  officeStartTime?: string
  officeEndTime?: string
  defaultDailyHours?: number
  logoUrl?: string | null
  // Aliases for compatibility
  legalAddress?: string
  taxIdentificationNo?: string
  vatNumber?: string
  registrationNumber?: string
  timezone?: string
  fiscalYearStartMonth?: number
  workingDaysPerWeek?: number
  standardOfficeStartTime?: string
  standardOfficeEndTime?: string
  standardDailyWorkingHours?: number
  contactEmail?: string
  contactPhone?: string
  websiteUrl?: string
}

export interface AttendancePolicy {
  id?: number
  name?: string
  code?: string
  policyCode?: string
  policyName?: string
  shift?: string
  startTime?: string
  endTime?: string
  standardStartTime?: string
  standardEndTime?: string
  requiredHours?: number
  requiredDailyHours?: number
  gracePeriodMinutes?: number
  lateThresholdMinutes?: number
  earlyDepartureThresholdMinutes?: number
  breakDurationMinutes?: number
  deductBreak?: boolean
  deductBreakFromWorkHours?: boolean
  halfDayHours?: number
  minimumHalfDayHours?: number
  minimumWorkingHours?: number
  minimumFullDayHours?: number
  overtimeEligible?: boolean
  overtimeMinMinutes?: number
  missingCheckoutPolicy?: string
  requiresApproval?: boolean
  active?: boolean
}

export interface Holiday {
  id?: number
  name: string
  holidayDate?: string
  fromDate?: string
  toDate?: string
  endDate?: string
  totalDays?: number
  holidayType?: string
  recurring?: boolean
  recurringEveryYear?: boolean
  description?: string
  department?: string
  departmentId?: number
  departmentName?: string
  active?: boolean
}

export interface LeavePolicy {
  id?: number
  name?: string
  leaveType: string
  description?: string
  annualEntitlement?: number
  annualEntitlementDays?: number
  maxConsecutiveDays?: number
  carryForwardAllowed?: boolean
  carryForwardMax?: number
  maxCarryForwardDays?: number
  probationAllowed?: boolean
  applicableAfterProbationOnly?: boolean
  probationDaysRequired?: number
  noticeDaysRequired?: number
  halfDayAllowed?: boolean
  requiresApproval?: boolean
  requiresProofAttachment?: boolean
  active?: boolean
}

export interface EmployeeLeaveLedger {
  id?: number
  employeeId: number
  empCode?: string
  employeeName?: string
  leaveType: string
  calendarYear?: number
  year?: number
  entitledDays: number
  usedDays: number
  adjustedDays: number
  balanceDays: number
  remarks?: string
}

export interface SalaryGrade {
  id?: number
  name?: string
  code?: string
  gradeName?: string
  gradeCode?: string
  description?: string
  basicMin?: number
  basicMax?: number
  basicSalaryMin?: number
  basicSalaryMax?: number
  grossMin?: number
  grossMax?: number
  grossSalaryMin?: number
  grossSalaryMax?: number
  active?: boolean
}

export interface SalaryStructure {
  id?: number
  name?: string
  code?: string
  gradeId?: number
  gradeCode?: string
  gradeName?: string
  basicSalary: number
  houseRentPercent?: number
  houseRentPercentage?: number
  medicalAllowance?: number
  transportAllowance?: number
  otherAllowance?: number
  otherAllowances?: number
  taxDeductionPercent?: number
  taxDeductionPercentage?: number
  taxDeductionBasis?: 'BASIC' | 'GROSS'
  providentFundPercent?: number
  providentFundPercentage?: number
  pfDeductionBasis?: 'BASIC' | 'GROSS'
  workingDaysPerMonth?: number
  lateDeductionEnabled?: boolean
  latesPerDayDeduction?: number
  absentDeductionEnabled?: boolean
  deductionDayBasis?: 'BASIC' | 'GROSS'
  overtimeEnabled?: boolean
  overtimeHourlyRate?: number
  effectiveDate?: string
  grossSalary?: number
  active?: boolean
}

export interface PublicBranding {
  companyName: string
  companyCode: string
  legalName: string
  logoUrl?: string | null
}

export const brandingApi = {
  getPublicBranding: async (): Promise<PublicBranding> => {
    const res = await fetch(`${API_BASE_URL}/public/branding`)
    if (!res.ok) throw new Error('Failed to fetch branding')
    const json = await res.json()
    return json.data as PublicBranding
  },
}

export const adminSetupApi = {
  getOrganizationSettings: async (): Promise<OrganizationSettings> => {
    return await apiRequest<OrganizationSettings>('/privet/admin/organization')
  },
  saveOrganizationSettings: async (settings: Partial<OrganizationSettings>): Promise<OrganizationSettings> => {
    return await apiRequest<OrganizationSettings>('/privet/admin/organization', {
      method: 'POST',
      body: JSON.stringify(settings)
    })
  },
  uploadOrganizationLogo: async (file: File): Promise<OrganizationSettings> => {
    const token = localStorage.getItem('msr_auth_token')
    const formData = new FormData()
    formData.append('file', file)
    const response = await fetch(`${API_BASE_URL}/privet/admin/organization/logo`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    })
    const json = await response.json().catch(() => ({}))
    if (!response.ok || json.status === false) {
      throw new Error(json.message || `Logo upload failed (${response.status})`)
    }
    return json.data as OrganizationSettings
  },
  removeOrganizationLogo: async (): Promise<OrganizationSettings> => {
    return await apiRequest<OrganizationSettings>('/privet/admin/organization/logo', {
      method: 'DELETE',
    })
  },
  getAttendancePolicies: async (): Promise<AttendancePolicy[]> => {
    return await apiRequest<AttendancePolicy[]>('/privet/admin/attendance-policies')
  },
  saveAttendancePolicy: async (policy: Partial<AttendancePolicy>): Promise<AttendancePolicy> => {
    return await apiRequest<AttendancePolicy>('/privet/admin/attendance-policies', {
      method: 'POST',
      body: JSON.stringify(policy)
    })
  },
  deleteAttendancePolicy: async (id: number): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/admin/attendance-policies/${id}`, { method: 'DELETE' })
  },
  getHolidays: async (year?: number): Promise<Holiday[]> => {
    const q = year ? `?year=${year}` : ''
    return await apiRequest<Holiday[]>(`/privet/admin/holidays${q}`)
  },
  saveHoliday: async (holiday: Partial<Holiday>): Promise<Holiday> => {
    return await apiRequest<Holiday>('/privet/admin/holidays', {
      method: 'POST',
      body: JSON.stringify(holiday)
    })
  },
  deleteHoliday: async (id: number): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/admin/holidays/${id}`, { method: 'DELETE' })
  },
  getLeavePolicies: async (): Promise<LeavePolicy[]> => {
    return await apiRequest<LeavePolicy[]>('/privet/admin/leave-policies')
  },
  saveLeavePolicy: async (policy: Partial<LeavePolicy>): Promise<LeavePolicy> => {
    return await apiRequest<LeavePolicy>('/privet/admin/leave-policies', {
      method: 'POST',
      body: JSON.stringify(policy)
    })
  },
  updateLeavePolicy: async (id: number, policy: Partial<LeavePolicy>): Promise<LeavePolicy> => {
    return await apiRequest<LeavePolicy>(`/privet/admin/leave-policies/${id}`, {
      method: 'PUT',
      body: JSON.stringify(policy)
    })
  },
  deleteLeavePolicy: async (id: number): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/admin/leave-policies/${id}`, { method: 'DELETE' })
  },
  getLeaveLedgers: async (employeeId?: number, year?: number): Promise<EmployeeLeaveLedger[]> => {
    const params = new URLSearchParams()
    if (employeeId) params.append('employeeId', employeeId.toString())
    if (year) params.append('year', year.toString())
    const q = params.toString() ? `?${params.toString()}` : ''
    return await apiRequest<EmployeeLeaveLedger[]>(`/privet/admin/leave-ledgers${q}`)
  },
  adjustLeave: async (payload: { employeeId: number; leaveType: string; adjustedDays: number; remarks?: string }): Promise<EmployeeLeaveLedger> => {
    return await apiRequest<EmployeeLeaveLedger>('/privet/admin/leave-ledgers/adjust', {
      method: 'POST',
      body: JSON.stringify(payload)
    })
  },
  getSalaryGrades: async (): Promise<SalaryGrade[]> => {
    return await apiRequest<SalaryGrade[]>('/privet/admin/salary-grades')
  },
  saveSalaryGrade: async (grade: Partial<SalaryGrade>): Promise<SalaryGrade> => {
    return await apiRequest<SalaryGrade>('/privet/admin/salary-grades', {
      method: 'POST',
      body: JSON.stringify(grade)
    })
  },
  updateSalaryGrade: async (id: number, grade: Partial<SalaryGrade>): Promise<SalaryGrade> => {
    return await apiRequest<SalaryGrade>(`/privet/admin/salary-grades/${id}`, {
      method: 'PUT',
      body: JSON.stringify(grade)
    })
  },
  deleteSalaryGrade: async (id: number): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/admin/salary-grades/${id}`, { method: 'DELETE' })
  },
  getSalaryStructures: async (): Promise<SalaryStructure[]> => {
    return await apiRequest<SalaryStructure[]>('/privet/admin/salary-structures')
  },
  saveSalaryStructure: async (structure: Partial<SalaryStructure>): Promise<SalaryStructure> => {
    return await apiRequest<SalaryStructure>('/privet/admin/salary-structures', {
      method: 'POST',
      body: JSON.stringify(structure)
    })
  },
  updateSalaryStructure: async (id: number, structure: Partial<SalaryStructure>): Promise<SalaryStructure> => {
    return await apiRequest<SalaryStructure>(`/privet/admin/salary-structures/${id}`, {
      method: 'PUT',
      body: JSON.stringify(structure)
    })
  },
  deleteSalaryStructure: async (id: number): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/admin/salary-structures/${id}`, { method: 'DELETE' })
  },
  initializeLeaveLedgers: async (year?: number): Promise<boolean> => {
    return await apiRequest<boolean>('/privet/admin/leave-ledger/initialize', {
      method: 'POST',
      body: JSON.stringify({ year })
    })
  }
}

export interface FixedAsset {
  id?: number
  assetCode: string
  name: string
  category: string
  description?: string
  acquisitionDate?: string
  purchaseCost: number
  salvageValue?: number
  usefulLifeMonths?: number
  depreciationMethod?: string
  accumulatedDepreciation?: number
  currentNetBookValue?: number
  department?: string
  location?: string
  assignedEmployeeName?: string
  serialNumber?: string
  warrantyExpiry?: string
  insuranceDetails?: string
  status: string
  lastMaintenanceDate?: string
  nextMaintenanceDate?: string
  disposalDate?: string
  disposalValue?: number
  remarks?: string
  active?: boolean
}

export interface AssetDepreciationSchedule {
  id?: number
  assetId: number
  assetCode: string
  periodName: string
  depreciationAmount: number
  accumulatedTotal: number
  remainingBookValue: number
  postedToAccounting?: boolean
  voucherNo?: string
  entryDate?: string
}

export interface AssetTransferLog {
  id?: number
  assetId: number
  assetCode: string
  fromLocation?: string
  toLocation: string
  fromDepartment?: string
  toDepartment?: string
  fromCustodian?: string
  toCustodian?: string
  transferDate: string
  transferReason?: string
}

export const assetApi = {
  getAll: async (): Promise<FixedAsset[]> => {
    return await apiRequest<FixedAsset[]>('/privet/assets')
  },
  getById: async (id: number): Promise<FixedAsset> => {
    return await apiRequest<FixedAsset>(`/privet/assets/${id}`)
  },
  save: async (asset: Partial<FixedAsset>): Promise<FixedAsset> => {
    return await apiRequest<FixedAsset>('/privet/assets', {
      method: 'POST',
      body: JSON.stringify(asset)
    })
  },
  delete: async (id: number): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/assets/${id}`, { method: 'DELETE' })
  },
  runDepreciation: async (id: number, periodName?: string): Promise<AssetDepreciationSchedule> => {
    return await apiRequest<AssetDepreciationSchedule>(`/privet/assets/${id}/depreciate`, {
      method: 'POST',
      body: JSON.stringify({ periodName })
    })
  },
  transfer: async (id: number, payload: { toLocation: string; toDepartment?: string; toCustodian?: string; reason?: string }): Promise<AssetTransferLog> => {
    return await apiRequest<AssetTransferLog>(`/privet/assets/${id}/transfer`, {
      method: 'POST',
      body: JSON.stringify(payload)
    })
  },
  dispose: async (id: number, payload: { disposalValue: number; disposalDate?: string; remarks?: string }): Promise<FixedAsset> => {
    return await apiRequest<FixedAsset>(`/privet/assets/${id}/dispose`, {
      method: 'POST',
      body: JSON.stringify(payload)
    })
  },
  getDepreciationSchedules: async (assetId?: number): Promise<AssetDepreciationSchedule[]> => {
    const q = assetId ? `?assetId=${assetId}` : ''
    return await apiRequest<AssetDepreciationSchedule[]>(`/privet/assets/depreciation-schedules${q}`)
  },
  getTransfers: async (assetId?: number): Promise<AssetTransferLog[]> => {
    const q = assetId ? `?assetId=${assetId}` : ''
    return await apiRequest<AssetTransferLog[]>(`/privet/assets/transfers${q}`)
  }
}


// ============================================================
// INVENTORY MODULE API (/api/privet/inventory/*)
// ============================================================

export interface Product {
  id?: number
  productCode?: string
  name: string
  category?: string
  subCategory?: string
  unit: string
  description?: string
  minimumStockLevel?: number
  reorderLevel?: number
  status?: string
  active?: boolean
}

export interface Warehouse {
  id?: number
  warehouseCode?: string
  name: string
  type?: string
  location?: string
  inchargeName?: string
  status?: string
  active?: boolean
}

export interface StockLedger {
  id?: number
  productId?: number
  productCode?: string
  productName?: string
  unit?: string
  warehouseId?: number
  warehouseCode?: string
  warehouseName?: string
  transactionDate?: string
  transactionType?: string
  referenceNo?: string
  referenceType?: string
  quantity?: number
  unitCost?: number
  totalCost?: number
  runningBalance?: number
  currentBalance?: number
  minimumStockLevel?: number
  reorderLevel?: number
  notes?: string
}

export const inventoryApi = {
  getProducts: async (): Promise<Product[]> => {
    return await apiRequest<Product[]>('/privet/inventory/products')
  },
  saveProduct: async (p: Partial<Product>): Promise<Product> => {
    return await apiRequest<Product>('/privet/inventory/products', {
      method: 'POST',
      body: JSON.stringify(p)
    })
  },
  updateProduct: async (id: number, p: Partial<Product>): Promise<Product> => {
    return await apiRequest<Product>(`/privet/inventory/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(p)
    })
  },
  deleteProduct: async (id: number): Promise<void> => {
    await apiRequest<void>(`/privet/inventory/products/${id}`, { method: 'DELETE' })
  },
  getWarehouses: async (): Promise<Warehouse[]> => {
    return await apiRequest<Warehouse[]>('/privet/inventory/warehouses')
  },
  saveWarehouse: async (w: Partial<Warehouse>): Promise<Warehouse> => {
    return await apiRequest<Warehouse>('/privet/inventory/warehouses', {
      method: 'POST',
      body: JSON.stringify(w)
    })
  },
  updateWarehouse: async (id: number, w: Partial<Warehouse>): Promise<Warehouse> => {
    return await apiRequest<Warehouse>(`/privet/inventory/warehouses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(w)
    })
  },
  deleteWarehouse: async (id: number): Promise<void> => {
    await apiRequest<void>(`/privet/inventory/warehouses/${id}`, { method: 'DELETE' })
  },
  getCurrentStock: async (): Promise<StockLedger[]> => {
    return await apiRequest<StockLedger[]>('/privet/inventory/stock-ledger')
  },
  getStockMovements: async (productId?: number, warehouseId?: number): Promise<StockLedger[]> => {
    const params = new URLSearchParams()
    if (productId) params.set('productId', String(productId))
    if (warehouseId) params.set('warehouseId', String(warehouseId))
    const qs = params.toString()
    return await apiRequest<StockLedger[]>(`/privet/inventory/stock-ledger/movements${qs ? '?' + qs : ''}`)
  },
  recordMovement: async (data: {
    productId: number; warehouseId: number; txnType: string;
    qty: number; unitCost?: number; refNo?: string; refType?: string; date: string; notes?: string
  }): Promise<StockLedger> => {
    return await apiRequest<StockLedger>('/privet/inventory/stock-ledger/movement', {
      method: 'POST',
      body: JSON.stringify(data)
    })
  },
  adjustStock: async (data: { productId: number; warehouseId: number; newBalance: number; reason: string }): Promise<void> => {
    await apiRequest<void>('/privet/inventory/stock-ledger/adjust', {
      method: 'POST',
      body: JSON.stringify(data)
    })
  }
}

// ============================================================
// PROCUREMENT MODULE API (/api/privet/procurement/*)
// ============================================================

export interface PRItem {
  id?: number
  prId?: number
  productId?: number
  itemDescription: string
  unit?: string
  quantity: number
  estimatedUnitPrice?: number
  remarks?: string
}

export interface PurchaseRequisition {
  id?: number
  prNumber?: string
  department?: string
  requestedBy?: string
  requiredDate?: string
  status?: string
  priority?: string
  remarks?: string
  items?: PRItem[]
  active?: boolean
}

export interface POItem {
  id?: number
  poId?: number
  productId?: number
  itemDescription: string
  unit?: string
  quantity: number
  unitPrice: number
  totalPrice?: number
  receivedQuantity?: number
  remarks?: string
}

export interface PurchaseOrder {
  id?: number
  poNumber?: string
  prId?: number
  supplierId?: number
  supplierName?: string
  orderDate?: string
  expectedDeliveryDate?: string
  deliveryAddress?: string
  paymentTerms?: string
  status?: string
  subtotal?: number
  taxAmount?: number
  discountAmount?: number
  totalAmount?: number
  remarks?: string
  items?: POItem[]
  active?: boolean
}

export interface GRNItem {
  id?: number
  grnId?: number
  poItemId?: number
  productId?: number
  itemDescription?: string
  orderedQuantity?: number
  receivedQuantity: number
  acceptedQuantity?: number
  rejectedQuantity?: number
  unitCost?: number
  remarks?: string
}

export interface GoodsReceipt {
  id?: number
  grnNumber?: string
  poId?: number
  supplierId?: number
  supplierName?: string
  receiptDate?: string
  warehouseId?: number
  status?: string
  receivedBy?: string
  inspectionStatus?: string
  totalItemsReceived?: number
  remarks?: string
  items?: GRNItem[]
  active?: boolean
}

export const procurementApi = {
  getRequisitions: async (): Promise<PurchaseRequisition[]> => {
    return await apiRequest<PurchaseRequisition[]>('/privet/procurement/requisitions')
  },
  saveRequisition: async (pr: Partial<PurchaseRequisition>): Promise<PurchaseRequisition> => {
    return await apiRequest<PurchaseRequisition>('/privet/procurement/requisitions', {
      method: 'POST',
      body: JSON.stringify(pr)
    })
  },
  submitRequisition: async (id: number): Promise<PurchaseRequisition> => {
    return await apiRequest<PurchaseRequisition>(`/privet/procurement/requisitions/${id}/submit`, { method: 'PUT' })
  },
  approveRequisition: async (id: number): Promise<PurchaseRequisition> => {
    return await apiRequest<PurchaseRequisition>(`/privet/procurement/requisitions/${id}/approve`, { method: 'PUT' })
  },
  rejectRequisition: async (id: number): Promise<PurchaseRequisition> => {
    return await apiRequest<PurchaseRequisition>(`/privet/procurement/requisitions/${id}/reject`, { method: 'PUT' })
  },
  convertRequisitionToPo: async (id: number, overrides?: Partial<PurchaseOrder>): Promise<PurchaseOrder> => {
    return await apiRequest<PurchaseOrder>(`/privet/procurement/requisitions/${id}/convert-to-po`, {
      method: 'POST',
      body: JSON.stringify(overrides || {})
    })
  },
  getPurchaseOrders: async (): Promise<PurchaseOrder[]> => {
    return await apiRequest<PurchaseOrder[]>('/privet/procurement/purchase-orders')
  },
  savePurchaseOrder: async (po: Partial<PurchaseOrder>): Promise<PurchaseOrder> => {
    return await apiRequest<PurchaseOrder>('/privet/procurement/purchase-orders', {
      method: 'POST',
      body: JSON.stringify(po)
    })
  },
  updatePOStatus: async (id: number, status: string): Promise<PurchaseOrder> => {
    return await apiRequest<PurchaseOrder>(`/privet/procurement/purchase-orders/${id}/status?status=${encodeURIComponent(status)}`, { method: 'PUT' })
  },
  getGoodsReceipts: async (): Promise<GoodsReceipt[]> => {
    return await apiRequest<GoodsReceipt[]>('/privet/procurement/goods-receipts')
  },
  saveGoodsReceipt: async (grn: Partial<GoodsReceipt>): Promise<GoodsReceipt> => {
    return await apiRequest<GoodsReceipt>('/privet/procurement/goods-receipts', {
      method: 'POST',
      body: JSON.stringify(grn)
    })
  },
  postGoodsReceipt: async (id: number): Promise<GoodsReceipt> => {
    return await apiRequest<GoodsReceipt>(`/privet/procurement/goods-receipts/${id}/post`, { method: 'PUT' })
  }
}

// ============================================================
// ENTERPRISE NOTIFICATIONS API (/api/privet/notifications/*)
// ============================================================

export interface BackendNotification {
  id: number
  title: string
  message: string
  category: string
  targetRoles?: string
  targetUserId?: number
  referenceType?: string
  referenceId?: string
  targetRoute?: string
  isRead: boolean
  createdByName?: string
  entryDate?: string
}

export interface NotificationFeedResponse {
  items: BackendNotification[]
  unreadCount: number
}

export const notificationApi = {
  getMyNotifications: async (): Promise<NotificationFeedResponse> => {
    return await apiRequest<NotificationFeedResponse>('/privet/notifications/my')
  },
  markAsRead: async (id: number): Promise<boolean> => {
    return await apiRequest<boolean>(`/privet/notifications/${id}/read`, { method: 'PATCH' })
  },
  markAllAsRead: async (): Promise<number> => {
    return await apiRequest<number>('/privet/notifications/read-all', { method: 'PATCH' })
  }
}

// ============================================================
// WORKFLOW MODULE API (/api/privet/workflow/*)
// ============================================================

export interface WorkflowDefinition {
  id?: number
  moduleCode?: string
  name?: string
  description?: string
  minAmount?: number
  maxAmount?: number
  approvalLevels?: number
  level1Role?: string
  level2Role?: string
  level3Role?: string
  autoEscalateDays?: number
  active?: boolean
}

export interface WorkflowInstance {
  id?: number
  documentType?: string
  documentId?: number
  documentRef?: string
  title?: string
  initiatorUserId?: number
  initiatorName?: string
  department?: string
  amount?: number
  currentLevel?: number
  totalLevels?: number
  currentApproverRole?: string
  currentApproverId?: number
  currentApproverName?: string
  status?: string
  decisionDate?: string
  remarks?: string
}

export interface WorkflowApprovalLog {
  id?: number
  instanceId?: number
  actionLevel?: number
  actorUserId?: number
  actorName?: string
  actorRole?: string
  action?: string
  comments?: string
  actionTimestamp?: string
}

export const workflowApi = {
  getPending: async (): Promise<WorkflowInstance[]> => {
    return await apiRequest<WorkflowInstance[]>('/privet/workflow/pending')
  },
  getAllInstances: async (): Promise<WorkflowInstance[]> => {
    return await apiRequest<WorkflowInstance[]>('/privet/workflow/instances')
  },
  getHistory: async (id: number): Promise<WorkflowApprovalLog[]> => {
    return await apiRequest<WorkflowApprovalLog[]>(`/privet/workflow/instances/${id}/history`)
  },
  processDecision: async (id: number, payload: { action: string; comments?: string; actorName?: string; actorRole?: string }): Promise<WorkflowInstance> => {
    return await apiRequest<WorkflowInstance>(`/privet/workflow/instances/${id}/action`, {
      method: 'POST',
      body: JSON.stringify(payload)
    })
  },
  submit: async (payload: { documentType: string; documentId: number; documentRef: string; title: string; amount?: number; initiatorName?: string; department?: string }): Promise<WorkflowInstance> => {
    return await apiRequest<WorkflowInstance>('/privet/workflow/submit', {
      method: 'POST',
      body: JSON.stringify(payload)
    })
  },
  getDefinitions: async (): Promise<WorkflowDefinition[]> => {
    return await apiRequest<WorkflowDefinition[]>('/privet/workflow/definitions')
  },
  saveDefinition: async (def: Partial<WorkflowDefinition>): Promise<WorkflowDefinition> => {
    return await apiRequest<WorkflowDefinition>('/privet/workflow/definitions', {
      method: 'POST',
      body: JSON.stringify(def)
    })
  }
}


export interface BackendCurrency {
  id?: number
  code: string
  name: string
  symbol: string
  exchangeRate: number
  isBase: boolean
  decimalPlaces?: number
  active?: boolean
  notes?: string
}

export const currencyApi = {
  getAll: async (): Promise<BackendCurrency[]> => {
    return await apiRequest<BackendCurrency[]>('/privet/currencies/all')
  },
  getActive: async (): Promise<BackendCurrency[]> => {
    return await apiRequest<BackendCurrency[]>('/privet/currencies/active')
  },
  getDefault: async (): Promise<BackendCurrency> => {
    return await apiRequest<BackendCurrency>('/privet/currencies/default')
  },
  save: async (payload: Partial<BackendCurrency>): Promise<BackendCurrency> => {
    if (payload.id) {
      return await apiRequest<BackendCurrency>(`/privet/currencies/${payload.id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      })
    }
    return await apiRequest<BackendCurrency>('/privet/currencies', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  setDefault: async (id: number): Promise<BackendCurrency> => {
    return await apiRequest<BackendCurrency>(`/privet/currencies/${id}/set-default`, {
      method: 'PATCH',
    })
  },
  delete: async (id: number): Promise<void> => {
    await apiRequest<void>(`/privet/currencies/${id}`, { method: 'DELETE' })
  },
}
