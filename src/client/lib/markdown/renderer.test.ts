import { beforeAll, describe, expect, it } from 'vitest'
import { initI18n } from '../i18n'
import { renderMarkdown } from './renderer'

beforeAll(async () => {
  await initI18n()
})

describe('markdown cards', () => {
  it('renders a cards container with image, title, keywords and color dots', () => {
    const source = [
      '::: cards',
      '@card 高精材质童话3D | 双主体特写 · 星月刺绣 · 柔光卷发 | #392A41 #695086 #A45CAE',
      '![高精材质童话3D](https://lhlgithub.github.io/frame-atlas/images/219b.png)',
      '',
      '@card 都市浪漫3D | 都市光影 · 细腻表情 · 浪漫日常 | #2D5BFF, #D88A6A',
      '![都市浪漫3D](https://lhlgithub.github.io/frame-atlas/images/204a.webp)',
      ':::',
    ].join('\n')

    const html = renderMarkdown(source).html

    expect(html).toContain('class="markdown-cards"')
    expect(html.match(/class="markdown-card"/g)).toHaveLength(2)
    expect(html).toContain('<div class="markdown-card-title">高精材质童话3D</div>')
    expect(html).toContain('<span class="markdown-card-keywords">双主体特写 · 星月刺绣 · 柔光卷发</span>')
    expect(html).toContain('<circle cx="6" cy="6" r="5.5" fill="#392A41"></circle>')
    expect(html).toContain('<circle cx="6" cy="6" r="5.5" fill="#2D5BFF"></circle>')
    expect(html).toContain('viewBox="0 0 12 12"')
    expect(html).toContain('src="https://lhlgithub.github.io/frame-atlas/images/219b.png"')
    expect(html).toContain('src="https://lhlgithub.github.io/frame-atlas/images/204a.webp"')
    expect(html).not.toContain('@card')
  })

  it('escapes card text and ignores invalid color values', () => {
    const source = [
      '::: cards',
      '@card <img src=x onerror=alert(1)> | a & b | #fff url(javascript:alert(1)) #123456',
      '![cover](https://example.com/cover.webp)',
      ':::',
    ].join('\n')

    const html = renderMarkdown(source).html

    expect(html).not.toContain('<img src=x')
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;')
    expect(html).toContain('a &amp; b')
    expect(html).toContain('fill="#fff"')
    expect(html).toContain('fill="#123456"')
    expect(html).not.toContain('javascript:')
  })

  it('keeps @card markers inside fenced code blocks as code', () => {
    const source = [
      '::: cards',
      '@card Real card | keyword | #123456',
      '```markdown',
      '@card Not a card',
      '```',
      ':::',
    ].join('\n')

    const html = renderMarkdown(source).html

    expect(html.match(/class="markdown-card"/g)).toHaveLength(1)
    expect(html).toContain('@card Not a card')
  })

  it('turns linked cards into wiki note links or safe external links', () => {
    const source = [
      '::: cards',
      '@card 高精材质童话3D | 双主体特写 · 星月刺绣 | #392A41 | [[033_高精材质童话3D]]',
      '![高精材质童话3D](https://example.com/219b.webp)',
      '',
      '@card 外部参考 | 参考链接 | #123456 | https://example.com/style',
      '![外部参考](https://example.com/ref.webp)',
      '',
      '@card 非法链接 | 不应跳转 | #123456 | javascript:alert(1)',
      '![非法链接](https://example.com/bad.webp)',
      ':::',
    ].join('\n')

    const html = renderMarkdown(source).html

    expect(html).toContain('class="markdown-card markdown-card-link"')
    expect(html).toContain('data-wikilink=')
    expect(html).toContain('href="https://example.com/style"')
    expect(html).toContain('target="_blank"')
    expect(html).not.toContain('javascript:')
    expect(html.match(/<article class="markdown-card">/g)).toHaveLength(1)
  })

  it('keeps a paused video thumbnail inside a card', () => {
    const source = [
      '::: cards',
      '@card 视频卡片 | 视频缩略图 | #123456 | https://example.com/video',
      '<video src="https://example.com/video.mp4" poster="https://example.com/poster.jpg" preload="metadata" muted playsinline></video>',
      ':::',
    ].join('\n')

    const html = renderMarkdown(source).html

    expect(html).toContain('<video')
    expect(html).toContain('poster="https://example.com/poster.jpg"')
    expect(html).toContain('preload="metadata"')
  })

  it('renders pill-style tabs with clickable buttons', () => {
    const source = [
      '::: tabs pills',
      '@tab 绘画插画',
      '绘画插画内容',
      '@tab 手工定格',
      '手工定格内容',
      ':::',
    ].join('\n')

    const html = renderMarkdown(source).html

    expect(html).toContain('class="markdown-tabs markdown-tabs-pills"')
    expect(html).toContain('role="tab"')
    expect(html).toContain('data-tab-button="0"')
    expect(html).toContain('data-tab-button="1"')
    expect(html).toContain('绘画插画内容')
  })

  it('supports card groups inside pill tabs', () => {
    const source = [
      '::: tabs pills',
      '@tab 绘画插画',
      '::: cards',
      '@card 卡片A | 关键词 | #123456 | [[001_A]]',
      '![图A](https://example.com/a.webp)',
      ':::',
      '@tab 手工定格',
      '::: cards',
      '@card 卡片B | 关键词 | #abcdef',
      '![图B](https://example.com/b.webp)',
      ':::',
      ':::',
    ].join('\n')

    const html = renderMarkdown(source).html

    expect(html).toContain('markdown-tabs-pills')
    expect(html.match(/class="markdown-cards"/g)).toHaveLength(2)
    expect(html).toContain('卡片A')
    expect(html).toContain('卡片B')
  })

  it('renders search, select, and button toolbar components with card groups', () => {
    const source = [
      '::: toolbar',
      '@search 搜索画风、材质、关键词',
      '@select 全部辑数 | 第一辑 | 第二辑',
      '@button 随机看看 | #random | primary',
      '@button 重置筛选 | #reset',
      '@button 外部参考 | https://example.com',
      '@button 查看笔记 | [[001_示例笔记]]',
      ':::',
      '',
      '::: cards',
      '@card 卡片A | 关键词A | #123456 | https://example.com/a | 第一辑',
      '![图A](https://example.com/a.webp)',
      '@card 卡片B | 关键词B | #abcdef | [[001_B]] | 第一辑, 本次新增',
      '![图B](https://example.com/b.webp)',
      ':::',
    ].join('\n')

    const html = renderMarkdown(source).html

    expect(html).toContain('data-card-search')
    expect(html).toContain('type="search"')
    expect(html).toContain('placeholder="搜索画风、材质、关键词"')
    expect(html).toContain('data-card-select')
    expect(html).toContain('data-select-option="第一辑"')
    expect(html).toContain('data-select-option="第二辑"')
    expect(html).toContain('data-card-action="random"')
    expect(html).toContain('data-card-action="reset"')
    expect(html).toContain('href="https://example.com"')
    expect(html).toContain('data-card-groups="第一辑"')
    expect(html).toContain('data-card-groups="第一辑|本次新增"')
  })

  it('rejects unsafe input types in raw HTML', () => {
    const html = renderMarkdown('<input type="password" value="secret">').html
    expect(html).not.toContain('password')
    expect(html).not.toContain('secret')
  })
})
