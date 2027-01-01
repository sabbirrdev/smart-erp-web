import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { App as AntdApp, Avatar, Button, Checkbox, Form, Input, Select, Tooltip } from 'antd'
import { motion } from 'framer-motion'
import {
  Calendar,
  CheckSquare,
  Clock,
  GripVertical,
  MessageSquare,
  Plus,
  RefreshCw,
} from 'lucide-react'
import {
  AppDrawer,
  AppPageHeader,
  AppPriorityBadge,
  AppStatusBadge,
  formatDate,
  isOverdue,
  useTheme,
} from '../../../../design-system'
import { taskApi, type BackendTaskItem } from '../../../../services/api'
import { useAuth } from '../../../../platform/useAuth'
import { useRelationalDb } from '../../../../platform/useRelationalDb'

const KANBAN_COLUMNS = [
  { key: 'BACKLOG', label: 'Backlog' },
  { key: 'PENDING', label: 'To Do' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'REVIEW', label: 'Review' },
  { key: 'ON_HOLD', label: 'On Hold' },
  { key: 'COMPLETED', label: 'Completed' },
] as const

interface ChecklistItem {
  id: string
  text: string
  done: boolean
}

function parseChecklist(json?: string): ChecklistItem[] {
  if (!json) return []
  try {
    const arr = JSON.parse(json)
    if (!Array.isArray(arr)) return []
    return arr.map((item, idx) => ({
      id: String(item.id ?? `chk-${idx}`),
      text: String(item.text ?? item.title ?? ''),
      done: Boolean(item.done ?? item.completed),
    }))
  } catch {
    return []
  }
}

function normalizeStatus(status?: string): string {
  const s = (status || 'PENDING').trim().toUpperCase().replace(/\s+/g, '_')
  if (s === 'TODO' || s === 'TO_DO') return 'PENDING'
  if (KANBAN_COLUMNS.some((c) => c.key === s)) return s
  return 'PENDING'
}

interface SortableTaskCardProps {
  task: BackendTaskItem
  onOpen: (task: BackendTaskItem) => void
  canEdit: boolean
}

const SortableTaskCard: React.FC<SortableTaskCardProps> = ({ task, onOpen, canEdit }) => {
  const { tokens } = useTheme()
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `task-${task.id}`,
    disabled: !canEdit,
    data: { task },
  })

  const overdue = isOverdue(task.dueDate, task.status)
  const checklist = parseChecklist(task.checklistJson)
  const doneCount = checklist.filter((c) => c.done).length

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.45 : 1,
      }}
    >
      <motion.div
        whileHover={{ y: -1 }}
        transition={{ duration: 0.12 }}
        onClick={() => onOpen(task)}
        style={{
          background: tokens.colors.surface,
          border: `1px solid ${tokens.colors.border}`,
          borderRadius: tokens.radii.md,
          padding: 12,
          boxShadow: tokens.shadows.xs,
          cursor: 'pointer',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 6 }}>
          <span style={{ fontSize: 11, fontWeight: 500, color: tokens.colors.textMuted }}>
            {task.taskCode || `TSK-${task.id}`}
          </span>
          {canEdit && (
            <span
              {...attributes}
              {...listeners}
              onClick={(e) => e.stopPropagation()}
              style={{ cursor: 'grab', color: tokens.colors.textMuted, display: 'inline-flex' }}
              title="Drag to move"
            >
              <GripVertical size={14} />
            </span>
          )}
        </div>

        <div style={{ fontSize: 13.5, fontWeight: 500, color: tokens.colors.text, lineHeight: 1.35 }}>
          {task.title}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
          <AppPriorityBadge priority={task.priority || 'MEDIUM'} />
          {task.department && (
            <span
              style={{
                fontSize: 11,
                padding: '1px 6px',
                borderRadius: 4,
                background: tokens.colors.surfaceSecondary,
                color: tokens.colors.textSecondary,
                border: `1px solid ${tokens.colors.border}`,
              }}
            >
              {task.department}
            </span>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: 6,
            borderTop: `1px solid ${tokens.colors.border}`,
            fontSize: 11.5,
            color: overdue ? tokens.colors.danger : tokens.colors.textSecondary,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Calendar size={12} />
            {formatDate(task.dueDate)}
          </span>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            {checklist.length > 0 && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                <CheckSquare size={12} />
                {doneCount}/{checklist.length}
              </span>
            )}
            {task.assignedEmployeeName && (
              <Tooltip title={task.assignedEmployeeName}>
                <Avatar size={20} style={{ backgroundColor: tokens.colors.primaryNavy, fontSize: 10 }}>
                  {task.assignedEmployeeName.slice(0, 2).toUpperCase()}
                </Avatar>
              </Tooltip>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  )
}

interface DroppableColumnProps {
  colKey: string
  label: string
  tasks: BackendTaskItem[]
  onOpenTask: (task: BackendTaskItem) => void
  canEdit: boolean
}

const DroppableColumn: React.FC<DroppableColumnProps> = ({
  colKey,
  label,
  tasks,
  onOpenTask,
  canEdit,
}) => {
  const { tokens } = useTheme()
  const { setNodeRef, isOver } = useDroppable({ id: colKey })

  return (
    <div
      ref={setNodeRef}
      style={{
        minWidth: 270,
        width: 280,
        flexShrink: 0,
        background: isOver ? tokens.colors.primaryLight : tokens.colors.surfaceSecondary,
        border: `1px solid ${isOver ? tokens.colors.primaryBlue : tokens.colors.border}`,
        borderRadius: tokens.radii.lg,
        padding: 10,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        transition: 'border-color 0.15s ease, background 0.15s ease',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '2px 4px' }}>
        <AppStatusBadge status={colKey} label={label} />
        <span style={{ fontSize: 12, fontWeight: 700, color: tokens.colors.textSecondary }}>
          {tasks.length}
        </span>
      </div>

      <SortableContext items={tasks.map((t) => `task-${t.id}`)} strategy={verticalListSortingStrategy}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minHeight: 120 }}>
          {tasks.map((task) => (
            <SortableTaskCard key={task.id} task={task} onOpen={onOpenTask} canEdit={canEdit} />
          ))}
        </div>
      </SortableContext>
    </div>
  )
}

const SortableChecklistRow: React.FC<{
  item: ChecklistItem
  onToggle: (id: string) => void
}> = ({ item, onToggle }) => {
  const { tokens } = useTheme()
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: item.id })

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '6px 8px',
        background: tokens.colors.surfaceSecondary,
        border: `1px solid ${tokens.colors.border}`,
        borderRadius: tokens.radii.sm,
      }}
    >
      <span {...attributes} {...listeners} style={{ cursor: 'grab', color: tokens.colors.textMuted }}>
        <GripVertical size={13} />
      </span>
      <Checkbox checked={item.done} onChange={() => onToggle(item.id)}>
        <span style={{ textDecoration: item.done ? 'line-through' : 'none', fontSize: 13 }}>
          {item.text}
        </span>
      </Checkbox>
    </div>
  )
}

export const TaskKanbanBoard: React.FC = () => {
  const { message } = AntdApp.useApp()
  const { tokens } = useTheme()
  const { can } = useAuth()
  const { departments: masterDepartments } = useRelationalDb()
  const canEdit = can.edit('/tasks')
  const canInsert = can.insert('/tasks')

  const [tasks, setTasks] = useState<BackendTaskItem[]>([])
  const [loading, setLoading] = useState(false)
  const [deptFilter, setDeptFilter] = useState<string>('ALL')
  const [activeTask, setActiveTask] = useState<BackendTaskItem | null>(null)
  const [selectedTask, setSelectedTask] = useState<BackendTaskItem | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [checklistItems, setChecklistItems] = useState<ChecklistItem[]>([])
  const [form] = Form.useForm()

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const loadTasks = useCallback(async () => {
    setLoading(true)
    try {
      const data = await taskApi.getAll()
      setTasks(Array.isArray(data) ? data : [])
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Failed to load tasks')
    } finally {
      setLoading(false)
    }
  }, [message])

  useEffect(() => {
    loadTasks()
  }, [loadTasks])

  const departments = useMemo(() => {
    const set = new Set<string>(masterDepartments.map((d) => d.name).filter(Boolean))
    tasks.forEach((t) => {
      if (t.department) set.add(t.department)
    })
    return Array.from(set).sort()
  }, [tasks, masterDepartments])

  const filteredTasks = useMemo(() => {
    if (deptFilter === 'ALL') return tasks
    return tasks.filter((t) => t.department === deptFilter)
  }, [tasks, deptFilter])

  const grouped = useMemo(() => {
    const map: Record<string, BackendTaskItem[]> = {}
    KANBAN_COLUMNS.forEach((c) => {
      map[c.key] = []
    })
    filteredTasks.forEach((t) => {
      const key = normalizeStatus(t.status)
      map[key].push(t)
    })
    return map
  }, [filteredTasks])

  const handleDragStart = (event: DragStartEvent) => {
    const task = event.active.data.current?.task as BackendTaskItem | undefined
    setActiveTask(task ?? null)
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveTask(null)
    if (!canEdit) return
    const { active, over } = event
    if (!over) return

    const activeId = String(active.id)
    const taskId = Number(activeId.replace('task-', ''))
    const task = tasks.find((t) => t.id === taskId)
    if (!task) return

    const overId = String(over.id)
    let targetStatus = KANBAN_COLUMNS.some((c) => c.key === overId)
      ? overId
      : normalizeStatus(tasks.find((t) => `task-${t.id}` === overId)?.status)

    const currentStatus = normalizeStatus(task.status)
    if (!targetStatus || targetStatus === currentStatus) return

    // Optimistic UI update
    const previousTasks = tasks
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: targetStatus } : t))
    )

    try {
      await taskApi.transitionStatus(taskId, targetStatus, `Moved via Kanban to ${targetStatus}`)
      message.success(`Task moved to ${targetStatus.replace(/_/g, ' ')}`)
    } catch (err) {
      // Rollback on failure
      setTasks(previousTasks)
      message.error(err instanceof Error ? err.message : 'Status update failed — reverted')
    }
  }

  const openTaskDetail = (task: BackendTaskItem) => {
    setSelectedTask(task)
    setChecklistItems(parseChecklist(task.checklistJson))
  }

  const handleChecklistDragEnd = async (event: DragEndEvent) => {
    if (!selectedTask?.id) return
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = checklistItems.findIndex((i) => i.id === active.id)
    const newIndex = checklistItems.findIndex((i) => i.id === over.id)
    const reordered = arrayMove(checklistItems, oldIndex, newIndex)
    setChecklistItems(reordered)

    try {
      const updated = await taskApi.updateChecklist(selectedTask.id, JSON.stringify(reordered))
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
    } catch {
      message.error('Failed to persist checklist order')
    }
  }

  const toggleChecklistItem = async (id: string) => {
    if (!selectedTask?.id) return
    const next = checklistItems.map((i) => (i.id === id ? { ...i, done: !i.done } : i))
    setChecklistItems(next)
    try {
      const updated = await taskApi.updateChecklist(selectedTask.id, JSON.stringify(next))
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
    } catch {
      message.error('Failed to update checklist')
    }
  }

  const handleCreateTask = async () => {
    try {
      const values = await form.validateFields()
      await taskApi.saveTask({
        title: values.title,
        description: values.description,
        department: values.department,
        priority: values.priority || 'MEDIUM',
        status: 'PENDING',
        dueDate: values.dueDate,
      })
      message.success('Task created')
      setCreateOpen(false)
      form.resetFields()
      loadTasks()
    } catch {
      // validation or API error
    }
  }

  return (
    <div>
      <AppPageHeader
        title="Task Kanban Board"
        subtitle="Drag tasks across workflow stages with real-time backend persistence"
        breadcrumbs={[{ title: 'Tasks' }, { title: 'Kanban Board' }]}
        actions={
          <>
            <Select
              value={deptFilter}
              onChange={setDeptFilter}
              style={{ width: 180 }}
              options={[
                { value: 'ALL', label: 'All Departments' },
                ...departments.map((d) => ({ value: d, label: d })),
              ]}
            />
            <Button icon={<RefreshCw size={14} />} loading={loading} onClick={loadTasks}>
              Refresh
            </Button>
            {canInsert && (
              <Button type="primary" icon={<Plus size={14} />} onClick={() => setCreateOpen(true)}>
                New Task
              </Button>
            )}
          </>
        }
      />

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 12 }}>
          {KANBAN_COLUMNS.map((col) => (
            <DroppableColumn
              key={col.key}
              colKey={col.key}
              label={col.label}
              tasks={grouped[col.key] || []}
              onOpenTask={openTaskDetail}
              canEdit={canEdit}
            />
          ))}
        </div>

        <DragOverlay>
          {activeTask ? (
            <div
              style={{
                width: 260,
                background: tokens.colors.surface,
                border: `1px solid ${tokens.colors.primaryBlue}`,
                borderRadius: tokens.radii.md,
                padding: 12,
                boxShadow: tokens.shadows.md,
              }}
            >
              <div style={{ fontSize: 13.5, fontWeight: 500 }}>{activeTask.title}</div>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Task Detail & Checklist Reordering Drawer */}
      <AppDrawer
        open={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
        title={selectedTask?.title || 'Task Details'}
        subtitle={selectedTask?.taskCode || `TSK-${selectedTask?.id}`}
      >
        {selectedTask && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <AppStatusBadge status={selectedTask.status} />
              <AppPriorityBadge priority={selectedTask.priority} />
            </div>

            {selectedTask.description && (
              <p style={{ margin: 0, color: tokens.colors.textSecondary, fontSize: 13.5 }}>
                {selectedTask.description}
              </p>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 13 }}>
              <div>
                <span style={{ color: tokens.colors.textSecondary }}>Department: </span>
                <strong>{selectedTask.department || '—'}</strong>
              </div>
              <div>
                <span style={{ color: tokens.colors.textSecondary }}>Due Date: </span>
                <strong>{formatDate(selectedTask.dueDate)}</strong>
              </div>
              <div>
                <span style={{ color: tokens.colors.textSecondary }}>Assignee: </span>
                <strong>{selectedTask.assignedEmployeeName || 'Unassigned'}</strong>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <Clock size={13} />
                <span>{selectedTask.actualMinutesLogged || 0} mins logged</span>
              </div>
            </div>

            <div>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
                Checklist (Drag to reorder)
              </div>
              {checklistItems.length === 0 ? (
                <div style={{ fontSize: 12.5, color: tokens.colors.textSecondary }}>
                  No checklist items for this task.
                </div>
              ) : (
                <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={handleChecklistDragEnd}>
                  <SortableContext items={checklistItems.map((i) => i.id)} strategy={verticalListSortingStrategy}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {checklistItems.map((item) => (
                        <SortableChecklistRow key={item.id} item={item} onToggle={toggleChecklistItem} />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
              )}
            </div>
          </div>
        )}
      </AppDrawer>

      {/* Create Task Drawer */}
      <AppDrawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Task"
        footer={
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="primary" onClick={handleCreateTask}>
              Create Task
            </Button>
          </div>
        }
      >
        <Form form={form} layout="vertical">
          <Form.Item name="title" label="Task Title" rules={[{ required: true, message: 'Title is required' }]}>
            <Input placeholder="Enter task title" />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input.TextArea rows={3} placeholder="Task details" />
          </Form.Item>
          <Form.Item name="department" label="Department">
            <Select
              showSearch
              allowClear
              optionFilterProp="label"
              placeholder="Select department"
              options={departments.map((d) => ({ value: d, label: d }))}
            />
          </Form.Item>
          <Form.Item name="priority" label="Priority" initialValue="MEDIUM">
            <Select
              options={[
                { value: 'LOW', label: 'Low' },
                { value: 'MEDIUM', label: 'Medium' },
                { value: 'HIGH', label: 'High' },
                { value: 'CRITICAL', label: 'Critical' },
              ]}
            />
          </Form.Item>
          <Form.Item name="dueDate" label="Due Date (YYYY-MM-DD)">
            <Input type="date" />
          </Form.Item>
        </Form>
      </AppDrawer>
    </div>
  )
}

export default TaskKanbanBoard
