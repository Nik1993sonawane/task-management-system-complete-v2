import { useEffect, useState } from 'react'
import ProjectManagement from './projectmanagement'
import TaskManagement from './taskmanagement'
import UserManagement from './usermanagement'
import Pagination from './pagination'
import { Activity, ArrowRight, BarChart3, Bell, CalendarDays, Check, CheckCheck, ChevronDown, ClipboardCheck, ClipboardList, Folder, Home, KeyRound, LayoutDashboard, LogOut, Menu, Search, Settings, UserPlus, Users, X, Zap } from 'lucide-react'
import { api } from '../api'
const navigation = [[LayoutDashboard, 'Dashboard'], [Folder, 'Project Management'], [ClipboardCheck, 'Task Management'], [Users, 'User Management']]
const statusStyles = { 'Not Started': 'badge-not-started', 'In Progress': 'badge-progress', Completed: 'badge-complete', Overdue: 'badge-overdue', Closed: 'badge-closed', High: 'priority-high', Medium: 'priority-medium', Low: 'priority-low' }

function Avatar({ name, size = 'h-7 w-7 text-[10px]' }) {
  return <span className={`avatar ${size}`} aria-hidden="true">{name.split(' ').map(part => part[0]).slice(0, 2).join('')}</span>
}
function Logo({ collapsed, onClick, expanded }) {
  return <button type="button" onClick={onClick} aria-label={expanded ? 'Collapse navigation' : 'Expand navigation'} aria-expanded={expanded} className="sidebar-logo-button mx-auto flex items-center justify-center rounded-2xl bg-gradient-to-br from-[#b41370] via-[#5d397c] to-[#28d5c0] p-2 shadow-lg shadow-black/20 transition hover:scale-105"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#082333]/80"><svg viewBox="0 0 64 64" className={`transition-all duration-300 ${collapsed ? 'h-8 w-8' : 'h-10 w-10'}`} fill="none" aria-hidden="true"><path d="M51 9H18a9 9 0 0 0-9 9v29a9 9 0 0 0 9 9h29a9 9 0 0 0 9-9V30" stroke="url(#logo-color)" strokeWidth="8" strokeLinecap="round" /><defs><linearGradient id="logo-color" x2="1" y2="1"><stop stopColor="#ff77be" /><stop offset="1" stopColor="#54ead5" /></linearGradient></defs><path d="m21 29 11 11 25-25" stroke="url(#logo-color)" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" /></svg></span></button>
}
function PanelTitle({ icon: Icon, children, action }) {
  return <div className="mb-4 flex items-center justify-between gap-3"><h2 className="flex items-center gap-2.5 text-[16px] font-bold text-ink"><Icon size={21} className="shrink-0 text-magenta" />{children}</h2>{action}</div>
}
function StatsCard({ icon: Icon, count, label, color, index }) {
  return <article className="panel relative flex min-h-[96px] items-center gap-4 overflow-hidden px-5 py-5"><span style={{ background: color }} className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-[9px] text-white shadow-sm"><Icon size={28} strokeWidth={2.5} fill={index === 0 || index === 2 ? 'currentColor' : 'none'} /></span><div className="relative z-10"><p className="text-[26px] font-bold leading-tight">{count}</p><h2 className="mt-0.5 text-xs">{label}</h2></div><svg viewBox="0 0 160 65" preserveAspectRatio="none" className="stat-spark" aria-hidden="true"><defs><linearGradient id={`spark-${index}`} x2="0" y2="1"><stop stopColor={color} stopOpacity=".3" /><stop offset="1" stopColor={color} stopOpacity=".08" /></linearGradient></defs><path d="M0 65C30 65 36 57 53 36S78 7 95 18 114 6 126 12 143 34 160 18V65Z" fill={`url(#spark-${index})`} /><path d="M0 64C30 64 36 56 53 35S78 6 95 17 114 5 126 11 143 33 160 17" stroke={color} strokeWidth="2" fill="none" /></svg></article>
}
function Overview({ tasks }) {
  const rows = [['In Progress', tasks.filter(task => task.status === 'In Progress').length, 'var(--admin-mint)'], ['Completed', tasks.filter(task => task.status === 'Completed').length, 'var(--admin-magenta)'], ['Overdue', tasks.filter(task => task.status === 'Overdue').length, 'var(--admin-rose)'], ['Closed', tasks.filter(task => task.status === 'Closed').length, 'var(--admin-navy)']]
  const total = rows.reduce((sum, row) => sum + row[1], 0)
  let offset = 0
  return <div className="flex flex-wrap items-center justify-around gap-4 py-1"><svg viewBox="0 0 180 180" className="h-[174px] w-[174px] shrink-0" role="img" aria-label={`${total} tasks: ${rows.map(([label, count]) => `${count} ${label}`).join(', ')}`}>
    {rows.map(([label, count, color]) => { const start = offset; const length = count / total * 100; offset += length; return <circle key={label} cx="90" cy="90" r="65" pathLength="100" fill="none" stroke={color} strokeWidth="29" strokeDasharray={`${length - .35} ${100 - length + .35}`} strokeDashoffset={-start} transform="rotate(-90 90 90)" /> })}
    <text x="90" y="91" textAnchor="middle" fill="var(--admin-ink)" fontWeight="700" fontSize="28">{total}</text><text x="90" y="111" textAnchor="middle" fill="var(--admin-ink)" fontWeight="600" fontSize="14">Tasks</text>
  </svg><ul className="min-w-[190px] flex-1 space-y-4 px-2 text-sm">{rows.map(([label, count, color]) => <li key={label} className="flex items-center justify-between gap-3"><span className="flex items-center gap-3"><span style={{ background: color }} className="h-3 w-3 rounded-full" />{label}</span><span>{count} ({(count / total * 100).toFixed(1)}%)</span></li>)}</ul></div>
}
function ProjectChart({ tasks, projectList }) {
  if (!projectList.length) return <p className="py-12 text-center text-xs text-muted">Projects and task totals will appear here.</p>
  const groups = projectList.slice(0, 5).map(name => ({ name, data: [tasks.filter(task => task.project === name).length, tasks.filter(task => task.project === name && task.status === 'Completed').length, tasks.filter(task => task.project === name && task.status === 'Overdue').length] }))
  const ceiling = Math.max(4, ...groups.map(group => Math.max(...group.data)))
  return <div className="overflow-x-auto"><svg viewBox="0 0 600 190" className="w-full min-w-[450px]" role="img" aria-label="Task totals by project, with completed and overdue counts.">{[0, 1, 2, 3, 4].map(n => <g key={n}><line x1="32" x2="594" y1={158 - n * 30} y2={158 - n * 30} stroke="#dfe5eb" /><text x="21" y={162 - n * 30} textAnchor="end" fontSize="11" fill="var(--admin-ink)">{Math.round(ceiling * n / 4)}</text></g>)}<path d="M32 18V158H594" stroke="#a8b5bf" fill="none" />{groups.map(({ name, data }, i) => <g key={name}>{data.map((value, j) => <rect key={j} x={57 + i * 112 + j * 24} y={158 - value / ceiling * 120} width="21" height={value / ceiling * 120} rx="2" fill={['var(--admin-mint)', 'var(--admin-magenta)', 'var(--admin-rose)'][j]} />)}<text x={88 + i * 112} y="179" fontSize="10.5" textAnchor="middle" fill="var(--admin-ink)">{name}</text></g>)}</svg></div>
}
function TaskTable({ tasks }) {
  const [page, setPage] = useState(1)
  const [query, setQuery] = useState('')
  const [pageSize, setPageSize] = useState(5)
  const filtered = tasks.filter(task => `${task.title} ${task.project} ${task.person} ${task.status}`.toLowerCase().includes(query.toLowerCase()))
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const visible = filtered.slice((Math.min(page, pageCount) - 1) * pageSize, Math.min(page, pageCount) * pageSize)
  return <div className="recent-task-table"><label className="table-search dashboard-table-search"><Search size={16} /><span className="sr-only">Search recent tasks</span><input value={query} onChange={event => { setQuery(event.target.value); setPage(1) }} placeholder="Search recent tasks..." /></label><div className="overflow-x-auto"><table className="dashboard-table"><thead><tr>{['Sr.no.', 'Task Title', 'Project', 'Assigned To', 'Priority', 'Status', 'Due Date'].map(title => <th key={title}>{title}</th>)}</tr></thead><tbody>{visible.map((task, index) => <tr key={task.id}><td className="serial-cell">{(Math.min(page, pageCount) - 1) * pageSize + index + 1}</td><td className="font-medium">{task.title}</td><td>{task.project}</td><td><span className="flex items-center gap-2"><Avatar name={task.person} size="h-5 w-5 text-[8px]" />{task.person}</span></td><td><span className={`rounded-full px-2 py-1 text-[11px] ${statusStyles[task.priority]}`}>{task.priority}</span></td><td><span className={`rounded-full px-2 py-1 text-[11px] ${statusStyles[task.status]}`}>{task.status}</span></td><td>{task.due}</td></tr>)}</tbody></table>{filtered.length === 0 && <p className="py-10 text-center text-sm text-muted">No tasks match your search.</p>}</div><Pagination page={page} pageCount={pageCount} onChange={setPage} total={filtered.length} pageSize={pageSize} onPageSizeChange={size => { setPageSize(size); setPage(1) }} /></div>
}

const statusFromApi = { TODO: 'Not Started', IN_PROGRESS: 'In Progress', DONE: 'Completed', OVERDUE: 'Overdue', CLOSED: 'Closed' }
const statusToApi = { 'Not Started': 'TODO', 'In Progress': 'IN_PROGRESS', Completed: 'DONE', Overdue: 'OVERDUE', Closed: 'CLOSED' }
const pretty = value => value ? value[0] + value.slice(1).toLowerCase() : ''
const asTask = task => ({ id: task.id, projectId: task.project_id, assignedTo: task.assigned_to, title: task.title, project: task.project?.name || '', person: task.assigned_user?.name || task.assignedUser?.name || '', priority: pretty(task.priority), status: statusFromApi[task.status] || task.status, due: task.due_date?.slice(0, 10) || '', description: task.description || '', createdAt: task.created_at || '', updatedAt: task.updated_at || '' })
const adminReadNotificationsKey = 'task_manager_admin_read_notifications'
function loadReadNotifications(key) { try { return JSON.parse(localStorage.getItem(key) || '[]') } catch { return [] } }

export default function Dashboard({ onLogout }) {
  const [adminAccount] = useState(() => {
    try { return JSON.parse(localStorage.getItem('auth_user') || sessionStorage.getItem('auth_user') || 'null') || {} }
    catch { return {} }
  })
  const [page, setPage] = useState('Dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [now, setNow] = useState(() => new Date())
  const [search, setSearch] = useState('')
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [readNotificationIds, setReadNotificationIds] = useState(() => loadReadNotifications(adminReadNotificationsKey))
  const [profileOpen, setProfileOpen] = useState(false)
  const [action, setAction] = useState(null)
  const [tasks, setTasks] = useState([])
  const [accountRequests, setAccountRequests] = useState([])
  const [projectRecords, setProjectRecords] = useState([])
  const [users, setUsers] = useState([])
  const [loadError, setLoadError] = useState('')
  const projectList = projectRecords.map(project => project.name)
  async function refreshData() {
    try {
      const [projectResponse, taskResponse, userResponse, registrationResponse, resetResponse] = await Promise.all([api('/projects'), api('/tasks'), api('/users'), api('/registration-requests'), api('/password-reset-requests')])
      setProjectRecords(projectResponse.data || [])
      setTasks((taskResponse.data || []).map(asTask))
      setUsers(userResponse.data || [])
      setAccountRequests([
        ...(registrationResponse.data || []).map(request => ({ ...request, type: 'registration' })),
        ...(resetResponse.data || []).map(request => ({ ...request, type: 'password-reset' })),
      ])
      setLoadError('')
    } catch (error) { setLoadError(error.message) }
  }
  const [message, setMessage] = useState('')
  useEffect(() => { refreshData(); const timer = setInterval(refreshData, 10000); return () => clearInterval(timer) }, [])
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(timer)
  }, [])
  const filteredTasks = tasks.filter(task => [task.title, task.project, task.person, task.status].join(' ').toLowerCase().includes(search.toLowerCase()))
  const currentDate = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(now)
  const currentTime = new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(now)
  const taskNotifications = tasks.map(task => {
    const key = `${task.id}:${task.status}:${task.updatedAt || task.due}`
    return { key, type: 'task', task, unread: !readNotificationIds.includes(key), timestamp: task.updatedAt || task.createdAt }
  })
  const requestNotifications = accountRequests.map(request => {
    const key = `${request.type}:${request.id}`
    return { key, type: request.type, request, unread: !readNotificationIds.includes(key), timestamp: request.created_at }
  })
  const liveNotifications = [...taskNotifications, ...requestNotifications].sort((a, b) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')))
  const unreadNotificationCount = liveNotifications.filter(item => item.unread).length
  function markNotificationRead(key) {
    setReadNotificationIds(current => { const next = [...new Set([...current, key])]; localStorage.setItem(adminReadNotificationsKey, JSON.stringify(next)); return next })
  }
  function markAllNotificationsRead() {
    setReadNotificationIds(current => { const next = [...new Set([...current, ...liveNotifications.map(item => item.key)])]; localStorage.setItem(adminReadNotificationsKey, JSON.stringify(next)); return next })
  }
  function navigate(next) { setPage(next); setSidebarOpen(false); setSearch('') }
  async function handleTasksChange(nextTasks) {
    try {
      for (const removed of tasks.filter(task => !nextTasks.some(next => next.id === task.id))) await api(`/tasks/${removed.id}`, { method: 'DELETE' })
      for (const next of nextTasks) {
        const old = tasks.find(task => task.id === next.id)
        if (!old) {
          const project = projectRecords.find(item => item.name === next.project)
          const person = users.find(item => item.id === Number(next.assignedTo)) || users.find(item => item.name === next.person)
          if (!project || !person) throw new Error('Choose an existing project and team member.')
          await api('/tasks', { method: 'POST', body: JSON.stringify({ project_id: project.id, title: next.title, description: next.description || '', priority: (next.priority || 'Medium').toUpperCase(), due_date: next.due, assigned_to: person.id }) })
        } else {
          if (old.status !== next.status) await api(`/tasks/${old.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: statusToApi[next.status] }) })
          const detailsChanged = old.title !== next.title || old.project !== next.project || old.person !== next.person || old.due !== next.due || old.priority !== next.priority || old.description !== next.description
          if (detailsChanged) {
            const project = projectRecords.find(item => item.name === next.project)
            const person = users.find(item => item.id === Number(next.assignedTo)) || users.find(item => item.name === next.person)
            await api(`/tasks/${old.id}`, { method: 'PUT', body: JSON.stringify({ project_id: project?.id, title: next.title, description: next.description || '', priority: (next.priority || 'Medium').toUpperCase(), due_date: next.due, assigned_to: person?.id }) })
          }
        }
      }
      await refreshData()
      return true
    } catch (error) { setMessage(error.message); return false }
  }
  async function handleProjectsChange(nextNames, change = {}) {
    try {
      if (change.deleteId) await api(`/projects/${change.deleteId}`, { method: 'DELETE' })
      else if (change.id) await api(`/projects/${change.id}`, { method: 'PUT', body: JSON.stringify(change.values) })
      else {
        const additions = nextNames.filter(name => !projectList.includes(name))
        const removed = projectRecords.filter(project => !nextNames.includes(project.name))
        for (const project of removed) await api(`/projects/${project.id}`, { method: 'DELETE' })
        for (const name of additions) await api('/projects', { method: 'POST', body: JSON.stringify(name === change.values?.name ? change.values : { name, description: '' }) })
      }
      await refreshData()
    } catch (error) { setMessage(error.message) }
  }
  async function saveAction(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    try {
      if (action === 'Add Project') {
        await api('/projects', { method: 'POST', body: JSON.stringify({ name: String(form.get('name')).trim() }) })
      } else {
        const project = projectRecords.find(item => item.name === form.get('project'))
        await api('/tasks', { method: 'POST', body: JSON.stringify({ title: String(form.get('name')).trim(), project_id: project?.id, assigned_to: Number(form.get('person')), due_date: form.get('due'), priority: 'MEDIUM' }) })
      }
      await refreshData()
      setMessage(action === 'Add Project' ? 'Project created.' : 'Task assigned.')
      setAction(null)
    } catch (error) { setMessage(error.message) }
  }
  const stats = [[Folder, projectRecords.length, 'Total Projects', 'var(--admin-mint)'], [ClipboardCheck, tasks.length, 'Total Tasks', 'var(--admin-magenta)'], [Users, users.length, 'Total Users', 'var(--admin-rose)'], [CheckCheck, tasks.filter(task => task.status === 'Completed').length, 'Completed Tasks', 'var(--admin-mint)']]
  return <div className={`admin-layout min-h-screen bg-canvas text-ink ${sidebarCollapsed ? 'is-sidebar-collapsed' : ''}`}>
    {sidebarOpen && <button className="fixed inset-0 z-30 bg-navy/50 lg:hidden" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
    <aside className={`dashboard-sidebar fixed inset-y-0 left-0 z-40 flex w-[240px] flex-col text-white transition-all duration-300 lg:translate-x-0 ${sidebarCollapsed ? 'lg:w-16 is-collapsed' : 'lg:w-[240px]'} ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className={`px-3 pt-6 pb-5 text-center ${sidebarCollapsed ? 'lg:px-1' : ''}`}><Logo collapsed={sidebarCollapsed} expanded={!sidebarCollapsed} onClick={() => setSidebarCollapsed(!sidebarCollapsed)} /><p className={`mt-2 text-2xl font-bold tracking-tight ${sidebarCollapsed ? 'lg:hidden' : ''}`}>Task <span className="text-mint">Manager</span></p><p className={`mt-1 text-[13px] text-mint ${sidebarCollapsed ? 'lg:hidden' : ''}`}>Task Management System</p><b className={`admin-portal-badge ${sidebarCollapsed ? 'lg:hidden' : ''}`}>ADMIN PORTAL</b></div>
      <nav className="relative z-10 space-y-1 px-2" aria-label="Main navigation">{navigation.map(([Icon, label], index) => <button key={label} onClick={() => navigate(label)} aria-label={label} aria-current={page === label ? 'page' : undefined} title={sidebarCollapsed ? label : undefined} className={`dashboard-nav-item dashboard-nav-item-${index} flex w-full items-center gap-3 rounded-lg px-2.5 py-3 text-left text-[14px] transition hover:bg-white/10 ${sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''} ${page === label ? 'is-active font-semibold' : 'text-white'}`}><Icon size={25} strokeWidth={2.1} /><span className={sidebarCollapsed ? 'lg:hidden' : ''}>{label}</span></button>)}<button onClick={() => setAction('Logout')} aria-label="Logout" title={sidebarCollapsed ? 'Logout' : undefined} className={`dashboard-nav-item dashboard-logout-item flex w-full items-center gap-3 rounded-lg px-2.5 py-3 text-[14px] font-semibold hover:bg-white/10 ${sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''} ${action === 'Logout' ? 'logout-selected' : ''}`}><LogOut size={25} /><span className={sidebarCollapsed ? 'lg:hidden' : ''}>Logout</span></button></nav>
      <div className="sidebar-waves" aria-hidden="true" />
    </aside>
    <div className={`admin-main-shell ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-[240px]'}`}>
      <header className="relative z-20 flex h-[62px] items-center gap-4 border-b border-line bg-white px-4 sm:px-6"><label className="flex h-9 w-full max-w-[430px] items-center gap-3 rounded-lg border border-line px-3 focus-within:border-mint"><Search size={18} className="shrink-0 text-muted" /><span className="sr-only">Search projects, tasks, users</span><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search projects, tasks, users..." className="navbar-search-input min-w-0 w-full bg-transparent text-xs outline-none" /></label><div className="ml-auto flex shrink-0 items-center gap-3"><button type="button" disabled={!liveNotifications.length} onClick={() => { setNotificationsOpen(!notificationsOpen); setProfileOpen(false) }} aria-label={liveNotifications.length ? `Notifications, ${unreadNotificationCount} unread` : 'No notifications'} aria-expanded={notificationsOpen} className="header-icon-button notification-trigger"><Bell size={20} />{unreadNotificationCount > 0 && <span className="notification-count">{unreadNotificationCount}</span>}</button><button onClick={() => { setProfileOpen(!profileOpen); setNotificationsOpen(false) }} aria-expanded={profileOpen} className="profile-trigger"><Avatar name="Admin" size="h-9 w-9 text-xs" /><span className="profile-trigger-identity"><strong>Admin</strong><small>{adminAccount.username || adminAccount.email || adminAccount.name || 'admin'}</small></span><ChevronDown size={14} /></button></div>
        {notificationsOpen && <div className="header-dropdown notification-dropdown notification-dropdown-visible" style={{ position: 'fixed', top: '72px', right: '16px', zIndex: 9999, maxHeight: 'calc(100dvh - 88px)', overflowY: 'auto' }}><div className="dropdown-heading"><span><Bell size={17} />Notifications</span><span className="dropdown-unread">{unreadNotificationCount} unread</span><button type="button" onClick={markAllNotificationsRead}>Mark all read</button></div>{liveNotifications.slice(0, 8).map(({ key, type, task, request, unread }, index) => <div key={key} className={`notification-item ${unread ? 'is-unread' : ''}`}><span className={`notification-item-icon ${type === 'password-reset' || type === 'registration' ? (type === 'password-reset' ? 'tone-pink' : 'tone-teal') : task.status === 'Overdue' ? 'tone-pink' : index % 2 ? 'tone-pink' : 'tone-teal'}`}>{type === 'password-reset' ? <KeyRound size={17} /> : type === 'registration' ? <UserPlus size={17} /> : <ClipboardCheck size={17} />}</span><button type="button" className="notification-item-copy" onClick={() => { markNotificationRead(key); if (type === 'task') { navigate('Dashboard'); setSearch(task.title) } else navigate('User Management'); setNotificationsOpen(false) }}><strong>{type === 'task' ? task.title : type === 'registration' ? 'New user registration' : 'Password reset request'}</strong><small>{type === 'task' ? `${task.person} · ${task.project}` : `${request.name} · ${request.email}`}</small><small>{type === 'task' ? `${task.status} · due ${task.due}` : type === 'registration' ? 'Awaiting account approval' : 'Awaiting password reset'}</small></button>{unread && <button type="button" className="notification-item-read" aria-label="Mark notification as read" onClick={() => markNotificationRead(key)}><Check size={14} /></button>}</div>)}{liveNotifications.length === 0 && <p className="p-4 text-xs text-muted">No notifications yet.</p>}</div>}
        {profileOpen && <div className="header-dropdown profile-dropdown"><div className="profile-card"><Avatar name="Admin" size="h-10 w-10 text-xs" /><span><strong>Admin</strong><small>Administrator</small></span></div><button className="profile-menu-item" onClick={() => { navigate('Settings'); setProfileOpen(false) }}><Settings size={16} />Account settings</button><button className="profile-menu-item profile-logout" onClick={() => { setAction('Logout'); setProfileOpen(false) }}><LogOut size={16} />Logout</button></div>}
      </header>
      <main className="mx-auto max-w-[1600px] p-4 sm:p-5">
        {!['Project Management', 'Task Management', 'User Management', 'Reports & Analytics', 'Quick Action', 'Settings'].includes(page) && <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><h1 className="flex items-center gap-3 text-[27px] font-bold tracking-tight"><span className="heading-icon-tile dashboard-icon-tile"><LayoutDashboard size={29} /></span>{page === 'Dashboard' ? 'Admin Dashboard' : page}</h1><p className="mt-1 text-sm">{page === 'Dashboard' ? "Welcome back! Here's what's happening with your projects." : `Manage and review your ${page.toLowerCase()}.`}</p></div><div className="calendar-widget flex items-center gap-2 rounded-xl px-3 py-2 text-[11px]"><CalendarDays className="calendar-widget-icon" size={17} /><span>{currentDate}</span><span className="border-l border-line pl-2 font-semibold text-magenta">{currentTime} IST</span></div></div>}
        {message && <div role="status" className="mb-4 flex items-center justify-between rounded-lg border border-mint/30 bg-mint/10 px-4 py-3 text-sm">{message}<button aria-label="Dismiss message" onClick={() => setMessage('')}><X size={16} /></button></div>}
        {page === 'Dashboard' && <>
          <section aria-label="Dashboard statistics" className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(([Icon, count, label, color], i) => <StatsCard key={label} icon={Icon} count={count} label={label} color={color} index={i} />)}</section>
          <div className="mb-4 grid gap-4 xl:grid-cols-[.9fr_1.15fr]"><section className="panel p-4"><PanelTitle icon={BarChart3}>Task Overview</PanelTitle><Overview tasks={tasks} /></section><section className="panel p-4"><PanelTitle icon={CalendarDays}>Project-wise Task Status</PanelTitle><ProjectChart tasks={tasks} projectList={projectList} /></section></div>
        </>}
        {page === 'Dashboard' && <div className="grid gap-4 xl:grid-cols-[2.35fr_1fr]"><section className="panel min-w-0 p-4"><PanelTitle icon={ClipboardList} action={<button onClick={() => navigate('Task Management')} className="flex items-center gap-1 text-[8px] text-magenta hover:underline">View All <ArrowRight size={10} /></button>}>Recent Tasks</PanelTitle><TaskTable tasks={filteredTasks} /></section><section className="panel p-4"><PanelTitle icon={Activity}>Task Activity</PanelTitle>{tasks.slice(0, 5).map(task => <div key={task.id} className="mb-4 flex gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-mint/10 text-mint"><ClipboardCheck size={18} /></span><div><p className="text-xs font-semibold">{task.title}</p><p className="mt-1 text-[10px] text-muted">{task.person} · {task.status}</p><p className="mt-1.5 text-[10px] text-muted">{task.project} · {task.due}</p></div></div>)}{tasks.length === 0 && <p className="py-6 text-center text-xs text-muted">No tasks in the database yet.</p>}</section></div>}
        {loadError && <p role="alert" className="mb-4 rounded-lg bg-rose/10 p-3 text-xs text-rose">Could not load live dashboard data: {loadError}</p>}
        {page === 'Task Management' && <TaskManagement tasks={tasks} onTasksChange={handleTasksChange} projectList={projectList} users={users} globalSearch={search} />}
        {page === 'Project Management' && <ProjectManagement projectList={projectList} onProjectsChange={handleProjectsChange} projectRecords={projectRecords} globalSearch={search} />}
        {page === 'User Management' && <UserManagement globalSearch={search} projects={projectRecords} onTasksRefresh={refreshData} />}
      </main>
      <footer className="admin-portal-footer">
        <span>Task Manager Admin Portal</span><span>React.js + Tailwind CSS</span><span>Client v2.4.0</span>
      </footer>
    </div>
    {action && <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4" onClick={() => setAction(null)}><section role="dialog" aria-modal="true" aria-labelledby="action-heading" className={`panel admin-action-modal w-full max-w-md ${action === 'Logout' ? 'logout-confirm-modal' : 'p-6'}`} onClick={event => event.stopPropagation()}><div className="admin-action-header"><h2 id="action-heading">{action === 'Logout' ? <><span className="admin-logout-header-icon"><LogOut size={19} /></span>Confirm Logout</> : action}</h2><button aria-label="Close dialog" onClick={() => setAction(null)}><X size={20} /></button></div>{action === 'Logout' ? <><div className="admin-confirm-content"><span className="admin-logout-icon"><LogOut size={30} /></span><p className="admin-logout-message">Are you sure you want to logout?</p></div><div className="admin-logout-actions"><button type="button" className="admin-logout-no" onClick={() => setAction(null)}>No</button><button type="button" className="admin-logout-yes" onClick={async () => { try { await api('/logout', { method: 'POST' }) } catch {} localStorage.removeItem('auth_token'); localStorage.removeItem('auth_user'); sessionStorage.removeItem('auth_token'); sessionStorage.removeItem('auth_user'); onLogout?.(); window.location.reload() }}>Yes, Logout</button></div></> : <form onSubmit={saveAction} className="space-y-4"><label className="block text-sm">{action === 'Add Project' ? 'Project name' : 'Task title'}<input name="name" placeholder={action === "Add Project" ? "Enter project name" : "Enter task title"} autoFocus required pattern=".*\S.*" className="mt-2 block w-full rounded-lg border border-line p-2.5" /></label>{action === 'Assign Task' && <><label className="block text-sm">Project<select name="project" required className="mt-2 block w-full rounded-lg border border-line p-2.5">{projectList.map((name, i) => <option key={`${name}-${i}`}>{name}</option>)}</select></label><label className="block text-sm">Assigned to<select name="person" required className="mt-2 block w-full rounded-lg border border-line p-2.5">{users.map(user => <option key={user.id} value={user.id}>{user.name}</option>)}</select></label><label className="block text-sm">Due date<input name="due" type="date" required className="mt-2 block w-full rounded-lg border border-line p-2.5" /></label></>}<button className="w-full rounded-lg bg-magenta py-2.5 text-sm font-semibold text-white">{action}</button></form>}</section></div>}
  </div>
}
