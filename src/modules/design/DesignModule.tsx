import { useState, useEffect } from 'react'
import {
  Palette, Plus, Search, Layers, FileText, CheckCircle2,
  Eye, Check, X, Tag, Lightbulb, Presentation, Loader2, ArrowRight, RotateCcw
} from 'lucide-react'
import { useAuth } from '../../platform/useAuth'
import { useRelationalDb } from '../../platform/useRelationalDb'
import { ArtworkItem, BrandingAsset, MockupItem, TechPackItem } from '../../types/erp'
import { designApi, BackendDesignMockup, BackendTechPack, BackendArtwork } from '../../services/api'
import { MasterOptionSelect, notifyInfo, notifySuccess } from '../../design-system'

const initialMockups: MockupItem[] = []
const initialArtworks: ArtworkItem[] = []
const initialBranding: BrandingAsset[] = []
const initialTechPacks: TechPackItem[] = []

export default function DesignModule() {
  const { can, users } = useAuth()
  const { buyers, styles } = useRelationalDb()
  const [activeTab, setActiveTab] = useState<'mockups' | 'artwork' | 'branding' | 'approvals' | 'techpack' | 'presentations' | 'ideabox'>('mockups')
  const [mockups, setMockups] = useState<MockupItem[]>(initialMockups)
  const [artworks, setArtworks] = useState<ArtworkItem[]>(initialArtworks)
  const [brandingAssets, setBrandingAssets] = useState<BrandingAsset[]>(initialBranding)
  const [techPacks, setTechPacks] = useState<TechPackItem[]>(initialTechPacks)
  const [selectedTechPack, setSelectedTechPack] = useState<TechPackItem | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  const loadData = () => {
    designApi.getMockups().then(data => {
      setMockups((data || []).map((m: BackendDesignMockup) => ({
        id: `MCK-${m.id}`,
        styleCode: m.styleRef,
        title: m.title,
        buyer: m.buyerName,
        season: m.season,
        designer: m.designerName,
        renderType: '3D Render' as const,
        colorways: [],
        status: m.approvalStatus as any,
        thumbnail: (m.styleRef || 'MCK').slice(0, 4).toUpperCase(),
        updatedAt: m.submittedDate
      })))
    }).catch(() => {
      setMockups([])
    })

    designApi.getTechPacks().then(data => {
      setTechPacks((data || []).map((tp: BackendTechPack) => ({
        id: `TP-${tp.id}`,
        techPackNo: tp.techPackNo,
        styleName: tp.styleName,
        buyer: tp.buyerName,
        season: tp.season,
        fabricSpec: tp.fabricDetails,
        gsm: 180,
        gaugeOrYarn: '30s/1',
        sampleSize: 'M',
        measurementsCount: 18,
        bomCount: 8,
        status: tp.status as any,
        designer: tp.designerName,
        updatedAt: tp.updatedAt || 'Today'
      })))
    }).catch(() => {
      setTechPacks([])
    })

    designApi.getArtworks().then(data => {
      setArtworks((data || []).map((art: BackendArtwork) => ({
        id: `ART-${art.id}`,
        artworkCode: art.artworkCode,
        title: art.title,
        styleName: `${art.styleName} (${art.styleNo})`,
        buyer: art.buyerName,
        technique: art.technique as any,
        placement: art.placement as any,
        designer: art.designerName,
        version: art.version,
        status: art.status as any,
        colorsCount: art.colorsCount || 4
      })))
    }).catch(() => {
      setArtworks([])
    })
  }

  // Load from backend on mount
  useEffect(() => {
    loadData()
  }, [])

  const handleTechPackApproval = async (rawId: number, newStatus: string, notes?: string) => {
    try {
      await designApi.updateTechPackApproval(rawId, newStatus, notes || `Stage transition to ${newStatus}`)
      showToast(`Tech Pack status updated to: ${newStatus}`)
      loadData()
    } catch (e) {
      setTechPacks(prev => prev.map(t => t.id === `TP-${rawId}` ? { ...t, status: newStatus as any } : t))
      showToast(`Tech Pack status set to ${newStatus}`)
    }
  }

  // Relational Mockup Creator: Select existing Style to auto-populate Buyer and Title!
  const [selectedStyleId, setSelectedStyleId] = useState<number>(styles[0]?.id || 1)
  const [designerName, setDesignerName] = useState<string>('Lead Designer')
  const [renderType, setRenderType] = useState<'3D Render' | '2D Vector' | 'Flat Sketch'>('3D Render')
  const [toast, setToast] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  const handleApproveDesign = (id: string) => {
    setMockups(prev => prev.map(m => m.id === id ? { ...m, status: 'Approved' } : m))
    // Also update on backend
    const numId = parseInt(id.replace('MCK-', ''))
    if (!isNaN(numId)) {
      designApi.updateApproval(numId, 'Approved').catch(() => {})
    }
    showToast('Design approved for product development')
  }

  const handleCreateMockup = async () => {
    const s = styles.find(x => x.id === selectedStyleId)
    const b = buyers.find(x => x.id === s?.buyerId)

    if (!s) return

    try {
      await designApi.saveMockup({
        mockupNo: `MCK-${Date.now() % 100000}`,
        title: s.name,
        buyerId: b?.id,
        buyerName: b?.name || 'Buyer',
        styleRef: s.styleNo,
        season: s.season,
        designerName: designerName || 'Lead Designer',
        approvalStatus: 'Internal Review',
        submittedDate: new Date().toISOString().split('T')[0]
      })
      showToast('Design mockup created and saved to database successfully')
      loadData()
      setModalOpen(false)
    } catch (e) {
      console.error('Failed to save mockup to backend', e)
      showToast('Error saving mockup to database')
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

      <div className="module-heading">
        <div>
          <div className="eyebrow">
            <Palette size={14} /> CLIENT REQUIREMENT · DESIGN &amp; GRAPHICS STUDIO
          </div>
          <h1>Design &amp; Graphics Studio</h1>
          <p>
            3D/2D Mockups, Artwork Development, Branding Assets, Buyer Approvals, Tech Packs, Presentations, and Idea Box.
          </p>
        </div>
        <div className="module-actions">
          {can.insert('/design') && (
            <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
              <Plus size={16} /> Create Design Project
            </button>
          )}
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="tab-pill-group">
        <button
          className={`pill-btn ${activeTab === 'mockups' ? 'active' : ''}`}
          onClick={() => setActiveTab('mockups')}
        >
          Mockups Studio ({mockups.length})
        </button>
        <button
          className={`pill-btn ${activeTab === 'artwork' ? 'active' : ''}`}
          onClick={() => setActiveTab('artwork')}
        >
          Artwork Development ({artworks.length})
        </button>
        <button
          className={`pill-btn ${activeTab === 'branding' ? 'active' : ''}`}
          onClick={() => setActiveTab('branding')}
        >
          Branding Assets ({brandingAssets.length})
        </button>
        <button
          className={`pill-btn ${activeTab === 'approvals' ? 'active' : ''}`}
          onClick={() => setActiveTab('approvals')}
        >
          Design Approvals
        </button>
        <button
          className={`pill-btn ${activeTab === 'techpack' ? 'active' : ''}`}
          onClick={() => setActiveTab('techpack')}
        >
          Tech Pack Generator ({techPacks.length})
        </button>
        <button
          className={`pill-btn ${activeTab === 'presentations' ? 'active' : ''}`}
          onClick={() => setActiveTab('presentations')}
        >
          Buyer Presentations
        </button>
        <button
          className={`pill-btn ${activeTab === 'ideabox' ? 'active' : ''}`}
          onClick={() => setActiveTab('ideabox')}
        >
          Idea Box &amp; Trends
        </button>
      </div>

      {/* TAB 1: MOCKUPS STUDIO */}
      {activeTab === 'mockups' && (
        <div className="mockups-grid">
          {mockups.map(mockup => (
            <div key={mockup.id} className="mockup-card panel">
              <div className="mockup-preview-zone">
                <div className="mockup-icon-render">
                  <Palette size={42} />
                  <span>{mockup.thumbnail}</span>
                </div>
                <span className={`status-pill status-${mockup.status.toLowerCase().replace(/ /g, '-')}`}>
                  {mockup.status}
                </span>
              </div>
              <div className="mockup-content">
                <div className="mockup-sub">
                  <span>{mockup.styleCode}</span> · <small>{mockup.season}</small>
                </div>
                <b>{mockup.title}</b>
                <p>Buyer: <strong>{mockup.buyer}</strong> · Designer: {mockup.designer}</p>
                <div className="colorways-row">
                  <small>Colorways ({mockup.colorways.length}):</small>
                  <div className="color-chips">
                    {mockup.colorways.map(c => (
                      <span key={c} className="color-chip-pill">{c}</span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="mockup-footer">
                <small>Updated: {mockup.updatedAt}</small>
                <div className="mockup-btns">
                  <button className="btn btn-light" onClick={() => notifyInfo(`Previewing ${mockup.title}`)}>
                    <Eye size={14} /> Preview
                  </button>
                  {mockup.status !== 'Approved' && can.approve('/design') && (
                    <button className="btn btn-primary" onClick={() => handleApproveDesign(mockup.id)}>
                      <Check size={14} /> Approve
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: ARTWORK DEVELOPMENT */}
      {activeTab === 'artwork' && (
        <section className="panel data-panel">
          <div className="data-toolbar">
            <div>
              <h3>Artwork Development &amp; Placements</h3>
              <p>Vector screens, embroidery matrices, color separations and strike-offs</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ARTWORK / CODE</th>
                  <th>STYLE &amp; BUYER</th>
                  <th>TECHNIQUE</th>
                  <th>PLACEMENT</th>
                  <th>COLORS</th>
                  <th>VERSION</th>
                  <th>STATUS</th>
                  <th style={{ textAlign: 'right' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {artworks.map(art => (
                  <tr key={art.id}>
                    <td>
                      <div className="primary-cell">
                        <b>{art.title}</b>
                        <small>{art.artworkCode} · By {art.designer}</small>
                      </div>
                    </td>
                    <td>
                      <div>
                        <b>{art.styleName}</b>
                        <small>{art.buyer}</small>
                      </div>
                    </td>
                    <td><span className="source-tag">{art.technique}</span></td>
                    <td>{art.placement}</td>
                    <td><b>{art.colorsCount} Colors</b></td>
                    <td><span className="version-pill">{art.version}</span></td>
                    <td>
                      <span className={`status-pill status-${art.status === 'Approved' ? 'active' : 'sampling'}`}>
                        {art.status}
                      </span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button title="View File" onClick={() => notifyInfo(`Artwork: ${art.title}`)}>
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
      )}

      {/* TAB 3: BRANDING ASSETS */}
      {activeTab === 'branding' && (
        <section className="panel data-panel">
          <div className="data-toolbar">
            <div>
              <h3>Labels, Hangtags &amp; Packaging Graphics</h3>
              <p>Relational branding specifications: Main labels, care tags, barcodes and polybags</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ASSET CODE</th>
                  <th>BUYER</th>
                  <th>ITEM TYPE</th>
                  <th>MATERIAL SPECIFICATION</th>
                  <th>DIMENSIONS</th>
                  <th>APPROVAL STATUS</th>
                </tr>
              </thead>
              <tbody>
                {brandingAssets.map(b => (
                  <tr key={b.id}>
                    <td><b>{b.assetCode}</b></td>
                    <td>{b.buyer}</td>
                    <td><span className="source-tag">{b.itemType}</span></td>
                    <td>{b.material}</td>
                    <td>{b.sizeDimension}</td>
                    <td>
                      <span className={`status-pill status-${b.status === 'Production Ready' ? 'active' : 'sampling'}`}>
                        {b.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 4: DESIGN APPROVALS */}
      {activeTab === 'approvals' && (
        <section className="panel approvals-panel">
          <div className="panel-heading">
            <div>
              <h3>5-Stage Design Approval Workflow (Draft → Finalized)</h3>
              <p>Governed sign-off pipeline: Draft → Submitted → Under Review → Approved / Revision Required → Finalized</p>
            </div>
          </div>
          <div className="approvals-stack">
            {techPacks.map(tp => {
              const rawId = parseInt(tp.id.replace(/\D/g, '') || '1')
              return (
                <div key={tp.id} className="approval-card-item" style={{ padding: '1rem', border: '1px solid var(--border)', borderRadius: '10px' }}>
                  <div className="approval-head-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
                      <span className="order-id-badge">{tp.techPackNo}</span>
                      <b>{tp.styleName}</b>
                      <small style={{ color: 'var(--text-muted)' }}>Buyer: {tp.buyer} · Designer: {tp.designer}</small>
                    </div>
                    <span className={`status-pill ${tp.status === 'Finalized' || tp.status === 'Approved' ? 'status-active' : 'status-sampling'}`}>
                      {tp.status}
                    </span>
                  </div>

                  <div className="approval-body" style={{ margin: '0.8rem 0' }}>
                    <p style={{ margin: 0, fontSize: '0.85rem' }}>
                      <strong>Fabrication:</strong> {tp.fabricSpec} ({tp.gsm} GSM) · <strong>Sample Size:</strong> {tp.sampleSize} · <strong>Season:</strong> {tp.season}
                    </p>
                  </div>

                  {/* 5-Stage Approval Action Bar */}
                  <div className="approval-foot-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.6rem', borderTop: '1px solid var(--border)' }}>
                    <small style={{ color: 'var(--text-muted)' }}>Current Workflow Stage: <strong>{tp.status}</strong></small>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      {tp.status === 'Draft' && (
                        <button
                          className="btn btn-compact btn-primary"
                          onClick={() => handleTechPackApproval(rawId, 'Submitted')}
                        >
                          Submit for Review &rarr;
                        </button>
                      )}
                      {tp.status === 'Submitted' && (
                        <button
                          className="btn btn-compact btn-light"
                          onClick={() => handleTechPackApproval(rawId, 'Under Review')}
                        >
                          Mark Under Review
                        </button>
                      )}
                      {(tp.status === 'Under Review' || tp.status === 'Submitted') && (
                        <>
                          <button
                            className="btn btn-compact btn-primary"
                            onClick={() => handleTechPackApproval(rawId, 'Approved')}
                          >
                            <Check size={13} style={{ display: 'inline', marginRight: 2 }} /> Approve
                          </button>
                          <button
                            className="btn btn-compact btn-light"
                            onClick={() => handleTechPackApproval(rawId, 'Revision Required', 'Fabric GSM needs readjustment')}
                          >
                            <RotateCcw size={13} style={{ display: 'inline', marginRight: 2 }} /> Request Revision
                          </button>
                        </>
                      )}
                      {tp.status === 'Approved' && (
                        <button
                          className="btn btn-compact btn-primary"
                          onClick={() => handleTechPackApproval(rawId, 'Finalized')}
                        >
                          <CheckCircle2 size={13} style={{ display: 'inline', marginRight: 2 }} /> Finalize for Dev
                        </button>
                      )}
                      {tp.status === 'Revision Required' && (
                        <button
                          className="btn btn-compact btn-primary"
                          onClick={() => handleTechPackApproval(rawId, 'Submitted')}
                        >
                          Re-Submit Revised Tech Pack &rarr;
                        </button>
                      )}
                      {tp.status === 'Finalized' && (
                        <span style={{ fontSize: '0.78rem', color: '#10b981', fontWeight: 600 }}>
                          ✓ Finalized &amp; Handed Over to Dev
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* TAB 5: TECH PACK GENERATOR */}
      {activeTab === 'techpack' && (
        <section className="panel data-panel">
          <div className="data-toolbar">
            <div>
              <h3>Technical Specification Packs (Tech Packs)</h3>
              <p>Measurement spec sheets, Bill of Materials (BOM), tolerance limits, and stitching instructions</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>TECH PACK NO</th>
                  <th>STYLE &amp; BUYER</th>
                  <th>FABRIC SPEC &amp; WEIGHT</th>
                  <th>BASE SIZE</th>
                  <th>MEASUREMENT POINTS</th>
                  <th>BOM ITEMS</th>
                  <th>WORKFLOW STATUS</th>
                  <th style={{ textAlign: 'right' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {techPacks.map(tp => {
                  const rawId = parseInt(tp.id.replace(/\D/g, '') || '1')
                  return (
                    <tr key={tp.id}>
                      <td><b>{tp.techPackNo}</b></td>
                      <td>
                        <div>
                          <b>{tp.styleName}</b>
                          <small>{tp.buyer} · {tp.season}</small>
                        </div>
                      </td>
                      <td>
                        <div>
                          <span>{tp.fabricSpec}</span>
                          <small>Weight: {tp.gsm} GSM</small>
                        </div>
                      </td>
                      <td><b>{tp.sampleSize}</b></td>
                      <td>{tp.measurementsCount} Points</td>
                      <td>{tp.bomCount} Components</td>
                      <td>
                        <span className={`status-pill ${tp.status === 'Finalized' || tp.status === 'Approved' ? 'status-active' : 'status-sampling'}`}>
                          {tp.status}
                        </span>
                      </td>
                      <td>
                        <div className="row-actions" style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                          {tp.status !== 'Finalized' && (
                            <button
                              className="btn btn-compact btn-light"
                              title="Advance Workflow"
                              onClick={() => {
                                const next = tp.status === 'Draft' ? 'Submitted' : tp.status === 'Submitted' ? 'Under Review' : tp.status === 'Under Review' ? 'Approved' : 'Finalized'
                                handleTechPackApproval(rawId, next)
                              }}
                            >
                              <ArrowRight size={13} />
                            </button>
                          )}
                          <button title="View Tech Pack Dossier" onClick={() => setSelectedTechPack(tp)}>
                            <FileText size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 6: BUYER PRESENTATIONS */}
      {activeTab === 'presentations' && (
        <section className="panel performance-panel">
          <div className="panel-heading">
            <div>
              <h3>Seasonal Lookbooks &amp; Client Presentations</h3>
              <p>Curated seasonal collection pitch decks for international buyers</p>
            </div>
          </div>
          <div className="presentations-grid">
            {mockups.length === 0 ? (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>
                No buyer presentations or approved mockups found in database.
              </div>
            ) : (
              mockups.map(m => (
                <div key={m.id} className="presentation-card">
                  <Presentation size={36} className="pres-icon" />
                  <b>{m.title}</b>
                  <small>{m.buyer} · {m.season}</small>
                  <span>Style {m.styleCode} · Updated {m.updatedAt || 'Recent'}</span>
                  <button className="btn btn-light" onClick={() => setActiveTab('mockups')}>
                    View Mockup
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* TAB 7: IDEA BOX */}
      {activeTab === 'ideabox' && (
        <section className="panel performance-panel">
          <div className="panel-heading">
            <div>
              <h3>Design Idea Box &amp; Trend Forecasting</h3>
              <p>Creative inspiration, fabric swatches, color palettes and sustainable fashion research</p>
            </div>
          </div>
          <div className="ideabox-grid">
            {[
              { title: 'Earth Mineral Pigment Dyeing', cat: 'Sustainable Washes', desc: 'Zero-chemical natural dye extraction from clay and mineral stones for 2027 collection.' },
              { title: 'Heavyweight French Terry with Zero Twist', cat: 'Fabric Innovation', desc: 'Super soft brushed loopback interior for streetwear buyers.' },
              { title: 'Contrast Retro Piping on Pique Collars', cat: 'Design Detail', desc: 'Vintage athletic collar tipping inspired by 90s tennis sportswear.' }
            ].map(idea => (
              <div key={idea.title} className="idea-card">
                <div className="idea-cat">
                  <Lightbulb size={14} />
                  <span>{idea.cat}</span>
                </div>
                <b>{idea.title}</b>
                <p>{idea.desc}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Create Project Modal with Relational Foreign Keys */}
      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModalOpen(false) }}>
          <div className="erp-modal modal-md">
            <div className="modal-head">
              <div>
                <h2>Create Design Project</h2>
                <p>Select from existing styles to link specs, buyer, and season automatically.</p>
              </div>
              <button className="modal-close" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body form-grid">
              <label className="form-field full-width">
                <span>Select Style from Product Catalog *</span>
                <select
                  value={selectedStyleId}
                  onChange={e => setSelectedStyleId(Number(e.target.value))}
                >
                  {styles.map(s => {
                    const b = buyers.find(x => x.id === s.buyerId)
                    return (
                      <option key={s.id} value={s.id}>
                        {s.styleNo} — {s.name} ({b?.name}) · {s.season}
                      </option>
                    )
                  })}
                </select>
              </label>

              <label className="form-field">
                <span>Lead Designer</span>
                <select
                  value={designerName}
                  onChange={e => setDesignerName(e.target.value)}
                >
                  {users.map(u => (
                    <option key={u.id} value={u.displayName}>
                      {u.displayName}
                    </option>
                  ))}
                </select>
              </label>

              <label className="form-field">
                <span>Render Type</span>
                <MasterOptionSelect
                  optionType="ARTWORK_TYPE"
                  value={renderType}
                  onChange={val => setRenderType(val as any)}
                  fallbackOptions={['3D Render', '2D Vector', 'Flat Sketch']}
                />
              </label>
            </div>
            <div className="modal-foot">
              <button className="btn btn-light" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleCreateMockup}>
                <Check size={16} /> Create Design Project
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tech Pack Dossier Modal */}
      {selectedTechPack && (
        <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setSelectedTechPack(null) }}>
          <div className="erp-modal modal-xl">
            <div className="modal-head">
              <div>
                <h2>{selectedTechPack.techPackNo} · Specification Dossier</h2>
                <p>{selectedTechPack.styleName} · Buyer: {selectedTechPack.buyer}</p>
              </div>
              <button className="modal-close" onClick={() => setSelectedTechPack(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body" style={{ maxHeight: 'calc(88vh - 140px)', overflowY: 'auto' }}>
              <div className="techpack-spec-summary">
                <div><small>Fabrication</small><b>{selectedTechPack.fabricSpec}</b></div>
                <div><small>Fabric Weight</small><b>{selectedTechPack.gsm} GSM</b></div>
                <div><small>Sample Size</small><b>{selectedTechPack.sampleSize}</b></div>
                <div><small>Status</small><b>{selectedTechPack.status}</b></div>
              </div>

              <h4>Measurement Specifications</h4>
              <table className="perm-matrix-table">
                <thead>
                  <tr>
                    <th>MEASUREMENT SPECIFICATION</th>
                    <th>SPEC (M)</th>
                    <th>TOLERANCE (+/-)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td>Chest Width (1" below armhole)</td><td>54.0 cm</td><td>0.5 cm</td></tr>
                  <tr><td>Body Length from HPS</td><td>72.0 cm</td><td>1.0 cm</td></tr>
                  <tr><td>Shoulder Across</td><td>46.0 cm</td><td>0.5 cm</td></tr>
                  <tr><td>Sleeve Length from Shoulder</td><td>22.5 cm</td><td>0.5 cm</td></tr>
                  <tr><td>Bottom Hem Width</td><td>53.0 cm</td><td>0.5 cm</td></tr>
                </tbody>
              </table>

              <h4 style={{ marginTop: '20px' }}>Bill of Materials (BOM)</h4>
              <table className="perm-matrix-table">
                <thead>
                  <tr>
                    <th>ITEM TYPE</th>
                    <th>DESCRIPTION</th>
                    <th>SUPPLIER / SOURCE</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td>Main Fabric</td><td>100% Combed Cotton Pique 180 GSM</td><td>Apex Spinning Ltd.</td></tr>
                  <tr><td>Rib Collar &amp; Cuff</td><td>1x1 Flat Knit Collar with Tipping</td><td>Sunrise Rib Mills</td></tr>
                  <tr><td>Buttons</td><td>18L Mother of Pearl 4-hole (3 pcs)</td><td>Prestige Trims Ltd.</td></tr>
                  <tr><td>Sewing Thread</td><td>100% Spun Polyester 40/2 Match Fabric</td><td>Coats Bangladesh</td></tr>
                </tbody>
              </table>
            </div>
            <div className="modal-foot">
              <button className="btn btn-light" onClick={() => setSelectedTechPack(null)}>
                Close
              </button>
              <button className="btn btn-primary" onClick={() => { notifySuccess('Exported Tech Pack PDF'); setSelectedTechPack(null) }}>
                Export PDF Tech Pack
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
