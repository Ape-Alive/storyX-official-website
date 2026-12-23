import { getPackagePayableAmount } from '@/utils/packagePrice'

/** 积分套餐计价基数：1 元 = 50 积分 */
export const CREDIT_BASE_PER_YUAN = 50

export function isCreditPackage(pkg) {
  return pkg?.kind === 'credit' || pkg?.type === 'credit'
}

/** 官网积分超市与客户端一致：展示已启用的非赠送积分套餐 */
export function isVisibleCreditPackage(pkg) {
  if (!pkg || pkg.isGift === true) return false
  if (isCreditPackage(pkg)) return true
  return !pkg.kind && !pkg.type
}

export function extractMyPackageList(response) {
  if (Array.isArray(response?.data)) return response.data
  if (Array.isArray(response?.data?.list)) return response.data.list
  if (Array.isArray(response)) return response
  return []
}

export function creditPackageRoleIds(pkg) {
  if (Array.isArray(pkg?.clientRoleIds) && pkg.clientRoleIds.length) {
    return pkg.clientRoleIds.map((id) => String(id)).filter(Boolean)
  }
  if (Array.isArray(pkg?.clientRoles) && pkg.clientRoles.length) {
    return pkg.clientRoles.map((role) => String(role?.id || '')).filter(Boolean)
  }
  if (pkg?.clientRoleId) return [String(pkg.clientRoleId)]
  if (pkg?.clientRole?.id) return [String(pkg.clientRole.id)]
  return []
}

export function creditPackagePrimaryRole(pkg) {
  if (Array.isArray(pkg?.clientRoles) && pkg.clientRoles[0]) return pkg.clientRoles[0]
  return pkg?.clientRole || null
}

export function creditRoleNames(pkg) {
  if (Array.isArray(pkg?.clientRoles) && pkg.clientRoles.length) {
    return pkg.clientRoles.map((role) => role?.name).filter(Boolean).join('、')
  }
  return pkg?.clientRole?.name || ''
}

export function tierLabelFromRole(role) {
  const name = role?.name || ''
  if (/至尊/.test(name)) return '至尊版'
  if (/高级/.test(name)) return '高级版'
  if (/基础/.test(name)) return '基础版'
  if (/专业/.test(name)) return '专业版'
  return name || '其他'
}

export function groupCreditPackages(list) {
  const map = new Map()
  for (const pkg of Array.isArray(list) ? list : []) {
    const role = creditPackagePrimaryRole(pkg)
    const key = role?.id || '__none__'
    if (!map.has(key)) {
      map.set(key, {
        key,
        label: role ? tierLabelFromRole(role) : '其他',
        description: role?.description || '',
        priority: role?.priority ?? -1,
        packages: [],
      })
    } else if (!map.get(key).description && role?.description) {
      map.get(key).description = role.description
    }
    map.get(key).packages.push(pkg)
  }

  const groups = [...map.values()].map((group) => ({
    ...group,
    packages: [...group.packages].sort((a, b) => {
      const priceDiff = (getPackagePayableAmount(b) || 0) - (getPackagePayableAmount(a) || 0)
      if (priceDiff) return priceDiff
      return (Number(b.quota) || 0) - (Number(a.quota) || 0)
    }),
  }))

  groups.sort((a, b) => {
    if (b.priority !== a.priority) return a.priority - b.priority
    return a.label.localeCompare(b.label, 'zh-CN')
  })
  return groups
}

function isActiveMembershipItem(item) {
  const pkg = item?.package || {}
  if (isCreditPackage(pkg) || pkg.type === 'free') return false
  if (pkg.type !== 'paid' && pkg.type !== 'trial') return false
  if (item?.status && item.status !== 'active') return false
  return true
}

export function getPaidMembershipRoleIds(myPackages) {
  const ids = new Set()
  for (const item of Array.isArray(myPackages) ? myPackages : []) {
    if (!isActiveMembershipItem(item)) continue
    const pkg = item.package || {}
    const roleId = pkg.clientRoleId || pkg.clientRole?.id
    if (roleId) ids.add(String(roleId))
    if (Array.isArray(pkg.clientRoleIds)) {
      pkg.clientRoleIds.forEach((id) => {
        if (id) ids.add(String(id))
      })
    }
  }
  return ids
}

export function canPurchaseCreditPackages(myPackages) {
  return getPaidMembershipRoleIds(myPackages).size > 0
}

export function creditPackageMatchesMembership(pkg, myPackages) {
  const allowed = creditPackageRoleIds(pkg)
  if (!allowed.length) return false
  const owned = getPaidMembershipRoleIds(myPackages)
  return allowed.some((roleId) => owned.has(roleId))
}

export function canBuyCreditPackage(pkg, myPackages, loggedIn) {
  if (!loggedIn) return false
  return canPurchaseCreditPackages(myPackages) && creditPackageMatchesMembership(pkg, myPackages)
}

/** 已登录但不可买时的提示；可买或未登录返回空字符串 */
export function creditPackagePurchaseBlockReason(pkg, myPackages, loggedIn) {
  if (!loggedIn) return ''
  if (canBuyCreditPackage(pkg, myPackages, loggedIn)) return ''
  if (!canPurchaseCreditPackages(myPackages)) {
    return '当前是免费套餐，开通会员后才能购买积分套餐'
  }
  return '升级会员后才能购买'
}

export function creditPackageRateInfo(pkg) {
  const price = getPackagePayableAmount(pkg)
  const quota = Number(pkg?.quota)
  if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(quota) || quota <= 0) return null
  const creditsPerYuan = quota / price
  const baseQuota = price * CREDIT_BASE_PER_YUAN
  const bonusPercent = ((quota - baseQuota) / baseQuota) * 100
  return { creditsPerYuan, bonusPercent }
}

function formatRateNumber(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return ''
  if (Math.abs(n - Math.round(n)) < 0.05) return String(Math.round(n))
  return n.toLocaleString('zh-CN', { maximumFractionDigits: 2 })
}

export function creditRateNumber(pkg) {
  const info = creditPackageRateInfo(pkg)
  if (!info) return ''
  return formatRateNumber(info.creditsPerYuan)
}

export function creditBonusLabel(pkg) {
  const info = creditPackageRateInfo(pkg)
  if (!info || !(info.bonusPercent > 0.05)) return ''
  return `送${formatRateNumber(info.bonusPercent)}%`
}

export function creditDurationParts(pkg) {
  const unit = String(pkg?.durationUnit || '').toLowerCase()
  const n = Number(pkg?.duration) || 0
  if (!unit || !n) return null
  if (unit === 'day' || unit === 'days') return { value: n, unit: '天' }
  if (unit === 'week' || unit === 'weeks') return { value: n, unit: '周' }
  if (unit === 'month' || unit === 'months') return { value: n, unit: n > 1 ? '个月' : '个月' }
  if (unit === 'year' || unit === 'years') return { value: n, unit: '年' }
  return { value: n, unit: '' }
}

export function formatCreditQuota(quota) {
  const n = Number(quota)
  if (!Number.isFinite(n)) return quota
  return n.toLocaleString('zh-CN')
}
