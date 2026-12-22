import { describe, expect, it } from 'vitest'
import {
  applyCardToolbarFilter,
  closeOpenCardSelects,
  pickRandomCard,
  resetCardToolbar,
  selectCardToolbarOption,
} from './card-toolbar'

function fixture(): HTMLElement {
  const host = document.createElement('div')
  host.className = 'ink-prose'
  host.innerHTML = `
    <div class="markdown-toolbar" data-card-toolbar>
      <input data-card-search value="">
      <details class="markdown-select" data-card-select data-select-default="全部辑数">
        <summary><span class="markdown-select-label">全部辑数</span></summary>
        <button data-select-option data-select-value="">全部辑数</button>
        <button data-select-option data-select-value="第一辑">第一辑</button>
        <button data-select-option data-select-value="第二辑">第二辑</button>
      </details>
      <button data-card-action="reset">重置</button>
    </div>
    <div class="markdown-cards">
      <a class="markdown-card" data-card-groups="第一辑" data-wikilink="note-a">Alpha 水墨</a>
      <a class="markdown-card" data-card-groups="第二辑" data-wikilink="note-b">Beta 像素</a>
    </div>
  `
  document.body.replaceChildren(host)
  return host
}

describe('card toolbar helpers shared by Preview and SharePage', () => {
  it('filters by search text and group, then resets all controls', () => {
    const host = fixture()
    const toolbar = host.querySelector<HTMLElement>('.markdown-toolbar')
    const search = host.querySelector<HTMLInputElement>('[data-card-search]')!
    const cards = [...host.querySelectorAll<HTMLElement>('.markdown-card')]

    const firstGroup = host.querySelector<HTMLButtonElement>('[data-select-value="第一辑"]')!
    selectCardToolbarOption(firstGroup, host)
    expect(cards.map((card) => card.hidden)).toEqual([false, true])
    expect(toolbar?.getAttribute('data-filter-group')).toBe('第一辑')
    expect(host.querySelector('.markdown-select-label')?.textContent).toBe('第一辑')

    search.value = '不存在'
    applyCardToolbarFilter(host, toolbar)
    expect(cards.every((card) => card.hidden)).toBe(true)

    search.value = '像素'
    selectCardToolbarOption(host.querySelector<HTMLButtonElement>('[data-select-value=""]')!, host)
    applyCardToolbarFilter(host, toolbar)
    expect(cards.map((card) => card.hidden)).toEqual([true, false])

    resetCardToolbar(host, toolbar)
    expect(search.value).toBe('')
    expect(toolbar?.hasAttribute('data-filter-group')).toBe(false)
    expect(host.querySelector('.markdown-select-label')?.textContent).toBe('全部辑数')
    expect(cards.every((card) => !card.hidden)).toBe(true)
  })

  it('closes open selects and picks only visible cards', () => {
    const host = fixture()
    const details = host.querySelector<HTMLDetailsElement>('details')!
    details.open = true
    closeOpenCardSelects(host)
    expect(details.open).toBe(false)

    const second = host.querySelectorAll<HTMLElement>('.markdown-card')[1]!
    second.hidden = true
    expect(pickRandomCard(host)?.dataset.wikilink).toBe('note-a')
  })
})