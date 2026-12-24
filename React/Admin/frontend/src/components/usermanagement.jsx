import { useEffect, useMemo, useState } from 'react'
import { Check, ClipboardCheck, Clock3, Copy, Download, Eye, EyeOff, Filter, KeyRound, Pencil, Plus, RefreshCw, Search, ShieldCheck, Trash2, UserPlus, Users, X } from 'lucide-react'
import Pagination from './pagination'
import { api } from '../api'

const departments = ['Engineering', 'Product & Design', 'Backend Dev', 'QA & Testing', 'Marketing', 'UI/UX Design']
const roleClasses = { Admin: 'user-role-admin', Manager: 'user-role-manager', User: 'user-role-user' }
const statusClasses = { Active: 'user-status-active', Suspended: 'user-status-suspended', Invited: 'user-status-invited', Inactive: 'user-status-inactive' }
const tabRoles = { Admins: 'Admin', Managers: 'Manager', 'Team Users': 'User' }

function initials(name) {
  return (name || 'U').split(/\s+/).slice(0, 2).map(part => part[0]).join('')
}

function formatLastLogin(value) {
  if (!value) return { date: 'Never', time: '' }
  const timestamp = new Date(value)
  if (Number.isNaN(timestamp.getTime())) return { date: 'Never', time: '' }
  return {
    date: timestamp.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' }),
    time: timestamp.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }),
  }
}

function presentUser(user) {
  const lastLogin = user.last_login_at ? new Date(user.last_login_at) : null
  const loginParts = formatLastLogin(user.last_login_at)
  const accountStatus = String(user.status || 'inactive').toLowerCase()
  return {
    ...user,
    role: 'User',
    department: String(user.department || '').trim() || 'Engineering',
    tasks: user.assigned_tasks_count || 0,
    status: accountStatus === 'suspended' ? 'Suspended' : accountStatus === 'active' && lastLogin ? 'Active' : 'Inactive',
    lastActive: loginParts.time ? `${loginParts.date}, ${loginParts.time}` : loginParts.date,
    lastActiveDate: loginParts.date,
    lastActiveTime: loginParts.time,
    recent: lastLogin ? lastLogin.getTime() : 0,
  }
}

export default function UserManagement({ globalSearch = '', projects = [], onTasksRefresh = () => {} }) {
  const [users, setUsers] = useState([])
  const [query, setQuery] = useState('')
  const [roleTab, setRoleTab] = useState('All Users')
  const [status, setStatus] = useState('All')
  const [department, setDepartment] = useState('All')
  const [sort, setSort] = useState('Latest')
  const [filtersOpen, setFiltersOpen] = useState(true)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(5)
  const [selected, setSelected] = useState([])
  const [dialog, setDialog] = useState(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [credentials, setCredentials] = useState({ username: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [copiedField, setCopiedField] = useState('')
  const [registrationRequests, setRegistrationRequests] = useState([])
  const [passwordResetRequests, setPasswordResetRequests] = useState([])
  useEffect(() => {
    let mounted = true
    const refreshUsers = () => api('/users').then(result => { if (mounted) setUsers((result.data || []).map(presentUser)) }).catch(error => { if (mounted) setError(error.message) })
    refreshUsers()
    const timer = window.setInterval(refreshUsers, 10000)
    return () => { mounted = false; window.clearInterval(timer) }
  }, [])
  useEffect(() => {
    let mounted = true
    const refreshRequests = () => Promise.all([api('/registration-requests'), api('/password-reset-requests')]).then(([registrations, resets]) => {
      if (mounted) { setRegistrationRequests(registrations.data || []); setPasswordResetRequests(resets.data || []) }
    }).catch(error => { if (mounted) setError(error.message) })
    refreshRequests()
    const timer = window.setInterval(refreshRequests, 10000)
    return () => { mounted = false; window.clearInterval(timer) }
  }, [])

  function generatePassword() {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%'
    const bytes = new Uint8Array(16)
    if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes)
    else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256)
    return Array.from(bytes, byte => alphabet[byte % alphabet.length]).join('')
  }

  function suggestUsername(name) {
    return (name || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '') || 'new.user'
  }

  function copyCredential(field, value) {
    if (!value) return
    navigator.clipboard?.writeText(value).then(() => {
      setCopiedField(field)
      window.setTimeout(() => setCopiedField(''), 1600)
    }).catch(() => setNotice('Clipboard access is unavailable in this browser.'))
  }

  const filtered = useMemo(() => users.filter(user =>
    `${user.name} ${user.email}`.toLowerCase().includes(query.toLowerCase()) &&
    `${user.name} ${user.email} ${user.department}`.toLowerCase().includes(globalSearch.toLowerCase()) &&
    (roleTab === 'All Users' || user.role === tabRoles[roleTab]) &&
    (status === 'All' || user.status === status) &&
    (department === 'All' || user.department === department)
  ).sort((a, b) => sort === 'Name A-Z' ? a.name.localeCompare(b.name) : sort === 'Last Active' ? a.recent - b.recent : b.id - a.id), [users, query, globalSearch, roleTab, status, department, sort])
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const selectedVisible = visible.length > 0 && visible.every(user => selected.includes(user.id))
  const counts = [users.length, users.filter(user => user.role === 'Admin').length, users.filter(user => user.status === 'Active').length, users.filter(user => user.status === 'Invited' || user.status === 'Inactive').length]
  const tabs = [['All Users', users.length], ['Admins', counts[1]], ['Managers', users.filter(user => user.role === 'Manager').length], ['Team Users', users.filter(user => user.role === 'User').length]]
  const cards = [
    [Users, 'Users', 'All registered members', 'text-[#18bdc0] bg-mint/15'],
    [Users, 'Admins', 'System administrators', 'text-magenta bg-magenta/10'],
    [Users, 'Active', 'Active members', 'text-[#1db78a] bg-emerald-50'],
    [Clock3, 'Pending / Inactive', 'Invited or inactive members', 'text-rose bg-rose/10'],
  ]

  function openDialog(mode, user = null) {
    setError('')
    setCopiedField('')
    setShowPassword(false)
    setCredentials(mode === 'add' ? { username: suggestUsername(''), password: generatePassword() } : { username: user?.username || '', password: '' })
    setDialog({ mode, user })
  }

  async function save(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    if (dialog.mode === 'role') {
      setError('User roles are managed by the system administrator.')
      return
    } else {
      const email = String(form.get('email') || '').trim()
      if (users.some(user => user.id !== dialog.user?.id && user.email.toLowerCase() === email.toLowerCase())) {
        setError('A user with this email already exists.')
        return
      }
      try {
        const payload = { name: String(form.get('name') || '').trim(), email, department: String(form.get('department') || departments[0]) }
        const result = dialog.mode === 'edit'
          ? await api(`/users/${dialog.user.id}`, { method: 'PUT', body: JSON.stringify(payload) })
          : await api('/users', { method: 'POST', body: JSON.stringify({ ...payload, username: String(form.get('username') || '').trim(), password: String(form.get('password') || '') }) })
        const createdCredentials = dialog.mode !== 'edit' ? result.credentials : null
        const latest = await api('/users')
        setUsers((latest.data || []).map(presentUser))
        setNotice(createdCredentials ? `Account created. Username: ${createdCredentials.username} · Temporary password: ${createdCredentials.password}. ${result.delivery === 'sent' ? 'Credentials emailed.' : result.delivery === 'logged' ? 'Email is logged locally; configure SMTP for delivery.' : 'Email delivery failed; configure Laravel mail.'}` : 'User details saved.')
      } catch (apiError) { setError(apiError.message); return }
    }
    setDialog(null)
  }

  async function deleteUser(user) {
    try { await api(`/users/${user.id}`, { method: 'DELETE' }); setUsers(current => current.filter(item => item.id !== user.id)) }
    catch (apiError) { setError(apiError.message); return }
    setSelected(current => current.filter(id => id !== user.id))
    setDialog(null)
    setNotice('User removed.')
  }

  async function approveRequest(request) {
    try {
      const result = await api(`/registration-requests/${request.id}/approve`, { method: 'POST' })
      setRegistrationRequests(items => items.filter(item => item.id !== request.id))
      const latest = await api('/users')
      setUsers((latest.data || []).map(presentUser))
      setNotice(`Account created for ${request.email}. Username: ${result.credentials.username} · Temporary password: ${result.credentials.password}. Credentials were printed in the Laravel terminal.`)
    } catch (apiError) { setError(apiError.message) }
  }

  async function resetRequestedPassword(request) {
    try {
      await api(`/password-reset-requests/${request.id}/reset`, { method: 'POST' })
      setPasswordResetRequests(items => items.filter(item => item.id !== request.id))
      setNotice(`Password reset for ${request.email}. The new username and password were printed in the Laravel terminal.`)
    } catch (apiError) { setError(apiError.message) }
  }

  async function assignTask(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const title = String(form.get('title') || '').trim()
    try {
      await api('/tasks', { method: 'POST', body: JSON.stringify({
        project_id: Number(form.get('project_id')),
        title,
        description: String(form.get('description') || '').trim(),
        priority: String(form.get('priority') || 'MEDIUM').toUpperCase(),
        due_date: form.get('due_date'),
        assigned_to: dialog.user.id,
      }) })
      setDialog(null)
      setNotice(`Task “${title}” assigned to ${dialog.user.name}. It will appear only in that user's task list.`)
      onTasksRefresh()
    } catch (apiError) { setError(apiError.message) }
  }

  function exportUsers() {
    const rows = selected.length ? filtered.filter(user => selected.includes(user.id)) : filtered
    const data = [['Name', 'Email', 'Role', 'Department', 'Tasks', 'Status', 'Last Active'], ...rows.map(user => [user.name, user.email, user.role, user.department, user.tasks, user.status, user.lastActive])]
    const csv = data.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'users.csv'
    link.click()
    URL.revokeObjectURL(url)
    setNotice(`${rows.length} users exported.`)
  }

  function resetFilters() {
    setQuery('')
    setRoleTab('All Users')
    setStatus('All')
    setDepartment('All')
    setSort('Latest')
    setPage(1)
  }

  return <div className="user-management pt-1.5">
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="flex items-center gap-2.5 text-[25px] font-bold tracking-tight"><span className="heading-icon-tile users-icon-tile"><Users size={24} /></span>User Management</h1>
        <p className="user-subtitle mt-1 text-xs">Admin, Users Manage &amp; Manage user roles, permissions, and team members.</p>
      </div>
      <div className="user-management-actions flex flex-wrap items-center gap-2">
        <button onClick={() => openDialog('add')} className="project-toolbar-button user-add-button font-semibold"><Plus size={15} />Add User</button>
        <button onClick={() => openDialog('invite')} className="project-toolbar-button user-invite-button"><UserPlus size={15} />Invite User</button>
        <button onClick={exportUsers} className="project-toolbar-button user-export-button"><Download size={15} />Export</button>
        <button onClick={() => setFiltersOpen(value => !value)} aria-expanded={filtersOpen} className="project-toolbar-button user-filter-button"><Filter size={15} />Filter</button>
      </div>
    </div>

    <section aria-label="User statistics" className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(([Icon, title, subtitle, color], index) => <article key={title} className="panel p-4">
        <div className="mb-4 flex items-center gap-3"><span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${color}`}><Icon size={24} strokeWidth={1.8} /></span><div><p className="text-[23px] font-bold leading-none">{counts[index]}</p><h2 className="mt-1 text-xs text-[#54606c]">{title}</h2></div></div>
        <p className="border-t border-line pt-3 text-[10px] text-muted">{subtitle}</p>
      </article>)}
    </section>

    {notice && <p role="status" className="mb-4 flex items-center justify-between gap-4 rounded-lg bg-mint/10 p-3 text-xs">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss notification"><X size={15} /></button></p>}
    {error && <p role="alert" className="mb-4 rounded-lg bg-rose/10 p-3 text-xs text-rose">{error}</p>}

    {registrationRequests.length > 0 && <section className="panel mb-4 p-4" aria-label="Pending registration requests"><h2 className="mb-3 flex items-center gap-2 text-sm font-bold"><UserPlus size={17} />Pending registration requests <span className="rounded-full bg-rose/10 px-2 py-0.5 text-[10px] text-rose">{registrationRequests.length}</span></h2><div className="grid gap-2 sm:grid-cols-2">{registrationRequests.map(request => <article key={request.id} className="flex items-center justify-between gap-3 rounded-lg border border-line p-3"><span className="min-w-0"><b className="block truncate text-xs">{request.name}</b><small className="text-[10px] text-muted">{request.email}</small></span><button className="project-toolbar-button user-add-button" onClick={() => approveRequest(request)}>Approve &amp; Create</button></article>)}</div></section>}
    {passwordResetRequests.length > 0 && <section className="panel mb-4 p-4" aria-label="Pending password reset requests"><h2 className="mb-3 flex items-center gap-2 text-sm font-bold"><KeyRound size={17} />Password reset requests <span className="rounded-full bg-rose/10 px-2 py-0.5 text-[10px] text-rose">{passwordResetRequests.length}</span></h2><div className="grid gap-2 sm:grid-cols-2">{passwordResetRequests.map(request => <article key={request.id} className="flex items-center justify-between gap-3 rounded-lg border border-line p-3"><span className="min-w-0"><b className="block truncate text-xs">{request.name}</b><small className="text-[10px] text-muted">{request.email} · @{request.username}</small></span><button className="project-toolbar-button user-add-button" onClick={() => resetRequestedPassword(request)}>Generate Password</button></article>)}</div></section>}

    <section className="panel overflow-hidden" aria-label="User list">
      <div className="user-table-controls border-b border-line p-4">
        <div role="group" aria-label="Filter users by role" className="user-role-tabs mb-3 inline-flex max-w-full overflow-x-auto rounded-md border border-line">
          {tabs.map(([label, count]) => <button key={label} aria-pressed={roleTab === label} onClick={() => { setRoleTab(label); setPage(1) }} className={`border-r border-line px-3 py-2 text-[11px] last:border-r-0 ${roleTab === label ? 'bg-slate-100 font-semibold' : 'bg-white hover:bg-slate-50'}`}>{label} ({count})</button>)}
        </div>
        <div className="user-table-controls-row flex flex-wrap items-center justify-between gap-3">
          <label className="table-search user-search"><Search size={15} /><span className="sr-only">Search users by name or email</span><input value={query} onChange={event => { setQuery(event.target.value); setPage(1) }} placeholder="Search users by name, email..." className="min-w-0 w-full text-xs outline-none" /></label>
          {filtersOpen && <div className="flex flex-wrap items-center gap-2">
            <select aria-label="User status filter" className="project-filter" value={status} onChange={event => { setStatus(event.target.value); setPage(1) }}>{['All', 'Active', 'Suspended', 'Invited', 'Inactive'].map(value => <option key={value} value={value}>Status: {value}</option>)}</select>
            <select aria-label="Department filter" className="project-filter" value={department} onChange={event => { setDepartment(event.target.value); setPage(1) }}><option value="All">Department: All</option>{departments.map(value => <option key={value}>{value}</option>)}</select>
            <select aria-label="Sort users" className="project-filter" value={sort} onChange={event => { setSort(event.target.value); setPage(1) }}>{['Latest', 'Name A-Z', 'Last Active'].map(value => <option key={value} value={value}>Sort by: {value}</option>)}</select>
          </div>}
        </div>
      </div>

      {selected.length > 0 && <div className="flex items-center justify-between bg-mint/10 px-4 py-2 text-xs"><span>{selected.length} users selected</span><button onClick={() => setSelected([])} className="text-magenta underline">Clear selection</button></div>}

      <div className="overflow-x-auto user-table-scroll"><table className="user-management-table"><thead><tr>
        <th scope="col"><input type="checkbox" aria-label="Select all users on this page" checked={selectedVisible} ref={input => { if (input) input.indeterminate = !selectedVisible && visible.some(user => selected.includes(user.id)) }} onChange={() => setSelected(current => selectedVisible ? current.filter(id => !visible.some(user => user.id === id)) : [...new Set([...current, ...visible.map(user => user.id)])])} /></th>
        <th scope="col">Sr.no.</th>{['User Name & Avatar', 'Email', 'Role', 'Department / Tasks', 'Status', 'Last Active', 'Actions'].map(title => <th key={title} scope="col">{title}</th>)}
      </tr></thead><tbody>{visible.map((user, index) => <tr key={user.id} className={selected.includes(user.id) ? 'bg-mint/5' : ''}>
        <td className="text-center"><input type="checkbox" aria-label={`Select ${user.name}`} checked={selected.includes(user.id)} onChange={() => setSelected(current => current.includes(user.id) ? current.filter(id => id !== user.id) : [...current, user.id])} /></td>
        <td className="serial-cell">{(currentPage - 1) * pageSize + index + 1}</td>
        <td><span className="flex items-center gap-1.5"><span className="avatar h-7 w-7 text-[9px]" aria-hidden="true">{initials(user.name)}</span><span className="text-[11px] font-medium">{user.name}</span></span></td>
        <td className="text-[11px]"><span className="user-email-cell" title={user.email}>{user.email}</span></td>
        <td className="text-center"><span className={`rounded-full px-2 py-1 text-[10px] ${roleClasses[user.role]}`}>{user.role}</span></td>
        <td><span className="user-department-tasks" title={`${user.department} · ${user.tasks} tasks`}><strong>{user.department}</strong><small>{user.tasks} {user.tasks === 1 ? 'task' : 'tasks'}</small></span></td>
        <td className="text-center"><span className={`rounded-full px-2 py-1 text-[10px] ${statusClasses[user.status]}`}>{user.status}</span></td>
        <td className="text-center"><span className="table-date-time"><span>{user.lastActiveDate}</span>{user.lastActiveTime && <small>{user.lastActiveTime}</small>}</span></td>
        <td><div className="flex items-center justify-center gap-2">{[[Pencil, 'edit', 'Edit user'], [ClipboardCheck, 'assign-task', 'Assign task'], [Eye, 'view', 'View user details'], [Trash2, 'delete', 'Delete user']].map(([Icon, mode, label]) => <button key={mode} className={`project-action action-${mode}`} title={label} aria-label={`${label}: ${user.name}`} onClick={() => mode === 'assign-task' ? (setError(''), setDialog({ mode, user })) : openDialog(mode, user)}><Icon size={16} strokeWidth={1.8} /></button>)}</div></td>
      </tr>)}</tbody></table>
        {visible.length === 0 && <p className="py-12 text-center text-sm text-muted">No users found.<button onClick={resetFilters} className="ml-2 text-magenta underline">Clear filters</button></p>}
      </div>
      <Pagination page={currentPage} pageCount={pageCount} onChange={setPage} total={filtered.length} pageSize={pageSize} onPageSizeChange={size => { setPageSize(size); setPage(1) }} />
    </section>

    <section className="panel mt-5 overflow-hidden user-credentials-table-section" aria-label="User login credentials">
      <div className="user-credentials-heading"><div><h2>Login Credentials</h2><p>Account usernames and current access status</p></div><span>{users.length} accounts</span></div>
      <div className="overflow-x-auto user-table-scroll"><table className="user-credentials-table"><thead><tr><th>Sr.no.</th><th>User</th><th>Username</th><th>Password</th><th>Status</th><th>Last login</th></tr></thead><tbody>
        {users.map((user, index) => <tr key={user.id}><td>{index + 1}</td><td><span className="user-credential-name"><span className="avatar h-7 w-7 text-[9px]" aria-hidden="true">{initials(user.name)}</span>{user.name}</span></td><td><code>{user.username || '—'}</code></td><td><span className="credential-mask" title="Passwords are securely hashed and cannot be viewed">••••••••••••</span></td><td><span className={`rounded-full px-2 py-1 text-[10px] ${statusClasses[user.status] || statusClasses.Inactive}`}>{user.status}</span></td><td><span className="table-date-time"><span>{user.lastActiveDate}</span>{user.lastActiveTime && <small>{user.lastActiveTime}</small>}</span></td></tr>)}
        {users.length === 0 && <tr><td colSpan="6" className="user-credentials-empty">No user credentials yet.</td></tr>}
      </tbody></table></div>
    </section>

    {dialog && <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4" onClick={() => setDialog(null)} onKeyDown={event => { if (event.key === 'Escape') setDialog(null) }}><section role="dialog" aria-modal="true" aria-labelledby="user-dialog-title" className={`panel ${dialog.mode === 'assign-task' ? 'task-modal user-assign-task-modal' : 'user-modal'} ${dialog.mode === 'invite' ? 'is-invite' : ''} ${dialog.mode === 'edit' ? 'is-edit' : ''} ${dialog.mode === 'view' ? 'is-view' : ''} ${dialog.mode === 'delete' ? 'delete-confirm-modal' : ''}`} onClick={event => event.stopPropagation()}>
      <div className={`${dialog.mode === 'assign-task' ? 'task-modal-header' : 'user-modal-header'} ${dialog.mode === 'delete' ? 'delete-confirm-header' : ''}`}><h2 id="user-dialog-title"><span className="modal-title-icon">{dialog.mode === 'assign-task' ? <ClipboardCheck size={18} /> : <Users size={18} />}</span>{dialog.mode === 'assign-task' ? 'Assign Task' : dialog.mode === 'delete' ? 'Delete User' : { add: 'Add User', invite: 'Invite User', edit: 'Edit User', role: 'Manage Role', view: 'User Details' }[dialog.mode]}</h2><button className={dialog.mode === 'assign-task' ? 'task-modal-close' : 'user-modal-close'} onClick={() => setDialog(null)} aria-label="Close user dialog"><X size={19} /></button></div>
      {dialog.mode === 'assign-task' ? <form className="task-modal-form" onSubmit={assignTask}><div className="task-modal-fields"><p className="col-span-2 text-xs text-muted">Assign a task directly to <strong>{dialog.user.name}</strong> ({dialog.user.username || dialog.user.email}).</p><label className="project-form-label col-span-2">Task name<input name="title" autoFocus required maxLength={255} pattern=".*\S.*" placeholder="Enter task name" /></label><label className="project-form-label col-span-2">Description<textarea name="description" rows="3" placeholder="Describe the work" /></label><label className="project-form-label col-span-2">Project<select name="project_id" required defaultValue=""><option value="" disabled>Select a project</option>{projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label><label className="project-form-label">Priority<select name="priority" defaultValue="MEDIUM">{[['LOW', 'Low'], ['MEDIUM', 'Medium'], ['HIGH', 'High'], ['CRITICAL', 'Critical']].map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label className="project-form-label">Due date<input name="due_date" type="date" required /></label><p className="col-span-2 text-xs text-muted">The task starts as Not Started and will be visible to this user after they log in.</p>{error && <p role="alert" className="col-span-2 text-xs text-rose">{error}</p>}</div><div className="task-modal-actions"><button type="button" className="project-modal-cancel" onClick={() => setDialog(null)}>Cancel</button><button type="submit" className="project-modal-submit"><Check size={15} />Assign Task</button></div></form> : dialog.mode === 'view' ? <div className="user-view-content"><div className="user-modal-fields user-view-fields">
          <label className="project-form-label col-span-2">Full name<input readOnly value={dialog.user.name} /></label>
          <label className="project-form-label col-span-2">Email address<input readOnly value={dialog.user.email} /></label>
          <label className="project-form-label">Role<input readOnly value={dialog.user.role} /></label>
          <label className="project-form-label">Department<input readOnly value={dialog.user.department} /></label>
          <label className="project-form-label">Tasks<input readOnly value={dialog.user.tasks} /></label>
          <label className="project-form-label">Status<input readOnly value={dialog.user.status} /></label>
          <label className="project-form-label col-span-2">Last active<input readOnly value={dialog.user.lastActive} /></label>
        </div><div className="user-modal-actions"><button type="button" className="user-modal-cancel" onClick={() => setDialog(null)}>Close</button></div></div>
        : dialog.mode === 'delete' ? <div className="admin-confirm-content"><span className="admin-delete-icon"><Trash2 size={30} /></span><p className="admin-confirm-message">Are you sure you want to delete user <strong>{dialog.user.name}</strong>?</p><div className="admin-confirm-actions"><button type="button" className="admin-confirm-no" onClick={() => setDialog(null)}>No</button><button type="button" className="admin-confirm-yes" onClick={() => deleteUser(dialog.user)}>Yes, Delete</button></div></div>
          : <form onSubmit={save} className="user-modal-form">
            <div className="user-modal-fields">
            {dialog.mode !== 'role' && <><label className="project-form-label col-span-2">Full name<input name="name" autoFocus required maxLength={100} pattern=".*\S.*" placeholder="Enter full name" defaultValue={dialog.user?.name || ''} onChange={event => { if (dialog.mode === 'add') setCredentials(current => ({ ...current, username: suggestUsername(event.target.value) })) }} /></label><label className="project-form-label col-span-2">Email address<input name="email" type="email" placeholder="name@example.com" required defaultValue={dialog.user?.email || ''} /></label><label className="project-form-label">Department<select name="department" defaultValue={dialog.user?.department || departments[0]}>{departments.map(value => <option key={value}>{value}</option>)}</select></label></>}
            <label className={`project-form-label ${dialog.mode === 'role' ? 'col-span-2' : ''}`}>Role<select name="role" defaultValue={dialog.user?.role || 'User'}>{['Admin', 'Manager', 'User'].map(value => <option key={value}>{value}</option>)}</select></label>
            {dialog.mode !== 'invite' && dialog.mode !== 'role' && <label className="project-form-label col-span-2">Status<select name="status" defaultValue={dialog.user?.status || (dialog.mode === 'add' ? 'Inactive' : 'Active')}>{['Active', 'Suspended', 'Invited', 'Inactive'].map(value => <option key={value}>{value}</option>)}</select></label>}
            {dialog.mode === 'add' && <div className="credential-panel col-span-2">
              <div className="credential-panel-heading"><span className="credential-icon"><ShieldCheck size={17} /></span><div><h3>Login credentials</h3><p>Generated for the new team member</p></div><span className="credential-secure-label">READY</span></div>
              <label className="project-form-label credential-label">Username<div className="credential-input-wrap"><UserPlus size={15} /><input name="username" required minLength={3} maxLength={40} pattern="[a-zA-Z0-9._-]+" value={credentials.username} onChange={event => setCredentials(current => ({ ...current, username: event.target.value }))} /><button type="button" aria-label="Copy username" onClick={() => copyCredential('username', credentials.username)}><Copy size={15} /></button></div></label>
              <label className="project-form-label credential-label">Temporary password<div className="credential-input-wrap"><KeyRound size={15} /><input name="password" required minLength={12} autoComplete="new-password" type={showPassword ? 'text' : 'password'} value={credentials.password} onChange={event => setCredentials(current => ({ ...current, password: event.target.value }))} /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeOff size={15} /> : <Eye size={15} />}</button><button type="button" aria-label="Generate new password" onClick={() => setCredentials(current => ({ ...current, password: generatePassword() }))}><RefreshCw size={15} /></button><button type="button" aria-label="Copy password" onClick={() => copyCredential('password', credentials.password)}><Copy size={15} /></button></div></label>
              <p className="credential-hint">Share this temporary password securely and ask the user to change it after signing in.</p>
              {copiedField && <span role="status" className="credential-copied">{copiedField === 'username' ? 'Username' : 'Password'} copied</span>}
            </div>}
            <p className="col-span-2 text-xs text-muted">{dialog.mode === 'invite' ? 'Preview invitation only. No email will be sent.' : 'Changes are saved in this preview only.'}</p>{error && <p role="alert" className="col-span-2 text-xs text-rose">{error}</p>}</div>
            <div className="user-modal-actions"><button type="button" className="user-modal-cancel" onClick={() => setDialog(null)}>Cancel</button><button type="submit" className="user-modal-submit"><Check size={15} />{dialog.mode === 'invite' ? 'Create Preview Invitation' : dialog.mode === 'add' ? 'Add User' : 'Save Changes'}</button></div>
          </form>}
    </section></div>}
  </div>
}
