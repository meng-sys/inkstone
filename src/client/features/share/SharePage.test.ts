import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../lib/api'
import { initI18n, t } from '../../lib/i18n'
import type { PublicNote } from '@shared/types'
import { SharePage } from './SharePage'

let root: Root
let container: HTMLDivElement

const sharedNote: PublicNote = {
  title: '001_Index',
  content: [
    '::: toolbar',
    '@search Search styles',
    '@select All | Group 1 | Group 2',
    '@button Reset | #reset',
    ':::',
    '',
    '::: cards',
    '@card Child A | Ink · Landscape | #112233 | [[002_ChildA]] | Group 1',
    '![A](https://example.com/a.png)',
    '',
    '@card Child B | Pixel · Street | #445566 | [[003_ChildB]] | Group 2',
    '![B](https://example.com/b.png)',
    ':::',
  ].join('\n'),
  createdAt: 1,
  updatedAt: 2,
  author: { name: 'Demo', avatarUrl: '' },
  site: { name: 'Inkstone Demo' },
  share: { slug: 'demo-slug' },
  related: [
    {
      title: '002_ChildA',
      content: [
        '::: toolbar',
        '@button Back to index | [[001_Index]] | primary',
        ':::',
        '',
        'This is child A content.',
      ].join('\n'),
      createdAt: 3,
      updatedAt: 4,
    },
    {
      title: '003_ChildB',
      content: 'This is child B content.',
      createdAt: 5,
      updatedAt: 6,
    },
  ],
}

async function renderShare(): Promise<void> {
  await act(async () => {
    root.render(createElement(SharePage, { slug: 'demo-slug' }))
    await Promise.resolve()
    await new Promise((resolve) => setTimeout(resolve, 0))
    await Promise.resolve()
  })
}

async function settle(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

async function find<T extends Element>(selector: string): Promise<T> {
  for (let i = 0; i < 20; i++) {
    const element = container.querySelector<T>(selector)
    if (element) return element
    await settle()
  }
  throw new Error(`missing element: ${selector}`)
}

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  await initI18n()
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  vi.spyOn(api.share, 'read').mockResolvedValue(sharedNote)
})

afterEach(async () => {
  await act(() => root.unmount())
  container.remove()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('SharePage C-lite navigation and toolbar', () => {
  it('opens linked child pages inside the share and returns to the index', async () => {
    await renderShare()
    await find('h1')
    expect(container.querySelector('h1')?.textContent).toBe('001_Index')

    const card = await find<HTMLElement>('.markdown-card[data-wikilink]')
    await act(() => card.click())
    await settle()
    expect(container.querySelector('h1')?.textContent).toBe('002_ChildA')
    expect(container.textContent).toContain('This is child A content.')

    const childBack = [...container.querySelectorAll<HTMLElement>('[data-wikilink]')]
      .find((node) => node.textContent?.includes('Back to index'))
    expect(childBack).toBeDefined()
    await act(() => childBack!.click())
    await settle()
    expect(container.querySelector('h1')?.textContent).toBe('001_Index')

    await act(() => container.querySelector<HTMLElement>('.markdown-card[data-wikilink]')!.click())
    await settle()
    const topBack = [...container.querySelectorAll<HTMLButtonElement>('button')]
      .find((node) => node.textContent?.includes(t('share.back_to_index_with_title', { title: '001_Index' })))
    expect(topBack).toBeDefined()
    await act(() => topBack!.click())
    await settle()
    expect(container.querySelector('h1')?.textContent).toBe('001_Index')
  })

  it('runs search and select filtering on a shared page', async () => {
    await renderShare()
    const search = await find<HTMLInputElement>('[data-card-search]')
    search.value = 'Pixel'
    await act(() => search.dispatchEvent(new Event('input', { bubbles: true })))
    const cards = [...container.querySelectorAll<HTMLElement>('.markdown-card')]
    expect(cards.map((card) => card.hidden)).toEqual([true, false])

    const option = [...container.querySelectorAll<HTMLButtonElement>('[data-select-option]')]
      .find((node) => node.textContent?.trim() === 'Group 1')!
    await act(() => option.click())
    expect(cards.map((card) => card.hidden)).toEqual([true, true])

    const reset = container.querySelector<HTMLButtonElement>('[data-card-action="reset"]')!
    await act(() => reset.click())
    expect(search.value).toBe('')
    expect(cards.every((card) => !card.hidden)).toBe(true)
  })
})