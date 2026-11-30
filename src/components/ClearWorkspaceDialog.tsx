import { useEffect, useRef, useState } from 'react'
import { EditorDialog } from './EditorDialog'

export function ClearWorkspaceDialog({ onClear, onClose }: {
  onClear: () => boolean
  onClose: () => void
}) {
  const [error, setError] = useState('')
  const cancelRef = useRef<HTMLButtonElement>(null)
  useEffect(() => { cancelRef.current?.focus() }, [])

  return <EditorDialog
    title="Clear all data?"
    description="Delete all saved blocks, presets, contact details, and your current resume from this browser. Formatting and section order will also reset. This cannot be undone."
    onClose={onClose}
  >
    {error && <div className="editor-fields"><p className="form-error" role="alert">{error}</p></div>}
    <footer className="editor-footer">
      <div className="editor-footer-actions">
        <button ref={cancelRef} type="button" className="secondary-button" onClick={onClose}>Cancel</button>
        <button type="button" className="danger-button" onClick={() => {
          if (!onClear()) setError('Your saved data could not be cleared. Check your browser’s storage permissions and try again.')
        }}>Clear all data</button>
      </div>
    </footer>
  </EditorDialog>
}
