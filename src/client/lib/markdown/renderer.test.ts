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
})
