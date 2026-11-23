import { useSortable } from '@dnd-kit/react/sortable'
import type { BlockType } from '../types'
import { blockLabels } from '../types'
import { Icon } from './Icon'

function SectionRow({ type, index, total, count, onMove }: {
  type: BlockType; index: number; total: number; count: number
  onMove: (type: BlockType, index: number) => void
}) {
  const { ref, handleRef, isDragSource, isDropTarget } = useSortable({
    id: `section-order:${type}`, index, group: 'section-order',
    type: 'section-order', accept: 'section-order',
    data: { kind: 'section-order', section: type },
  })
  return <li ref={ref} className={`section-order-row ${isDragSource ? 'is-drag-source' : ''} ${isDropTarget ? 'is-section-order-target' : ''}`}>
    <button ref={handleRef} type="button" className="section-drag-handle" aria-label={`Drag ${blockLabels[type]} section`} title="Drag to reorder; or use Space, arrow keys, and Space to drop"><Icon name="grip" size={20} /></button>
    <span className="section-order-label">{blockLabels[type]}<small>{count === 0 ? 'Empty' : `${count} ${count === 1 ? 'block' : 'blocks'}`}</small></span>
    <button type="button" className="section-move-button" aria-label={`Move ${blockLabels[type]} section up`} disabled={index === 0} onClick={() => onMove(type, index - 1)}><Icon name="up" size={16} /></button>
    <button type="button" className="section-move-button" aria-label={`Move ${blockLabels[type]} section down`} disabled={index === total - 1} onClick={() => onMove(type, index + 1)}><Icon name="down" size={16} /></button>
  </li>
}

export function SectionOrderPanel({ sectionOrder, counts, onMove }: {
  sectionOrder: BlockType[]; counts: Record<BlockType, number>
  onMove: (type: BlockType, index: number) => void
}) {
  return <section className="tools-card section-order-panel" aria-labelledby="section-order-heading">
    <h2 id="section-order-heading">Section order</h2>
    <p className="section-order-help">Drag a handle or use the buttons. Empty sections stay hidden in your resume.</p>
    <ol className="section-order-list">{sectionOrder.map((type, index) => <SectionRow key={type} type={type} index={index} total={sectionOrder.length} count={counts[type]} onMove={onMove} />)}</ol>
  </section>
}
