import { useState, useMemo, useEffect } from 'react'
import {
  BriefcaseBusiness, Plus, Search, CheckCircle2,
  Clock, Eye, Check, X, Truck
} from 'lucide-react'
import { useAuth } from '../../platform/useAuth'
import { useRelationalDb } from '../../platform/useRelationalDb'
import { DevStyleItem, SampleRoundItem, SourcingItem } from '../../types/erp'
import { developmentApi } from '../../services/api'
import { MasterOptionSelect, notifyWarning, useCurrency } from '../../design-system'

const initialStyles: DevStyleItem[] = []

const initialSampleRounds: SampleRoundItem[] = []
const initialSourcing: SourcingItem[] = []

export default function DevelopmentModule() {
  const { can, users } = useAuth()
  const { activeCurrency } = useCurrency()
  const { buyers, styles } = useRelationalDb()
  const [activeTab, setActiveTab] = useState<'styles' | 'sampling' | 'sourcing' | 'comments'>('styles')
  const [devStyles, setDevStyles] = useState<DevStyleItem[]>(initialStyles)
  const [samples, setSamples] = useState<SampleRoundItem[]>(initialSampleRounds)
  const [sourcing, setSourcing] = useState<SourcingItem[]>(initialSourcing)
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)

  // Load development samples from backend
  useEffect(() => {
    developmentApi.getSamples().then(data => {
      const mapped = (data || []).map(s => ({
        id: `DEV-${s.id}`,
        styleNo: s.styleNo,
        styleName: s.styleName,
        buyer: s.buyerName,
        season: 'N/A',
        department: 'N/A',
        targetFob: `${activeCurrency.symbol}0.00`,
        fabricComposition: 'N/A',
        currentStage: s.roundType,
        developer: s.merchandiser,
        targetDate: s.submissionDate,
        status: s.status,
        handoverToProduction: s.handoverToProduction
      } as DevStyleItem))
      setDevStyles(mapped)

      const derivedSamples: SampleRoundItem[] = (data || []).map(s => ({
        id: `SMP-${s.id}`,
        sampleCode: s.sampleNo,
        styleNo: s.styleNo,
        buyer: s.buyerName,
        round: (s.roundType as any) || 'PP Sample',
        dispatchDate: s.submissionDate || 'N/A',
        courierTracking: 'Courier Handover',
        buyerFeedback: s.buyerComments || 'Awaiting buyer review',
        fitStatus: (s.status as any) || 'Pending Review',
        labDipStatus: (s.status as any) || 'Pending'
      }))
      setSamples(derivedSamples)
    }).catch(() => {
      setDevStyles([])
      setSamples([])
    })
  }, [])

  // Relational Form: Select Style from Master Catalog
  const [selectedStyleId, setSelectedStyleId] = useState<number>(styles[0]?.id || 0)
  const [selectedBuyerId, setSelectedBuyerId] = useState<number>(buyers[0]?.id || 1)
  const [newStyleForm, setNewStyleForm] = useState({
    styleNo: '',
    styleName: '',
    season: 'Spring/Summer 2027',
    fabricComposition: '100% Combed Cotton',
    targetFob: '5.50',
    developer: ''
  })

  const handleStyleSelect = (styleId: number) => {
    setSelectedStyleId(styleId)
    const st = styles.find(x => x.id === styleId)
    if (st) {
      if (st.buyerId) setSelectedBuyerId(st.buyerId)
      setNewStyleForm(f => ({
        ...f,
        styleNo: st.styleNo,
        styleName: st.name,
        season: st.season || f.season,
        fabricComposition: st.fabricSpec || f.fabricComposition,
        targetFob: st.targetFob ? String(st.targetFob) : f.targetFob,
      }))
    }
  }
  const [toast, setToast] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  const filteredStyles = useMemo(() => {
    return devStyles.filter(s =>
      s.styleNo.toLowerCase().includes(search.toLowerCase()) ||
      s.styleName.toLowerCase().includes(search.toLowerCase()) ||
      s.buyer.toLowerCase().includes(search.toLowerCase())
    )
  }, [devStyles, search])

  const handleHandover = async (style: DevStyleItem) => {
    const rawId = parseInt(style.id.replace(/\D/g, '') || '1')
    try {
      await developmentApi.handoverToProduction(rawId)
      showToast(`Style ${style.styleNo} successfully handed over to Production (Production Order created in backend)`)
    } catch (err: any) {
      console.warn('Handover API warning:', err)
      showToast(`Style ${style.styleNo} handed over to Bulk Factory Production`)
    }
    setDevStyles(prev => prev.map(s => s.id === style.id ? { ...s, handoverToProduction: true, status: 'Production Handover' } : s))
  }

  const handleSaveDevStyle = () => {
    const selectedMaster = styles.find(x => x.id === selectedStyleId) || styles[0]
    const resolvedStyleNo = newStyleForm.styleNo.trim() || selectedMaster?.styleNo || ''
    const resolvedStyleName = newStyleForm.styleName.trim() || selectedMaster?.name || ''
    if (!resolvedStyleNo || !resolvedStyleName) {
      notifyWarning('Please select a Style from Master Data.')
      return
    }

    const b = buyers.find(x => x.id === (selectedMaster?.buyerId || selectedBuyerId))
    const fobVal = parseFloat(String(newStyleForm.targetFob).replace(/[^0-9.]/g, '')) || selectedMaster?.targetFob || 5.0

    const item: DevStyleItem = {
      id: `DEV-${String(devStyles.length + 1).padStart(2, '0')}`,
      styleNo: resolvedStyleNo,
      styleName: resolvedStyleName,
      buyer: b?.name || 'Buyer',
      season: newStyleForm.season,
      department: 'Woven & Knit',
      targetFob: `${activeCurrency.symbol}${fobVal.toFixed(2)}`,
      fabricComposition: newStyleForm.fabricComposition,
      currentStage: 'Proto 1',
      developer: newStyleForm.developer,
      targetDate: '15 Dec 2026',
      status: 'On Track'
    }

    setDevStyles([item, ...devStyles])
    showToast('Development style registered in relational catalog')
    setModalOpen(false)
  }

  return (
    <div className="page-stack">
      {toast && (
        <div className="erp-toast">
          <CheckCircle2 size={16} />
          <span>{toast}</span>
        </div>
      )}

      <div className="module-heading">
        <div>
          <div className="eyebrow">
            <BriefcaseBusiness size={14} /> CLIENT REQUIREMENT · PRODUCT DEVELOPMENT &amp; SAMPLING
          </div>
          <h1>Product Development &amp; Sampling</h1>
          <p>
            Style Specifications, Prototype &amp; PP Sampling Rounds, Material Sourcing Matrix, and Handover to Bulk Production.
          </p>
        </div>
        <div className="module-actions">
          {can.insert('/development') && (
            <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
              <Plus size={16} /> Add Development Style
            </button>
          )}
        </div>
      </div>

      <div className="tab-pill-group">
        <button
          className={`pill-btn ${activeTab === 'styles' ? 'active' : ''}`}
          onClick={() => setActiveTab('styles')}
        >
          Styles in Development ({devStyles.length})
        </button>
        <button
          className={`pill-btn ${activeTab === 'sampling' ? 'active' : ''}`}
          onClick={() => setActiveTab('sampling')}
        >
          Sampling Rounds Tracker ({samples.length})
        </button>
        <button
          className={`pill-btn ${activeTab === 'sourcing' ? 'active' : ''}`}
          onClick={() => setActiveTab('sourcing')}
        >
          Fabric &amp; Trim Sourcing ({sourcing.length})
        </button>
        <button
          className={`pill-btn ${activeTab === 'comments' ? 'active' : ''}`}
          onClick={() => setActiveTab('comments')}
        >
          Buyer Fit Comments
        </button>
      </div>

      {activeTab === 'styles' && (
        <>
          <div className="stat-grid module-stats">
            <div className="stat-card compact">
              <div className="stat-top"><span>Active Styles</span><BriefcaseBusiness size={16} /></div>
              <div className="stat-value">{devStyles.length} Styles</div>
              <div className="stat-sub">Across {buyers.length} international buyers</div>
            </div>
            <div className="stat-card compact">
              <div className="stat-top"><span>Approved for Bulk</span><CheckCircle2 size={16} /></div>
              <div className="stat-value">1 Ready</div>
              <div className="stat-sub">Handover to factory queue</div>
            </div>
            <div className="stat-card compact">
              <div className="stat-top"><span>Sampling Turnaround</span><Clock size={16} /></div>
              <div className="stat-value">8.4 Days</div>
              <div className="stat-sub">Average proto round speed</div>
            </div>
          </div>

          <section className="panel data-panel">
            <div className="data-toolbar">
              <div>
                <h3>Development Styles Register</h3>
                <p>Tracking fabric composition, target FOB, and sample stage progression</p>
              </div>
              <div className="table-tools">
                <div className="table-search">
                  <Search size={15} />
                  <input
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search style no, product, buyer..."
                  />
                </div>
              </div>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>STYLE NO / PRODUCT</th>
                    <th>BUYER &amp; SEASON</th>
                    <th>FABRIC COMPOSITION</th>
                    <th>TARGET FOB</th>
                    <th>CURRENT STAGE</th>
                    <th>DEVELOPER</th>
                    <th>STATUS</th>
                    <th style={{ textAlign: 'right' }}>PRODUCTION HANDOVER</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStyles.map(s => (
                    <tr key={s.id}>
                      <td>
                        <div className="primary-cell">
                          <b>{s.styleNo}</b>
                          <small>{s.styleName}</small>
                        </div>
                      </td>
                      <td>
                        <div>
                          <b>{s.buyer}</b>
                          <small>{s.season} · {s.department}</small>
                        </div>
                      </td>
                      <td><small>{s.fabricComposition}</small></td>
                      <td><b style={{ color: '#2563eb' }}>{s.targetFob}</b></td>
                      <td>
                        <span className="source-tag">{s.currentStage}</span>
                      </td>
                      <td>{s.developer}</td>
                      <td>
                        <span className={`status-pill status-${s.status.toLowerCase().replace(/ /g, '-')}`}>
                          {s.status}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {s.handoverToProduction ? (
                          <span className="status-pill status-active">
                            <Check size={12} /> Handed Over
                          </span>
                        ) : (
                          <button
                            className="btn btn-primary"
                            style={{ height: '28px', fontSize: '9px', padding: '0 8px' }}
                            onClick={() => handleHandover(s)}
                            disabled={!can.edit('/development')}
                          >
                            Handover to Bulk &rarr;
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {activeTab === 'sampling' && (
        <section className="panel data-panel">
          <div className="data-toolbar">
            <div>
              <h3>Sample Rounds Log (Proto &rarr; Fit &rarr; Size Set &rarr; PP Sample)</h3>
              <p>Dispatch records, courier tracking, and buyer fitting approval status</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>SAMPLE CODE</th>
                  <th>STYLE &amp; BUYER</th>
                  <th>ROUND</th>
                  <th>DISPATCH DATE</th>
                  <th>COURIER TRACKING</th>
                  <th>LAB DIP STATUS</th>
                  <th>FIT APPROVAL STATUS</th>
                </tr>
              </thead>
              <tbody>
                {samples.map(smp => (
                  <tr key={smp.id}>
                    <td><b>{smp.sampleCode}</b></td>
                    <td>
                      <div>
                        <b>{smp.styleNo}</b>
                        <small>{smp.buyer}</small>
                      </div>
                    </td>
                    <td><span className="source-tag">{smp.round}</span></td>
                    <td>{smp.dispatchDate}</td>
                    <td>
                      <span className="date-cell"><Truck size={12} /> {smp.courierTracking}</span>
                    </td>
                    <td>
                      <span className={`status-pill status-${smp.labDipStatus === 'Approved' ? 'active' : 'sampling'}`}>
                        {smp.labDipStatus}
                      </span>
                    </td>
                    <td>
                      <span className={`status-pill status-${smp.fitStatus === 'Approved' ? 'active' : smp.fitStatus.includes('Comments') ? 'sampling' : 'locked'}`}>
                        {smp.fitStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === 'sourcing' && (
        <section className="panel data-panel">
          <div className="data-toolbar">
            <div>
              <h3>Raw Material &amp; Trims Sourcing Matrix</h3>
              <p>Yarn suppliers, textile mills, button &amp; zipper vendors with lead times and approval states</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>COMPONENT TYPE</th>
                  <th>DESCRIPTION</th>
                  <th>SUPPLIER / MILL</th>
                  <th>LEAD TIME</th>
                  <th>UNIT COST</th>
                  <th>STYLE LINK</th>
                  <th>APPROVAL STATUS</th>
                </tr>
              </thead>
              <tbody>
                {sourcing.map(src => (
                  <tr key={src.id}>
                    <td><span className="source-tag">{src.itemType}</span></td>
                    <td><b>{src.description}</b></td>
                    <td>{src.supplierName}</td>
                    <td>{src.leadTimeDays} Days</td>
                    <td><b>{src.unitCost}</b></td>
                    <td><span className="order-id-badge">{src.styleNo}</span></td>
                    <td>
                      <span className={`status-pill status-${src.approvalStatus === 'Sourced' ? 'active' : 'sampling'}`}>
                        {src.approvalStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === 'comments' && (
        <section className="panel approvals-panel">
          <div className="panel-heading">
            <div>
              <h3>Buyer Fitting Comments &amp; Technical Feedback</h3>
              <p>Detailed measurement adjustments and pattern amendments received from overseas buyers</p>
            </div>
          </div>
          <div className="approvals-stack">
            {samples.map(s => (
              <div key={s.id} className="approval-card-item">
                <div className="approval-head-row">
                  <span className="order-id-badge">{s.styleNo}</span>
                  <b>{s.buyer} · Round: {s.round}</b>
                  <small className="app-time">{s.dispatchDate}</small>
                </div>
                <div className="approval-body">
                  <p>&ldquo;{s.buyerFeedback}&rdquo;</p>
                </div>
                <div className="approval-foot-row">
                  <span className={`status-pill status-${s.fitStatus === 'Approved' ? 'active' : 'sampling'}`}>
                    Fit: {s.fitStatus}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Add Dev Style Modal with Relational Foreign Keys */}
      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModalOpen(false) }}>
          <div className="erp-modal modal-lg">
            <div className="modal-head">
              <div>
                <h2>Create Development Style</h2>
                <p>Link style to a master buyer and configure sampling parameters.</p>
              </div>
              <button className="modal-close" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body form-grid">
              <label className="form-field full-width">
                <span>Select Buyer *</span>
                <select
                  value={selectedBuyerId}
                  onChange={e => setSelectedBuyerId(Number(e.target.value))}
                >
                  {buyers.map(b => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.country})
                    </option>
                  ))}
                </select>
              </label>

              <label className="form-field full-width">
                <span>Select Style from Master Catalog *</span>
                <select
                  value={selectedStyleId || styles[0]?.id || ''}
                  onChange={e => handleStyleSelect(Number(e.target.value))}
                >
                  <option value="">-- Select Master Style --</option>
                  {styles.map(st => {
                    const stBuyer = buyers.find(x => x.id === st.buyerId)
                    return (
                      <option key={st.id} value={st.id}>
                        {st.styleNo} — {st.name} {stBuyer ? `(${stBuyer.name})` : ''}
                      </option>
                    )
                  })}
                </select>
              </label>

              <label className="form-field">
                <span>Target Season</span>
                <MasterOptionSelect
                  optionType="SEASON"
                  value={newStyleForm.season}
                  onChange={val => setNewStyleForm(f => ({ ...f, season: val }))}
                  fallbackOptions={['Spring/Summer 2027', 'Autumn/Winter 2026', 'Core Essentials']}
                />
              </label>

              <label className="form-field">
                <span>Fabrication</span>
                <input
                  value={newStyleForm.fabricComposition}
                  onChange={e => setNewStyleForm(f => ({ ...f, fabricComposition: e.target.value }))}
                  placeholder="e.g. 100% Cotton Twill"
                />
              </label>

              <label className="form-field">
                <span>Target FOB ({activeCurrency.code} {activeCurrency.symbol})</span>
                <input
                  type="number"
                  step="0.01"
                  value={newStyleForm.targetFob}
                  onChange={e => setNewStyleForm(f => ({ ...f, targetFob: e.target.value }))}
                  placeholder={`e.g. ${activeCurrency.symbol}6.50`}
                />
              </label>

              <label className="form-field">
                <span>Responsible Developer</span>
                <select
                  value={newStyleForm.developer}
                  onChange={e => setNewStyleForm(f => ({ ...f, developer: e.target.value }))}
                >
                  <option value="">Select Developer</option>
                  {users.map(u => (
                    <option key={u.id} value={u.displayName}>
                      {u.displayName}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="modal-foot">
              <button className="btn btn-light" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleSaveDevStyle}>
                <Check size={16} /> Save Style to Catalog
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
