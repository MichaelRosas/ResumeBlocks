import { useState } from 'react'
import type { FormEvent } from 'react'
import type { BlockContentFormat, BlockType, ResumeBlock } from '../types'
import { getBlockContentFormat } from '../types'
import { EditorDialog } from './EditorDialog'
import { Icon } from './Icon'

interface BlockEditorProps {
  block: ResumeBlock | null
  included: boolean
  onSave: (block: ResumeBlock, includeInResume: boolean) => void
  onDelete: (block: ResumeBlock) => void
  onClose: () => void
}

const fieldLabels: Record<BlockType, { title: string; subtitle: string }> = {
  education: { title: 'Degree or qualification', subtitle: 'School or institution' },
  experience: { title: 'Role or position', subtitle: 'Company and location' },
  project: { title: 'Project name', subtitle: 'Technologies or short description' },
  skills: { title: 'Skills heading', subtitle: 'Library description (optional)' },
}

export function BlockEditor({ block, included, onSave, onDelete, onClose }: BlockEditorProps) {
  const [type, setType] = useState<BlockType>(block?.type ?? 'project')
  const [title, setTitle] = useState(block?.title ?? '')
  const [subtitle, setSubtitle] = useState(block?.subtitle ?? '')
  const [date, setDate] = useState(block?.date ?? '')
  const [contentFormat, setContentFormat] = useState<BlockContentFormat | undefined>(block?.contentFormat)
  const [bullets, setBullets] = useState(() => (block?.bullets.length ? block.bullets : [''])
    .map((text, index) => ({ id: crypto.randomUUID(), text, included: !block?.excludedBulletIndices?.includes(index) })))
  const [includeInResume, setIncludeInResume] = useState(included)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState('')
  const labels = fieldLabels[type]
  const format = getBlockContentFormat({ type, contentFormat })
  const itemLabel = format === 'bullets' ? 'Bullet' : type === 'skills' ? 'Skill line' : 'Paragraph'

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (confirmDelete) return
    if (!title.trim()) {
      setError('Enter a title for this block.')
      event.currentTarget.querySelector<HTMLInputElement>('[name="title"]')?.focus()
      return
    }
    const items = bullets.map((bullet) => ({ ...bullet, text: bullet.text.trim() })).filter((bullet) => bullet.text)
    const excludedBulletIndices = items.flatMap((bullet, index) => bullet.included ? [] : [index])
    onSave({
      id: block?.id ?? crypto.randomUUID(),
      type,
      title: title.trim(),
      subtitle: subtitle.trim(),
      date: type === 'skills' ? undefined : date.trim() || undefined,
      bullets: items.map((bullet) => bullet.text),
      ...(excludedBulletIndices.length ? { excludedBulletIndices } : {}),
      contentFormat: format,
    }, includeInResume)
  }

  return (
    <EditorDialog
      title={block ? 'Edit block' : 'Create a block'}
      description="Keep reusable content in your library and choose what appears on your resume."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="editor-form">
        <div className="editor-fields">
          <label className="form-field">
            Block type
            <select value={type} onChange={(event) => setType(event.target.value as BlockType)}>
              <option value="education">Education</option>
              <option value="experience">Experience</option>
              <option value="project">Project</option>
              <option value="skills">Skills</option>
            </select>
          </label>
          <label className="form-field">
            {labels.title} <span className="field-required">(required)</span>
            <input autoFocus name="title" value={title} required maxLength={150} onChange={(event) => { setTitle(event.target.value); setError('') }} />
          </label>
          <label className="form-field">
            {labels.subtitle}
            <input value={subtitle} maxLength={200} onChange={(event) => setSubtitle(event.target.value)} />
          </label>
          {type !== 'skills' && (
            <label className="form-field">
              Dates (optional)
              <input value={date} maxLength={100} placeholder="e.g. May – Aug 2026" onChange={(event) => setDate(event.target.value)} />
            </label>
          )}

          <label className="form-field">
            Content format
            <select value={format} onChange={(event) => setContentFormat(event.target.value as BlockContentFormat)}>
              <option value="bullets">Bullet points</option>
              <option value="paragraphs">Plain text</option>
            </select>
          </label>

          <fieldset className="bullet-fields">
            <legend>{format === 'bullets' ? 'Bullet points' : type === 'skills' ? 'Skill lines' : 'Paragraphs'}</legend>
            <p className="field-help">{format === 'bullets' ? 'Describe what you did, built, or learned. Blank points are omitted.' : type === 'skills' ? 'Use a line for each group, such as Languages or Tools.' : 'Write normal text without bullet points. Line breaks are preserved.'}</p>
            <p className="field-help">Uncheck an item to leave it out of the resume without deleting it.</p>
            {bullets.map((bullet, index) => (
              <div className="bullet-field" key={bullet.id}>
                <div className="bullet-entry">
                  <label className="form-field">
                    {itemLabel} {index + 1}
                    <textarea
                      rows={format === 'paragraphs' ? 4 : 2}
                      maxLength={1000}
                      value={bullet.text}
                      onChange={(event) => setBullets((current) => current.map((item) => item.id === bullet.id ? { ...item, text: event.target.value } : item))}
                    />
                  </label>
                  <label className="checkbox-field content-item-toggle">
                    <input type="checkbox" aria-label={`Include ${itemLabel.toLowerCase()} ${index + 1} in resume`} checked={bullet.included} onChange={(event) => setBullets((current) => current.map((item) => item.id === bullet.id ? { ...item, included: event.target.checked } : item))} />
                    {bullet.included ? 'Include in resume' : 'Excluded from resume'}
                  </label>
                </div>
                <button
                  type="button"
                  className="icon-button bullet-remove"
                  aria-label={`Remove ${itemLabel.toLowerCase()} ${index + 1}`}
                  onClick={() => setBullets((current) => current.filter((item) => item.id !== bullet.id))}
                ><Icon name="close" size={17} /></button>
              </div>
            ))}
            <button
              type="button"
              className="text-button"
              onClick={() => setBullets((current) => [...current, { id: crypto.randomUUID(), text: '', included: true }])}
            ><Icon name="plus" size={16} /> {format === 'bullets' ? 'Add bullet point' : type === 'skills' ? 'Add skill line' : 'Add paragraph'}</button>
          </fieldset>

          <label className="checkbox-field">
            <input type="checkbox" checked={includeInResume} onChange={(event) => setIncludeInResume(event.target.checked)} />
            Include this block in the current resume
          </label>
          {error && <p role="alert" className="form-error">{error}</p>}

          {confirmDelete && block && (
            <div className="delete-confirmation" role="alert">
              <strong>Delete “{block.title}” from your library?</strong>
              <p>This removes it from your library and current resume. Saved presets keep their copies. You cannot undo this deletion.</p>
              <div className="confirmation-actions">
                <button type="button" className="secondary-button" onClick={() => setConfirmDelete(false)}>Keep block</button>
                <button type="button" className="danger-button" onClick={() => onDelete(block)}>Delete permanently</button>
              </div>
            </div>
          )}
        </div>

        <footer className="editor-footer">
          {block && !confirmDelete && <button type="button" className="delete-button" onClick={() => setConfirmDelete(true)}>Delete block</button>}
          <div className="editor-footer-actions">
            <button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
            {!confirmDelete && <button type="submit" className="primary-button">{block ? 'Save changes' : 'Create block'}</button>}
          </div>
        </footer>
      </form>
    </EditorDialog>
  )
}
