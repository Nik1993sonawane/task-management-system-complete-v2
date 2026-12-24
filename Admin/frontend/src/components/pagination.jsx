import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'

export default function Pagination({ page, pageCount, onChange, total, pageSize, onPageSizeChange }) {
  const current = Math.min(page, Math.max(1, pageCount))
  const firstRow = total ? (current - 1) * pageSize + 1 : 0
  const lastRow = Math.min(current * pageSize, total)
  return <div className="table-pagination"><span className="table-pagination-count">Showing {firstRow}-{lastRow} of {total}</span><label className="rows-per-page">Rows per page <select aria-label="Rows per page" value={pageSize} onChange={event => onPageSizeChange?.(Number(event.target.value))}>{[5, 10, 20, 30, 50, 100].map(size => <option value={size} key={size}>{size}</option>)}</select></label><nav aria-label="Table pagination" className="table-pagination-controls">
    <button type="button" onClick={() => onChange(1)} disabled={current === 1} aria-label="First page" title="First"><ChevronsLeft size={15} /><span>First</span></button>
    <button type="button" onClick={() => onChange(current - 1)} disabled={current === 1} aria-label="Previous page"><ChevronLeft size={15} /><span>Previous</span></button>
    {Array.from({ length: pageCount }, (_, i) => i + 1).map(number => <button type="button" key={number} onClick={() => onChange(number)} aria-label={`Page ${number}`} aria-current={current === number ? 'page' : undefined} className="pagination-number">{number}</button>)}
    <button type="button" onClick={() => onChange(current + 1)} disabled={current === pageCount} aria-label="Next page"><span>Next</span><ChevronRight size={15} /></button>
    <button type="button" onClick={() => onChange(pageCount)} disabled={current === pageCount} aria-label="Last page" title="Last"><span>Last</span><ChevronsRight size={15} /></button>
  </nav></div>
}
