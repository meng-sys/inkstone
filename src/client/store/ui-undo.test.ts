import { afterEach, expect, it, vi } from 'vitest'
import { useUi } from './ui'

const original = useUi.getState()

afterEach(() => {
  useUi.setState({ ...original, toasts: [] }, true)
})

it('undoes the latest toast action marked as undo', () => {
  const older = vi.fn()
  const latest = vi.fn()
  const open = vi.fn()
  const { toast } = useUi.getState()
  toast({ title: 'moved', action: { label: 'undo', run: older, undo: true } })
  toast({ title: 'copy', action: { label: 'open', run: open } })
  toast({ title: 'deleted', action: { label: 'undo', run: latest, undo: true } })
  expect(useUi.getState().undoLastAction()).toBe(true)
  expect(latest).toHaveBeenCalledOnce()
  expect(older).not.toHaveBeenCalled()
  expect(open).not.toHaveBeenCalled()
  expect(useUi.getState().toasts.some((item) => item.title === 'deleted')).toBe(false)
})

it('ignores non-undo toast actions', () => {
  const open = vi.fn()
  useUi.getState().toast({ title: 'copy', action: { label: 'open', run: open } })
  expect(useUi.getState().undoLastAction()).toBe(false)
  expect(open).not.toHaveBeenCalled()
  expect(useUi.getState().toasts).toHaveLength(1)
})