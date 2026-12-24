import { useMemo, useState } from 'react'
import { Check, CircleCheck, CirclePause, ClipboardCheck, Clock3, Download, Eye, Filter, Pencil, Plus, RefreshCw, Search, Trash2, TriangleAlert, UserPlus, X } from 'lucide-react'
import Pagination from './pagination'

const taskStatuses = ['Not Started', 'In Progress', 'Completed', 'Overdue', 'Closed']
const editableStatuses = ['Not Started', 'In Progress', 'Completed']
const statusClasses = { 'Not Started': 'badge-not-started', 'In Progress': 'badge-progress', Completed: 'badge-complete', Overdue: 'badge-overdue', Closed: 'badge-closed' }
const priorityClasses = { High: 'priority-high', Medium: 'priority-medium', Low: 'priority-low' }

function toDateInput(value) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
function getProgress(task) {
  return task.progress ?? (task.status === 'Completed' || task.status === 'Closed' ? 100 : 0)
}
function StatusIcon({ status }) {
  const Icon = status === 'Completed' ? CircleCheck : status === 'Overdue' ? TriangleAlert : status === 'On Hold' ? CirclePause : Clock3
  return <Icon size={11} />
}
function formatDueDate(value) {
  const date = new Date(`${value}T12:00:00`)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function TaskManagement({ tasks = [], onTasksChange = () => {}, projectList = [], users = [], globalSearch = '' }) {
  const [query, setQuery] = useState('')
  const [project, setProject] = useState('All Projects')
  const [priority, setPriority] = useState('All')
  const [status, setStatus] = useState('All')
  const [assignee, setAssignee] = useState('All')
  const [sort, setSort] = useState('Due Date')
  const [filtersOpen, setFiltersOpen] = useState(true)
  const [dialog, setDialog] = useState(null)
  const [notice, setNotice] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(5)

  const people = [...new Set(tasks.map(task => task.person))]
  const projects = [...new Set([...projectList, ...tasks.map(task => task.project)])]
  const filtered = useMemo(() => tasks.filter(task =>
    `${task.title} ${task.project} ${task.person}`.toLowerCase().includes(query.toLowerCase()) &&
    `${task.title} ${task.project} ${task.person}`.toLowerCase().includes(globalSearch.toLowerCase()) &&
    (project === 'All Projects' || task.project === project) &&
    (priority === 'All' || task.priority === priority) &&
    (status === 'All' || task.status === status) &&
    (assignee === 'All' || task.person === assignee)
  ).sort((a, b) => sort === 'Name A-Z' ? a.title.localeCompare(b.title) : sort === 'Progress' ? getProgress(b) - getProgress(a) : new Date(a.due) - new Date(b.due)), [tasks, query, globalSearch, project, priority, status, assignee, sort])
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const visible = filtered.slice((Math.min(page, pageCount) - 1) * pageSize, Math.min(page, pageCount) * pageSize)
  const counts = [tasks.length, tasks.filter(task => task.status === 'In Progress').length, tasks.filter(task => task.status === 'Completed').length, tasks.filter(task => task.status === 'Overdue').length]
  const cards = [
    [ClipboardCheck, 'Total Tasks', 'All assigned tasks', 'text-[#6e8395] bg-slate-100', 'bg-slate-300'],
    [RefreshCw, 'In Progress', 'Active assignments', 'text-mint bg-mint/15', 'bg-mint'],
    [CircleCheck, 'Completed', 'Done successfully', 'text-magenta bg-magenta/15', 'bg-magenta'],
    [Clock3, 'Overdue', 'Requires urgent action', 'text-rose bg-rose/10', 'bg-rose'],
  ]

  async function save(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    if (dialog.mode === 'assign') {
      const selectedUser = users.find(user => user.id === Number(form.get('person')))
      if (!selectedUser) return setNotice('Select an existing team member to assign this task.')
      const saved = await onTasksChange(tasks.map(task => task.id === dialog.task.id ? { ...task, person: selectedUser.name, assignedTo: selectedUser.id } : task))
      if (saved === false) return
    } else if (dialog.mode === 'status') {
      const nextStatus = form.get('status')
      const saved = await onTasksChange(tasks.map(task => task.id === dialog.task.id ? { ...task, status: nextStatus, progress: nextStatus === 'Completed' ? 100 : Number(form.get('progress')) } : task))
      if (saved === false) return
    } else {
      const nextStatus = form.get('status')
      const selectedUser = users.find(user => user.id === Number(form.get('person')))
      if (!selectedUser) return setNotice('Select an existing team member to assign this task.')
      const task = {
        id: dialog.task?.id ?? Math.max(0, ...tasks.map(item => item.id)) + 1,
        title: String(form.get('title') || '').trim(),
        project: form.get('project'),
        person: selectedUser.name,
        assignedTo: selectedUser.id,
        priority: form.get('priority'),
        status: nextStatus,
        due: formatDueDate(form.get('due')),
        description: String(form.get('description') || '').trim(),
        progress: nextStatus === 'Completed' ? 100 : Number(form.get('progress')),
      }
      const saved = await onTasksChange(dialog.mode === 'edit' ? tasks.map(item => item.id === task.id ? task : item) : [...tasks, task])
      if (saved === false) return
    }
    setNotice(dialog.mode === 'create' ? 'Task created.' : 'Task updated.')
    setDialog(null)
  }

  function deleteTask(task) {
    onTasksChange(tasks.filter(item => item.id !== task.id))
    setDialog(null)
    setNotice('Task removed.')
  }

  async function closeOverdueTask(task) {
    const saved = await onTasksChange(tasks.map(item => item.id === task.id ? { ...item, status: 'Closed', progress: 100 } : item))
    if (saved === false) return
    setDialog(null)
    setNotice(`Overdue task “${task.title}” was closed.`)
  }

  function exportTasks() {
    const values = [['Task Name', 'Project', 'Assigned To', 'Priority', 'Due Date', 'Status', 'Progress'], ...filtered.map(task => [task.title, task.project, task.person, task.priority, task.due, task.status, `${getProgress(task)}%`])]
    const csv = values.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'tasks.csv'
    link.click()
    URL.revokeObjectURL(url)
    setNotice(`${filtered.length} tasks exported.`)
  }

  function resetFilters() {
    setQuery('')
    setProject('All Projects')
    setPriority('All')
    setStatus('All')
    setAssignee('All')
    setSort('Due Date')
    setPage(1)
  }

  return <div className="task-management pt-1.5">
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="flex items-center gap-3 text-[25px] font-bold tracking-tight"><span className="heading-icon-tile task-icon-tile"><ClipboardCheck size={27} /></span>Task Management</h1>
        <p className="task-subtitle mt-1 text-xs">Task Assignments, Priority &amp; Status &amp; Create, assign, and track tasks across projects.</p>
      </div>
      <div className="task-management-actions flex items-center gap-2">
        <button onClick={() => { setNotice(''); setDialog({ mode: 'create' }) }} className="project-toolbar-button task-create-button font-semibold"><Plus size={15} />Create Task</button>
        <button onClick={() => setFiltersOpen(value => !value)} aria-expanded={filtersOpen} className="project-toolbar-button task-filter-button"><Filter size={15} />Filter</button>
        <button onClick={exportTasks} className="project-toolbar-button task-export-button"><Download size={15} />Export</button>
      </div>
    </div>

    <section aria-label="Task statistics" className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(([Icon, title, subtitle, color, bar], index) => <article key={title} className="panel p-4">
        <div className="mb-3 flex items-center gap-3"><span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${color}`}><Icon size={24} strokeWidth={1.8} /></span><div><h2 className="text-xs text-[#54606c]">{title}</h2><p className="mt-0.5 text-[23px] font-bold leading-none">{counts[index]}</p></div>{index === 0 && <svg viewBox="0 0 80 38" className="ml-auto h-9 w-16" aria-hidden="true"><path d="M2 34Q15 15 25 26T45 15 58 20 77 5" stroke="var(--admin-mint)" strokeWidth="2.5" fill="none" /></svg>}</div>
        <div className="h-1.5 overflow-hidden rounded-full bg-[#e4e7ed]"><div className={`h-full rounded-full ${bar}`} style={{ width: `${index === 0 ? 100 : tasks.length ? counts[index] / tasks.length * 100 : 0}%` }} /></div>
        <p className="mt-2 text-[10px] text-muted">{subtitle}</p>
      </article>)}
    </section>

    {counts[3] > 0 && <section className="task-overdue-review" aria-label="Overdue task review">
      <span className="task-overdue-review-icon"><TriangleAlert size={18} /></span>
      <div><strong>{counts[3]} overdue {counts[3] === 1 ? 'task needs' : 'tasks need'} review</strong><p>Inspect the task details and close each overdue task when ready.</p></div>
      <button type="button" onClick={() => { setStatus('Overdue'); setFiltersOpen(true); setPage(1) }}>Review overdue tasks</button>
    </section>}

    {notice && <p role="status" className="mb-4 flex items-center justify-between rounded-lg bg-mint/10 p-3 text-xs">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss notification"><X size={15} /></button></p>}

    <section className="panel overflow-hidden" aria-label="Task list">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
        <label className="table-search task-search"><Search size={15} /><span className="sr-only">Search tasks</span><input value={query} onChange={event => { setQuery(event.target.value); setPage(1) }} placeholder="Search tasks..." className="min-w-0 w-full text-xs outline-none" /></label>
        {filtersOpen && <div className="flex flex-wrap gap-2">
          <select aria-label="Project filter" className="project-filter" value={project} onChange={event => { setProject(event.target.value); setPage(1) }}><option>All Projects</option>{projects.map(name => <option key={name}>{name}</option>)}</select>
          <select aria-label="Priority filter" className="project-filter" value={priority} onChange={event => { setPriority(event.target.value); setPage(1) }}>{['All', 'High', 'Medium', 'Low'].map(value => <option key={value} value={value}>Priority: {value}</option>)}</select>
          <select aria-label="Status filter" className="project-filter" value={status} onChange={event => { setStatus(event.target.value); setPage(1) }}>{['All', ...taskStatuses].map(value => <option key={value} value={value}>Status: {value}</option>)}</select>
          <select aria-label="Assignee filter" className="project-filter" value={assignee} onChange={event => { setAssignee(event.target.value); setPage(1) }}><option value="All">Assignee: All</option>{people.map(name => <option key={name}>{name}</option>)}</select>
          <select aria-label="Sort tasks" className="project-filter" value={sort} onChange={event => { setSort(event.target.value); setPage(1) }}>{['Due Date', 'Name A-Z', 'Progress'].map(value => <option key={value} value={value}>Sort by: {value}</option>)}</select>
        </div>}
      </div>

      <div className="overflow-x-auto task-table-scroll"><table className="task-management-table"><thead><tr>{['Sr.no.', 'Task Name', 'Assigned To', 'Priority', 'Due Date', 'Status', 'Progress', 'Actions'].map(title => <th key={title} scope="col">{title}</th>)}</tr></thead>
        <tbody>{visible.map((task, index) => <tr key={task.id}>
          <td>{(Math.min(page, pageCount) - 1) * pageSize + index + 1}</td>
          <td><div className="flex items-center gap-3"><span className="project-name-icon task-name-icon"><ClipboardCheck size={17} strokeWidth={1.8} /></span><div><p className="text-xs font-semibold">{task.title}</p><p className="mt-1 text-[10px] text-muted">{task.project}</p></div></div></td>
          <td><span className="flex items-center justify-start gap-2"><span className="avatar h-7 w-7 text-[9px]" aria-hidden="true">{task.person.split(' ').map(word => word[0]).slice(0, 2).join('')}</span><span className="text-[11px]">{task.person}</span></span></td>
          <td className="text-center"><span className={`rounded-full px-2 py-1 text-[10px] ${priorityClasses[task.priority]}`}>{task.priority}</span></td>
          <td className="text-center text-[11px]">{task.due}</td>
          <td className="text-center"><span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] ${statusClasses[task.status]}`}><StatusIcon status={task.status} />{task.status}</span></td>
          <td><div className="flex items-center justify-center gap-2"><div role="progressbar" aria-label={`${task.title} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={getProgress(task)} className="h-2 w-[70px] overflow-hidden rounded-full bg-[#e5e7ed]"><div className="h-full rounded-full" style={{ width: `${getProgress(task)}%`, background: getProgress(task) >= 80 ? 'linear-gradient(90deg,#087a67,#21c9a4)' : getProgress(task) >= 50 ? 'linear-gradient(90deg,#9a5b0b,#f1b934)' : 'linear-gradient(90deg,#971e3e,#ef4668)' }} /></div><span className="w-8 text-[10px]">{getProgress(task)}%</span></div></td>
          <td><div className="flex items-center justify-start gap-2">{[[Pencil, 'edit', 'Edit task'], [UserPlus, 'assign', 'Reassign task'], [RefreshCw, 'status', 'Update status'], [Eye, 'view', 'View task details']].map(([Icon, mode, label]) => <button key={mode} className={`project-action ${mode === 'edit' ? 'action-edit' : mode === 'assign' ? 'action-reassign' : mode === 'status' ? 'action-refresh' : mode === 'view' ? 'action-view' : ''}`} title={label} aria-label={`${label}: ${task.title}`} onClick={() => setDialog({ mode, task })}><Icon size={16} strokeWidth={1.8} /></button>)}{task.status === 'Overdue' && <button className="project-action action-close-overdue" title="Close overdue task" aria-label={`Close overdue task: ${task.title}`} onClick={() => setDialog({ mode: 'close-overdue', task })}><CircleCheck size={16} strokeWidth={1.8} /></button>}</div></td>
        </tr>)}</tbody></table>
        {filtered.length === 0 && <p className="py-12 text-center text-sm text-muted">No tasks found.<button onClick={resetFilters} className="ml-2 text-magenta underline">Clear filters</button></p>}
      </div>
      <Pagination page={page} pageCount={pageCount} onChange={setPage} total={filtered.length} pageSize={pageSize} onPageSizeChange={size => { setPageSize(size); setPage(1) }} />
    </section>

    {dialog && <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4" onClick={() => setDialog(null)} onKeyDown={event => { if (event.key === 'Escape') setDialog(null) }}><section role="dialog" aria-modal="true" aria-labelledby="task-dialog-title" className={`panel task-modal ${dialog.mode === 'delete' ? 'delete-confirm-modal' : ''}`} onClick={event => event.stopPropagation()}>
      <div className={`task-modal-header ${dialog.mode === 'delete' ? 'delete-confirm-header' : ''}`}><h2 id="task-dialog-title"><span className="modal-title-icon">{dialog.mode === 'close-overdue' ? <CircleCheck size={18} /> : <ClipboardCheck size={18} />}</span>{{ create: 'Create Task', edit: 'Edit Task', assign: 'Reassign Task', status: 'Update Status', view: 'Task Details', delete: 'Delete Task', 'close-overdue': 'Close Overdue Task' }[dialog.mode]}</h2><button className="task-modal-close" onClick={() => setDialog(null)} aria-label="Close task dialog"><X size={19} /></button></div>
      {dialog.mode === 'view' ? <div className="task-view-content">
          <div className="task-modal-fields task-view-fields">
            <label className="project-form-label col-span-2">Task name<input readOnly value={dialog.task.title} /></label>
            {dialog.task.description && <label className="project-form-label col-span-2">Description<textarea readOnly rows="3" value={dialog.task.description} /></label>}
            <label className="project-form-label col-span-2">Project<input readOnly value={dialog.task.project} /></label>
            <label className="project-form-label">Assigned to<input readOnly value={dialog.task.person} /></label>
            <label className="project-form-label">Priority<input readOnly value={dialog.task.priority} /></label>
            <label className="project-form-label">Due date<input readOnly value={dialog.task.due} /></label>
            <label className="project-form-label">Status<input readOnly value={dialog.task.status} /></label>
            <label className="project-form-label col-span-2">Progress<input readOnly value={`${getProgress(dialog.task)}%`} /></label>
          </div>
          <div className="task-view-actions"><button type="button" className="task-view-close" onClick={() => setDialog(null)}>Close</button></div>
        </div>
        : dialog.mode === 'close-overdue' ? <div className="admin-confirm-content overdue-close-content"><span className="overdue-close-icon"><CircleCheck size={30} /></span><p className="admin-confirm-message">Close overdue task <strong>{dialog.task.title}</strong>? It will be marked as Closed for everyone.</p><div className="admin-confirm-actions"><button type="button" className="admin-confirm-no" onClick={() => setDialog(null)}>Cancel</button><button type="button" className="overdue-close-confirm" onClick={() => closeOverdueTask(dialog.task)}>Close Task</button></div></div>
          : dialog.mode === 'delete' ? <div className="admin-confirm-content"><span className="admin-delete-icon"><Trash2 size={30} /></span><p className="admin-confirm-message">Are you sure you want to delete task <strong>{dialog.task.title}</strong>?</p><div className="admin-confirm-actions"><button type="button" className="admin-confirm-no" onClick={() => setDialog(null)}>No</button><button type="button" className="admin-confirm-yes" onClick={() => deleteTask(dialog.task)}>Yes, Delete</button></div></div>
          : <form onSubmit={save} className="task-modal-form">
            <div className="task-modal-fields">
            {(dialog.mode === 'create' || dialog.mode === 'edit') && <>
              <label className="project-form-label col-span-2">Task name<input name="title" autoFocus required maxLength={120} pattern=".*\S.*" placeholder="Enter task name" defaultValue={dialog.task?.title || ''} /></label>
              <label className="project-form-label col-span-2">Description<textarea name="description" rows="3" placeholder="Describe the work" defaultValue={dialog.task?.description || ''} /></label>
              <label className="project-form-label">Project<select name="project" required defaultValue={dialog.task?.project || projects[0]}>{projects.map(name => <option key={name}>{name}</option>)}</select></label>
              <label className="project-form-label">Priority<select name="priority" defaultValue={dialog.task?.priority || 'Medium'}>{['High', 'Medium', 'Low'].map(value => <option key={value}>{value}</option>)}</select></label>
              <label className="project-form-label col-span-2">Due date<input name="due" type="date" required defaultValue={dialog.task ? toDateInput(dialog.task.due) : ''} /></label>
            </>}
            {dialog.mode !== 'status' && <label className="project-form-label col-span-2">Assigned to<select name="person" required defaultValue={dialog.task?.assignedTo || ''}><option value="" disabled>Select a team member</option>{users.filter(user => user.role === 'user').map(user => <option key={user.id} value={user.id}>{user.name}{user.username ? ` (@${user.username})` : ''}</option>)}</select></label>}
            {dialog.mode !== 'assign' && <><label className="project-form-label">Status<select name="status" defaultValue={dialog.task?.status || 'In Progress'}>{editableStatuses.map(value => <option key={value}>{value}</option>)}</select></label><label className="project-form-label">Progress (%)<input name="progress" type="number" min="0" max="100" placeholder="Enter 0 to 100" required defaultValue={dialog.task ? getProgress(dialog.task) : 0} /></label></>}
            <p className="col-span-2 text-xs text-muted">Changes are saved to the task database.</p></div><div className="task-modal-actions"><button type="button" className="project-modal-cancel" onClick={() => setDialog(null)}>Cancel</button><button type="submit" className="project-modal-submit"><Check size={15} />{dialog.mode === 'create' ? 'Create Task' : dialog.mode === 'edit' ? 'Save Changes' : 'Update Task'}</button></div>
          </form>}
    </section></div>}
  </div>
}
