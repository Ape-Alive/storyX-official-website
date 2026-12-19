/** 功能对比分量展示：按 type 输出插值文本，禁止当作 HTML */

export function getCompareQuotaType(quota) {
  const type = String(quota?.type || 'number')
    .trim()
    .toLowerCase()
  if (type === 'text' || type === 'boolean') return type
  return 'number'
}

export function isCompareQuotaTrue(value) {
  return value === true || value === 1 || value === '1' || value === 'true' || value === '是'
}

export function formatCompareQuotaText(quota) {
  const type = getCompareQuotaType(quota)
  const name = String(quota?.name || '').trim()

  if (type === 'boolean') {
    const yn = isCompareQuotaTrue(quota?.value) ? '是' : '否'
    return name ? `${name} ${yn}` : yn
  }

  if (type === 'text') {
    return quota?.value == null ? '' : String(quota.value)
  }

  if (quota?.display != null && quota.display !== '') return String(quota.display)
  if (quota?.unlimited || quota?.value === null || quota?.value === undefined) {
    return name ? `${name} 无限` : '无限'
  }
  return name ? `${name} ${quota.value}` : String(quota.value)
}
