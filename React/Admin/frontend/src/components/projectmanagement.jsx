import { useMemo, useState } from 'react'
import { Download, Eye, Folder, Pencil, Plus, Search, Trash2, Users, X } from 'lucide-react'

export default function ProjectManagement({ projectList = [], projectRecords = [], onProjectsChange = () => {}, globalSearch = '' }) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('Oldest')
  const [dialog, setDialog] = useState(null)
  const [notice, setNotice] = useState('')
  const rows = useMemo(() => projectRecords.filter(project => `${project.name} ${project.description || ''}`.toLowerCase().includes(`${query} ${globalSearch}`.trim().toLowerCase())).sort((a, b) => sort === 'Name A-Z' ? a.name.localeCompare(b.name) : sort === 'Latest' ? b.id - a.id : a.id - b.id), [projectRecords, query, globalSearch, sort])
  const totalTasks = projectRecords.reduce((sum, project) => sum + (project.tasks_count || 0), 0)

  function saveProject(event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const name = String(values.get('name') || '').trim()
    const description = String(values.get('description') || '').trim()
    if (projectList.some(existing => existing.toLowerCase() === name.toLowerCase() && existing !== dialog.project?.name)) {
      setNotice('A project with that name already exists.')
      return
    }
    onProjectsChange(dialog.project ? projectList.map(existing => existing === dialog.project.name ? name : existing) : [...projectList, name], { id: dialog.project?.id, values: { name, description } })
    setNotice(dialog.project ? 'Project updated.' : 'Project created.')
    setDialog(null)
  }

  function removeProject(project) {
    onProjectsChange(projectList.filter(name => name !== project.name), { deleteId: project.id })
    setNotice('Project deleted.')
    setDialog(null)
  }

  function exportProjects() {
    const values = [['ID', 'Project', 'Description', 'Tasks', 'Created By'], ...rows.map(project => [project.id, project.name, project.description || '', project.tasks_count || 0, project.admin?.name || ''])]
    const csv = values.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
    const link = document.createElement('a'); link.href = url; link.download = 'projects.csv'; link.click(); URL.revokeObjectURL(url)
  }

  return <div className="project-management pt-1.5">
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4"><div><h1 className="flex items-center gap-2.5 text-[25px] font-bold tracking-tight"><span className="heading-icon-tile project-icon-tile"><Folder size={24} /></span>Project Management</h1><p className="project-subtitle mt-1 text-xs">Create, edit and manage projects stored in the database.</p></div><div className="flex flex-wrap gap-2"><button onClick={() => setDialog({ mode: 'create' })} className="project-toolbar-button project-create-button font-semibold"><Plus size={15} />Create Project</button><button onClick={exportProjects} className="project-toolbar-button project-export-button"><Download size={15} />Export</button></div></div>
    <section aria-label="Project statistics" className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[[Folder, projectRecords.length, 'Total Projects'], [Users, projectRecords.filter(project => project.tasks_count > 0).length, 'Projects with Tasks'], [Folder, projectRecords.filter(project => !project.tasks_count).length, 'Empty Projects'], [Users, totalTasks, 'Total Tasks']].map(([Icon, count, label], index) => <article key={label} className="panel p-4"><div className="flex items-center gap-3"><span className={`flex h-10 w-10 items-center justify-center rounded-lg ${index % 2 ? 'bg-magenta/10 text-magenta' : 'bg-mint/15 text-mint'}`}><Icon size={21} /></span><div><p className="text-[23px] font-bold">{count}</p><h2 className="text-xs text-muted">{label}</h2></div></div></article>)}</section>
    {notice && <p role="status" className="mb-4 flex items-center justify-between rounded-lg bg-mint/10 p-3 text-xs">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss notification"><X size={15} /></button></p>}
    <section className="panel overflow-hidden" aria-label="Project list"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4"><label className="table-search project-search"><Search size={15} /><span className="sr-only">Search projects</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search projects by name or description..." /></label><select aria-label="Sort projects" className="project-filter" value={sort} onChange={event => setSort(event.target.value)}><option>Oldest</option><option>Latest</option><option>Name A-Z</option></select></div>
      <div className="overflow-x-auto"><table className="project-table"><thead><tr>{['ID', 'Project', 'Description', 'Tasks', 'Created By', 'Actions'].map(label => <th key={label}>{label}</th>)}</tr></thead><tbody>{rows.map(project => <tr key={project.id}><td>{project.id}</td><td className="font-semibold">{project.name}</td><td>{project.description || 'Ã¢â‚¬â€'}</td><td>{project.tasks_count || 0}</td><td>{project.admin?.name || 'Ã¢â‚¬â€'}</td><td><div className="flex justify-center gap-2"><button className="project-action action-edit" aria-label={`Edit ${project.name}`} onClick={() => setDialog({ mode: 'edit', project })}><Pencil size={15} /></button><button className="project-action action-view" aria-label={`View ${project.name}`} onClick={() => setDialog({ mode: 'view', project })}><Eye size={15} /></button><button className="project-action action-delete" aria-label={`Delete ${project.name}`} onClick={() => setDialog({ mode: 'delete', project })}><Trash2 size={15} /></button></div></td></tr>)}</tbody></table>{rows.length === 0 && <p className="py-12 text-center text-sm text-muted">No projects in the database yet.</p>}</div>
    </section>
    {dialog && <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4" onClick={() => setDialog(null)}><section role="dialog" aria-modal="true" className={`panel project-modal w-full max-w-lg ${dialog.mode === 'delete' ? 'delete-confirm-modal' : ''}`} onClick={event => event.stopPropagation()}><div className={`project-modal-header ${dialog.mode === 'view' ? 'project-view-modal-header' : ''} ${dialog.mode === 'delete' ? 'delete-confirm-header' : ''}`}><h2><span className={`project-modal-title-icon ${dialog.mode === 'view' ? 'project-view-title-icon' : ''}`}><Folder size={17} /></span>{dialog.mode === 'create' ? 'Create Project' : dialog.mode === 'edit' ? 'Edit Project' : dialog.mode === 'delete' ? 'Delete Project' : 'Project Overview'}</h2><button className="project-modal-close" aria-label="Close dialog" onClick={() => setDialog(null)}><X size={19} /></button></div>{dialog.mode === 'view' ? <div className="project-modal-form project-view-form"><div className="project-modal-fields project-view-fields"><label className="project-form-label">Project name<input readOnly value={dialog.project.name} /></label><label className="project-form-label">Description<textarea readOnly rows={4} value={dialog.project.description || 'No description provided.'} /></label><div className="project-view-meta-grid"><label className="project-form-label">Project ID<input readOnly value={'#' + dialog.project.id} /></label><label className="project-form-label">Task count<input readOnly value={dialog.project.tasks_count || 0} /></label><label className="project-form-label col-span-2">Created by<input readOnly value={dialog.project.admin?.name || 'Admin'} /></label></div></div><div className="project-modal-actions project-view-actions"><button type="button" className="project-modal-cancel" onClick={() => setDialog(null)}>Close</button></div></div> : dialog.mode === 'delete' ? <div className="admin-confirm-content"><span className="admin-delete-icon"><Trash2 size={30} /></span><p className="admin-confirm-message">Are you sure you want to delete project <strong>{dialog.project.name}</strong>? Projects with tasks cannot be deleted.</p><div className="admin-confirm-actions"><button type="button" className="admin-confirm-no" onClick={() => setDialog(null)}>No</button><button type="button" className="admin-confirm-yes" onClick={() => removeProject(dialog.project)}>Yes, Delete</button></div></div> : <form onSubmit={saveProject} className="project-modal-form"><div className="project-modal-fields"><label className="project-form-label">Project name<input name="name" required maxLength={255} placeholder="Enter project name" defaultValue={dialog.project?.name || ''} /></label><label className="project-form-label">Description<textarea name="description" rows="4" placeholder="Add a short project description" defaultValue={dialog.project?.description || ''} /></label></div><div className="project-modal-actions"><button type="button" className="project-modal-cancel" onClick={() => setDialog(null)}>Cancel</button><button type="submit" className="project-modal-submit">{dialog.mode === 'create' ? <Plus size={15} /> : <Pencil size={14} />}{dialog.mode === 'create' ? 'Create Project' : 'Save Changes'}</button></div></form>}</section></div>}
  </div>
}
