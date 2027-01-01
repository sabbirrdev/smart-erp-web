// Enterprise Apparel & Manufacturing ERP Domain Models

// 1. MARKETING & CRM
export interface LeadItem {
  id: string
  buyerName: string
  contactPerson: string
  email: string
  country: string
  source: 'Website Inquiry' | 'Trade Fair' | 'Referral' | 'Direct Outreach' | 'Social Campaign'
  targetCategory: string
  estimatedQty: number
  estimatedValue: string
  stage: 'New Inquiry' | 'Contacted' | 'Sampling Requested' | 'Proposal Sent' | 'Converted' | 'Lost'
  assignedOwner: string
  nextFollowUp: string
  notes: string
  createdAt: string
}

export interface MarketingCampaign {
  id: string
  title: string
  type: 'Exhibition' | 'Digital Catalog' | 'Buyer Roadshow' | 'Email Blast'
  targetRegion: string
  budget: string
  leadsGenerated: number
  roi: string
  status: 'Planning' | 'Active' | 'Completed'
  startDate: string
  endDate: string
}

export interface WebsiteInquiry {
  id: string
  inquiryCode: string
  buyerName: string
  email: string
  country: string
  productInterest: string
  qtyRequirement: string
  message: string
  receivedAt: string
  status: 'Unread' | 'Responded' | 'Converted to Lead'
}

// 2. DESIGN & GRAPHICS STUDIO
export interface MockupItem {
  id: string
  styleCode: string
  title: string
  buyer: string
  season: string
  designer: string
  renderType: '3D Render' | '2D Vector' | 'Flat Sketch' | 'Colorway Grid'
  colorways: string[]
  status: 'Draft' | 'Internal Review' | 'Sent to Buyer' | 'Approved' | 'Revision Requested'
  thumbnail: string
  updatedAt: string
}

export interface ArtworkItem {
  id: string
  artworkCode: string
  title: string
  styleName: string
  buyer: string
  technique: 'Screen Print' | 'High-Density Print' | 'Embroidery' | 'Applique' | 'Sublimation'
  placement: 'Front Chest' | 'Back Panel' | 'Left Sleeve' | 'All-Over'
  designer: string
  version: string
  status: 'In Progress' | 'Buyer Review' | 'Approved'
  colorsCount: number
}

export interface BrandingAsset {
  id: string
  assetCode: string
  buyer: string
  itemType: 'Main Label' | 'Care Label' | 'Hangtag' | 'Polybag Graphic' | 'Barcode Sticker'
  material: string
  sizeDimension: string
  status: 'Development' | 'Approved' | 'Production Ready'
  approvedDate?: string
}

export interface TechPackItem {
  id: string
  techPackNo: string
  styleName: string
  buyer: string
  season: string
  fabricSpec: string
  gsm: number
  gaugeOrYarn: string
  sampleSize: string
  measurementsCount: number
  bomCount: number
  status: 'Draft' | 'Submitted' | 'Under Review' | 'Revision Required' | 'Approved' | 'Finalized' | 'Ready for Dev' | 'Buyer Approved' | 'Locked for Production' | string
  designer: string
  updatedAt: string
}

// 3. PRODUCT DEVELOPMENT & SAMPLING
export interface DevStyleItem {
  id: string
  styleNo: string
  styleName: string
  buyer: string
  season: string
  department: string
  targetFob: string
  fabricComposition: string
  currentStage: 'Tech Pack' | 'Proto 1' | 'Proto 2' | 'Fit Sample' | 'Size Set' | 'PP Sample' | 'Approved for Bulk'
  developer: string
  targetDate: string
  status: 'On Track' | 'Waiting Buyer Comments' | 'Revision Required' | 'Production Handover'
  handoverToProduction?: boolean
}

export interface SampleRoundItem {
  id: string
  sampleCode: string
  styleNo: string
  buyer: string
  round: 'Proto 1' | 'Fit Sample' | 'Size Set' | 'Salesman Sample' | 'PP Sample'
  dispatchDate: string
  courierTracking: string
  buyerFeedback: string
  fitStatus: 'Pending Review' | 'Approved with Comments' | 'Approved' | 'Rejected'
  labDipStatus: 'Approved' | 'In Progress' | 'Pending'
}

export interface SourcingItem {
  id: string
  itemType: 'Fabric' | 'Trim' | 'Yarn' | 'Packaging'
  description: string
  supplierName: string
  leadTimeDays: number
  unitCost: string
  approvalStatus: 'Pending' | 'Lab Dip Approved' | 'Sourced'
  styleNo: string
}

// 4. PRODUCTION MANAGEMENT
export interface ProductionOrder {
  id: string
  poNumber: string
  styleNo: string
  buyer: string
  itemName: string
  orderQty: number
  factoryName: string
  lineNo: string
  targetExFactory: string
  cuttingQty: number
  sewingQty: number
  finishingQty: number
  packedQty: number
  status: 'Order Placed' | 'Material Inhouse' | 'Cutting' | 'Sewing' | 'Finishing' | 'QC Inspection' | 'Ready for Dispatch' | 'Completed'
  merchandiser: string
}

export interface FactoryPartner {
  id: string
  name: string
  location: string
  totalLines: number
  availableLines: number
  monthlyCapacityPcs: number
  complianceRating: string // e.g. "WRAP Gold", "BSCI A"
  efficiencyRate: number // %
  contactPerson: string
  phone: string
}

export interface QcReportItem {
  id: string
  reportNo: string
  poNumber: string
  buyer: string
  inspectionType: 'Fabric 4-Point' | 'Inline Audit' | 'Pre-Final' | 'Final Random (AQL 2.5)'
  inspectorName: string
  inspectionDate: string
  inspectedQty: number
  majorDefects: number
  minorDefects: number
  result: 'PASSED' | 'PENDING RE-INSPECTION' | 'FAILED'
  remarks: string
}

export interface PackingListSummary {
  id: string
  packingListNo: string
  poNumber: string
  buyer: string
  totalCartons: number
  totalPcs: number
  grossWeightKg: number
  netWeightKg: number
  cbmVolume: number
  status: 'Draft' | 'Verified' | 'Attached to Dispatch'
}

// 5. LOGISTICS & SHIPMENT
export interface ShipmentItem {
  id: string
  shipmentNo: string
  poNumbers: string[]
  buyer: string
  consignee: string
  destinationPort: string
  shippingLine: string
  forwarder: string
  containerNo: string
  sealNo: string
  mode: 'Ocean Freight (FCL)' | 'Ocean Freight (LCL)' | 'Air Freight'
  etd: string
  eta: string
  currentMilestone: 'Booking Confirmed' | 'Factory Stuffing' | 'Customs Cleared' | 'Vessel Departed' | 'On Water' | 'Arrived Port' | 'Delivered'
  status: 'In Transit' | 'Port Clearance' | 'Delivered' | 'Pending Docs'
  commercialInvoiceNo: string
  blNo: string
}

export interface ShippingDocument {
  id: string
  docType: 'Commercial Invoice' | 'Bill of Lading (B/L)' | 'Packing Declaration' | 'Certificate of Origin (COO)' | 'EXP Form'
  docNumber: string
  shipmentNo: string
  buyer: string
  issueDate: string
  status: 'Draft' | 'Signed' | 'Submitted to Bank' | 'Released'
}

// 6. FINANCE & ACCOUNTS (STRICTLY ALIGNED WITH USER REQUIREMENTS & STICKY NOTE)
export interface BuyerInvoiceItem {
  id: string
  invoiceNo: string
  buyer: string
  poNumber: string
  invoiceDate: string
  paymentTerms: 'LC at Sight' | 'TT 30% Adv / 70% Ship' | 'CAD' | 'Net 60 Days'
  totalAmount: number
  currency: 'USD' | 'BDT'
  paidAmount: number
  balanceDue: number
  dueDate: string
  status: 'Draft' | 'Submitted' | 'Partially Paid' | 'Settled' | 'Overdue'
}

export interface PaymentItem {
  id: string
  voucherNo: string
  category: 'Supplier Payment' | 'Salary' | 'Buyer Payment' | 'Other'
  subCategory?: 'Fabric Supplier' | 'Trim Supplier' | 'Factory CMT' | 'Payroll Disbursement' | 'Buyer Sample Receipt' | 'Buyer Bulk Payment' | 'Utilities & Rent' | 'Freight & Forwarder'
  partyName: string
  paymentType: 'Payment (Outflow)' | 'Receipt (Inflow)'
  amount: number
  currency: 'BDT' | 'USD'
  paymentMethod: 'Bank Transfer / BEFTN' | 'Letter of Credit (L/C)' | 'Cheque' | 'Cash'
  paymentDate: string
  referenceNo: string
  approvedBy?: string
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Disbursed / Realized' | 'Rejected'
  notes: string
}
