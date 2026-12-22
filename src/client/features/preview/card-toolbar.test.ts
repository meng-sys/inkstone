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
      <details class="markdown-select" data-card-select data-select-default="All">
        <summary><span class="markdown-select-label">All</span></summary>
        <button data-select-option data-select-value="">All</button>
        <button data-select-option data-select-value="Group 1">Group 1</button>
        <button data-select-option data-select-value="Group 2">Group 2</button>
      </details>
      <button data-card-action="reset">Reset</button>
    </div>
    <div class="markdown-cards">
      <a class="markdown-card" data-card-groups="Group 1" data-wikilink="note-a">Alpha Ink</a>
      <a class="markdown-card" data-card-groups="Group 2" data-wikilink="note-b">Beta Pixel</a>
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

    const firstGroup = host.querySelector<HTMLButtonElement>('[data-select-value="Group 1"]')!
    selectCardToolbarOption(firstGroup, host)
    expect(cards.map((card) => card.hidden)).toEqual([false, true])
    expect(toolbar?.getAttribute('data-filter-group')).toBe('Group 1')
    expect(host.querySelector('.markdown-select-label')?.textContent).toBe('Group 1')

    search.value = 'missing'
    applyCardToolbarFilter(host, toolbar)
    expect(cards.every((card) => card.hidden)).toBe(true)

    search.value = 'Beta'
    selectCardToolbarOption(host.querySelector<HTMLButtonElement>('[data-select-value=""]')!, host)
    applyCardToolbarFilter(host, toolbar)
    expect(cards.map((card) => card.hidden)).toEqual([true, false])

    resetCardToolbar(host, toolbar)
    expect(search.value).toBe('')
    expect(toolbar?.hasAttribute('data-filter-group')).toBe(false)
    expect(host.querySelector('.markdown-select-label')?.textContent).toBe('All')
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