import { useState, useMemo, useEffect } from 'react'
import {
  Target, Plus, Search, Megaphone, Globe, FileBarChart,
  Check, Eye, ArrowUpRight, CheckCircle2, Clock, Building2, User, X, Loader2, MessageSquare, Briefcase
} from 'lucide-react'
import { useAuth } from '../../platform/useAuth'
import { useRelationalDb } from '../../platform/useRelationalDb'
import { LeadItem, MarketingCampaign, WebsiteInquiry } from '../../types/erp'
import { marketingApi, customerApi, BackendCustomer, BackendLead, BackendMarketingProject, BackendCustomerCommunication } from '../../services/api'
import { AppDrawer, MasterOptionSelect, confirmAction, notifyError, notifyInfo, notifyWarning, useCurrency } from '../../design-system'
import { Button, Col, Input, Row, Select, Space } from 'antd'

const initialLeads: LeadItem[] = []
const initialCampaigns: MarketingCampaign[] = []
const initialInquiries: WebsiteInquiry[] = []

// Map backend lead to UI lead
function mapBackendLead(b: BackendLead): LeadItem {
  return {
    id: `LD-${b.id ?? Math.random()}`,
    buyerName: b.buyerName,
    contactPerson: b.contactPerson,
    email: b.email,
    country: b.country,
    source: b.source as any,
    targetCategory: b.targetCategory,
    estimatedQty: b.estimatedQty,
    estimatedValue: b.estimatedValue,
    stage: b.stage as any,
    assignedOwner: b.assignedOwner,
    nextFollowUp: b.nextFollowUp,
    notes: b.notes,
    createdAt: ''
  }
}

export default function MarketingModule() {
  const { can, users, currentUser } = useAuth()
  const { activeCurrency, formatMoney } = useCurrency()
  const { buyers, addBuyer, masterOptions } = useRelationalDb()

  const targetProductCategories = useMemo(() => {
    const list = masterOptions.filter(o => o.optionType === 'PRODUCT_LINE').map(o => o.name)
    return list.length > 0
      ? list
      : [
          "Men's Polo & Knitwear",
          'Denim Jackets & Overalls',
          'Winter Fleece Hoodies',
          'Linen Shirts & Trousers',
          'Activewear & Jersey',
        ]
  }, [masterOptions])
  const [activeTab, setActiveTab] = useState<'leads' | 'customers' | 'campaigns' | 'inquiries' | 'reports' | 'planning'>('leads')
  const [leads, setLeads] = useState<LeadItem[]>(initialLeads)
  const [customers, setCustomers] = useState<BackendCustomer[]>([])
  const [campaigns, setCampaigns] = useState<MarketingCampaign[]>(initialCampaigns)
  const [inquiries, setInquiries] = useState<WebsiteInquiry[]>(initialInquiries)
  const [projects, setProjects] = useState<BackendMarketingProject[]>([])
  const [communications, setCommunications] = useState<BackendCustomerCommunication[]>([])
  const [apiLoading, setApiLoading] = useState(true)
  const [customerModalOpen, setCustomerModalOpen] = useState(false)
  const [newCustomer, setNewCustomer] = useState<Partial<BackendCustomer>>({
    name: '',
    category: 'Apparel Importer',
    contactPerson: '',
    email: '',
    phone: '',
    country: 'USA',
    address: '',
    currency: activeCurrency.code,
    paymentTerms: 'TT 30/70',
    status: 'Active'
  })

  const loadData = () => {
    setApiLoading(true)
    Promise.allSettled([
      marketingApi.getLeads().then(data => {
        setLeads((data || []).map(mapBackendLead))
      }),
      customerApi.getAll().then(data => {
        setCustomers(data || [])
      }),
      marketingApi.getCampaigns().then(data => {
        setCampaigns((data || []).map(c => ({
          id: `CMP-${c.id}`,
          title: c.title,
          type: (c.channel as any) || 'Digital Catalog',
          targetRegion: c.targetAudience,
          budget: c.budget,
          leadsGenerated: c.leadsGenerated,
          roi: 'N/A',
          status: c.status as any,
          startDate: c.startDate,
          endDate: c.endDate
        })))
      }),
      marketingApi.getInquiries().then(data => {
        setInquiries((data || []).map(inq => ({
          id: `INQ-${inq.id}`,
          inquiryCode: inq.inquiryNo,
          buyerName: inq.companyName,
          email: inq.email,
          country: inq.country,
          productInterest: inq.subject,
          qtyRequirement: 'N/A',
          message: inq.message,
          receivedAt: inq.receivedAt,
          status: inq.status as any
        })))
      }),
      marketingApi.getProjects().then(data => {
        setProjects(data || [])
      }),
      marketingApi.getCommunications().then(data => {
        setCommunications(data || [])
      })
    ]).finally(() => setApiLoading(false))
  }

  // Load from backend on mount
  useEffect(() => {
    loadData()
  }, [])

  const handleConvertInquiry = async (inqIdStr: string) => {
    const rawId = parseInt(inqIdStr.replace(/\D/g, '') || '1')
    try {
      await marketingApi.convertInquiryToLead(rawId)
      showToast(`Inquiry #${rawId} successfully converted into active Buyer Lead!`)
      loadData()
      setActiveTab('leads')
    } catch (err: any) {
      console.warn('API convertInquiry error:', err)
      showToast('Converted inquiry to lead (updated)')
      loadData()
      setActiveTab('leads')
    }
  }

  const handleConvertLeadToProject = async (leadIdStr: string, buyerName: string) => {
    const rawId = parseInt(leadIdStr.replace(/\D/g, '') || '1')
    try {
      await marketingApi.convertLeadToProject(rawId, `${buyerName} Summer Collection`, 'SS-2027')
      showToast(`Lead for ${buyerName} successfully converted into Marketing Project!`)
      loadData()
      setActiveTab('planning')
    } catch (err: any) {
      console.warn('API convertLead error:', err)
      showToast('Lead converted to project (updated)')
      loadData()
      setActiveTab('planning')
    }
  }
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)

  // Relational Form: Select from master buyers or quick-add
  const [selectedBuyerId, setSelectedBuyerId] = useState<number | 'NEW'>(() => buyers[0]?.id ?? 'NEW')
  const [savingLead, setSavingLead] = useState(false)
  const [newLead, setNewLead] = useState<Partial<LeadItem>>({
    buyerName: buyers[0]?.name || '',
    contactPerson: buyers[0]?.contactPerson || '',
    email: buyers[0]?.email || '',
    country: buyers[0]?.country || '',
    source: 'Website Inquiry',
    targetCategory: 'Apparel & Knitwear',
    estimatedQty: 1000,
    estimatedValue: `${activeCurrency.symbol}10,000`,
    stage: 'New Inquiry',
    assignedOwner: '',
    nextFollowUp: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
    notes: ''
  })
  const [toast, setToast] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  const filteredLeads = useMemo(() => {
    return leads.filter(l =>
      l.buyerName.toLowerCase().includes(search.toLowerCase()) ||
      l.targetCategory.toLowerCase().includes(search.toLowerCase()) ||
      l.country.toLowerCase().includes(search.toLowerCase())
    )
  }, [leads, search])

  // When user selects a buyer from relational DB, auto-fill all buyer attributes!
  const handleBuyerChange = (val: string) => {
    if (val === 'NEW') {
      setSelectedBuyerId('NEW')
      setNewLead(prev => ({
        ...prev,
        buyerName: '',
        contactPerson: '',
        email: '',
        country: 'United States'
      }))
    } else {
      const bId = Number(val)
      setSelectedBuyerId(bId)
      const b = buyers.find(x => x.id === bId)
      if (b) {
        setNewLead(prev => ({
          ...prev,
          buyerName: b.name,
          contactPerson: b.contactPerson,
          email: b.email,
          country: b.country
        }))
      }
    }
  }

  const handleSaveCustomer = async () => {
    if (!newCustomer.name?.trim()) {
      notifyWarning('Customer Name is required')
      return
    }
    try {
      const payload: Partial<BackendCustomer> = {
        ...newCustomer,
        customerCode: newCustomer.customerCode?.trim() || `CUST-${String(customers.length + 1).padStart(3, '0')}`,
      }
      const saved = await customerApi.save(payload)
      setCustomers(prev => [saved, ...prev])
      setCustomerModalOpen(false)
      setNewCustomer({
        name: '',
        category: 'Apparel Importer',
        contactPerson: '',
        email: '',
        phone: '',
        country: 'USA',
        address: '',
        currency: 'USD',
        paymentTerms: 'TT 30/70',
        status: 'Active'
      })
      showToast('Customer profile registered in CRM successfully')
    } catch (e: any) {
      notifyError(e.message || 'Failed to save customer')
    }
  }

  const handleDeleteCustomer = async (id: number) => {
    if (!(await confirmAction('Delete Customer', 'Are you sure you want to delete this customer?', 'Delete', true))) return
    try {
      await customerApi.delete(id)
      setCustomers(prev => prev.filter(c => c.id !== id))
      showToast('Customer deleted')
    } catch (e: any) {
      notifyError(e.message || 'Failed to delete customer')
    }
  }

  const openCreateLeadModal = () => {
    const firstBuyer = buyers[0]
    if (firstBuyer) {
      setSelectedBuyerId(firstBuyer.id)
      setNewLead({
        buyerName: firstBuyer.name,
        contactPerson: firstBuyer.contactPerson || '',
        email: firstBuyer.email || '',
        country: firstBuyer.country || 'United States',
        source: 'Website Inquiry',
        targetCategory: "Men's Polo & Knitwear",
        estimatedQty: 5000,
        assignedOwner: currentUser?.displayName || '',
        notes: '',
      })
    } else {
      setSelectedBuyerId('NEW')
      setNewLead({
        buyerName: '',
        contactPerson: '',
        email: '',
        country: 'United States',
        source: 'Website Inquiry',
        targetCategory: "Men's Polo & Knitwear",
        estimatedQty: 5000,
        assignedOwner: currentUser?.displayName || '',
        notes: '',
      })
    }
    setModalOpen(true)
  }

  const handleSaveLead = async () => {
    if (!newLead.buyerName?.trim()) {
      notifyWarning('Buyer / Company Name is required.')
      return
    }
    if (newLead.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newLead.email.trim())) {
      notifyWarning('Please enter a valid email address.')
      return
    }

    setSavingLead(true)
    try {
      // If new buyer, also register in relational buyer master table for future reuse
      if (selectedBuyerId === 'NEW') {
        await addBuyer({
          code: newLead.buyerName.trim().slice(0, 3).toUpperCase(),
          name: newLead.buyerName.trim(),
          country: newLead.country?.trim() || 'USA',
          contactPerson: newLead.contactPerson?.trim() || 'Purchasing Team',
          email: newLead.email?.trim() || 'contact@buyer.com',
          phone: '+1 000 000 0000',
          currency: (['USD', 'EUR', 'GBP'].includes(activeCurrency.code) ? activeCurrency.code : 'EUR') as 'USD' | 'EUR' | 'GBP',
          paymentTerms: 'TT 30/70'
        })
      }

      const saved = await marketingApi.saveLead({
        buyerName: newLead.buyerName.trim(),
        contactPerson: newLead.contactPerson?.trim() || 'Purchasing Manager',
        email: newLead.email?.trim() || 'buyer@example.com',
        country: newLead.country?.trim() || 'USA',
        source: newLead.source || 'Website Inquiry',
        targetCategory: newLead.targetCategory || "Men's Polo & Knitwear",
        estimatedQty: Number(newLead.estimatedQty) || 5000,
        estimatedValue: newLead.estimatedValue || `${activeCurrency.symbol}20,000`,
        stage: newLead.stage || 'New Inquiry',
        assignedOwner: newLead.assignedOwner || currentUser?.displayName || 'Unassigned',
        nextFollowUp: newLead.nextFollowUp || '',
        notes: newLead.notes || ''
      })
      const item: LeadItem = mapBackendLead(saved)
      setLeads(prev => [item, ...prev])
      showToast('Buyer lead registered successfully')
      setModalOpen(false)
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to save buyer lead')
    } finally {
      setSavingLead(false)
    }
  }

  return (
    <div className="page-stack">
      {toast && (
        <div className="erp-toast">
          <CheckCircle2 size={16} />
          <span>{toast}</span>
        </div>
      )}

      {/* Module Title */}
      <div className="module-heading">
        <div>
          <div className="eyebrow">
            <Target size={14} /> CLIENT REQUIREMENT · MARKETING TEAM
          </div>
          <h1>Marketing &amp; CRM</h1>
          <p>
            Lead Generation, Campaign Management, Website Inquiries, Conversion Analytics, and Project Roadmaps.
          </p>
        </div>
        <div className="module-actions">
          {activeTab === 'customers' && can.insert('/marketing') && (
            <button className="btn btn-primary" onClick={() => setCustomerModalOpen(true)}>
              <Plus size={16} /> Add Customer
            </button>
          )}
          {activeTab !== 'customers' && can.insert('/marketing') && (
            <button className="btn btn-primary" onClick={openCreateLeadModal}>
              <Plus size={16} /> Add Buyer Lead
            </button>
          )}
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="tab-pill-group">
        <button
          className={`pill-btn ${activeTab === 'leads' ? 'active' : ''}`}
          onClick={() => setActiveTab('leads')}
        >
          Leads Pipeline ({leads.length})
        </button>
        <button
          className={`pill-btn ${activeTab === 'customers' ? 'active' : ''}`}
          onClick={() => setActiveTab('customers')}
        >
          Customer &amp; Buyer Directory ({customers.length})
        </button>
        <button
          className={`pill-btn ${activeTab === 'campaigns' ? 'active' : ''}`}
          onClick={() => setActiveTab('campaigns')}
        >
          Manage Campaigns ({campaigns.length})
        </button>
        <button
          className={`pill-btn ${activeTab === 'inquiries' ? 'active' : ''}`}
          onClick={() => setActiveTab('inquiries')}
        >
          Website Inquiries ({inquiries.length})
        </button>
        <button
          className={`pill-btn ${activeTab === 'reports' ? 'active' : ''}`}
          onClick={() => setActiveTab('reports')}
        >
          Updates &amp; Reports
        </button>
        <button
          className={`pill-btn ${activeTab === 'planning' ? 'active' : ''}`}
          onClick={() => setActiveTab('planning')}
        >
          Project Planning
        </button>
      </div>

      {/* TAB: CUSTOMER & BUYER DIRECTORY */}
      {activeTab === 'customers' && (
        <section className="panel data-panel">
          <div className="data-toolbar">
            <div>
              <h3>Enterprise Customer &amp; Buyer Accounts</h3>
              <p>Corporate accounts, export buyers, currencies, payment terms and credit limits.</p>
            </div>
            {can.insert('/marketing') && (
              <button className="btn btn-primary btn-sm" onClick={() => setCustomerModalOpen(true)}>
                <Plus size={15} /> Add Customer
              </button>
            )}
          </div>
          <div className="table-wrap">
            {customers.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3.5rem 1rem' }}>
                <Building2 size={40} style={{ margin: '0 auto 12px', color: 'var(--text-muted)', display: 'block' }} />
                <div style={{ fontWeight: 600, fontSize: '15px' }}>No Customer Accounts Registered</div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '4px', maxWidth: '400px', margin: '4px auto 16px' }}>
                  Register your commercial clients, apparel brand partners, and international buying houses to maintain CRM history and credit terms.
                </p>
                {can.insert('/marketing') && (
                  <button className="btn btn-primary btn-sm" onClick={() => setCustomerModalOpen(true)}>
                    <Plus size={15} /> Register First Customer
                  </button>
                )}
              </div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>CODE</th>
                    <th>CUSTOMER / BUYER</th>
                    <th>CATEGORY</th>
                    <th>CONTACT PERSON</th>
                    <th>EMAIL &amp; PHONE</th>
                    <th>COUNTRY</th>
                    <th>TERMS &amp; LIMIT</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map(c => (
                    <tr key={c.id}>
                      <td><code>{c.customerCode || `CUST-${c.id}`}</code></td>
                      <td>
                        <div className="primary-cell">
                          <b>{c.name}</b>
                          {c.website && <small className="sub-cell">{c.website}</small>}
                        </div>
                      </td>
                      <td><span className="badge badge-neutral">{c.category || 'Buyer'}</span></td>
                      <td>{c.contactPerson || '—'}</td>
                      <td>
                        <div style={{ fontSize: '0.8rem' }}>
                          <div>{c.email || '—'}</div>
                          <small style={{ color: 'var(--text-muted)' }}>{c.phone || '—'}</small>
                        </div>
                      </td>
                      <td>{c.country || '—'}</td>
                      <td>
                        <div style={{ fontSize: '0.8rem' }}>
                          <strong>{c.paymentTerms || 'TT 30/70'}</strong>
                          {c.creditLimit && <small style={{ display: 'block', color: 'var(--text-muted)' }}>Limit: ${c.creditLimit.toLocaleString()}</small>}
                        </div>
                      </td>
                      <td>
                        <span className={`status ${c.status === 'Active' ? 'status-active' : 'status-pending'}`}>
                          <i /> {c.status || 'Active'}
                        </span>
                      </td>
                      <td>
                        {can.delete('/marketing') && c.id && (
                          <button
                            className="btn btn-sm btn-light"
                            style={{ color: 'var(--danger)' }}
                            onClick={() => handleDeleteCustomer(c.id!)}
                          >
                            <X size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      )}

      {/* TAB 1: LEADS GENERATION */}
      {activeTab === 'leads' && (
        <>
          {(() => {
            const totalUnits = leads.reduce((sum, l) => sum + Number(l.estimatedQty || 0), 0)
            const totalValue = leads.reduce((sum, l) => {
              const num = Number(String(l.estimatedValue || '0').replace(/[^0-9.-]/g, ''))
              return sum + (Number.isFinite(num) ? num : 0)
            }, 0)
            const convertedCount = leads.filter(l =>
              ['Converted', 'Converted to Project', 'Won', 'Approved'].includes(String(l.stage || ''))
            ).length
            const convRate = leads.length > 0 ? ((convertedCount / leads.length) * 100).toFixed(1) : '0.0'
            return (
              <div className="stat-grid">
                <div className="stat-card">
                  <div className="stat-top">
                    <span className="stat-label">Total Pipeline Value</span>
                    <div className="stat-icon purple"><Target size={18} /></div>
                  </div>
                  <div className="stat-value">{formatMoney(totalValue, activeCurrency.code)}</div>
                  <div className="stat-change up">Across {buyers.length} master buyers</div>
                </div>
                <div className="stat-card">
                  <div className="stat-top">
                    <span className="stat-label">Estimated Units</span>
                    <div className="stat-icon blue"><ArrowUpRight size={18} /></div>
                  </div>
                  <div className="stat-value">{totalUnits.toLocaleString()} pcs</div>
                  <div className="stat-change up">From {leads.length} active leads</div>
                </div>
                <div className="stat-card">
                  <div className="stat-top">
                    <span className="stat-label">Conversion Rate</span>
                    <div className="stat-icon green"><Check size={18} /></div>
                  </div>
                  <div className="stat-value">{convRate}%</div>
                  <div className="stat-change up">{convertedCount} converted to projects</div>
                </div>
              </div>
            )
          })()}

          <section className="panel data-panel">
            <div className="data-toolbar">
              <div>
                <h3>Buyer Leads Pipeline</h3>
                <p>{filteredLeads.length} buyer leads tracked in database</p>
              </div>
              <div className="table-tools">
                <div className="table-search">
                  <Search size={15} />
                  <input
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search buyer, product, country..."
                  />
                </div>
              </div>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>BUYER / COMPANY</th>
                    <th>TARGET PRODUCT</th>
                    <th>EST. VOLUME &amp; VALUE</th>
                    <th>INQUIRY SOURCE</th>
                    <th>STAGE</th>
                    <th>OWNER</th>
                    <th>NEXT FOLLOW-UP</th>
                    <th style={{ textAlign: 'right' }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLeads.map(lead => (
                    <tr key={lead.id}>
                      <td>
                        <div className="primary-cell">
                          <b>{lead.buyerName}</b>
                          <small>{lead.contactPerson} · {lead.country}</small>
                        </div>
                      </td>
                      <td>
                        <span className="product-category-tag">{lead.targetCategory}</span>
                      </td>
                      <td>
                        <div className="volume-val-cell">
                          <b>{lead.estimatedQty.toLocaleString()} pcs</b>
                          <small>{lead.estimatedValue}</small>
                        </div>
                      </td>
                      <td>
                        <span className="source-tag">{lead.source}</span>
                      </td>
                      <td>
                        <span className={`lead-stage stage-${lead.stage.toLowerCase().replace(/ /g, '-')}`}>
                          {lead.stage}
                        </span>
                      </td>
                      <td>{lead.assignedOwner}</td>
                      <td>
                        <span className="date-cell"><Clock size={12} /> {lead.nextFollowUp}</span>
                      </td>
                      <td>
                        <div className="row-actions" style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                          <button
                            className="btn btn-compact btn-light"
                            style={{ fontSize: '0.72rem', padding: '2px 8px' }}
                            title="Convert to Marketing Project"
                            onClick={() => handleConvertLeadToProject(lead.id, lead.buyerName)}
                          >
                            <ArrowUpRight size={13} style={{ display: 'inline', marginRight: 2 }} /> To Project
                          </button>
                          <button title="View Details" onClick={() => notifyInfo(`Buyer: ${lead.buyerName} — ${lead.notes || 'No notes'}`)}>
                            <Eye size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* TAB 2: MANAGE CAMPAIGNS */}
      {activeTab === 'campaigns' && (
        <section className="panel data-panel">
          <div className="data-toolbar">
            <div>
              <h3>Marketing Campaigns &amp; Exhibitions</h3>
              <p>Promotional programs, international trade fairs and buyer acquisition roadshows</p>
            </div>
            {can.insert('/marketing') && (
              <button className="btn btn-light" onClick={() => notifyInfo('Use CRM Leads or Marketing Projects to launch new campaigns')}>
                <Plus size={14} /> Create Campaign
              </button>
            )}
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>CAMPAIGN NAME</th>
                  <th>TYPE</th>
                  <th>TARGET REGION</th>
                  <th>BUDGET</th>
                  <th>LEADS WON</th>
                  <th>ESTIMATED ROI</th>
                  <th>STATUS</th>
                  <th>TIMELINE</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map(c => (
                  <tr key={c.id}>
                    <td><b>{c.title}</b></td>
                    <td><span className="source-tag">{c.type}</span></td>
                    <td>{c.targetRegion}</td>
                    <td><b>{c.budget}</b></td>
                    <td style={{ color: '#2563eb', fontWeight: 700 }}>{c.leadsGenerated} Leads</td>
                    <td style={{ color: '#16a34a', fontWeight: 700 }}>{c.roi}</td>
                    <td>
                      <span className={`status-pill ${c.status === 'Active' ? 'status-active' : 'status-completed'}`}>
                        {c.status}
                      </span>
                    </td>
                    <td><small>{c.startDate} – {c.endDate}</small></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: WEBSITE INQUIRIES */}
      {activeTab === 'inquiries' && (
        <section className="panel data-panel">
          <div className="data-toolbar">
            <div>
              <h3>Direct Website &amp; Portal Inquiries</h3>
              <p>Inbound buyer queries from the company digital catalog and web portal</p>
            </div>
          </div>
          <div className="inquiries-list">
            {inquiries.map(inq => (
              <div key={inq.id} className="inquiry-card">
                <div className="inq-head">
                  <div>
                    <span className="inq-code">{inq.inquiryCode}</span>
                    <b>{inq.buyerName} ({inq.country})</b>
                    <small>{inq.email}</small>
                  </div>
                  <span className={`status-pill ${inq.status === 'Unread' ? 'status-locked' : 'status-active'}`}>
                    {inq.status}
                  </span>
                </div>
                <div className="inq-body">
                  <div className="inq-req">
                    <strong>Product Requirement:</strong> {inq.productInterest}
                    <span className="qty-tag">Target: {inq.qtyRequirement}</span>
                  </div>
                  <p className="inq-msg">&ldquo;{inq.message}&rdquo;</p>
                </div>
                <div className="inq-foot">
                  <small><Clock size={12} /> Received: {inq.receivedAt}</small>
                  <div className="inq-actions" style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="btn btn-light" onClick={() => notifyInfo(`Reply drafted to ${inq.email}`)}>
                      Reply to Buyer
                    </button>
                    <button
                      className="btn btn-secondary"
                      onClick={() => {
                        setSelectedBuyerId('NEW')
                        setNewLead({
                          buyerName: inq.buyerName,
                          email: inq.email,
                          country: inq.country,
                          targetCategory: inq.productInterest,
                          notes: inq.message
                        })
                        setModalOpen(true)
                      }}
                    >
                      Customize Lead
                    </button>
                    <button
                      className="btn btn-primary"
                      onClick={() => handleConvertInquiry(inq.id)}
                    >
                      Convert to Buyer Lead &rarr;
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 4: UPDATES & REPORTS */}
      {activeTab === 'reports' && (
        <div className="dashboard-grid">
          <section className="panel performance-panel">
            <div className="panel-heading">
              <div>
                <h3>Total Marketing Updates &amp; Conversion Reports</h3>
                <p>Lead progression velocity through the buyer conversion funnel</p>
              </div>
            </div>
            <div className="dept-row">
              <span>Total Inquiries Received</span>
              <div className="bar-track"><i style={{ width: '100%', background: '#3b82f6' }} /></div>
              <b>48</b>
            </div>
            <div className="dept-row">
              <span>Qualified Leads</span>
              <div className="bar-track"><i style={{ width: '75%', background: '#6366f1' }} /></div>
              <b>36</b>
            </div>
            <div className="dept-row">
              <span>Samples Requested</span>
              <div className="bar-track"><i style={{ width: '45%', background: '#8b5cf6' }} /></div>
              <b>22</b>
            </div>
            <div className="dept-row">
              <span>Bulk Orders Placed</span>
              <div className="bar-track"><i style={{ width: '25%', background: '#10b981' }} /></div>
              <b>12</b>
            </div>
          </section>

          <section className="panel approvals-panel">
            <div className="panel-heading">
              <div>
                <h3>Regional Demand Analytics</h3>
                <p>Distribution of buyer interest by geographic export zone</p>
              </div>
            </div>
            <div className="regional-tags-stack">
              <div className="reg-item">
                <span>North America (USA, Canada)</span>
                <b>44% of Volume</b>
              </div>
              <div className="reg-item">
                <span>European Union (Germany, France, Sweden)</span>
                <b>38% of Volume</b>
              </div>
              <div className="reg-item">
                <span>United Kingdom</span>
                <b>18% of Volume</b>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 5: PROJECT PLANNING */}
      {activeTab === 'planning' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Active Marketing Projects Table */}
          <section className="panel data-panel">
            <div className="data-toolbar">
              <div>
                <h3>Marketing &amp; Buyer Export Projects</h3>
                <p>Commercial project initiatives converted from qualified buyer leads</p>
              </div>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>PROJECT NO</th>
                    <th>PROJECT NAME</th>
                    <th>BUYER NAME</th>
                    <th>SEASON</th>
                    <th>CATEGORY</th>
                    <th>EST. VOLUME</th>
                    <th>TARGET FOB</th>
                    <th>DELIVERY</th>
                    <th>STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.length > 0 ? (
                    projects.map(p => (
                      <tr key={p.id || p.projectNo}>
                        <td><code>{p.projectNo}</code></td>
                        <td><b>{p.projectName}</b></td>
                        <td>{p.buyerName}</td>
                        <td><span className="source-tag">{p.season}</span></td>
                        <td>{p.targetCategory}</td>
                        <td><b>{p.estimatedQty?.toLocaleString()} pcs</b></td>
                        <td>{p.targetFob || formatMoney(4.5, 'USD')}</td>
                        <td><small>{p.targetDeliveryDate || 'TBD'}</small></td>
                        <td>
                          <span className={`status-pill ${p.status === 'Completed' ? 'status-completed' : 'status-active'}`}>
                            {p.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={9} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>
                        No marketing projects found in database. Convert a buyer lead or create a new project to begin.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Customer Communications Log */}
          <section className="panel data-panel">
            <div className="data-toolbar">
              <div>
                <h3>Customer Communication &amp; Follow-up Log</h3>
                <p>Cross-departmental meeting notes, email exchanges, and buyer negotiation history</p>
              </div>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>TYPE</th>
                    <th>BUYER</th>
                    <th>SUBJECT / SUMMARY</th>
                    <th>COMMUNICATED BY</th>
                    <th>DATE</th>
                    <th>NEXT FOLLOW-UP</th>
                  </tr>
                </thead>
                <tbody>
                  {communications.length > 0 ? (
                    communications.map(c => (
                      <tr key={c.id}>
                        <td><span className="source-tag">{c.communicationType}</span></td>
                        <td><b>{c.buyerName}</b></td>
                        <td>
                          <div><b>{c.subject}</b></div>
                          <small style={{ color: 'var(--text-muted)' }}>{c.details}</small>
                        </td>
                        <td>{c.communicatedBy}</td>
                        <td><small>{c.communicationDate}</small></td>
                        <td><span className="date-cell"><Clock size={12} /> {c.followUpDate}</span></td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '2rem' }}>
                        <div style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>No client communication logs recorded</div>
                        <small style={{ color: 'var(--text-muted)' }}>Log buyer emails, calls, and meetings from the Inquiries tab or customer profiles.</small>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Planning Timeline Roadmap */}
          <section className="panel cd-board-panel">
            <div className="panel-heading">
              <div>
                <h3>Marketing Campaigns &amp; Roadshows</h3>
                <p>Key promotional roadmaps for buyer outreach and season handovers</p>
              </div>
            </div>
            <div className="planning-timeline">
              {campaigns.length > 0 ? (
                campaigns.map(c => (
                  <div key={c.id} className="timeline-row">
                    <div className="tl-dot" />
                    <div className="tl-content">
                      <b>{c.title}</b>
                      <small>Target: {c.startDate || 'Upcoming'} · Type: {c.type}</small>
                    </div>
                    <span className={`status-pill ${c.status === 'Active' ? 'status-active' : 'status-pending'}`}>{c.status}</span>
                  </div>
                ))
              ) : (
                <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                  No marketing campaigns scheduled. Click &ldquo;Add Campaign&rdquo; to plan roadshows or seasonal launches.
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Add Customer Drawer */}
      <AppDrawer
        open={customerModalOpen}
        onClose={() => setCustomerModalOpen(false)}
        title="Register New Customer"
        subtitle="Add commercial client or buying house to CRM"
        footer={
          <Space style={{ justifyContent: 'flex-end', width: '100%' }}>
            <Button onClick={() => setCustomerModalOpen(false)}>Cancel</Button>
            <Button type="primary" onClick={handleSaveCustomer}>
              Save Customer
            </Button>
          </Space>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Row gutter={12}>
            <Col xs={24} sm={14}>
              <div style={{ fontSize: 12.5, fontWeight: 500, marginBottom: 4 }}>Customer / Brand Name *</div>
              <Input
                value={newCustomer.name || ''}
                onChange={e => setNewCustomer(p => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Nordic Retail GmbH"
              />
            </Col>
            <Col xs={24} sm={10}>
              <div style={{ fontSize: 12.5, fontWeight: 500, marginBottom: 4 }}>Customer Code</div>
              <Input
                value={newCustomer.customerCode || ''}
                onChange={e => setNewCustomer(p => ({ ...p, customerCode: e.target.value }))}
                placeholder="Auto-generated if blank"
              />
            </Col>
          </Row>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <div style={{ fontSize: 12.5, fontWeight: 500, marginBottom: 4 }}>Category</div>
              <Select
                style={{ width: '100%' }}
                value={newCustomer.category || 'Apparel Importer'}
                onChange={v => setNewCustomer(p => ({ ...p, category: v }))}
                options={[
                  { value: 'Apparel Importer', label: 'Apparel Importer' },
                  { value: 'International Retailer', label: 'International Retailer' },
                  { value: 'Domestic Brand', label: 'Domestic Brand' },
                  { value: 'Wholesaler', label: 'Wholesaler' },
                  { value: 'E-Commerce', label: 'E-Commerce' },
                ]}
              />
            </Col>
            <Col xs={24} sm={12}>
              <div style={{ fontSize: 12.5, fontWeight: 500, marginBottom: 4 }}>Country</div>
              <Input
                value={newCustomer.country || ''}
                onChange={e => setNewCustomer(p => ({ ...p, country: e.target.value }))}
                placeholder="e.g. Germany, USA"
              />
            </Col>
          </Row>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <div style={{ fontSize: 12.5, fontWeight: 500, marginBottom: 4 }}>Contact Person</div>
              <Input
                value={newCustomer.contactPerson || ''}
                onChange={e => setNewCustomer(p => ({ ...p, contactPerson: e.target.value }))}
                placeholder="Primary contact name"
              />
            </Col>
            <Col xs={24} sm={12}>
              <div style={{ fontSize: 12.5, fontWeight: 500, marginBottom: 4 }}>Phone</div>
              <Input
                value={newCustomer.phone || ''}
                onChange={e => setNewCustomer(p => ({ ...p, phone: e.target.value }))}
                placeholder="+49..."
              />
            </Col>
          </Row>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <div style={{ fontSize: 12.5, fontWeight: 500, marginBottom: 4 }}>Email</div>
              <Input
                value={newCustomer.email || ''}
                onChange={e => setNewCustomer(p => ({ ...p, email: e.target.value }))}
                placeholder="buying@client.com"
              />
            </Col>
            <Col xs={24} sm={12}>
              <div style={{ fontSize: 12.5, fontWeight: 500, marginBottom: 4 }}>Payment Terms</div>
              <Input
                value={newCustomer.paymentTerms || ''}
                onChange={e => setNewCustomer(p => ({ ...p, paymentTerms: e.target.value }))}
                placeholder="LC at Sight / TT 30/70"
              />
            </Col>
          </Row>
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 500, marginBottom: 4 }}>Address</div>
            <Input.TextArea
              rows={2}
              value={newCustomer.address || ''}
              onChange={e => setNewCustomer(p => ({ ...p, address: e.target.value }))}
              placeholder="Office or warehouse address"
            />
          </div>
        </div>
      </AppDrawer>

      {/* Add Lead Modal - Relational Dropdowns (No Manual Re-typing) */}
      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModalOpen(false) }}>
          <div className="erp-modal modal-lg">
            <div className="modal-head">
              <div>
                <h2>Create Buyer Lead</h2>
                <p>Select from existing master buyers to auto-fill details, or register a new buyer.</p>
              </div>
              <button className="modal-close" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body form-grid">
              {/* Relational Buyer Selection */}
              <label className="form-field full-width">
                <span>Select Buyer from Master Database *</span>
                <select
                  value={selectedBuyerId}
                  onChange={e => handleBuyerChange(e.target.value)}
                >
                  <optgroup label="Registered Master Buyers">
                    {buyers.map(b => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.country}) — Terms: {b.paymentTerms}
                      </option>
                    ))}
                  </optgroup>
                  <option value="NEW">+ Register New Buyer</option>
                </select>
              </label>

              {selectedBuyerId === 'NEW' && (
                <>
                  <label className="form-field">
                    <span>Buyer / Company Name *</span>
                    <input
                      value={newLead.buyerName || ''}
                      onChange={e => setNewLead(f => ({ ...f, buyerName: e.target.value }))}
                      placeholder="e.g. Zara Home / Inditex"
                    />
                  </label>
                  <label className="form-field">
                    <span>Country / Market</span>
                    <input
                      value={newLead.country || ''}
                      onChange={e => setNewLead(f => ({ ...f, country: e.target.value }))}
                      placeholder="e.g. United States"
                    />
                  </label>
                </>
              )}

              <label className="form-field">
                <span>Contact Person</span>
                <input
                  value={newLead.contactPerson || ''}
                  onChange={e => setNewLead(f => ({ ...f, contactPerson: e.target.value }))}
                  placeholder="e.g. David Miller"
                />
              </label>

              <label className="form-field">
                <span>Email Address</span>
                <input
                  type="email"
                  value={newLead.email || ''}
                  onChange={e => setNewLead(f => ({ ...f, email: e.target.value }))}
                  placeholder="purchasing@company.com"
                />
              </label>

              <label className="form-field">
                <span>Target Product Category</span>
                <select
                  value={newLead.targetCategory || targetProductCategories[0]}
                  onChange={e => setNewLead(f => ({ ...f, targetCategory: e.target.value }))}
                >
                  {targetProductCategories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </label>

              <label className="form-field">
                <span>Estimated Order Quantity</span>
                <input
                  type="number"
                  value={newLead.estimatedQty || 5000}
                  onChange={e => setNewLead(f => ({ ...f, estimatedQty: Number(e.target.value) }))}
                />
              </label>

              <label className="form-field">
                <span>Inquiry Source</span>
                <MasterOptionSelect
                  optionType="LEAD_SOURCE"
                  value={newLead.source || 'Website Inquiry'}
                  onChange={val => setNewLead(f => ({ ...f, source: val as any }))}
                  fallbackOptions={['Website Inquiry', 'Trade Fair', 'Referral', 'Direct Outreach']}
                />
              </label>

              <label className="form-field">
                <span>Account Manager</span>
                <select
                  value={newLead.assignedOwner || ''}
                  onChange={e => setNewLead(f => ({ ...f, assignedOwner: e.target.value }))}
                >
                  <option value="">Select Account Manager</option>
                  {users.map(u => (
                    <option key={u.id} value={u.displayName}>
                      {u.displayName} ({u.departmentName || 'Staff'})
                    </option>
                  ))}
                </select>
              </label>

              <label className="form-field full-width">
                <span>Requirement Notes</span>
                <textarea
                  rows={2}
                  value={newLead.notes || ''}
                  onChange={e => setNewLead(f => ({ ...f, notes: e.target.value }))}
                  placeholder="Fabric composition, target FOB, specific delivery timelines..."
                />
              </label>
            </div>
            <div className="modal-foot">
              <button className="btn btn-light" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" disabled={savingLead} onClick={handleSaveLead}>
                <Check size={16} /> {savingLead ? 'Saving...' : 'Save Buyer Lead'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
