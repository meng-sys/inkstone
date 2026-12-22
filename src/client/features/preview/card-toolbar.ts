function normalizeCardSearch(value: string): string {
  return value.toLocaleLowerCase().replace(/\s+/g, ' ').trim()
}

export function applyCardToolbarFilter(host: HTMLElement | null, toolbar: HTMLElement | null): void {
  if (!host) return
  const scope = toolbar?.closest<HTMLElement>('.ink-prose') ?? host
  const search = scope.querySelector<HTMLInputElement>('[data-card-search]')
  const query = normalizeCardSearch(search?.value ?? '')
  const activeToolbar = toolbar ?? scope.querySelector<HTMLElement>('[data-card-toolbar]')
  const group = activeToolbar?.getAttribute('data-filter-group') ?? ''
  scope.querySelectorAll<HTMLElement>('.markdown-card').forEach((card) => {
    const groups = (card.getAttribute('data-card-groups') ?? '').split('|').filter(Boolean)
    const haystack = normalizeCardSearch(`${card.textContent ?? ''} ${groups.join(' ')}`)
    const matchesQuery = !query || haystack.includes(query)
    const matchesGroup = !group || groups.includes(group)
    card.hidden = !(matchesQuery && matchesGroup)
  })
}

export function resetCardToolbar(scope: HTMLElement, toolbar: HTMLElement | null): void {
  scope.querySelectorAll<HTMLInputElement>('[data-card-search]').forEach((input) => {
    input.value = ''
  })
  scope.querySelectorAll<HTMLDetailsElement>('details[data-card-select]').forEach((details) => {
    details.open = false
    const defaultValue = details.dataset.selectDefault ?? ''
    const label = details.querySelector<HTMLElement>('.markdown-select-label')
    if (label) label.textContent = defaultValue
    details.querySelectorAll<HTMLButtonElement>('[data-select-option]').forEach((option, optionIndex) => {
      option.dataset.selected = optionIndex === 0 ? 'true' : 'false'
    })
    details.closest<HTMLElement>('.markdown-toolbar')?.removeAttribute('data-filter-group')
  })
  applyCardToolbarFilter(scope, toolbar)
}

export function selectCardToolbarOption(selectOption: HTMLButtonElement, host: HTMLElement | null): void {
  const details = selectOption.closest<HTMLDetailsElement>('details[data-card-select]')
  const toolbar = selectOption.closest<HTMLElement>('.markdown-toolbar')
  const value = selectOption.dataset.selectValue ?? ''
  toolbar?.setAttribute('data-filter-group', value)
  if (details) {
    details.open = false
    details.querySelectorAll<HTMLButtonElement>('[data-select-option]').forEach((option) => {
      option.dataset.selected = option === selectOption ? 'true' : 'false'
    })
    const label = details.querySelector<HTMLElement>('.markdown-select-label')
    if (label) label.textContent = selectOption.textContent?.trim() ?? ''
  }
  applyCardToolbarFilter(host, toolbar)
}

export function closeOpenCardSelects(scope: HTMLElement | null): void {
  scope?.querySelectorAll<HTMLDetailsElement>('details.markdown-select[open]').forEach((details) => {
    details.open = false
  })
}

export function visibleCardElements(scope: HTMLElement): HTMLElement[] {
  return Array.from(scope.querySelectorAll<HTMLElement>('.markdown-card')).filter(
    (card) => !card.hidden && !card.closest<HTMLElement>('[data-tab-panel][hidden]'),
  )
}

export function pickRandomCard(scope: HTMLElement): HTMLElement | null {
  const cards = visibleCardElements(scope)
  if (!cards.length) return null
  return cards[Math.floor(Math.random() * cards.length)] ?? null
}