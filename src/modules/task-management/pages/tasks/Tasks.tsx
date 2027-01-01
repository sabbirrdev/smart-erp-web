import React, { useState, useEffect, useCallback, useMemo } from 'react'
import {
  CheckSquare, Plus, Play, Square, Clock, CheckCircle, Circle,
  Loader2, Trash2, ChevronDown, ChevronUp, Edit2, Flag, BarChart2,
  User, Users, Calendar, Filter, RefreshCw, Award, XCircle, X
} from 'lucide-react'
import { Button, Checkbox, Input, Select, Space, Spin, Tabs, Tag } from 'antd'
import {
  AppCard,
  AppDrawer,
  AppEmptyState,
  AppFileAttachments,
  AppKpiCard,
  AppPageHeader,
  confirmAction,
  notifyError,
  notifyWarning,
  uploadPendingFiles,
  useTheme,
} from '../../../../design-system'
import { taskApi, BackendTaskItem, ChecklistItem, hrmApi, BackendEmployee } from '../../../../services/api'
import { useAuth } from '../../../../platform/useAuth'
import { useRelationalDb } from '../../../../platform/useRelationalDb'
import TaskKanbanBoard from './TaskKanbanBoard'
import TaskCalendarView from './TaskCalendarView'

interface AssignedEmployee {
  id: number
  name: string
  empCode: string
  department?: string
}

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function formatMinutes(total: number): string {
  const h = Math.floor(total / 60)
  const m = total % 60
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

function formatElapsed(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return [h, m, s].map(v => String(v).padStart(2, '0')).join(':')
}

function getElapsedSeconds(activeStartTime: string | null | undefined): number {
  if (!activeStartTime) return 0
  try {
    return Math.max(0, Math.floor((Date.now() - new Date(activeStartTime).getTime()) / 1000))
  } catch { return 0 }
}

function parseChecklist(json: string | null | undefined): ChecklistItem[] {
  if (!json) return []
  try { return JSON.parse(json) } catch { return [] }
}

function parseAssignees(task: BackendTaskItem): AssignedEmployee[] {
  if (task.assignedEmployeesJson) {
    try {
      const parsed = JSON.parse(task.assignedEmployeesJson)
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    } catch { /* fallback below */ }
  }
  if (task.assignedEmployeeName) {
    return [{
      id: task.assignedEmployeeId || 0,
      name: task.assignedEmployeeName,
      empCode: task.assignedEmployeeCode || '',
      department: task.department
    }]
  }
  return []
}

function checklistCompletion(items: ChecklistItem[]): number {
  if (!items.length) return 0
  return Math.round((items.filter(i => i.done).length / items.length) * 100)
}

const PRIORITY_CFG: Record<string, { badgeClass: string }> = {
  Critical: { badgeClass: 'badge badge-danger' },
  High:     { badgeClass: 'badge badge-danger' },
  Medium:   { badgeClass: 'badge badge-warning' },
  Low:      { badgeClass: 'badge badge-info' },
}

const STATUS_CFG: Record<string, { statusClass: string }> = {
  'Pending':     { statusClass: 'status status-pending' },
  'In Progress': { statusClass: 'status status-in-progress' },
  'Completed':   { statusClass: 'status status-active' },
  'On Hold':     { statusClass: 'status status-waiting' },
  'Cancelled':   { statusClass: 'status status-rejected' },
}

// ─── LIVE TIMER ──────────────────────────────────────────────────────────────
function LiveTimer({ activeStartTime, logged }: { activeStartTime?: string | null; logged: number }) {
  const [seconds, setSeconds] = useState(() => getElapsedSeconds(activeStartTime))
  useEffect(() => {
    if (!activeStartTime) return
    const id = setInterval(() => setSeconds(getElapsedSeconds(activeStartTime)), 1000)
    return () => clearInterval(id)
  }, [activeStartTime])
  return (
    <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--primary)', fontSize: '13px' }}>
      {formatElapsed(seconds + (logged || 0) * 60)}
    </span>
  )
}

// ─── TASK FORM MODAL ─────────────────────────────────────────────────────────
interface TaskFormProps {
  initial?: BackendTaskItem | null
  employees: BackendEmployee[]
  onSave: (data: Partial<BackendTaskItem>, pendingFiles: File[]) => Promise<void>
  onClose: () => void
}

function TaskFormModal({ initial, employees, onSave, onClose }: TaskFormProps) {
  const { departments: masterDepartments } = useRelationalDb()
  const [selectedAssignees, setSelectedAssignees] = useState<AssignedEmployee[]>(() =>
    initial ? parseAssignees(initial) : []
  )
  const [pendingFiles, setPendingFiles] = useState<File[]>([])
  const [form, setForm] = useState({
    taskCode:       initial?.taskCode       || '',
    title:          initial?.title          || '',
    description:    initial?.description    || '',
    department:     initial?.department     || '',
    priority:       initial?.priority       || 'Medium',
    category:       initial?.category       || 'Merchandising',
    status:         initial?.status         || 'Pending',
    estimatedHours: initial?.estimatedHours ?? 4,
    dueDate:        initial?.dueDate        || '',
    moduleRef:      initial?.moduleRef      || '',
    referenceNo:    initial?.referenceNo    || '',
  })
  const [checklistItems, setChecklistItems] = useState<ChecklistItem[]>(parseChecklist(initial?.checklistJson))
  const [newItem, setNewItem] = useState('')
  const [saving, setSaving] = useState(false)

  const addAssignee = (empId: number) => {
    if (!empId) return
    const emp = employees.find(e => e.id === empId)
    if (!emp || selectedAssignees.some(a => a.id === empId)) return
    setSelectedAssignees(prev => [...prev, {
      id: emp.id!,
      name: emp.name,
      empCode: emp.empCode || '',
      department: emp.department
    }])
    if (!form.department && emp.department) {
      setForm(f => ({ ...f, department: emp.department }))
    }
  }

  const removeAssignee = (empId: number, name: string) => {
    setSelectedAssignees(prev => prev.filter(a => !(a.id === empId && a.name === name)))
  }

  const addItem = () => {
    if (!newItem.trim()) return
    setChecklistItems(p => [...p, { id: `${Date.now()}`, text: newItem.trim(), done: false }])
    setNewItem('')
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (selectedAssignees.length === 0) {
      notifyWarning('Please assign at least one employee to this task.')
      return
    }
    setSaving(true)
    try {
      const primary = selectedAssignees[0]
      await onSave({
        ...form,
        id: initial?.id,
        assignedEmployeeId: primary.id || undefined,
        assignedEmployeeName: selectedAssignees.map(a => a.name).join(', '),
        assignedEmployeeCode: primary.empCode || '',
        assignedEmployeeIds: selectedAssignees.map(a => a.id).filter(Boolean).join(','),
        assignedEmployeesJson: JSON.stringify(selectedAssignees),
        checklistJson: JSON.stringify(checklistItems)
      }, pendingFiles)
    } finally {
      setSaving(false)
    }
  }

  const availableEmployees = employees.filter(
    e => !selectedAssignees.some(a => a.id === e.id)
  )

  return (
    <AppDrawer
      open
      onClose={onClose}
      width={620}
      title={initial ? 'Edit Task' : 'Create New Task'}
      subtitle="Assign employees, set deadlines, and manage subtasks"
      footer={
        <Space style={{ justifyContent: 'flex-end', width: '100%' }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="primary" loading={saving} icon={<CheckCircle size={14} />} onClick={() => submit({ preventDefault: () => {} } as React.FormEvent)}>
            Save Task
          </Button>
        </Space>
      }
    >
      <form onSubmit={submit} className="form-grid">
        <label className="form-field full-width">
          <span>Task Title *</span>
          <Input required value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Describe the task clearly..." />
        </label>

        <label className="form-field">
          <span>Task Code</span>
          <Input value={form.taskCode} onChange={e => setForm(f => ({ ...f, taskCode: e.target.value }))} placeholder="TSK-2026-XXX" />
        </label>

        <label className="form-field">
          <span>Department</span>
          <Select
            showSearch
            allowClear
            optionFilterProp="label"
            placeholder="Select department"
            value={form.department || undefined}
            onChange={v => setForm(f => ({ ...f, department: v || '' }))}
            options={Array.from(
              new Set([
                ...masterDepartments.map(d => d.name),
                ...employees.map(e => e.department).filter(Boolean) as string[],
              ])
            )
              .sort()
              .map(d => ({ value: d, label: d }))}
          />
        </label>

        <div className="form-field full-width">
          <span>Assigned Employees * ({selectedAssignees.length} selected)</span>
          <Select
            showSearch
            optionFilterProp="label"
            placeholder="+ Add employee to task..."
            value={undefined}
            onChange={v => addAssignee(Number(v))}
            options={availableEmployees.map(e => ({
              value: e.id,
              label: `${e.name} (${e.empCode || `EMP-${e.id}`}) — ${e.department}`,
            }))}
          />

              {selectedAssignees.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
                  {selectedAssignees.map(a => (
                    <span
                      key={`${a.id}-${a.name}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '4px 10px',
                        borderRadius: '99px',
                        background: '#EEF2FF',
                        border: '1px solid #C7D2FE',
                        color: 'var(--primary)',
                        fontSize: '12px',
                        fontWeight: 600
                      }}
                    >
                      <User size={12} />
                      <span>{a.name}</span>
                      <button
                        type="button"
                        onClick={() => removeAssignee(a.id, a.name)}
                        style={{ border: 0, background: 'transparent', color: 'var(--primary)', cursor: 'pointer', padding: 0, display: 'grid', placeItems: 'center' }}
                      >
                        <X size={13} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <label className="form-field">
              <span>Priority</span>
              <select value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </label>

            <label className="form-field">
              <span>Category</span>
              <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                <option value="Merchandising">Merchandising</option>
                <option value="Design">Design</option>
                <option value="Sample Development">Sample Development</option>
                <option value="Production">Production</option>
                <option value="Quality Assurance">Quality Assurance</option>
                <option value="Logistics">Logistics</option>
                <option value="Finance & Accounts">Finance &amp; Accounts</option>
                <option value="HR & Admin">HR &amp; Admin</option>
              </select>
            </label>

            <label className="form-field">
              <span>Due Date</span>
              <input type="date" value={form.dueDate} onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))} />
            </label>

            <label className="form-field">
              <span>Estimated Hours</span>
              <input type="number" min={0.5} step={0.5} value={form.estimatedHours} onChange={e => setForm(f => ({ ...f, estimatedHours: Number(e.target.value) }))} />
            </label>

            <label className="form-field full-width">
              <span>Description / Notes</span>
              <textarea rows={2} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Detailed instructions or specifications..." />
            </label>

            <div className="form-field full-width">
              <span style={{ fontWeight: 600 }}>Subtask Checklist ({checklistItems.filter(i => i.done).length}/{checklistItems.length} completed)</span>
              <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                <input
                  style={{ flex: 1 }}
                  placeholder="Add a checklist item..."
                  value={newItem}
                  onChange={e => setNewItem(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addItem() } }}
                />
                <button type="button" className="btn btn-secondary" onClick={addItem}>Add Item</button>
              </div>

              {checklistItems.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '10px' }}>
                  {checklistItems.map(item => (
                    <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 10px', background: 'var(--bg-hover)', borderRadius: '6px' }}>
                      <input
                        type="checkbox"
                        checked={item.done}
                        onChange={() => setChecklistItems(p => p.map(i => i.id === item.id ? { ...i, done: !i.done } : i))}
                      />
                      <span style={{ flex: 1, fontSize: '13px', textDecoration: item.done ? 'line-through' : 'none', color: item.done ? 'var(--text-muted)' : 'var(--text-primary)' }}>
                        {item.text}
                      </span>
                      <button
                        type="button"
                        onClick={() => setChecklistItems(p => p.filter(i => i.id !== item.id))}
                        style={{ border: 0, background: 'transparent', color: 'var(--danger)', cursor: 'pointer', padding: '2px' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="form-field full-width" style={{ marginTop: 8 }}>
              <AppFileAttachments
                entityType="TASK"
                entityId={initial?.id}
                pendingFiles={pendingFiles}
                onPendingFilesChange={setPendingFiles}
                title="Task Attachments (PDF, Images, Docs · Max 100 MB)"
              />
            </div>
        </form>
    </AppDrawer>
  )
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
export default function TasksPage() {
  const { currentUser, can } = useAuth()
  const isTaskAdmin =
    currentUser?.userTypeId === 0 ||
    currentUser?.userTypeId === 1 ||
    currentUser?.userTypeName === 'ADMIN' ||
    can.approve('/tasks')

  const [tasks, setTasks] = useState<BackendTaskItem[]>([])
  const [employees, setEmployees] = useState<BackendEmployee[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus]     = useState('')
  const [filterPriority, setFilterPriority] = useState('')
  const [filterDept, setFilterDept]         = useState('')
  const [showModal, setShowModal]           = useState(false)
  const [editingTask, setEditingTask]       = useState<BackendTaskItem | null>(null)
  const [expandedId, setExpandedId]         = useState<number | null>(null)
  const [actionLoading, setActionLoading]   = useState<number | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [taskList, empList] = await Promise.all([taskApi.getAll(), hrmApi.getEmployees()])
      setTasks(taskList || [])
      setEmployees(empList || [])
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { loadData() }, [loadData])

  const myUsername = (currentUser?.username || '').toLowerCase()
  const myDisplayName = (currentUser?.displayName || '').toLowerCase()

  const isAssignedToMe = useCallback((task: BackendTaskItem) => {
    const assignees = parseAssignees(task)
    if (assignees.some(a =>
      (myUsername && (a.empCode?.toLowerCase() === myUsername || a.name?.toLowerCase() === myUsername)) ||
      (myDisplayName && a.name?.toLowerCase() === myDisplayName)
    )) {
      return true
    }
    if (myUsername && task.assignedEmployeeCode?.toLowerCase() === myUsername) return true
    if (myDisplayName && task.assignedEmployeeName?.toLowerCase().includes(myDisplayName)) return true
    return false
  }, [myUsername, myDisplayName])

  // Admin sees all tasks; Employees strictly see only tasks assigned to them
  const visibleTasks = useMemo(() => {
    if (isTaskAdmin) return tasks
    return tasks.filter(isAssignedToMe)
  }, [tasks, isTaskAdmin, isAssignedToMe])

  // KPI stats
  const totalCompleted  = visibleTasks.filter(t => t.status === 'Completed').length
  const totalInProgress = visibleTasks.filter(t => t.status === 'In Progress').length
  const totalPending    = visibleTasks.filter(t => t.status === 'Pending' || t.status === 'Assigned').length
  const myRunning       = visibleTasks.filter(t => t.activeStartTime && isAssignedToMe(t))
  const avgKpi          = visibleTasks.length ? Math.round(visibleTasks.reduce((s, t) => s + (t.kpiScore || 0), 0) / visibleTasks.length) : 0
  const totalLoggedMins = visibleTasks.reduce((s, t) => s + (t.actualMinutesLogged || 0), 0)

  const departments = [...new Set(visibleTasks.map(t => t.department).filter(Boolean))] as string[]
  const filtered = visibleTasks.filter(t =>
    (!filterStatus   || t.status   === filterStatus)   &&
    (!filterPriority || t.priority === filterPriority) &&
    (!filterDept     || t.department === filterDept)
  )

  // Actions
  const handleStart = async (task: BackendTaskItem) => {
    setActionLoading(task.id!)
    try {
      const updated = await taskApi.startTask(task.id!)
      setTasks(p => p.map(t => t.id === task.id ? updated : t))
    } catch (err: any) {
      notifyError(err.message || 'Failed to start task')
    } finally {
      setActionLoading(null)
      loadData()
    }
  }

  const handleEnd = async (task: BackendTaskItem, complete: boolean) => {
    setActionLoading(task.id!)
    try { setTasks(p => p.map(t => t.id === task.id ? { ...t, status: complete ? 'Completed' : 'On Hold', activeStartTime: null } : t)) }
    catch { /* optimistic */ }
    finally {
      try { const updated = await taskApi.endTask(task.id!, complete); setTasks(p => p.map(t => t.id === task.id ? updated : t)) }
      catch (err: any) { notifyError(err.message || 'Failed to end task') }
      setActionLoading(null)
    }
  }

  const handleChecklistToggle = async (task: BackendTaskItem, itemId: string) => {
    const items = parseChecklist(task.checklistJson).map(i => i.id === itemId ? { ...i, done: !i.done } : i)
    const newJson = JSON.stringify(items)
    setTasks(p => p.map(t => t.id === task.id ? { ...t, checklistJson: newJson } : t))
    try { const updated = await taskApi.updateChecklist(task.id!, newJson); setTasks(p => p.map(t => t.id === task.id ? updated : t)) }
    catch { loadData() }
  }

  const handleSave = async (data: Partial<BackendTaskItem>, pendingFiles: File[]) => {
    const saved = await taskApi.saveTask(data)
    if (saved?.id && pendingFiles.length > 0) {
      try {
        await uploadPendingFiles(pendingFiles, 'TASK', saved.id)
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Task saved, but some attachments failed to upload.')
      }
    }
    if (data.id) setTasks(p => p.map(t => t.id === data.id ? saved : t))
    else setTasks(p => [saved, ...p])
    setShowModal(false); setEditingTask(null)
  }

  const handleDelete = async (id: number) => {
    if (!(await confirmAction('Archive Task', 'Archive this task?', 'Archive', true))) return
    try { await taskApi.deleteTask(id); setTasks(p => p.filter(t => t.id !== id)) }
    catch (err: any) { notifyError(err.message || 'Failed to archive task') }
  }

  return (
    <div className="page-stack">
      <AppPageHeader
        title={isTaskAdmin ? 'Tasks & Employee KPIs' : 'My Assigned Tasks'}
        subtitle="Manage tasks across List, Kanban (dnd-kit), and Calendar (FullCalendar) views"
        breadcrumbs={[{ title: 'Workspace' }, { title: 'Tasks & KPIs' }]}
        actions={
          <Space>
            <Button icon={<RefreshCw size={14} />} loading={loading} onClick={loadData}>
              Refresh
            </Button>
            {can.insert('/tasks') && (
              <Button type="primary" icon={<Plus size={14} />} onClick={() => { setEditingTask(null); setShowModal(true) }}>
                New Task
              </Button>
            )}
          </Space>
        }
      />

      {/* COMPACT AUTO-RESIZING KPI CARDS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
        <AppKpiCard label={isTaskAdmin ? 'Total Tasks' : 'Assigned To Me'} value={visibleTasks.length} icon={<CheckSquare size={15} />} />
        <AppKpiCard label="In Progress" value={totalInProgress} icon={<Loader2 size={15} />} />
        <AppKpiCard label="Completed" value={totalCompleted} deltaTone="success" icon={<CheckCircle size={15} />} />
        <AppKpiCard label="Pending" value={totalPending} deltaTone="warning" icon={<Circle size={15} />} />
        <AppKpiCard label="Avg KPI" value={`${avgKpi}%`} icon={<Award size={15} />} />
        <AppKpiCard label="Total Logged" value={formatMinutes(totalLoggedMins)} icon={<Clock size={15} />} />
      </div>

      {/* ACTIVE TASK BANNER */}
      {myRunning.length > 0 && (
        <AppCard size="small" style={{ borderLeft: '4px solid var(--primary)', background: 'var(--primary-light)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--primary)' }} />
            <div style={{ flex: 1, minWidth: 200 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>Active Task Running</div>
              <div style={{ fontSize: 13.5, fontWeight: 600 }}>{myRunning[0].title}</div>
            </div>
            <LiveTimer activeStartTime={myRunning[0].activeStartTime} logged={myRunning[0].actualMinutesLogged || 0} />
            <Space>
              <Button size="small" onClick={() => handleEnd(myRunning[0], false)} icon={<Square size={12} />}>
                Pause
              </Button>
              <Button size="small" type="primary" onClick={() => handleEnd(myRunning[0], true)} icon={<CheckCircle size={12} />}>
                Mark Complete
              </Button>
            </Space>
          </div>
        </AppCard>
      )}

      <AppCard>
        <Tabs
          defaultActiveKey="list"
          items={[
            {
              key: 'list',
              label: `List View (${filtered.length})`,
              children: (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {/* FILTERS */}
                  <Space wrap style={{ width: '100%', justifyContent: 'space-between' }}>
                    <Space wrap>
                      <Filter size={15} style={{ color: 'var(--text-secondary)' }} />
                      <Select
                        value={filterStatus || undefined}
                        allowClear
                        placeholder="All Statuses"
                        style={{ width: 150 }}
                        onChange={v => setFilterStatus(v || '')}
                        options={Object.keys(STATUS_CFG).map(s => ({ value: s, label: s }))}
                      />
                      <Select
                        value={filterPriority || undefined}
                        allowClear
                        placeholder="All Priorities"
                        style={{ width: 150 }}
                        onChange={v => setFilterPriority(v || '')}
                        options={Object.keys(PRIORITY_CFG).map(p => ({ value: p, label: p }))}
                      />
                      <Select
                        value={filterDept || undefined}
                        allowClear
                        placeholder="All Departments"
                        style={{ width: 170 }}
                        onChange={v => setFilterDept(v || '')}
                        options={departments.map(d => ({ value: d, label: d }))}
                      />
                      {(filterStatus || filterPriority || filterDept) && (
                        <Button size="small" onClick={() => { setFilterStatus(''); setFilterPriority(''); setFilterDept('') }}>
                          Clear
                        </Button>
                      )}
                    </Space>
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {filtered.length} task{filtered.length !== 1 ? 's' : ''}
                    </span>
                  </Space>

                  {/* TASK LIST */}
                  {loading ? (
                    <div style={{ padding: '3rem', textAlign: 'center' }}><Spin /></div>
                  ) : filtered.length === 0 ? (
                    <AppEmptyState description="No tasks assigned" />
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map(task => {
            const pCfg = PRIORITY_CFG[task.priority || 'Medium'] || PRIORITY_CFG.Medium
            const sCfg = STATUS_CFG[task.status || 'Pending'] || STATUS_CFG.Pending
            const checklist = parseChecklist(task.checklistJson)
            const assignees = parseAssignees(task)
            const completion = checklistCompletion(checklist)
            const isRunning  = !!task.activeStartTime
            const isExpanded = expandedId === task.id
            const isLoading  = actionLoading === task.id
            const kpi = task.kpiScore || 0

            return (
              <div key={task.id} className="panel" style={{ borderLeft: isRunning ? '4px solid var(--primary)' : undefined }}>
                <div style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  {/* Priority icon */}
                  <div style={{
                    width: 30, height: 30, borderRadius: 7,
                    background: 'var(--bg-hover)', border: '1px solid var(--border)',
                    display: 'grid', placeItems: 'center', flexShrink: 0
                  }}>
                    <Flag size={14} style={{ color: 'var(--text-secondary)' }} />
                  </div>

                  {/* Main info */}
                  <div style={{ flex: '1 1 320px', minWidth: 0 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px', marginBottom: '3px' }}>
                      <span style={{ fontSize: '11px', color: 'var(--primary)', fontFamily: 'monospace', fontWeight: 600 }}>{task.taskCode}</span>
                      <span className={pCfg.badgeClass}>{task.priority}</span>
                      {task.referenceNo && (
                        <span className="badge badge-neutral" style={{ fontFamily: 'monospace' }}>
                          {task.moduleRef ? `${task.moduleRef}: ` : ''}{task.referenceNo}
                        </span>
                      )}
                      <span className={`status ${sCfg.statusClass}`} style={{ marginLeft: 'auto' }}>
                        <i />{task.status}
                      </span>
                    </div>

                    <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', margin: '2px 0' }}>{task.title}</h3>
                    {task.description && <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', margin: '0 0 6px' }}>{task.description}</p>}

                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px', fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                        {assignees.length > 1 ? <Users size={12} /> : <User size={12} />}
                        {assignees.length > 0
                          ? assignees.map(a => (
                              <span key={`${a.id}-${a.name}`} className="badge badge-neutral" style={{ fontSize: '10.5px', padding: '1px 6px' }}>
                                {a.name}
                              </span>
                            ))
                          : 'Unassigned'}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><BarChart2 size={12} />{task.department || '—'}</span>
                      {task.dueDate && <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Calendar size={12} />Due: {task.dueDate}</span>}
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={12} />
                        {isRunning
                          ? <LiveTimer activeStartTime={task.activeStartTime} logged={task.actualMinutesLogged || 0} />
                          : formatMinutes(task.actualMinutesLogged || 0)
                        }
                        {task.estimatedHours ? ` / ${task.estimatedHours}h est.` : ''}
                      </span>
                      {task.firstStartTime && (
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          {new Date(task.firstStartTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          {task.lastEndTime ? ` → ${new Date(task.lastEndTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
                        </span>
                      )}
                      {checklist.length > 0 && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--primary)', fontWeight: 600 }}>
                          <CheckSquare size={12} />{checklist.filter(i => i.done).length}/{checklist.length} subtasks
                        </span>
                      )}
                    </div>

                    {checklist.length > 0 && (
                      <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ flex: 1, height: '5px', background: 'var(--border)', borderRadius: '3px', overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${completion}%`, background: completion === 100 ? 'var(--success)' : 'var(--primary)', transition: 'width 0.3s' }} />
                        </div>
                        <span style={{ fontSize: '11px', color: 'var(--text-secondary)', width: '32px', textAlign: 'right' }}>{completion}%</span>
                      </div>
                    )}
                  </div>

                  {/* KPI Score */}
                  <div style={{ textAlign: 'center', padding: '4px 10px', borderRadius: '8px', background: '#f8fafc', border: '1px solid var(--border)', flexShrink: 0, minWidth: '58px' }}>
                    <div style={{ fontSize: '15px', fontWeight: 700, color: kpi >= 80 ? 'var(--success)' : kpi >= 60 ? 'var(--warning)' : 'var(--danger)' }}>
                      {Math.round(kpi)}%
                    </div>
                    <div style={{ fontSize: '9.5px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>KPI</div>
                  </div>

                  {/* Action buttons (Supports multiple Start/End cycles) */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0, flexWrap: 'wrap' }}>
                    {isLoading ? (
                      <Loader2 size={16} className="spin" style={{ margin: '6px 12px' }} />
                    ) : (
                      <>
                        {!isRunning && task.status !== 'Cancelled' && (
                          <button
                            onClick={() => handleStart(task)}
                            className="btn btn-primary"
                            style={{ height: '30px', padding: '0 12px', fontSize: '12px', borderRadius: '7px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                          >
                            <Play size={12} /> {task.status === 'Completed' ? 'Restart' : task.firstStartTime ? 'Resume' : 'Start'}
                          </button>
                        )}
                        {isRunning && (
                          <>
                            <button
                              onClick={() => handleEnd(task, false)}
                              className="btn btn-secondary"
                              style={{ height: '30px', padding: '0 11px', fontSize: '12px', borderRadius: '7px', fontWeight: 600, color: '#b45309', borderColor: '#fcd34d', background: '#fffbeb', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                            >
                              <Square size={12} /> Pause
                            </button>
                            <button
                              onClick={() => handleEnd(task, true)}
                              className="btn btn-success"
                              style={{ height: '30px', padding: '0 11px', fontSize: '12px', borderRadius: '7px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                            >
                              <CheckCircle size={12} /> Complete
                            </button>
                          </>
                        )}
                        {can.edit('/tasks') && (
                          <button
                            onClick={() => { setEditingTask(task); setShowModal(true) }}
                            style={{ width: '30px', height: '30px', borderRadius: '7px', border: '1px solid var(--border)', background: '#fff', color: 'var(--text-secondary)', display: 'inline-grid', placeItems: 'center', cursor: 'pointer' }}
                            title="Edit Task"
                          >
                            <Edit2 size={13} />
                          </button>
                        )}
                        {checklist.length > 0 && (
                          <button
                            onClick={() => setExpandedId(isExpanded ? null : task.id!)}
                            style={{ width: '30px', height: '30px', borderRadius: '7px', border: '1px solid var(--border)', background: '#fff', color: 'var(--text-secondary)', display: 'inline-grid', placeItems: 'center', cursor: 'pointer' }}
                            title="Toggle Checklist"
                          >
                            {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                          </button>
                        )}
                        {can.delete('/tasks') && (
                          <button
                            onClick={() => handleDelete(task.id!)}
                            style={{ width: '30px', height: '30px', borderRadius: '7px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', display: 'inline-grid', placeItems: 'center', cursor: 'pointer' }}
                            title="Archive Task"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Expanded Checklist */}
                {isExpanded && checklist.length > 0 && (
                  <div style={{ borderTop: '1px solid var(--border)', padding: '14px 20px', background: 'var(--bg-hover)' }}>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <CheckSquare size={12} /> Subtask Checklist
                      <span style={{ marginLeft: 'auto', color: 'var(--primary)' }}>{checklist.filter(i => i.done).length}/{checklist.length} done</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {checklist.map(item => (
                        <label key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px' }} onClick={() => handleChecklistToggle(task, item.id)}>
                          <input type="checkbox" checked={item.done} onChange={() => {}} />
                          <span style={{ textDecoration: item.done ? 'line-through' : 'none', color: item.done ? 'var(--text-muted)' : 'var(--text-primary)' }}>
                            {item.text}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
                    </div>
                  )}
                </div>
              ),
            },
            {
              key: 'kanban',
              label: 'Kanban Board (dnd-kit)',
              children: <TaskKanbanBoard />,
            },
            {
              key: 'calendar',
              label: 'Calendar (FullCalendar)',
              children: <TaskCalendarView />,
            },
          ]}
        />
      </AppCard>

      {/* MODAL */}
      {showModal && (
        <TaskFormModal
          initial={editingTask}
          employees={employees}
          onSave={handleSave}
          onClose={() => { setShowModal(false); setEditingTask(null) }}
        />
      )}
    </div>
  )
}
