import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity, AlertCircle, Bell, BookOpen, CalendarDays, Camera, Check, CheckCheck,
  ChevronDown, ChevronLeft, ChevronRight, CircleHelp, ClipboardCheck, Clock3, Code2,
  Filter, FolderKanban, ListChecks, LogOut, Mail, MapPin, Menu, MessageSquare,
  PanelLeftClose, Phone, Plus, Search, ShieldCheck, SlidersHorizontal, Sparkles,
  UserRound, Users, X,
} from 'lucide-react'
import { api } from '../api'

const tabs = ['All Tasks', 'Not Started', 'In Progress', 'Completed', 'Overdue', 'Closed']
const statusClass = { 'In Progress': 'status-progress', 'Pending Review': 'status-review', 'Not Started': 'status-idle', Completed: 'status-done', Blocked: 'status-blocked', Overdue: 'status-blocked', Closed: 'status-idle' }
const priorityClass = { Critical: 'priority-high', High: 'priority-high', Medium: 'priority-medium', Low: 'priority-low' }
const countStatus = (tasks, status) => tasks.filter(task => task.status === status).length
const userNotificationsKey = user => `task_manager_user_read_notifications_${user.id || user.email || 'account'}`
function loadReadNotificationIds(key) { try { return JSON.parse(localStorage.getItem(key) || '[]') } catch { return [] } }
function formatNotificationTime(value) {
  if (!value) return 'Recently updated'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Recently updated' : new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(date)
}
function formatTaskDueDate(value) {
  if (!value) return 'No due date'
  const dateOnly = typeof value === 'string' ? value.match(/^(\d{4}-\d{2}-\d{2})/)?.[1] : null
  const date = dateOnly ? new Date(`${dateOnly}T12:00:00Z`) : new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(date)
}
function notificationsFromTasks(tasks, readIds) {
  const timeValue = task => Date.parse(task.updatedAt || task.createdAt || '') || 0
  return [...tasks].sort((a, b) => timeValue(b) - timeValue(a)).map(task => {
    const id = `task-${task.id}-${task.status}-${task.updatedAt || task.dueDate || task.due}`
    const overdue = task.status === 'Overdue'
    return { id, taskId: task.id, task, type: overdue ? 'System & Alerts' : 'Task Assignments', icon: overdue ? AlertCircle : ClipboardCheck, actor: overdue ? 'System Notification' : 'Task Manager', text: overdue ? `Task "${task.title}" is overdue.` : `Task "${task.title}" is assigned to you. Current status: ${task.status}.`, project: task.project, priority: task.priority === 'High' ? 'High Priority' : '', time: formatNotificationTime(task.updatedAt || task.createdAt), unread: !readIds.includes(id), accent: overdue ? 'red' : 'teal', actions: ['View Task'] }
  }).sort((a, b) => timeValue(b.task) - timeValue(a.task))
}

function BrandMark() {
  return <svg viewBox="0 0 64 64" role="img" aria-label="Task Manager logo"><defs><linearGradient id="brand-stroke" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#df3b9c" /><stop offset="1" stopColor="#20d7c0" /></linearGradient></defs><path d="M49 18 27 40l-9-9" fill="none" stroke="url(#brand-stroke)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path d="M49 31v15a5 5 0 0 1-5 5H17a5 5 0 0 1-5-5V19a5 5 0 0 1 5-5h20" fill="none" stroke="url(#brand-stroke)" strokeWidth="5" strokeLinecap="round" /></svg>
}

function ActionModal({ modal, onClose, onSubmit }) {
  const [values, setValues] = useState(() => Object.fromEntries((modal.fields ?? []).map(field => [field.name, field.value ?? ''])))
  useEffect(() => {
    const closeEscape = event => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', closeEscape)
    return () => document.removeEventListener('keydown', closeEscape)
  }, [onClose])
  const change = (name, value) => setValues(current => ({ ...current, [name]: value }))
  return <div className="user-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
    <section className={`user-action-modal ${modal.type === 'logout' ? 'logout-confirm-modal' : ''}`} role="dialog" aria-modal="true" aria-labelledby="user-modal-title">
      <header className={modal.type === 'logout' ? 'user-logout-header' : ''}><h2 id="user-modal-title"><span className={modal.type === 'logout' ? 'user-logout-header-icon' : 'user-modal-title-icon'}>{modal.type === 'logout' ? <LogOut size={19} /> : <FolderKanban size={21} />}</span>{modal.title}</h2><button type="button" aria-label="Close dialog" onClick={onClose}><X size={24} /></button></header>
      {modal.type === 'logout' ? <><div className="user-logout-content"><span className="user-logout-icon"><LogOut size={30} /></span><p>{modal.description || 'Are you sure you want to logout?'}</p></div><div className="user-modal-actions user-logout-actions"><button type="button" className="user-logout-no" onClick={onClose}>No</button><button type="button" className="user-logout-yes" onClick={() => onSubmit(values)}><Check size={16} />Yes, Logout</button></div></> : <><form id="user-action-modal-form" onSubmit={event => { event.preventDefault(); onSubmit(values) }}>
        {modal.description && <p className="user-modal-description">{modal.description}</p>}
        <div className="user-modal-fields">{(modal.fields ?? []).map(field => <label key={field.name} className={`${field.type === 'checkbox' ? 'user-modal-checkbox' : ''} ${field.type === 'textarea' || ['title', 'subject', 'message'].includes(field.name) ? 'user-modal-field-wide' : ''}`}>{field.type === 'checkbox' ? <><input type="checkbox" checked={Boolean(values[field.name])} onChange={event => change(field.name, event.target.checked)} />{field.label}</> : <>{field.label}{field.type === 'textarea' ? <textarea required={field.required !== false} rows={3} value={values[field.name]} onChange={event => change(field.name, event.target.value)} placeholder={field.placeholder} /> : field.type === 'select' ? <select required={field.required !== false} value={values[field.name]} onChange={event => change(field.name, event.target.value)}>{field.options.map(option => <option key={option} value={option}>{option}</option>)}</select> : <input required={field.required !== false} type={field.type ?? 'text'} value={values[field.name]} onChange={event => change(field.name, event.target.value)} placeholder={field.placeholder} />}</>}</label>)}</div>
      </form><div className="user-modal-actions"><button type="submit" form="user-action-modal-form" className="user-modal-submit"><Check size={18} />{modal.submitLabel ?? 'Submit'}</button></div></>}
    </section>
  </div>
}

function Sidebar({ active, setActive, open, onClose, onLogout, logoutConfirmOpen }) {
  const links = [[ListChecks, 'My Tasks'], [FolderKanban, 'Project Board'], [LogOut, 'Logout']]
  return <>
    {open && <button aria-label="Close navigation" className="user-mobile-scrim" onClick={onClose} />}
    <aside className={`user-sidebar ${open ? 'sidebar-open' : ''}`}>
      <div className="user-sidebar-brand"><div className="user-brand-mark"><BrandMark /></div><h1>Task <span>Manager</span></h1><p>Task Management System</p><b>USER PORTAL</b></div>
      <nav aria-label="User navigation">{links.map(([Icon, label], index) => <button key={label} className={`${active === label ? 'active' : ''} ${label === 'Logout' ? `logout-nav-item ${logoutConfirmOpen ? 'logout-selected' : ''}` : ''}`} onClick={() => { if (label === 'Logout') onLogout(); else setActive(label); onClose() }}><Icon size={15} />{label}{index === 3 && <span className="nav-badge">3</span>}</button>)}</nav>
      <div className="sidebar-wave-art" aria-hidden="true" />
    </aside>
  </>
}

function TaskCard({ task, selected, onClick }) {
  return <button className={`user-task-card ${selected ? 'is-selected' : ''}`} onClick={onClick} aria-pressed={selected}>
    <span className="task-card-check">{selected && <Check size={10} />}</span>
    <span className="task-card-main"><strong>{task.title}</strong><span className="task-card-meta"><span>Project<b>{task.project}</b></span><span>Priority<b><i className={`priority-pill ${priorityClass[task.priority]}`}>{task.priority}</i></b></span><span>Due<b>{task.due}</b></span></span><span className="task-card-foot"><span className="task-assigned-label"><UserRound size={10} />Assigned to {task.assignedToName || 'You'}</span><span className="task-assignee-id">#{task.id}</span></span></span>
    <span className={`status-pill ${statusClass[task.status]}`}>{task.status}</span>
  </button>
}

function TaskDetails({ task, onUpdate }) {
  const [status, setStatus] = useState(task.status)
  useEffect(() => setStatus(task.status), [task.id, task.status])
  const statusLocked = task.status === 'Overdue' || task.status === 'Closed'
  return <section className="task-detail-panel" aria-label="Task details">
    <div className="detail-panel-heading"><div><span className="eyebrow">Selected task</span><h2>Task Details &amp; Status Update</h2></div><PanelLeftClose size={17} /></div>
    <div className="task-detail-content">
      <div className="detail-task-heading"><h3>{task.title}</h3><div className="detail-tags"><span>Project: {task.project}</span><span>ID: #{task.id}</span></div></div>
      <div className="detail-facts"><div><span>Status</span><strong><i className={`status-pill ${statusClass[task.status]}`}>{task.status}</i></strong></div><div><span>Priority</span><strong><i className={`priority-pill ${priorityClass[task.priority]}`}>{task.priority}</i></strong></div><div><span>Due Date</span><strong>{task.due}</strong></div><div><span>Assigned To</span><strong><i className="detail-avatar">{task.assigneeInitials || 'U'}</i> {task.assignedToName || 'You'}</strong></div></div>
      <p className="detail-description">{task.description || 'No description provided.'}</p>
      <form className="task-update-form" onSubmit={event => { event.preventDefault(); onUpdate(task.id, status) }}><div className="update-form-title"><SlidersHorizontal size={14} /><h4>Update task status</h4></div><p className="task-update-help">Your status change is saved and visible to the Admin.</p><div className="update-fields"><label>Status<select value={status} onChange={event => setStatus(event.target.value)}>{task.status === 'Overdue' && <option value="Overdue" disabled>Overdue — Admin closure required</option>}{task.status === 'Closed' && <option value="Closed" disabled>Closed</option>}<option value="Not Started">Not Started</option><option value="In Progress" disabled={task.status === 'Overdue' || task.status === 'Closed'}>In Progress</option><option value="Completed" disabled={task.status === 'Closed'}>Completed</option></select></label></div><div className="detail-actions"><button type="submit" className="primary-button" disabled={statusLocked || status === task.status}><Check size={14} />Update Status</button>{statusLocked && <span className="task-status-lock-note">{task.status === 'Overdue' ? 'Only Admin can close overdue tasks.' : 'This task is closed.'}</span>}</div></form>
    </div>
  </section>
}

function TaskCalendar({ tasks, events, onAddEvent }) {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [selectedDay, setSelectedDay] = useState(new Date().getDate())
  const [view, setView] = useState('Month')
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const firstDay = new Date(year, monthIndex, 1).getDay()
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const monthLabel = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(month)
  const dueDay = task => task.due === 'Completed' ? null : Number(task.due.match(/^\d+/)?.[0])
  const monthTasks = tasks.filter(task => dueDay(task) && task.due.includes(monthLabel.split(' ')[0].slice(0, 3)))
  const visibleEvents = events.filter(event => event.date.startsWith(`${year}-${String(monthIndex + 1).padStart(2, '0')}`))
  const miscEvents = {}
  const gridCells = Array.from({ length: 35 }, (_, index) => {
    const day = index - firstDay + 1
    return day < 1 ? { day: new Date(year, monthIndex, 0).getDate() + day, outside: true } : day > daysInMonth ? { day: day - daysInMonth, outside: true } : { day, outside: false }
  })
  const goMonth = delta => setMonth(new Date(year, monthIndex + delta, 1))
  return <main className="user-main calendar-main">
    <div className="calendar-page-heading"><div className="calendar-title"><span className="page-title-icon tile-calendar"><CalendarDays size={20} /></span><div><h1>Task Calendar</h1><p>Schedule, manage, and track your task deadlines and milestones.</p></div></div><div className="calendar-view-switch">{['Month', 'Week', 'Day', 'List'].map(label => <button key={label} className={view === label ? 'selected' : ''} onClick={() => setView(label)}>{label}</button>)}</div></div>
    <div className="calendar-layout"><section className="calendar-board"><div className="calendar-toolbar"><div className="calendar-month-controls"><button onClick={() => goMonth(-1)} aria-label="Previous month"><ChevronLeft size={15} /></button><button onClick={() => setMonth(new Date(2026, 11, 1))}>Today</button><button onClick={() => goMonth(1)} aria-label="Next month"><ChevronRight size={15} /></button><h2>{monthLabel}</h2></div><button className="calendar-add-button" onClick={onAddEvent}><Plus size={13} />Add Event/Task</button></div>
      {view === 'Month' ? <div className="month-grid"><div className="weekday-row">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => <b key={day}>{day}</b>)}</div><div className="month-days">{gridCells.map((cell, index) => { const taskEvents = !cell.outside ? monthTasks.filter(task => dueDay(task) === cell.day) : []; const extras = !cell.outside ? [...(miscEvents[cell.day] ?? []).map((text, i) => ({ text, priority: ['Low', 'Medium', 'High'][i % 3] })), ...visibleEvents.filter(event => event.date.endsWith(`-${String(cell.day).padStart(2, '0')}`)).map(event => ({ text: event.title, priority: event.priority }))] : []; return <button key={index} className={`month-day ${cell.outside ? 'outside' : ''} ${cell.day === selectedDay && !cell.outside ? 'today' : ''}`} onClick={() => !cell.outside && setSelectedDay(cell.day)}><span className="day-number">{cell.day === selectedDay && !cell.outside ? <i>Today</i> : null}{cell.day}</span>{[...taskEvents.map(task => ({ text: task.title.split(' - ')[0], priority: task.priority })), ...extras].slice(0, 2).map((event, i) => <span key={`${event.text}-${i}`} className={`calendar-event event-${event.priority.toLowerCase()}`}>{event.text}</span>)}</button> })}</div></div> : <div className="calendar-list-view">{monthTasks.length || visibleEvents.length ? [...monthTasks.map(task => ({ id: task.id, due: task.due, priority: task.priority, title: task.title, project: task.project })), ...visibleEvents.map(event => ({ id: event.id, due: event.date, priority: event.priority, title: event.title, project: event.project || 'Calendar event' }))].map(task => <article key={task.id}><b>{task.due}</b><span className={`priority-pill ${priorityClass[task.priority]}`}>{task.priority}</span><strong>{task.title}</strong><small>{task.project}</small></article>) : <p>No scheduled tasks for {monthLabel}.</p>}</div>}
      <div className="calendar-summary"><span><i className="dot-teal" />Total: {monthTasks.length + Object.keys(miscEvents).length} Scheduled Tasks</span><span><i className="dot-purple" />3 Milestones</span><span><i className="dot-red" />2 High Priority Tasks</span></div></section>
      <aside className="calendar-side"><div className="mini-calendar-head"><button onClick={() => goMonth(-1)} aria-label="Previous month"><ChevronLeft size={14} /></button><b>{monthLabel}</b><button onClick={() => goMonth(1)} aria-label="Next month"><ChevronRight size={14} /></button></div><div className="mini-calendar-grid">{['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(day => <b key={day}>{day}</b>)}{gridCells.map((cell, i) => <button key={i} className={`${cell.outside ? 'outside' : ''} ${!cell.outside && cell.day === selectedDay ? 'selected' : ''}`} onClick={() => !cell.outside && setSelectedDay(cell.day)}>{cell.day}</button>)}</div><div className="calendar-legend"><h3>Task Legend / Filters</h3><span><i className="dot-red" />High Priority</span><span><i className="dot-purple" />Medium Priority</span><span><i className="dot-teal" />Low Priority</span><span><i className="dot-navy" />Meetings / Sync</span></div><div className="upcoming-tasks"><h3>Upcoming Tasks (Dec {Math.max(1, selectedDay - 1)} - Dec {selectedDay + 5})</h3>{monthTasks.filter(task => dueDay(task) >= selectedDay).slice(0, 3).map(task => <article key={task.id} className={`upcoming-card border-${task.priority.toLowerCase()}`}><b>{task.title}</b><small>{task.project}</small><span className={`priority-pill ${priorityClass[task.priority]}`}>{task.priority} Priority</span><time>{task.due.split(' ')[0]} Dec</time></article>)}</div></aside>
    </div>
  </main>
}

function ProjectPicker({ projects, value, onChange }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const closeOutside = event => {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    const closeEscape = event => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', closeOutside)
    document.addEventListener('keydown', closeEscape)
    return () => {
      document.removeEventListener('mousedown', closeOutside)
      document.removeEventListener('keydown', closeEscape)
    }
  }, [open])

  return <div className="project-picker-wrap" ref={rootRef}>
    <button type="button" className="project-picker-trigger" aria-label="Select project" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(current => !current)}><FolderKanban size={12} /><span>{value}</span><ChevronDown size={12} /></button>
    {open && <div className="project-picker-menu" role="listbox" aria-label="Select project">{projects.map(project => <button type="button" role="option" aria-selected={value === project} className={value === project ? 'is-selected' : ''} key={project} onClick={() => { onChange(project); setOpen(false) }}>{project}</button>)}</div>}
  </div>
}

function BoardFilterDropdown({ value, options, onChange, label, prefix }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const closeOutside = event => {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    const closeEscape = event => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', closeOutside)
    document.addEventListener('keydown', closeEscape)
    return () => {
      document.removeEventListener('mousedown', closeOutside)
      document.removeEventListener('keydown', closeEscape)
    }
  }, [open])

  return <div className="board-filter-picker-wrap" ref={rootRef}>
    <button type="button" className="board-filter-picker-trigger" aria-label={label} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(current => !current)}><span>{prefix}{value}</span><ChevronDown className={open ? 'is-open' : ''} size={13} /></button>
    {open && <div className="board-filter-picker-menu" role="listbox" aria-label={label}>{options.map(option => <button type="button" role="option" aria-selected={value === option} className={value === option ? 'is-selected' : ''} key={option} onClick={() => { onChange(option); setOpen(false) }}>{option}</button>)}</div>}
  </div>
}

function ProjectBoard({ tasks, onStatusChange }) {
  const [boardView, setBoardView] = useState('Kanban Board')
  const [priorityFilter, setPriorityFilter] = useState('All Priorities')
  const [groupBy, setGroupBy] = useState('Status')
  const [project, setProject] = useState('All Projects')
  const projectNames = [...new Set(tasks.map(task => task.project).filter(Boolean))]
  const columns = [
    { title: 'To Do', status: 'Not Started', color: 'todo' },
    { title: 'In Progress', status: 'In Progress', color: 'progress' },
    { title: 'Overdue', status: 'Overdue', color: 'review' },
    { title: 'Completed', status: 'Completed', color: 'complete' },
  ]
  const boardGroups = groupBy === 'Status' ? columns.map(column => ({ ...column, key: 'status', value: column.status })) : groupBy === 'Priority' ? [{ title: 'High', key: 'priority', value: 'High', color: 'review' }, { title: 'Medium', key: 'priority', value: 'Medium', color: 'progress' }, { title: 'Low', key: 'priority', value: 'Low', color: 'complete' }] : projectNames.map((name, index) => ({ title: name, key: 'project', value: name, color: ['todo', 'progress', 'review', 'complete'][index % 4] }))
  const visibleTasks = tasks.filter(task => (project === 'All Projects' || task.project === project) && (priorityFilter === 'All Priorities' || task.priority === priorityFilter))
  return <main className="user-main project-board-main">
    <div className="board-page-heading"><div className="board-title"><span className="page-title-icon tile-project"><FolderKanban size={20} /></span><div><h1>Project Board</h1><p>Kanban board for managing tasks across development stages and sprints.</p></div></div><div className="board-heading-actions"><span className="board-date"><CalendarDays size={17} /><span>{new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(new Date())}</span><b>{new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' }).format(new Date())} IST</b></span><ProjectPicker projects={['All Projects', ...projectNames]} value={project} onChange={setProject} /><div className="board-view-switch">{['Kanban Board', 'List View', 'Timeline'].map(label => <button key={label} className={boardView === label ? 'selected' : ''} onClick={() => setBoardView(label)}>{label}</button>)}</div></div></div>
    <div className="board-filters"><BoardFilterDropdown label="Filter by priority" prefix="Filter by: " value={priorityFilter} options={["All Priorities", "High", "Medium", "Low"]} onChange={setPriorityFilter} /><BoardFilterDropdown label="Group by" prefix="Group by: " value={groupBy} options={["Status", "Priority", "Project"]} onChange={setGroupBy} /></div>
    {boardView === 'Kanban Board' ? <div className="kanban-columns">{boardGroups.map(group => { const columnTasks = visibleTasks.filter(task => task[group.key] === group.value); return <section className={`kanban-column column-${group.color}`} key={group.title}><header><h2>{group.title}<span>{columnTasks.length}</span></h2></header><div className="kanban-task-list">{columnTasks.map(task => { const done = task.subtasks.filter(item => item.done).length; const progress = Math.round(done / task.subtasks.length * 100); return <article className="kanban-task" key={task.id}><div className="kanban-task-top"><span className={`kanban-tag tag-${task.priority.toLowerCase()}`}>{task.tags[0]}</span><small>{task.project}</small></div><h3>{task.title}</h3><div className="kanban-priority">Priority: <span className={`priority-pill ${priorityClass[task.priority]}`}>{task.priority}</span></div><p className="kanban-due"><CalendarDays size={11} />Due: {task.due}{task.status === 'In Progress' && task.priority === 'High' ? ' (Tomorrow)' : ''}</p>{task.status !== 'Completed' && <div className="kanban-progress"><i style={{ width: `${progress}%` }} /></div>}<div className="kanban-task-footer"><span className="board-assignee"><i>RS</i>Rahul Sharma</span>{task.status === 'In Progress' && <span className="board-subtasks">{done}/{task.subtasks.length} subtasks</span>}{task.status === 'Completed' && <span className="board-done"><Check size={11} />Done</span>}<select aria-label={`Change status for ${task.title}`} value={task.status} onChange={event => onStatusChange(task.id, event.target.value)}><option value="Not Started">To Do</option><option value="In Progress">In Progress</option><option value="Pending Review">In Review</option><option value="Completed">Completed</option></select></div></article> })}{!columnTasks.length && <p className="kanban-empty">No tasks here</p>}</div></section> })}</div> : <div className="board-alt-view">{boardView === 'List View' ? visibleTasks.map(task => <article key={task.id}><strong>{task.title}</strong><span>{task.project}</span><span className={`priority-pill ${priorityClass[task.priority]}`}>{task.priority}</span><select aria-label={`Change status for ${task.title}`} value={task.status} onChange={event => onStatusChange(task.id, event.target.value)}><option value="Not Started">To Do</option><option value="In Progress">In Progress</option><option value="Pending Review">In Review</option><option value="Completed">Completed</option></select></article>) : <div className="timeline-view">{visibleTasks.map(task => <article key={task.id}><time>{task.due}</time><span className={`priority-pill ${priorityClass[task.priority]}`}>{task.priority}</span><strong>{task.title}</strong><i className={statusClass[task.status]}>{task.status}</i></article>)}</div>}</div>}
    <div className="board-footer"><span>Showing {boardGroups.length} {groupBy.toLowerCase()} groups · {visibleTasks.length} active board tasks · Sprint 4 (Dec 1 - Dec 15)</span><span><Check size={11} /> All changes saved locally</span></div>
  </main>
}

function NotificationsPage({ tasks, readNotificationIds, onMarkRead, onMarkAllRead, onModal, onViewTask }) {
  const [category, setCategory] = useState('All Notifications')
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [highOnly, setHighOnly] = useState(false)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(5)
  const notifications = notificationsFromTasks(tasks, readNotificationIds)
  const categories = [['All Notifications', Bell], ['Unread', Bell], ['Task Assignments', Check], ['Mentions & Comments', MessageSquare], ['Project Updates', FolderKanban], ['System & Alerts', AlertCircle]]
  const filtered = notifications.filter(item => (category === 'All Notifications' || category === 'Unread' || item.type === category) && (category !== 'Unread' && !unreadOnly || item.unread) && (!highOnly || item.priority === 'High Priority'))
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const counts = type => type === 'All Notifications' ? notifications.length : type === 'Unread' ? notifications.filter(item => item.unread).length : notifications.filter(item => item.type === type).length
  const today = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(new Date()).toUpperCase()
  return <main className="user-main notifications-main">
    <div className="notifications-heading"><div className="notifications-title"><span className="page-title-icon tile-notifications"><Bell size={20} /></span><div><h1>Notifications</h1><p>Live updates from the tasks assigned to your account.</p></div></div><div className="notifications-heading-actions"><span><CalendarDays size={17} /><span>{new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(new Date())}</span><b>{new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' }).format(new Date())} IST</b></span><button onClick={onMarkAllRead}><CheckCheck size={12} />Mark All as Read</button><button onClick={() => onModal({ title: 'Notification Settings', submitLabel: 'Save Settings', fields: [{ name: 'taskAssignments', label: 'Task assignments', type: 'checkbox', value: true }, { name: 'deadlines', label: 'Overdue alerts', type: 'checkbox', value: true }] })}><SlidersHorizontal size={12} />Notification Settings</button></div></div>
    <div className="notifications-layout"><aside className="notification-filters"><h2>Notification Categories</h2><nav>{categories.map(([label, Icon]) => <button key={label} className={category === label ? 'selected' : ''} onClick={() => { setCategory(label); setPage(1) }}><Icon size={13} /><span>{label}</span><b className={label === 'Unread' ? 'unread-count' : ''}>{counts(label)}</b></button>)}</nav><div className="quick-filters"><h3>Quick Filters</h3><label><span><Bell size={12} />Show Unread Only</span><input type="checkbox" checked={unreadOnly} onChange={event => { setUnreadOnly(event.target.checked); setPage(1) }} /></label><label><span><AlertCircle size={12} />High Priority Only</span><input type="checkbox" checked={highOnly} onChange={event => { setHighOnly(event.target.checked); setPage(1) }} /></label></div></aside><section className="notification-feed"><h2>TODAY — {today}</h2>{visible.map(item => { const Icon = item.icon; return <article key={item.id} className={`notification-card ${item.unread ? 'is-unread' : ''}`}><span className={`notification-type-icon ${item.accent}`}><Icon size={14} /></span><span className="notification-avatar"><Icon size={13} /></span><div className="notification-copy"><b>{item.actor}</b><p>{item.text}</p>{item.priority && <div><span className="priority-pill priority-high">{item.priority}</span><small>Due: {item.task.due}</small></div>}<small className="notification-project">{item.project || 'Task Management'}</small></div><div className="notification-actions"><button className="primary" onClick={() => onViewTask(item.taskId)}>View Task</button>{item.unread && <button onClick={() => onMarkRead(item.id)}>Mark as Read</button>}<small>{item.time}{item.unread && <b> · Unread</b>}</small></div></article> })}{!filtered.length && <div className="notification-empty">{notifications.length ? 'No notifications match these filters.' : 'No task notifications yet. New assignments and status changes will appear here.'}</div>}<div className="notification-pagination"><span>Showing {filtered.length ? (currentPage - 1) * pageSize + 1 : 0}-{Math.min(currentPage * pageSize, filtered.length)} of {filtered.length} notifications · <b>{notifications.filter(item => item.unread).length} Unread</b></span><label className="page-size-select">Rows per page<select value={pageSize} onChange={event => { setPageSize(Number(event.target.value)); setPage(1) }}>{[5, 10, 20].map(size => <option key={size}>{size}</option>)}</select></label><div className="pagination-controls"><button disabled={currentPage === 1} onClick={() => setPage(1)}>« First</button><button disabled={currentPage === 1} onClick={() => setPage(value => Math.max(1, value - 1))}>‹ Previous</button><button className="current">{currentPage}</button><button disabled={currentPage === pageCount} onClick={() => setPage(value => Math.min(pageCount, value + 1))}>Next ›</button><button disabled={currentPage === pageCount} onClick={() => setPage(pageCount)}>Last »</button></div></div></section></div>
  </main>
}

function ProfilePage({ onNotice, onModal }) {
  const initialProfile = { firstName: 'Rahul', lastName: 'Sharma', email: 'rahul.sharma@taskmanager.com', phone: '+91 98765 43210', title: 'Full-Stack Developer', department: 'Engineering & Product', bio: 'Building modern responsive web applications with React, Tailwind, and Node.js. Focused on performance, design systems, and seamless user experiences.', timezone: '(GMT+05:30) Mumbai, Kolkata, New Delhi', hours: '09:30 AM - 06:30 PM (IST)', project: 'Website Redesign' }
  const [profile, setProfile] = useState(initialProfile)
  const [saved, setSaved] = useState(initialProfile)
  const [tab, setTab] = useState('Personal Information')
  const update = (key, value) => setProfile(current => ({ ...current, [key]: value }))
  const save = event => { event.preventDefault(); setSaved(profile); onNotice('Your profile changes have been saved.') }
  const reset = () => { setProfile(saved); onNotice('Profile fields reset to the last saved version.') }
  const tabs = [['Personal Information', UserRound], ['Work & Projects', FolderKanban], ['Security & Password', ShieldCheck], ['Notification Settings', Bell]]
  return <main className="user-main profile-main">
    <div className="profile-heading"><div className="profile-title"><span className="page-title-icon tile-profile"><UserRound size={20} /></span><div><h1>My Profile</h1><p>Manage your personal information, work preferences, and account settings.</p></div></div><div className="profile-heading-actions"><span className="profile-current-time"><CalendarDays size={17} /><span>{new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date())}</span><b>{new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(new Date())} IST</b></span><button onClick={() => onModal({ title: 'Public Profile Preview', description: `${profile.firstName} ${profile.lastName} · ${profile.title} · ${profile.department} · ${profile.email}` })}>View Public Profile</button></div></div>
    <div className="profile-layout"><aside className="profile-summary"><div className="profile-cover"><div className="profile-photo"><Camera size={20} /></div></div><h2>{profile.firstName} {profile.lastName}</h2><p>{profile.title} (Team Member)</p><span className="profile-location"><MapPin size={12} />Mumbai, India</span><span className="profile-active"><i />Active Now</span><div className="profile-skills"><span>React.js</span><span>Tailwind CSS</span><span>Node.js</span><span>TypeScript</span><span>PostgreSQL</span></div><div className="profile-stats"><div><b>42</b><span>Completed Tasks</span></div><div><b>8</b><span>In Progress</span></div><div><b>94.5%</b><span>Completion Rate</span></div><div><b>4</b><span>Projects Joined</span></div></div><div className="profile-contact"><div><Mail size={14} /><span>Email<b>{profile.email}</b></span></div><div><Phone size={14} /><span>Phone<b>{profile.phone}</b></span></div></div></aside>
      <section className="profile-settings"><div className="profile-tabs" role="tablist">{tabs.map(([label, Icon]) => <button key={label} className={tab === label ? 'selected' : ''} role="tab" aria-selected={tab === label} onClick={() => setTab(label)}><Icon size={12} />{label}</button>)}</div><form onSubmit={save}>
        {tab === 'Personal Information' && <><h2>Personal Details</h2><div className="profile-fields"><label>First Name<input value={profile.firstName} onChange={event => update('firstName', event.target.value)} /></label><label>Last Name<input value={profile.lastName} onChange={event => update('lastName', event.target.value)} /></label><label>Email Address<input type="email" value={profile.email} onChange={event => update('email', event.target.value)} /></label><label>Phone Number<input value={profile.phone} onChange={event => update('phone', event.target.value)} /></label><label>Job Title<input value={profile.title} onChange={event => update('title', event.target.value)} /></label><label>Department<select value={profile.department} onChange={event => update('department', event.target.value)}><option>Engineering & Product</option><option>Design</option><option>Marketing</option><option>Operations</option></select></label><label className="profile-bio">Bio<textarea value={profile.bio} onChange={event => update('bio', event.target.value)} /></label></div><h2 className="profile-section-title">Work Preferences</h2><div className="profile-fields profile-preferences"><label>Timezone<select value={profile.timezone} onChange={event => update('timezone', event.target.value)}><option>(GMT+05:30) Mumbai, Kolkata, New Delhi</option><option>(GMT+00:00) London</option><option>(GMT-05:00) New York</option></select></label><label>Working Hours<input value={profile.hours} onChange={event => update('hours', event.target.value)} /></label><label>Default Project<select value={profile.project} onChange={event => update('project', event.target.value)}><option>Website Redesign</option><option>Mobile App</option><option>ERP System</option><option>CRM Portal</option></select></label></div></>}
        {tab === 'Work & Projects' && <><h2>Work &amp; Projects</h2><div className="profile-work-grid"><label>Job Title<input value={profile.title} onChange={event => update('title', event.target.value)} /></label><label>Department<input value={profile.department} onChange={event => update('department', event.target.value)} /></label><label>Default Project<select value={profile.project} onChange={event => update('project', event.target.value)}><option>Website Redesign</option><option>Mobile App</option><option>ERP System</option><option>CRM Portal</option></select></label><div className="joined-projects"><b>Projects Joined</b><span>Website Redesign · Active</span><span>Mobile App · Active</span><span>ERP System · Contributor</span><span>CRM Portal · Contributor</span></div></div></>}
        {tab === 'Security & Password' && <><h2>Security &amp; Password</h2><div className="profile-fields"><label>Current Password<input type="password" placeholder="Enter current password" /></label><label>New Password<input type="password" placeholder="Enter new password" /></label><label>Confirm Password<input type="password" placeholder="Confirm new password" /></label></div><div className="security-note"><ShieldCheck size={15} />Your account is protected with secure password authentication.</div></>}
        {tab === 'Notification Settings' && <><h2>Notification Settings</h2><p className="settings-intro">Choose which updates you want to receive.</p>{[['Task assignments', 'When a new task is assigned to you'], ['Mentions and comments', 'When teammates mention or reply to you'], ['Project updates', 'Changes to projects you are part of'], ['Deadlines and reminders', 'Upcoming task due dates and reminders']].map(([label, help]) => <label className="notification-setting" key={label}><span><b>{label}</b><small>{help}</small></span><input type="checkbox" defaultChecked /></label>)}</>}
        <div className="profile-account-actions"><h2>Account Actions</h2><button type="submit" className="save-profile"><Check size={12} />Save Changes</button><button type="button" onClick={reset}>Reset Changes</button></div>
      </form><p className="profile-updated">Account last updated: Today at 11:20 AM · Session active on 2 devices</p></section></div>
  </main>
}

function SupportPage({ onModal, tickets }) {
  const [query, setQuery] = useState('')
  const [openTopic, setOpenTopic] = useState(0)
  const [showAllTickets, setShowAllTickets] = useState(false)
  useEffect(() => {
    if (!showAllTickets) return undefined
    const closeOnEscape = event => { if (event.key === 'Escape') setShowAllTickets(false) }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [showAllTickets])
  const topics = [
    ['How do I update task status and progress?', "Open task details, select the status dropdown, adjust progress, and click 'Update Status'."],
    ['How can I assign tasks to team members?', 'Assign tasks to email each team member, and click team members.'],
    ['How does notification settings work?', 'Configure notification settings to qualify and notifications receive notifications.'],
    ['How to customize my Kanban project board?', 'Group project board, set custom labels, click clear, customizer, a Kanban project board.'],
  ]
  const shownTopics = topics.filter(([title, body]) => `${title} ${body}`.toLowerCase().includes(query.toLowerCase()))
  return <main className="user-main support-main">
    <div className="support-heading"><div className="support-title"><span className="page-title-icon tile-support"><CircleHelp size={20} /></span><div><h1>Support &amp; Help</h1><p>Get help, browse documentation, search FAQs, or create a support ticket.</p></div></div><div className="support-heading-actions"><span className="profile-current-time"><CalendarDays size={17} /><span>{new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date())}</span><b>{new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(new Date())} IST</b></span><button className="submit-ticket" onClick={() => onModal({ type: 'support-ticket', title: 'Submit a Support Ticket', submitLabel: 'Create Ticket', fields: [{ name: 'subject', label: 'Subject', placeholder: 'Briefly describe the issue' }, { name: 'category', label: 'Category', type: 'select', options: ['Technical Issue', 'Task or Project', 'Account Access', 'Other'] }, { name: 'details', label: 'Details', type: 'textarea', placeholder: 'Tell us how we can help...' }] })}><Plus size={12} />Submit Ticket</button><button onClick={() => onModal({ title: 'Contact Support', description: 'Email support@taskmanager.com or send a message using this form.', submitLabel: 'Send Message', fields: [{ name: 'subject', label: 'Subject', placeholder: 'What do you need help with?' }, { name: 'message', label: 'Message', type: 'textarea', placeholder: 'Write your message...' }] })}>Contact Support</button></div></div>
    <section className="support-hero"><h2>How can we help you, Rahul?</h2><label><Search size={13} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Type your question or keyword (e.g., reset password, task status, project boards)..." /></label></section>
    <div className="support-shortcuts"><button onClick={() => onModal({ title: 'Documentation & Guides', description: 'Browse the help topics below for guidance on task status, assignments, notifications, and project boards.' })}><span className="shortcut-icon docs"><BookOpen size={19} /></span><span><b>Documentation &amp; Guides</b><small>Browse comprehensive guides on projects, tasks, and agile workflows.</small></span></button><button onClick={() => { setOpenTopic(0); document.querySelector('.popular-topics')?.scrollIntoView({ behavior: 'smooth' }) }}><span className="shortcut-icon faq"><MessageSquare size={19} /></span><span><b>Frequently Asked Questions</b><small>Find quick answers about roles, task priority, and notifications.</small></span></button><button onClick={() => onModal({ type: 'support-ticket', title: 'Submit a Support Ticket', submitLabel: 'Create Ticket', fields: [{ name: 'subject', label: 'Subject', placeholder: 'Briefly describe the issue' }, { name: 'category', label: 'Category', type: 'select', options: ['Technical Issue', 'Task or Project', 'Account Access', 'Other'] }, { name: 'details', label: 'Details', type: 'textarea', placeholder: 'Tell us how we can help...' }] })}><span className="shortcut-icon ticket"><Send size={19} /></span><span><b>Submit a Support Ticket</b><small>Need technical assistance? Create a ticket and track its status.</small></span></button></div>
    <div className="support-content"><section className="support-panel popular-topics"><h2>Popular Help Topics</h2>{shownTopics.map(([title, body], index) => <button className={`help-topic ${openTopic === index ? 'expanded' : ''}`} key={title} onClick={() => setOpenTopic(openTopic === index ? -1 : index)}><span><b>{title}</b>{openTopic === index && <small>{body}</small>}</span><ChevronDown size={13} /></button>)}{!shownTopics.length && <p className="no-help-results">No help topics found. Try another search term.</p>}</section><section className="support-panel support-tickets"><div className="support-panel-heading"><h2>Your Support Tickets</h2><button onClick={() => setShowAllTickets(true)}>View All Tickets</button></div><table><thead><tr><th>Ticket</th><th>Details</th><th>Raised</th><th>Status</th></tr></thead><tbody>{tickets.map(ticket => <tr key={ticket.id}><td>#{ticket.id}</td><td>{ticket.subject}</td><td>{ticket.raised}</td><td><i className={`ticket-status ${ticket.status === 'Resolved' ? 'resolved' : 'in-progress'}`}>{ticket.status}</i></td></tr>)}</tbody></table><div className="support-contact"><MessageSquare size={15} /><span><b>Still need help?</b><small>Email us at <a href="mailto:support@taskmanager.com">support@taskmanager.com</a> or <button type="button" onClick={() => onModal({ title: 'Chat Live', description: 'Live support is available from 9 AM to 6 PM IST.', submitLabel: 'Start Chat', fields: [{ name: 'message', label: 'How can we help?', type: 'textarea', placeholder: 'Describe your question...' }] })}>Chat Live</button> (9 AM - 6 PM IST)</small></span></div></section></div>
    {showAllTickets && <div className="support-ticket-overlay" onMouseDown={event => { if (event.target === event.currentTarget) setShowAllTickets(false) }}><section className="support-ticket-dialog" role="dialog" aria-modal="true" aria-labelledby="all-tickets-title"><header><div><span className="support-ticket-modal-icon"><ClipboardCheck size={18} /></span><h2 id="all-tickets-title">All Support Tickets</h2></div><button aria-label="Close all tickets" onClick={() => setShowAllTickets(false)}><X size={18} /></button></header><div className="support-ticket-dialog-content">{tickets.length ? <div className="support-ticket-table-wrap"><table><thead><tr><th>Ticket</th><th>Subject</th><th>Category</th><th>Raised</th><th>Status</th></tr></thead><tbody>{tickets.map(ticket => <tr key={ticket.id}><td>#{ticket.id}</td><td><strong>{ticket.subject}</strong>{ticket.details && <small>{ticket.details}</small>}</td><td>{ticket.category || 'Technical Issue'}</td><td>{ticket.raised}</td><td><i className={`ticket-status ${ticket.status === 'Resolved' ? 'resolved' : 'in-progress'}`}>{ticket.status}</i></td></tr>)}</tbody></table></div> : <p>No support tickets yet.</p>}</div><footer>Showing {tickets.length} ticket{tickets.length === 1 ? '' : 's'}</footer></section></div>}
    <div className="support-footer">Task Manager Help Center · Documentation Version v3.2.0 · 24/7 System Status: <b><i />All Systems Operational</b></div>
  </main>
}

export default function Task({ onLogout }) {
  const [currentUser] = useState(() => { try { return JSON.parse(localStorage.getItem('auth_user') || sessionStorage.getItem('auth_user') || 'null') || {} } catch { return {} } })
  const readNotificationsStorageKey = userNotificationsKey(currentUser)
  const [readNotificationIds, setReadNotificationIds] = useState(() => loadReadNotificationIds(readNotificationsStorageKey))
  const [tasks, setTasks] = useState([])
  const [calendarEvents, setCalendarEvents] = useState([])
  const [supportTickets, setSupportTickets] = useState([
    { id: 'TK-2048', subject: 'Integration webhook failing on Stripe', raised: 'Today, 10:15 AM', status: 'In Progress' },
    { id: 'TK-1922', subject: 'Unable to upload PDF attachments to task', raised: '5 Dec 2026', status: 'Resolved' },
  ])
  const [active, setActive] = useState('My Tasks')
  const [tab, setTab] = useState('All Tasks')
  const [selectedId, setSelectedId] = useState(null)
  const [query, setQuery] = useState('')
  const [globalSearch, setGlobalSearch] = useState('')
  const [filter, setFilter] = useState('All Statuses')
  const [sort, setSort] = useState('Priority')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(5)
  const [menuOpen, setMenuOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [modal, setModal] = useState(null)
  const [, setNotificationSettings] = useState({})
  const liveNotifications = notificationsFromTasks(tasks, readNotificationIds)
  const unreadNotificationCount = liveNotifications.filter(item => item.unread).length
  function markNotificationRead(id) {
    setReadNotificationIds(current => { const next = [...new Set([...current, id])]; localStorage.setItem(readNotificationsStorageKey, JSON.stringify(next)); return next })
  }
  function markAllNotificationsRead() {
    setReadNotificationIds(current => { const next = [...new Set([...current, ...liveNotifications.map(item => item.id)])]; localStorage.setItem(readNotificationsStorageKey, JSON.stringify(next)); return next })
  }
  useEffect(() => {
    let cancelled = false
    const refreshTasks = () => api('/tasks').then(result => {
      if (cancelled) return
      const mapped = (result.data || []).map(item => ({
        id: item.id, title: item.title, project: item.project?.name || 'Unassigned project', priority: String(item.priority || 'MEDIUM').toLowerCase().replace(/^./, letter => letter.toUpperCase()),
        due: formatTaskDueDate(item.due_date),
        status: ({ TODO: 'Not Started', IN_PROGRESS: 'In Progress', DONE: 'Completed', OVERDUE: 'Overdue', CLOSED: 'Closed' })[item.status] || item.status,
        description: item.description || 'No description provided.', tags: [], subtasks: [], dueDate: item.due_date || '', createdAt: item.created_at || '', updatedAt: item.updated_at || '', assignedToName: item.assigned_user?.name || currentUser.name || '', assigneeInitials: (item.assigned_user?.name || currentUser.name || 'U').split(/\s+/).map(part => part[0]).slice(0, 2).join(''),
      }))
      setTasks(mapped); setSelectedId(current => mapped.some(task => task.id === current) ? current : mapped[0]?.id ?? null)
    }).catch(error => { if (!cancelled) setNotice(error.message) })
    refreshTasks()
    const timer = setInterval(refreshTasks, 20000)
    return () => { cancelled = true; clearInterval(timer) }
  }, [currentUser.name])

  const openModal = config => setModal(config)
  const openTaskModal = () => setNotice('Tasks are created and assigned by an administrator.')
  function submitModal(values) {
    if (modal.type === 'add-task') {
      const due = values.due ? new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${values.due}T12:00:00Z`)) : '15 Dec 2026'
      const task = { id: `TM-${Math.max(...tasks.map(item => Number(item.id.replace('TM-', ''))), 1023) + 1}`, title: values.title.trim(), project: values.project, priority: values.priority, due, status: modal.defaults?.status ?? 'Not Started', description: values.description || '', tags: [values.priority], subtasks: [{ label: 'Task setup', done: false }] }
      setTasks(current => [...current, task]); setSelectedId(task.id); setNotice(`Task “${task.title}” was added to ${task.project}.`)
    } else if (modal.type === 'calendar-event') {
      setCalendarEvents(current => [...current, { ...values, id: `EV-${Date.now()}` }]); setNotice(`Calendar item “${values.title}” was added.`)
    } else if (modal.type === 'support-ticket') {
      const id = `TK-${2050 + supportTickets.length}`
      setSupportTickets(current => [{ id, subject: values.subject.trim(), category: values.category, details: values.details, raised: 'Just now', status: 'New' }, ...current]); setNotice(`Support ticket #${id} was created.`)
    } else if (modal.type === 'notification-settings') {
      setNotificationSettings(values); setNotice('Notification preferences saved.')
    } else if (modal.type === 'logout') {
      api('/logout', { method: 'POST' }).catch(() => {})
      localStorage.removeItem('auth_token'); localStorage.removeItem('auth_user'); sessionStorage.removeItem('auth_token'); sessionStorage.removeItem('auth_user'); onLogout?.(); window.location.reload()
    } else {
      setNotice(`${modal.successMessage ?? `${modal.title} submitted successfully.`}`)
    }
    setModal(null)
  }

  const search = `${query} ${globalSearch}`.trim().toLowerCase()
  const filtered = useMemo(() => {
    let result = tasks.filter(task => (tab === 'All Tasks' || task.status === tab) && (filter === 'All Statuses' || task.status === filter) && (!search || `${task.title} ${task.project} ${task.id} ${task.tags.join(' ')}`.toLowerCase().includes(search)))
    if (sort === 'Priority') result = [...result].sort((a, b) => ['High', 'Medium', 'Low'].indexOf(a.priority) - ['High', 'Medium', 'Low'].indexOf(b.priority))
    if (sort === 'Due Date') result = [...result].sort((a, b) => a.due.localeCompare(b.due))
    if (sort === 'Project') result = [...result].sort((a, b) => a.project.localeCompare(b.project))
    return result
  }, [tasks, tab, filter, search, sort])
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const selectedTask = tasks.find(task => task.id === selectedId) ?? tasks[0]
  const totalActive = countStatus(tasks, 'In Progress') + countStatus(tasks, 'Pending Review') + countStatus(tasks, 'Not Started')
  const counts = { 'All Tasks': tasks.length, 'Not Started': countStatus(tasks, 'Not Started'), 'In Progress': countStatus(tasks, 'In Progress'), Completed: countStatus(tasks, 'Completed'), Overdue: countStatus(tasks, 'Overdue'), Closed: countStatus(tasks, 'Closed') }

  async function updateTask(id, status) {
    const apiStatus = ({ 'Not Started': 'TODO', 'In Progress': 'IN_PROGRESS', Completed: 'DONE' })[status]
    if (!apiStatus) { setNotice('That status cannot be selected here.'); return }
    try {
      const response = await api(`/tasks/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status: apiStatus }) })
      const savedStatus = ({ TODO: 'Not Started', IN_PROGRESS: 'In Progress', DONE: 'Completed', OVERDUE: 'Overdue', CLOSED: 'Closed' })[response.data?.status] || status
      setTasks(items => items.map(task => task.id === id ? { ...task, status: savedStatus } : task))
      setNotice(`Task status updated to ${savedStatus}. The Admin can see the update in Task Management.`)
    } catch (error) { setNotice(error.message) }
  }
  const dateText = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(new Date())
  const timeText = new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' }).format(new Date())
  const notificationDropdown = notificationsOpen && <div className="header-dropdown notification-dropdown notification-dropdown-visible user-notification-dropdown" style={{ position: 'fixed', top: '64px', right: '16px', zIndex: 9999, maxHeight: 'calc(100dvh - 80px)', overflowY: 'auto' }}>
    <div className="dropdown-heading"><span><Bell size={17} />Notifications</span><span className="dropdown-unread">{unreadNotificationCount} unread</span><button type="button" onClick={markAllNotificationsRead}>Mark all read</button></div>
    {liveNotifications.slice(0, 8).map(item => { const Icon = item.icon; return <div key={item.id} className={`notification-item ${item.unread ? 'is-unread' : ''}`}>
      <span className={`notification-item-icon ${item.accent === 'red' ? 'tone-pink' : 'tone-teal'}`}><Icon size={17} /></span>
      <button type="button" className="notification-item-copy" onClick={() => { markNotificationRead(item.id); setSelectedId(item.taskId); setActive('My Tasks'); setNotificationsOpen(false) }}>
        <strong>{item.task.title}</strong><small>{item.text}</small><small>{item.project} · {item.time}</small>
      </button>
      {item.unread && <button type="button" className="notification-item-read" aria-label="Mark notification as read" onClick={() => markNotificationRead(item.id)}><Check size={14} /></button>}
    </div> })}
    {liveNotifications.length === 0 && <p className="user-notification-empty">No task notifications yet.</p>}
  </div>

  return <div className="user-portal">
    <Sidebar active={active} setActive={setActive} open={menuOpen} onClose={() => setMenuOpen(false)} logoutConfirmOpen={modal?.type === 'logout'} onLogout={() => openModal({ type: 'logout', title: 'Confirm Logout', description: 'Are you sure you want to logout?', submitLabel: 'Yes, Logout' })} />
    <div className="user-workspace">
      <header className="user-topbar"><button className="mobile-menu-button" aria-label="Open navigation" onClick={() => setMenuOpen(true)}><Menu size={18} /></button><label className="global-task-search"><Search size={14} /><input value={globalSearch} onChange={event => { setGlobalSearch(event.target.value); setPage(1) }} placeholder="Search your assigned tasks, tags..." /></label><div className="topbar-right"><div className="topbar-popover-wrap notifications-popover-wrap"><button type="button" className="notification-button" disabled={!liveNotifications.length} aria-label={liveNotifications.length ? `Notifications, ${unreadNotificationCount} unread` : 'No notifications'} aria-expanded={notificationsOpen} onClick={() => { setNotificationsOpen(value => !value); setProfileOpen(false) }}><Bell size={16} />{unreadNotificationCount > 0 && <i>{unreadNotificationCount}</i>}</button>{notificationDropdown}</div><div className="topbar-popover-wrap"><button className="user-profile" aria-expanded={profileOpen} onClick={() => { setProfileOpen(value => !value); setNotificationsOpen(false) }}><span className="profile-avatar">{(currentUser.name || 'User').trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()}</span><span className="user-profile-identity"><b>{currentUser.name || 'User'}</b><small>{currentUser.username || currentUser.email || 'user'}</small></span><ChevronDown size={13} /></button>{profileOpen && <div className="topbar-popover profile-popover"><b>{currentUser.name || 'User'}</b><p><ShieldCheck size={13} /> Team Member account</p><button onClick={() => { setActive('My Profile'); setProfileOpen(false) }}><UserRound size={13} />My Profile</button><button onClick={() => { setProfileOpen(false); openModal({ type: 'logout', title: 'Confirm Logout', description: 'Are you sure you want to logout?', submitLabel: 'Yes, Logout' }) }}><LogOut size={13} />Sign out</button></div>}</div></div></header>
      {notice && <p role="status" className="user-inline-notice"><Check size={13} />{notice}<button aria-label="Dismiss message" onClick={() => setNotice('')}><X size={13} /></button></p>}
      {active === 'Support & Help' ? <SupportPage onModal={openModal} tickets={supportTickets} /> : active === 'My Profile' ? <ProfilePage onNotice={setNotice} onModal={openModal} /> : active === 'Notifications' ? <NotificationsPage tasks={tasks} readNotificationIds={readNotificationIds} onMarkRead={markNotificationRead} onMarkAllRead={markAllNotificationsRead} onModal={config => openModal({ ...config, type: config.title === 'Notification Settings' ? 'notification-settings' : config.type })} onViewTask={id => { setSelectedId(id); setActive('My Tasks') }} /> : active === 'Project Board' ? <ProjectBoard tasks={tasks} onStatusChange={(id, status) => updateTask(id, status, '')} onAddTask={openTaskModal} /> : active === 'Task Calendar' ? <TaskCalendar tasks={tasks} events={calendarEvents} onAddEvent={() => openModal({ type: 'calendar-event', title: 'Add Calendar Event / Task', submitLabel: 'Add to Calendar', fields: [{ name: 'title', label: 'Title', placeholder: 'Event or task name' }, { name: 'date', label: 'Date', type: 'date' }, { name: 'priority', label: 'Priority', type: 'select', options: ['High', 'Medium', 'Low'], value: 'Medium' }, { name: 'project', label: 'Project', type: 'select', options: ['Website Redesign', 'Mobile App', 'ERP System', 'CRM Portal'] }] })} /> : <main className="user-main">
        <div className="user-page-heading"><div className="user-heading-copy"><span className="page-title-icon tile-tasks"><ListChecks size={20} /></span><div><h1>My Assigned Tasks</h1><p>Welcome back, {currentUser.name?.split(' ')[0] || 'there'}! Here are your assigned tasks and current progress.</p></div></div><div className="user-heading-actions"><span className="user-current-time"><CalendarDays size={17} /><span>{dateText}</span><b>{timeText} IST</b></span><button className="request-review-button" onClick={() => openModal({ title: 'Request Task Review', submitLabel: 'Send Review Request', fields: [{ name: 'task', label: 'Task', type: 'select', options: tasks.map(task => task.title), value: selectedTask?.title ?? tasks[0]?.title ?? '' }, { name: 'message', label: 'Message to project lead', type: 'textarea', placeholder: 'Add a note for the reviewer...' }] })}><Plus size={13} />Request Task Review</button><label className="compact-select"><span className="sr-only">Filter by status</span><select value={filter} onChange={event => { setFilter(event.target.value); setPage(1) }}>{["All Statuses", "Not Started", "In Progress", "Completed", "Overdue", "Closed"].map(value => <option key={value}>{value}</option>)}</select><Filter size={12} /></label><label className="compact-select"><span className="sr-only">Sort tasks</span><select value={sort} onChange={event => setSort(event.target.value)}>{["Priority", "Due Date", "Project"].map(value => <option key={value}>{value}</option>)}</select><ChevronDown size={12} /></label></div></div>
        <div className="assigned-workspace">
          <section className="assigned-list-panel" aria-label="Assigned tasks"><div className="assigned-list-heading"><div><span className="eyebrow">Your workspace</span><h2>Assigned Tasks <span>({totalActive} Active)</span></h2></div><span className="active-count"><span />Updated just now</span></div><div className="task-tabs" role="tablist">{tabs.map(label => <button key={label} role="tab" aria-selected={tab === label} className={tab === label ? 'selected' : ''} onClick={() => { setTab(label); setPage(1) }}>{label}<span>{counts[label]}</span></button>)}</div><div className="task-list-toolbar"><label className="task-list-search"><Search size={14} /><input value={query} onChange={event => { setQuery(event.target.value); setPage(1) }} placeholder="Search assigned tasks..." /></label><span><SlidersHorizontal size={12} /> {filtered.length} results</span></div><div className="user-task-list">{visible.map(task => <TaskCard key={task.id} task={task} selected={task.id === selectedId} onClick={() => setSelectedId(task.id)} />)}{visible.length === 0 && <div className="empty-task-state"><AlertCircle size={23} /><b>No matching tasks</b><span>Try a different search or status filter.</span></div>}</div><div className="user-task-pagination"><span className="pagination-summary">Showing {filtered.length ? (currentPage - 1) * pageSize + 1 : 0}-{Math.min(currentPage * pageSize, filtered.length)} of {filtered.length}</span><label className="page-size-select">Rows per page<select value={pageSize} onChange={event => { setPageSize(Number(event.target.value)); setPage(1) }}>{[5, 10, 20].map(size => <option key={size}>{size}</option>)}</select></label><div className="pagination-controls"><button disabled={currentPage === 1} onClick={() => setPage(1)}>« First</button><button disabled={currentPage === 1} onClick={() => setPage(value => Math.max(1, value - 1))}>‹ Previous</button><button className="current">{currentPage}</button><button disabled={currentPage === pageCount} onClick={() => setPage(value => Math.min(pageCount, value + 1))}>Next ›</button><button disabled={currentPage === pageCount} onClick={() => setPage(pageCount)}>Last »</button></div></div></section>
          {selectedTask ? <TaskDetails key={selectedTask.id} task={selectedTask} onUpdate={updateTask} /> : <section className="task-detail-panel empty-detail"><ClipboardCheck size={30} /><h2>Select a task to view its details</h2><p>Choose a task from your assigned list.</p></section>}
        </div>
      </main>}
      <footer className="user-footer"><span>Task Manager User Portal</span><span>·</span><span>React.js + Tailwind CSS</span><span>·</span><span>Client v2.4.0</span></footer>
    </div>
    {modal && <ActionModal key={modal.title} modal={modal} onClose={() => setModal(null)} onSubmit={submitModal} />}
  </div>
}
