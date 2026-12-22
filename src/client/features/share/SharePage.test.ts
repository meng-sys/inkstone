import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../lib/api'
import { initI18n } from '../../lib/i18n'
import type { PublicNote } from '@shared/types'
import { SharePage } from './SharePage'

let root: Root
let container: HTMLDivElement

const sharedNote: PublicNote = {
  title: '001_索引',
  content: [
    '::: toolbar',
    '@search 搜索画风',
    '@select 全部辑数 | 第一辑 | 第二辑',
    '@button 重置筛选 | #reset',
    ':::',
    '',
    '::: cards',
    '@card 子页A | 水墨 · 山水 | #112233 | [[002_子页A]] | 第一辑',
    '![A](https://example.com/a.png)',
    '',
    '@card 子页B | 像素 · 街景 | #445566 | [[003_子页B]] | 第二辑',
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
      title: '002_子页A',
      content: [
        '::: toolbar',
        '@button ← 返回画风总索引 | [[001_索引]] | primary',
        ':::',
        '',
        '这是子页 A 的正文。',
      ].join('\n'),
      createdAt: 3,
      updatedAt: 4,
    },
    {
      title: '003_子页B',
      content: '这是子页 B 的正文。',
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
    await renderShare();
    await find('h1')
    expect(container.querySelector('h1')?.textContent).toBe('001_索引')

    const card = await find<HTMLElement>('.markdown-card[data-wikilink]')
    await act(() => card.click())
    await settle()
    expect(container.querySelector('h1')?.textContent).toBe('002_子页A')
    expect(container.textContent).toContain('这是子页 A 的正文。')

    const childBack = [...container.querySelectorAll<HTMLElement>('[data-wikilink]')]
      .find((node) => node.textContent?.includes('返回画风总索引'))
    expect(childBack).toBeDefined()
    await act(() => childBack!.click())
    await settle()
    expect(container.querySelector('h1')?.textContent).toBe('001_索引')

    await act(() => container.querySelector<HTMLElement>('.markdown-card[data-wikilink]')!.click())
    await settle()
    const topBack = [...container.querySelectorAll<HTMLButtonElement>('button')]
      .find((node) => node.textContent?.includes('返回索引：001_索引'))
    expect(topBack).toBeDefined()
    await act(() => topBack!.click())
    await settle()
    expect(container.querySelector('h1')?.textContent).toBe('001_索引')
  })

  it('runs search and select filtering on a shared page', async () => {
    await renderShare();
    const search = await find<HTMLInputElement>('[data-card-search]')
    search.value = '像素'
    await act(() => search.dispatchEvent(new Event('input', { bubbles: true })))
    const cards = [...container.querySelectorAll<HTMLElement>('.markdown-card')]
    expect(cards.map((card) => card.hidden)).toEqual([true, false])

    const option = [...container.querySelectorAll<HTMLButtonElement>('[data-select-option]')]
      .find((node) => node.textContent?.trim() === '第一辑')!
    await act(() => option.click())
    expect(cards.map((card) => card.hidden)).toEqual([true, true])

    const reset = container.querySelector<HTMLButtonElement>('[data-card-action="reset"]')!
    await act(() => reset.click())
    expect(search.value).toBe('')
    expect(cards.every((card) => !card.hidden)).toBe(true)
  })
})