import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getMyPackages } from '@/api/pricing'

/** package.quota 为 null 表示无限 */
export function isUnlimitedQuota(value) {
  return value === null || value === undefined || value === ''
}

export function formatQuota(n) {
  if (isUnlimitedQuota(n)) return '无限'
  const num = Number(n)
  if (!Number.isFinite(num)) return '无限'
  if (num >= 1000) return `${(num / 1000).toFixed(1)}k`
  return String(num)
}

/** 与客户端剩余积分展示一致：小于 1000 时保留 1 位小数 */
export function formatCompactQuota(n) {
  if (isUnlimitedQuota(n)) return '无限'
  const num = Number(n)
  if (!Number.isFinite(num)) return '无限'
  if (num >= 1000) {
    const k = num / 1000
    return `${k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)}k`
  }
  return num % 1 === 0 ? String(num) : num.toFixed(1)
}

/** 官网可用积分只取 available，与客户端 totalAvailableQuota / availableQuota 对齐 */
export function resolveAvailableQuota(info = {}, total = 0, used = 0) {
  if (info && info.available != null && info.available !== '') {
    const available = Number(info.available)
    return Number.isFinite(available) ? available : 0
  }
  const frozen = Number(info?.frozen) || 0
  return Math.max((Number(total) || 0) - (Number(used) || 0) - frozen, 0)
}

export function sumAvailableQuotaFromPackages(packages = []) {
  const active = (Array.isArray(packages) ? packages : []).filter((p) => p?.status === 'active')
  if (active.some((p) => isUnlimitedQuota(p.package?.quota))) return null
  return active.reduce((acc, p) => {
    const info = p.quotaInfo || {}
    return acc + resolveAvailableQuota(info, info.total, info.used)
  }, 0)
}

export async function alignDashboardAvailablePoints(data = {}) {
  if (!data || data.hasUnlimitedQuota || data.totalAvailablePoints == null) return data
  try {
    const pkgResponse = await getMyPackages({ activeOnly: true, page: 1, pageSize: 100 })
    const list = pkgResponse.success && Array.isArray(pkgResponse.data) ? pkgResponse.data : []
    const available = sumAvailableQuotaFromPackages(list)
    if (available == null) {
      return { ...data, hasUnlimitedQuota: true, totalAvailablePoints: null }
    }
    return { ...data, totalAvailablePoints: available }
  } catch (error) {
    console.error('对齐可用积分失败:', error)
    return data
  }
}

export function planPercentage(plan) {
  if (plan?.unlimited) return 0
  const total = Number(plan.limit) || 0
  const used = Number(plan.used) || 0
  if (total <= 0) return 0
  return Math.min(100, Math.round((used / total) * 100))
}

const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const transformPlanData = (myPackage) => {
  const pkg = myPackage.package || {}
  const quotaInfo = myPackage.quotaInfo
  // 套餐 quota 为 null = 无限积分（与后台「无限积分」开关一致）
  const unlimited = isUnlimitedQuota(pkg.quota)

  if (unlimited) {
    return {
      id: myPackage.id,
      name: pkg.displayName || pkg.name || '未知套餐',
      status: 'active',
      unlimited: true,
      limit: null,
      used: null,
      remaining: null,
      expiry: myPackage.expiresAt ? formatDate(myPackage.expiresAt) : '',
      price: pkg.price ?? 0,
      isCurrent: myPackage.status === 'active',
    }
  }

  const info = quotaInfo || {}
  const total = Number(info.total) || 0
  const used = Number(info.used) || 0
  const remaining = resolveAvailableQuota(info, total, used)
  const percentage = total > 0 ? Math.round((used / total) * 100) : 0

  return {
    id: myPackage.id,
    name: pkg.displayName || pkg.name || '未知套餐',
    status: percentage >= 80 ? 'warning' : 'active',
    unlimited: false,
    limit: total,
    used,
    remaining,
    expiry: myPackage.expiresAt ? formatDate(myPackage.expiresAt) : '',
    price: pkg.price ?? 0,
    isCurrent: myPackage.status === 'active',
  }
}

export function useMyActivePackages({ immediate = true } = {}) {
  const plans = ref([])
  const loading = ref(false)

  const loadMyPackages = async () => {
    try {
      loading.value = true
      const response = await getMyPackages({ activeOnly: true })
      if (response.success && response.data) {
        plans.value = response.data
          .filter((pkg) => pkg.status === 'active')
          .map(transformPlanData)
      } else {
        plans.value = []
      }
    } catch (error) {
      console.error('加载套餐失败:', error)
      ElMessage.error('加载套餐信息失败，请稍后重试')
      plans.value = []
    } finally {
      loading.value = false
    }
  }

  const statusDesc = computed(() => {
    if (plans.value.length === 0) return '暂无活跃套餐'
    if (plans.value.some((p) => p.status === 'warning')) {
      return '部分套餐额度即将用完，请及时续费'
    }
    return '目前您的算力配额运行状态良好'
  })

  if (immediate) {
    onMounted(loadMyPackages)
  }

  return {
    plans,
    loading,
    statusDesc,
    loadMyPackages,
    formatQuota,
    formatCompactQuota,
    planPercentage,
  }
}
