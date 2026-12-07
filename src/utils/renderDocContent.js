import { marked } from 'marked'
import DOMPurify from 'dompurify'

marked.setOptions({
  gfm: true,
  breaks: true,
})

const PURIFY_CONFIG = {
  USE_PROFILES: { html: true },
  FORBID_TAGS: [
    'style',
    'form',
    'input',
    'button',
    'textarea',
    'select',
    'option',
    'svg',
    'math',
    'base',
    'iframe',
    'object',
    'embed',
    'link',
    'meta',
  ],
  FORBID_ATTR: ['style', 'srcset'],
  ALLOW_DATA_ATTR: false,
  // 仅允许 http(s)/mailto/tel 与相对路径、锚点，阻断 javascript:/data: 等
  ALLOWED_URI_REGEXP:
    /^(?:(?:https?|mailto|tel):|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i,
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function sanitizeHtml(html) {
  return DOMPurify.sanitize(String(html || ''), PURIFY_CONFIG)
}

/**
 * @param {{ content?: string, format?: string }} doc
 * @returns {string} safe HTML
 */
export function renderDocContent(doc) {
  const format = String(doc?.format || 'markdown').toLowerCase()
  const raw = String(doc?.content || '')
  if (!raw.trim()) return '<p class="is-empty">暂无内容</p>'

  if (format === 'html' || format === 'richtext') {
    return sanitizeHtml(raw)
  }
  if (format === 'plain') {
    return `<pre class="doc-plain">${escapeHtml(raw)}</pre>`
  }

  try {
    return sanitizeHtml(marked.parse(raw))
  } catch {
    return `<pre class="doc-plain">${escapeHtml(raw)}</pre>`
  }
}

/** 从 HTML 提取 h2/h3 作为页内目录 */
export function extractToc(html) {
  const toc = []
  const re = /<h([23])\b[^>]*>([\s\S]*?)<\/h\1>/gi
  let m
  let idx = 0
  while ((m = re.exec(String(html || '')))) {
    const level = Number(m[1])
    const text = String(m[2] || '')
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim()
    if (!text) continue
    idx += 1
    const id = `doc-sec-${idx}`
    toc.push({ id, level, text })
  }
  return toc
}

/** 给 h2/h3 注入 id，供右侧目录跳转 */
export function injectHeadingIds(html, toc) {
  if (!toc?.length) return html
  let i = 0
  return String(html || '').replace(/<h([23])\b([^>]*)>/gi, (full, level, attrs) => {
    const item = toc[i]
    i += 1
    if (!item) return full
    if (/\sid=/i.test(attrs)) return full
    return `<h${level}${attrs} id="${item.id}">`
  })
}
