import { useLayoutEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import type { ResumeFormatting } from '../types'
import { describeAutoFit } from './autoFit'
import { measureAutoFit } from './measureAutoFit'

interface Feedback {
  key: string
  message: string
  previousFormatting?: ResumeFormatting
}

export function useAutoFit({ documentRef, resumeKey, formatting, onApply }: {
  documentRef: RefObject<HTMLElement | null>
  resumeKey: string
  formatting: ResumeFormatting
  onApply: (formatting: ResumeFormatting) => void
}) {
  const keyFor = (value: ResumeFormatting) => `${resumeKey}|${JSON.stringify(value)}`
  const key = keyFor(formatting)
  const latestKey = useRef(key)
  const job = useRef<AbortController | null>(null)
  const [runningKey, setRunningKey] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  useLayoutEffect(() => {
    latestKey.current = key
    setRunningKey(null)
    setFeedback((current) => current?.key === key ? current : null)
    // Editing the document, changing presets, or clearing the workspace
    // invalidates work started against its previous contents.
    return () => { job.current?.abort() }
  }, [key])

  async function run() {
    if (!documentRef.current) return
    job.current?.abort()
    const controller = new AbortController()
    job.current = controller
    const before = { ...formatting }
    setRunningKey(key)
    setFeedback(null)
    try {
      const result = await measureAutoFit(documentRef.current, before, controller.signal)
      if (controller.signal.aborted || latestKey.current !== key) return
      if (result.status === 'fitted') {
        setFeedback({ key: keyFor(result.formatting), message: describeAutoFit(before, result.formatting), previousFormatting: before })
        onApply(result.formatting)
      } else {
        setFeedback({ key, message: result.status === 'already-fits'
          ? 'Your resume already fits one page. Formatting is unchanged.'
          : 'Could not fit within 10 pt text, 0.5-inch margins, and tight spacing. Shorten or remove some content and try again. Your formatting is unchanged.' })
      }
    } catch {
      if (!controller.signal.aborted && latestKey.current === key) {
        setFeedback({ key, message: 'Could not check page fit. Your formatting is unchanged. Try again.' })
      }
    } finally {
      if (job.current === controller) {
        job.current = null
        setRunningKey(null)
      }
    }
  }

  const currentFeedback = feedback?.key === key ? feedback : null
  return {
    busy: runningKey === key,
    message: currentFeedback?.message ?? '',
    canUndo: !!currentFeedback?.previousFormatting,
    run,
    cancel() {
      job.current?.abort()
      setRunningKey(null)
      setFeedback({ key, message: 'Auto-fit cancelled. Your formatting is unchanged.' })
    },
    undo() {
      if (!currentFeedback?.previousFormatting) return
      const previous = currentFeedback.previousFormatting
      setFeedback({ key: keyFor(previous), message: 'Previous formatting restored.' })
      onApply({ ...previous })
    },
  }
}
