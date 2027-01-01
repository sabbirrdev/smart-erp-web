import React, { useCallback, useEffect, useMemo, useState } from 'react'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import listPlugin from '@fullcalendar/list'
import interactionPlugin, { type DateClickArg } from '@fullcalendar/interaction'
import type { EventClickArg, EventDropArg, EventInput } from '@fullcalendar/core'
import { App as AntdApp, Button, Form, Input, Select } from 'antd'
import { Calendar as CalendarIcon, Plus, RefreshCw } from 'lucide-react'
import {
  AppDrawer,
  AppPageHeader,
  AppPriorityBadge,
  AppStatusBadge,
  formatDate,
  useTheme,
} from '../../../../design-system'
import { adminSetupApi, hrmApi, taskApi, type BackendTaskItem, type Holiday } from '../../../../services/api'
import { useAuth } from '../../../../platform/useAuth'
import { useRelationalDb } from '../../../../platform/useRelationalDb'

export const TaskCalendarView: React.FC = () => {
  const { message } = AntdApp.useApp()
  const { tokens } = useTheme()
  const { can } = useAuth()
  const { departments: masterDepartments } = useRelationalDb()
  const canEdit = can.edit('/tasks')

  const [tasks, setTasks] = useState<BackendTaskItem[]>([])
  const [holidays, setHolidays] = useState<Holiday[]>([])
  const [leaves, setLeaves] = useState<Array<{ id?: number; employeeName?: string; startDate: string; endDate: string; status?: string }>>([])
  const [deptFilter, setDeptFilter] = useState<string>('ALL')
  const [loading, setLoading] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState<{ title: string; type: string; task?: BackendTaskItem; date?: string } | null>(null)
  const [createDate, setCreateDate] = useState<string | null>(null)
  const [form] = Form.useForm()

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [taskRes, holRes, leaveRes] = await Promise.all([
        taskApi.getAll().catch(() => []),
        adminSetupApi.getHolidays().catch(() => []),
        hrmApi.getLeaves().catch(() => []),
      ])
      setTasks(Array.isArray(taskRes) ? taskRes : [])
      setHolidays(Array.isArray(holRes) ? holRes : [])
      setLeaves(Array.isArray(leaveRes) ? leaveRes : [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const departments = useMemo(() => {
    const set = new Set<string>(masterDepartments.map((d) => d.name).filter(Boolean))
    tasks.forEach((t) => {
      if (t.department) set.add(t.department)
    })
    return Array.from(set).sort()
  }, [tasks, masterDepartments])

  const events = useMemo<EventInput[]>(() => {
    const list: EventInput[] = []

    tasks
      .filter((t) => deptFilter === 'ALL' || t.department === deptFilter)
      .forEach((t) => {
        if (!t.dueDate) return
        const isDone = (t.status || '').toUpperCase() === 'COMPLETED'
        list.push({
          id: `task-${t.id}`,
          title: `[Task] ${t.title}`,
          start: t.dueDate.slice(0, 10),
          backgroundColor: isDone ? tokens.colors.success : tokens.colors.primaryBlue,
          borderColor: isDone ? tokens.colors.success : tokens.colors.primaryNavy,
          editable: canEdit,
          extendedProps: { type: 'TASK', task: t },
        })
      })

    holidays.forEach((h) => {
      const start = h.holidayDate || h.fromDate
      if (!start) return
      list.push({
        id: `hol-${h.id ?? h.name}`,
        title: `[Holiday] ${h.name}`,
        start: start.slice(0, 10),
        backgroundColor: tokens.colors.accentTeal,
        borderColor: tokens.colors.accentTeal,
        editable: false,
        extendedProps: { type: 'HOLIDAY', date: start },
      })
    })

    leaves
      .filter((l) => (l.status || '').toUpperCase() === 'APPROVED')
      .forEach((l) => {
        if (!l.startDate) return
        list.push({
          id: `leave-${l.id}`,
          title: `[Leave] ${l.employeeName || 'Employee'}`,
          start: l.startDate.slice(0, 10),
          end: l.endDate ? l.endDate.slice(0, 10) : undefined,
          backgroundColor: tokens.colors.warning,
          borderColor: tokens.colors.warning,
          editable: false,
          extendedProps: { type: 'LEAVE', date: l.startDate },
        })
      })

    return list
  }, [tasks, holidays, leaves, deptFilter, tokens, canEdit])

  const handleEventDrop = async (info: EventDropArg) => {
    const task = info.event.extendedProps?.task as BackendTaskItem | undefined
    if (!task?.id) {
      info.revert()
      return
    }
    const nextDate = info.event.startStr.slice(0, 10)
    try {
      await taskApi.saveTask({ ...task, dueDate: nextDate })
      setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, dueDate: nextDate } : t)))
      message.success(`Rescheduled to ${nextDate}`)
    } catch {
      info.revert()
      message.error('Failed to reschedule task')
    }
  }

  const handleEventClick = (info: EventClickArg) => {
    const props = info.event.extendedProps
    setSelectedEvent({
      title: info.event.title,
      type: props.type,
      task: props.task,
      date: info.event.startStr,
    })
  }

  const handleDateClick = (arg: DateClickArg) => {
    if (!can.insert('/tasks')) return
    setCreateDate(arg.dateStr.slice(0, 10))
    form.setFieldsValue({ dueDate: arg.dateStr.slice(0, 10), priority: 'MEDIUM' })
  }

  const handleCreateTask = async () => {
    try {
      const vals = await form.validateFields()
      await taskApi.saveTask({
        title: vals.title,
        department: vals.department,
        priority: vals.priority || 'MEDIUM',
        status: 'PENDING',
        dueDate: vals.dueDate,
      })
      message.success('Scheduled task created')
      setCreateDate(null)
      form.resetFields()
      loadData()
    } catch {
      // ignore
    }
  }

  return (
    <div>
      <AppPageHeader
        title="Enterprise Schedule & Calendar"
        subtitle="Unified view of tasks, approved leaves, and company holidays"
        breadcrumbs={[{ title: 'Tasks' }, { title: 'Calendar' }]}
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
            <Button icon={<RefreshCw size={14} />} loading={loading} onClick={loadData}>
              Refresh
            </Button>
            {can.insert('/tasks') && (
              <Button
                type="primary"
                icon={<Plus size={14} />}
                onClick={() => setCreateDate(new Date().toISOString().slice(0, 10))}
              >
                Schedule Task
              </Button>
            )}
          </>
        }
      />

      <div
        style={{
          background: tokens.colors.surface,
          border: `1px solid ${tokens.colors.border}`,
          borderRadius: tokens.radii.lg,
          padding: 16,
          boxShadow: tokens.shadows.xs,
        }}
      >
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek',
          }}
          events={events}
          editable={canEdit}
          eventDrop={handleEventDrop}
          eventClick={handleEventClick}
          dateClick={handleDateClick}
          height="auto"
        />
      </div>

      <AppDrawer
        open={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        title={selectedEvent?.title || 'Event Details'}
        subtitle={selectedEvent?.type}
      >
        {selectedEvent?.task ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <AppStatusBadge status={selectedEvent.task.status} />
              <AppPriorityBadge priority={selectedEvent.task.priority} />
            </div>
            <div>
              <strong>Department: </strong>
              {selectedEvent.task.department || '—'}
            </div>
            <div>
              <strong>Due Date: </strong>
              {formatDate(selectedEvent.task.dueDate)}
            </div>
            <div>
              <strong>Assignee: </strong>
              {selectedEvent.task.assignedEmployeeName || 'Unassigned'}
            </div>
            {selectedEvent.task.description && <p>{selectedEvent.task.description}</p>}
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CalendarIcon size={16} />
            <span>Date: {formatDate(selectedEvent?.date)}</span>
          </div>
        )}
      </AppDrawer>

      <AppDrawer
        open={Boolean(createDate)}
        onClose={() => setCreateDate(null)}
        title="Schedule Task"
        footer={
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button onClick={() => setCreateDate(null)}>Cancel</Button>
            <Button type="primary" onClick={handleCreateTask}>
              Save Task
            </Button>
          </div>
        }
      >
        <Form form={form} layout="vertical">
          <Form.Item name="title" label="Task Title" rules={[{ required: true }]}>
            <Input placeholder="Task title" />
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
          <Form.Item name="dueDate" label="Due Date">
            <Input type="date" />
          </Form.Item>
        </Form>
      </AppDrawer>
    </div>
  )
}

export default TaskCalendarView
