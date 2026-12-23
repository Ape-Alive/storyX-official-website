<template>
  <div class="plans-view" :class="{ 'is-mobile': isMobile }">
    <!-- 移动端仅在有活跃会员时展示，去掉空状态占位，与官网定价页一致 -->
    <section
      v-if="isMobile && activePlans.length > 0"
      class="mobile-active-plans"
      v-loading="activePlansLoading"
    >
      <div class="mobile-active-plans__header">
        <h2 class="mobile-active-plans__title">活跃会员</h2>
      </div>

      <div
        v-for="plan in activePlans"
        :key="plan.id"
        class="mobile-active-plan-card"
        :class="{ 'is-warning': plan.status === 'warning' }"
      >
        <div class="mobile-active-plan-card__top">
          <div>
            <div class="mobile-active-plan-card__name">{{ plan.name }}</div>
            <div class="mobile-active-plan-card__expiry">
              {{ plan.expiry ? `有效期至 ${plan.expiry}` : '永久有效' }}
            </div>
          </div>
          <van-tag v-if="plan.status === 'warning'" type="warning" round>额度将尽</van-tag>
          <van-tag v-else type="success" plain round>使用中</van-tag>
        </div>
        <van-progress
          v-if="!plan.unlimited"
          :percentage="planPercentage(plan)"
          :stroke-width="8"
          :color="plan.status === 'warning' ? '#a16207' : 'var(--accent-color)'"
          track-color="var(--surface-chip)"
          pivot-text=""
        />
        <div class="mobile-active-plan-card__stats">
          <template v-if="plan.unlimited">
            <span class="unlimited-quota">无限积分</span>
          </template>
          <template v-else>
            <span>已用 {{ formatQuota(plan.used) }}</span>
            <span>剩余 {{ formatQuota(plan.remaining ?? Math.max((plan.limit || 0) - (plan.used || 0), 0)) }}</span>
          </template>
        </div>
      </div>
    </section>

    <div class="plans-pricing">
      <header class="pricing-hero">
        <h2 class="pricing-title">选择你最合适的计划</h2>
        <p class="pricing-subtitle">按版本挑选周卡到年卡，权益即时生效</p>
      </header>

      <div class="plan-toolbar">
        <button type="button" class="toolbar-pill is-active" aria-current="page">
          <span class="toolbar-pill__dot" aria-hidden="true" />
          <span>会员计划</span>
        </button>

        <div class="tier-switch" role="tablist" aria-label="会员版本">
          <button
            v-for="tier in tiers"
            :key="tier.roleKey"
            type="button"
            role="tab"
            :aria-selected="selectedTier === tier.roleKey"
            :disabled="loading"
            :class="['tier-btn', { active: selectedTier === tier.roleKey }]"
            @click="handleTierChange(tier.roleKey)"
          >
            {{ tier.label }}
          </button>
        </div>

        <button type="button" class="toolbar-pill is-action" @click="handleContact">
          <span>采购咨询</span>
          <span class="toolbar-pill__chevron" aria-hidden="true">›</span>
        </button>
      </div>

      <div
        v-if="loading"
        class="plan-matrix"
        aria-busy="true"
        aria-live="polite"
      >
        <div v-for="n in 4" :key="n" class="plan-col skeleton-col">
          <div class="skeleton-line skeleton-title" />
          <div class="skeleton-line skeleton-price" />
          <div class="skeleton-btn" />
          <div class="skeleton-line" />
          <div class="skeleton-line skeleton-short" />
        </div>
        <div class="loading-overlay">
          <el-icon class="is-loading" :size="28"><Loading /></el-icon>
          <span>正在加载会员计划...</span>
        </div>
      </div>

      <div v-else class="plan-matrix" role="list">
        <article
          v-for="slot in durationCards"
          :key="slot.key"
          role="listitem"
          :class="[
            'plan-col',
            {
              'is-recommended': slot.pkg?.isRecommended,
              'is-current': slot.pkg?.isCurrent,
              'is-empty': !slot.pkg,
            },
          ]"
        >
          <template v-if="slot.pkg">
            <div class="plan-col__head">
              <div class="plan-col__title-row">
                <h3 class="plan-col__name">{{ slot.pkg.cardTitle }}</h3>
                <span v-if="slot.pkg.isRecommended" class="plan-col__badge">推荐</span>
                <span v-else-if="slot.pkg.isCurrent" class="plan-col__badge is-current">当前会员</span>
              </div>
              <p class="plan-col__desc">{{ slot.pkg.cardDesc }}</p>

              <div class="plan-col__price">
                <span class="price-amount">¥{{ formatPrice(slot.pkg.displayPrice) }}</span>
                <span class="price-unit">/{{ slot.unitLabel }}</span>
              </div>
              <div v-if="slot.pkg.hasDiscount" class="plan-col__discount">
                <span class="price-original">¥{{ formatPrice(slot.pkg.originalPrice) }}</span>
                <span class="discount-chip">{{ slot.pkg.discountLabel }}</span>
              </div>

              <button
                type="button"
                :class="[
                  'buy-btn',
                  {
                    'is-primary': slot.pkg.isRecommended && !slot.pkg.buttonStatus?.disabled,
                    'is-current': slot.pkg.buttonStatus?.disabled,
                  },
                ]"
                :disabled="slot.pkg.buttonStatus?.disabled || (checkoutVisible && checkoutPkg?.id === slot.pkg.id)"
                @click="handleSelectPlan(slot.pkg)"
              >
                {{ slot.pkg.buttonStatus?.text || '立即购买' }}
              </button>
            </div>

            <div class="plan-col__row">
              <div class="plan-col__row-label">赠送积分</div>
              <div class="plan-col__row-value">
                <span class="gift-quota__value">{{ formatGiftQuota(slot.pkg.quota) }}</span>
                <span class="gift-quota__unit">积分</span>
                <span class="gift-quota__note">会员过期清空</span>
              </div>
            </div>

            <div class="plan-col__row">
              <div class="plan-col__row-label">可用于</div>
              <div class="plan-col__tags">
                <span
                  v-for="tag in QUOTA_USAGE_TAGS"
                  :key="tag"
                  class="plan-col__tag"
                >{{ tag }}</span>
              </div>
            </div>

            <ul v-if="slot.pkg.features.length" class="plan-col__features">
              <li
                v-for="feature in slot.pkg.features"
                :key="feature.label"
              >
                <span class="feature-mark" aria-hidden="true">
                  <el-icon :size="12"><Select /></el-icon>
                </span>
                <span>{{ feature.label }}</span>
              </li>
            </ul>
          </template>

          <template v-else>
            <div class="plan-col__head">
              <h3 class="plan-col__name">{{ slot.label }}</h3>
              <p class="plan-col__desc">该版本暂未上架此周期套餐</p>
              <button type="button" class="buy-btn" disabled>暂不可购</button>
            </div>
          </template>
        </article>
      </div>

      <div v-if="!loading && !hasAnyPackage" class="empty-packages">
        当前版本暂无可用会员计划
      </div>

      <section v-if="creditPackages.length" class="credit-pack-section" aria-labelledby="credit-pack-heading">
        <h2 id="credit-pack-heading" class="compare-title">积分套餐</h2>
        <p class="credit-pack-desc">会员积分不够用时可单独购买。需开通对应角色的付费或试用会员；仅补充积分，不改变会员身份。</p>
        <p v-if="!canBuyAnyCredit" class="credit-pack-lock">
          当前是免费套餐，开通付费或试用会员后才能购买积分套餐。
        </p>
        <div class="credit-tier-groups">
          <section v-for="group in creditTierGroups" :key="group.key" class="credit-tier">
            <div class="credit-tier__header">
              <h3 class="credit-tier__name">{{ group.label }}</h3>
              <p class="credit-tier__desc">{{ group.description || '该版本会员可购买对应积分包，不改变会员身份。' }}</p>
            </div>
            <div class="credit-pack-panel">
              <article v-for="pkg in group.packages" :key="pkg.id" class="credit-pack-card">
                <div class="credit-pack-card__head">
                  <div class="credit-pack-card__title-row">
                    <h4>{{ pkg.displayName || pkg.name }}</h4>
                    <span v-if="creditBonusLabel(pkg)" class="credit-pack-bonus">{{ creditBonusLabel(pkg) }}</span>
                  </div>
                  <p v-if="pkg.quota != null" class="credit-pack-quota">
                    含 <strong>{{ formatCreditQuota(pkg.quota) }}</strong> 积分
                  </p>
                  <p v-if="creditRateNumber(pkg)" class="credit-pack-rate">
                    1元 = <strong>{{ creditRateNumber(pkg) }}</strong> 积分
                  </p>
                  <p v-if="creditRoleNames(pkg)" class="credit-pack-role">适用于 {{ creditRoleNames(pkg) }}</p>
                  <p v-if="creditDurationParts(pkg)" class="credit-pack-role">
                    有效期 <strong>{{ creditDurationParts(pkg).value }}</strong> {{ creditDurationParts(pkg).unit }}
                  </p>
                </div>
                <div class="credit-pack-card__foot">
                  <div class="credit-pack-price">
                    <span class="credit-pack-price__currency">¥</span>
                    <span class="credit-pack-price__amount">{{ formatPrice(getPackagePayableAmount(pkg)) }}</span>
                  </div>
                  <button
                    type="button"
                    class="buy-btn"
                    :class="{
                      'is-primary': canBuyThisCreditPackage(pkg),
                      'is-locked': !canBuyThisCreditPackage(pkg),
                    }"
                    @click="handleSelectCredit(pkg)"
                  >
                    立即购买
                  </button>
                </div>
              </article>
            </div>
          </section>
        </div>
      </section>

      <section class="compare-section" aria-labelledby="compare-heading">
        <h2 id="compare-heading" class="compare-title">各版本功能比较</h2>

        <div v-if="compareLoading" class="compare-loading">
          <el-icon class="is-loading" :size="22"><Loading /></el-icon>
          <span>加载对比信息...</span>
        </div>

        <div v-else class="compare-table-wrap">
          <table class="compare-table">
            <colgroup>
              <col class="compare-col-feature" />
              <col
                v-for="tier in compareTiers"
                :key="tier.roleKey"
                class="compare-col-tier"
              />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">功能</th>
                <th
                  v-for="tier in compareTiers"
                  :key="tier.roleKey"
                  scope="col"
                  :class="{ 'is-current': selectedTier === tier.roleKey }"
                >
                  {{ tier.label }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in compareRows" :key="row.featureKey || row.name">
                <th scope="row">{{ row.name }}</th>
                <td
                  v-for="tier in compareTiers"
                  :key="tier.roleKey"
                  :class="{ 'is-current': selectedTier === tier.roleKey }"
                >
                  <template v-if="row.byTier[tier.roleKey]?.included">
                    <div
                      v-if="row.byTier[tier.roleKey].quotas?.length"
                      class="compare-quota"
                    >
                      <span
                        v-for="q in row.byTier[tier.roleKey].quotas"
                        :key="q.key"
                        class="compare-quota__item"
                        :class="{
                          'is-text': getCompareQuotaType(q) === 'text',
                          'is-boolean': getCompareQuotaType(q) === 'boolean',
                        }"
                      >
                        <template v-if="getCompareQuotaType(q) === 'text'">
                          <span v-if="q.name" class="compare-quota__label">{{ q.name }}</span>
                          <span class="compare-quota__paragraph">{{ formatCompareQuotaText(q) }}</span>
                        </template>
                        <template v-else>{{ formatCompareQuotaText(q) }}</template>
                      </span>
                    </div>
                    <span v-else class="compare-yes" aria-label="支持">
                      <el-icon :size="14"><Select /></el-icon>
                    </span>
                  </template>
                  <span v-else class="compare-no" aria-label="不支持">—</span>
                </td>
              </tr>
              <tr v-if="!compareRows.length">
                <td :colspan="compareTiers.length + 1" class="compare-empty">暂无对比数据，请稍后再试</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>

    <PaymentCheckout
      v-model:visible="checkoutVisible"
      :pkg="checkoutPkg"
      :order-type="checkoutOrderType"
      :price-unit="checkoutPriceUnit"
      @success="onCheckoutSuccess"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Select, Loading } from '@element-plus/icons-vue'
import { getAvailablePackages, getMyPackages, getFeatureCompare } from '@/api/pricing'
import PaymentCheckout from '@/components/PaymentCheckout.vue'
import { useDevice } from '@/utils/device'
import { useMyActivePackages } from '@/composables/useMyActivePackages'
import { useDashboardPageBoot } from '@/composables/useDashboardPageBoot'
import {
  getPackagePayableAmount,
  getPackageDiscountInfo,
  formatPackagePrice,
  formatDiscountLabel,
} from '@/utils/packagePrice'
import {
  getCompareQuotaType,
  formatCompareQuotaText,
} from '@/utils/featureCompareQuota'
import {
  canBuyCreditPackage,
  canPurchaseCreditPackages,
  creditBonusLabel,
  creditDurationParts,
  creditPackagePurchaseBlockReason,
  creditRateNumber,
  creditRoleNames,
  extractMyPackageList,
  formatCreditQuota,
  groupCreditPackages,
  isVisibleCreditPackage,
} from '@/utils/creditPackage'

const router = useRouter()
const { isMobile } = useDevice()
const { runPageBoot } = useDashboardPageBoot()
const {
  plans: activePlans,
  loading: activePlansLoading,
  formatQuota,
  planPercentage,
  loadMyPackages: loadActivePackages,
} = useMyActivePackages({ immediate: false })

const checkoutVisible = ref(false)
const checkoutPkg = ref(null)
const checkoutOrderType = ref('purchase')
const checkoutPriceUnit = ref('/月')

const tiers = [
  { label: '基础版', roleKey: 'custom_base_user' },
  { label: '高级版', roleKey: 'custom_pro_user' },
  { label: '至尊版', roleKey: 'custom_super_user' },
]

/** 功能对比列：免费版本对应注册默认角色 basic_user */
const compareTiers = [
  { label: '免费版本', roleKey: 'basic_user' },
  ...tiers,
]

const DURATION_SLOTS = [
  {
    key: 'week',
    label: '周卡',
    unitLabel: '周',
  },
  {
    key: 'month',
    label: '月卡',
    unitLabel: '月',
  },
  {
    key: 'quarter',
    label: '季卡',
    unitLabel: '季',
  },
  {
    key: 'year',
    label: '年卡',
    unitLabel: '年',
  },
]

const selectedTier = ref('custom_base_user')
const packages = ref([])
const creditPackages = ref([])
const myPackages = ref([])
const compareRows = ref([])
const loading = ref(true)
const compareLoading = ref(true)

const QUOTA_USAGE_TAGS = [
  '封面生成',
  '绘火 Agent',
  '剧本分镜',
  '角色定妆',
  '场景视频',
  'AI 画布',
]

const resolveDurationSlot = (pkg) => {
  const name = `${pkg.displayName || ''} ${pkg.name || ''}`
  if (/周卡|周会员|weekly/i.test(name)) return 'week'
  if (/季卡|季度|quarter/i.test(name)) return 'quarter'
  if (/年卡|年度|yearly|annual/i.test(name)) return 'year'
  if (/月卡|月度|monthly/i.test(name)) return 'month'

  const unit = pkg.durationUnit
  const duration = Number(pkg.duration) || 0
  if (!unit) return null
  if (unit === 'year') return 'year'
  if (unit === 'month') {
    if (duration >= 12) return 'year'
    if (duration >= 3) return 'quarter'
    return 'month'
  }
  if (unit === 'day') {
    if (duration >= 360) return 'year'
    if (duration >= 80) return 'quarter'
    if (duration >= 25) return 'month'
    if (duration >= 5) return 'week'
  }
  return null
}

const resolveCardTitle = (pkg) => {
  const slot = resolveDurationSlot(pkg)
  const found = DURATION_SLOTS.find((s) => s.key === slot)
  if (found) return found.label
  return pkg.displayName || pkg.name || '会员'
}

const buildValidityText = (pkg) => {
  const unit = pkg.durationUnit
  const duration = Number(pkg.duration) || 0
  if (!unit || !duration) return ''
  if (unit === 'day') return `有效期 ${duration} 天`
  if (unit === 'month') return `有效期 ${duration} 个月`
  if (unit === 'year') return `有效期 ${duration} 年`
  return ''
}

const buildCardDesc = (pkg) => {
  const title = resolveCardTitle(pkg)
  const raw = String(pkg.description || '').trim()
  const isUseless =
    !raw ||
    raw === title ||
    raw === pkg.displayName ||
    raw === pkg.name

  const devicePart = pkg.maxDevices
    ? `最多仅限 ${pkg.maxDevices} 台设备同时使用`
    : '设备数量不限制'
  const validity = buildValidityText(pkg)

  if (!isUseless) return raw
  if (validity) return `${validity}，${devicePart}`
  return devicePart
}

const extractFeatureLabels = (pkg) => {
  const texts =
    (Array.isArray(pkg.effectivePermissionTexts) && pkg.effectivePermissionTexts) ||
    (Array.isArray(pkg.permissionTexts) && pkg.permissionTexts) ||
    (Array.isArray(pkg.clientRole?.permissionTexts) && pkg.clientRole.permissionTexts) ||
    []
  return texts
    .map((item) => String(item || '').trim())
    .filter(Boolean)
    .filter(
      (label) =>
        !/套餐积分额度内调用|积分额度内调用|^积分额度|^无限积分|^套餐积分额度/.test(label),
    )
}

const getPackageFeatures = (pkg) =>
  extractFeatureLabels(pkg).map((label) => ({
    label,
    included: true,
  }))

const resolveButtonStatus = (pkg) => {
  const myPackage = myPackages.value.find((mp) => mp.packageId === pkg.id)
  if (!myPackage) {
    return { disabled: false, text: '立即购买', isCurrent: false, orderType: 'purchase' }
  }
  if (myPackage.status === 'active') {
    return { disabled: true, text: '当前已选择', isCurrent: true, orderType: 'purchase' }
  }
  if (myPackage.status === 'expired' || myPackage.status === 'no_quota') {
    return { disabled: false, text: '复购', isCurrent: false, orderType: 'renewal' }
  }
  return { disabled: false, text: '立即购买', isCurrent: false, orderType: 'purchase' }
}

const enrichPackage = (pkg) => {
  const info = getPackageDiscountInfo(pkg)
  const buttonStatus = resolveButtonStatus(pkg)
  return {
    ...pkg,
    displayPrice: info.payable,
    originalPrice: info.original,
    hasDiscount: info.hasDiscount,
    discountLabel: formatDiscountLabel(info.discount),
    savedAmount: info.saved,
    features: getPackageFeatures(pkg),
    cardTitle: resolveCardTitle(pkg),
    cardDesc: buildCardDesc(pkg),
    buttonStatus,
    isCurrent: buttonStatus.isCurrent,
  }
}

const pickBestForSlot = (list) => {
  if (!list.length) return null
  const recommended = list.find((p) => p.isRecommend)
  if (recommended) return recommended
  return [...list].sort((a, b) => (b.priority || 0) - (a.priority || 0))[0]
}

const durationCards = computed(() => {
  const enriched = packages.value
    .filter((pkg) => pkg.showOnWebsite !== false && pkg.isGift !== true)
    .map((pkg) => enrichPackage(pkg))

  const grouped = {
    week: [],
    month: [],
    quarter: [],
    year: [],
  }

  for (const pkg of enriched) {
    const slot = resolveDurationSlot(pkg)
    if (slot && grouped[slot]) grouped[slot].push(pkg)
  }

  const picked = DURATION_SLOTS.map((slot) => ({
    ...slot,
    pkg: pickBestForSlot(grouped[slot.key]),
  }))

  const backendRecommended = picked.some((slot) => slot.pkg?.isRecommend)
  return picked.map((slot) => {
    if (!slot.pkg) return slot
    const isRecommended = backendRecommended
      ? Boolean(slot.pkg.isRecommend)
      : slot.key === 'quarter'
    return {
      ...slot,
      pkg: { ...slot.pkg, isRecommended },
    }
  })
})

const hasAnyPackage = computed(() =>
  durationCards.value.some((slot) => Boolean(slot.pkg)),
)

const formatPrice = (price) => formatPackagePrice(price)

const creditTierGroups = computed(() => groupCreditPackages(creditPackages.value))
const canBuyAnyCredit = computed(() => canPurchaseCreditPackages(myPackages.value))
const canBuyThisCreditPackage = (pkg) =>
  canBuyCreditPackage(pkg, myPackages.value, true)

const formatGiftQuota = (quota) => {
  if (quota === null || quota === undefined || quota === '') return '无限'
  const quotaNum = typeof quota === 'string' ? parseFloat(quota) : Number(quota)
  if (!Number.isFinite(quotaNum)) return '无限'
  if (Number.isInteger(quotaNum) || Math.abs(quotaNum - Math.round(quotaNum)) < 1e-9) {
    return String(Math.round(quotaNum))
  }
  return parseFloat(quotaNum.toFixed(2)).toString()
}

const loadMyPackagesList = async () => {
  try {
    const response = await getMyPackages({ activeOnly: false, page: 1, pageSize: 100 })
    if (response.success) {
      myPackages.value = extractMyPackageList(response)
    }
  } catch (error) {
    console.error('加载我的会员失败:', error)
  }
}

const loadPackages = async () => {
  try {
    loading.value = true
    if (myPackages.value.length === 0) {
      await loadMyPackagesList()
    }
    const [response, creditResponse] = await Promise.all([
      getAvailablePackages('paid', undefined, selectedTier.value),
      getAvailablePackages('credit'),
    ])
    if (response.success && response.data) {
      packages.value = Array.isArray(response.data) ? response.data : []
    } else {
      packages.value = []
    }
    creditPackages.value =
      creditResponse?.success && Array.isArray(creditResponse.data)
        ? creditResponse.data.filter(isVisibleCreditPackage)
        : []
  } catch (error) {
    console.error('加载会员计划失败:', error)
    packages.value = []
    creditPackages.value = []
    ElMessage.error('加载会员计划失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

const loadCompareData = async () => {
  try {
    compareLoading.value = true
    const response = await getFeatureCompare(compareTiers.map((t) => t.roleKey))
    if (response.success && response.data?.rows) {
      compareRows.value = Array.isArray(response.data.rows) ? response.data.rows : []
    } else {
      compareRows.value = []
    }
  } catch (error) {
    console.error('加载版本对比失败:', error)
    compareRows.value = []
  } finally {
    compareLoading.value = false
  }
}

const handleTierChange = async (roleKey) => {
  if (loading.value || selectedTier.value === roleKey) return
  selectedTier.value = roleKey
  await loadPackages()
}

const handleContact = () => {
  router.push(
    isMobile.value
      ? '/dashboard/account/contact'
      : { path: '/dashboard/account', hash: '#contact' },
  )
}

const handleSelectPlan = (pkg) => {
  if (pkg.buttonStatus?.disabled) return

  const payable = getPackagePayableAmount(pkg)
  const slot = resolveDurationSlot(pkg)
  const unit = DURATION_SLOTS.find((s) => s.key === slot)?.unitLabel || '期'
  checkoutPriceUnit.value = `/${unit}`
  checkoutPkg.value = {
    ...pkg,
    displayName: pkg.displayName || pkg.cardTitle || pkg.name,
    displayPrice: payable,
  }
  checkoutOrderType.value = pkg.buttonStatus?.orderType || 'purchase'
  checkoutVisible.value = true
}

const handleSelectCredit = (pkg) => {
  const blockReason = creditPackagePurchaseBlockReason(pkg, myPackages.value, true)
  if (blockReason) {
    ElMessage.warning(blockReason)
    return
  }
  const payable = getPackagePayableAmount(pkg)
  checkoutPriceUnit.value = ''
  checkoutPkg.value = {
    ...pkg,
    displayName: pkg.displayName || pkg.name,
    displayPrice: payable,
  }
  checkoutOrderType.value = 'purchase'
  checkoutVisible.value = true
}

const onCheckoutSuccess = async () => {
  await loadMyPackagesList()
  await loadPackages()
  if (isMobile.value) {
    await loadActivePackages()
  }
}

onMounted(() => {
  runPageBoot(() =>
    Promise.allSettled([
      isMobile.value ? loadActivePackages() : Promise.resolve(),
      loadMyPackagesList().then(() => loadPackages()),
      loadCompareData(),
    ]),
  )
})
</script>

<style scoped>
.plans-view {
  --pricing-ink: var(--surface-ink, #1c1917);
  --pricing-muted: var(--surface-muted, rgba(28, 25, 23, 0.58));
  --pricing-line: var(--surface-line, rgba(28, 25, 23, 0.1));
  --pricing-card: var(--surface-card, #fffdf9);
  --pricing-accent: var(--accent-color, #111111);
  --pricing-accent-soft: var(--surface-chip, rgba(17, 17, 17, 0.12));
  --pricing-accent-fg: var(--accent-contrast, #ffffff);
  --pricing-warm: var(--warm-accent, #57534e);

  animation: fadeInSlide 0.5s ease-out;
  padding-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 28px;
  color: var(--pricing-ink);
  width: 100%;
  max-width: 100%;
  overflow: hidden;
  box-sizing: border-box;
}

@keyframes fadeInSlide {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.mobile-active-plans {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.mobile-active-plans__header {
  padding: 0 2px;
}

.mobile-active-plans__title {
  margin: 0;
  font-size: 16px;
  font-weight: 750;
  color: var(--pricing-ink);
}

.mobile-active-plan-card {
  padding: 14px;
  border-radius: 14px;
  background: var(--pricing-card);
  border: 1px solid var(--pricing-line);
}

.mobile-active-plan-card.is-warning {
  border-color: rgba(161, 98, 7, 0.35);
}

.mobile-active-plan-card__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
}

.mobile-active-plan-card__name {
  font-size: 15px;
  font-weight: 700;
}

.mobile-active-plan-card__expiry {
  margin-top: 2px;
  font-size: 12px;
  color: var(--pricing-muted);
}

.mobile-active-plan-card__stats {
  display: flex;
  justify-content: space-between;
  margin-top: 8px;
  font-size: 12px;
  color: var(--pricing-muted);
  font-weight: 600;
}

.unlimited-quota {
  color: var(--pricing-accent);
}

.plans-pricing {
  width: 100%;
}

.pricing-hero {
  text-align: center;
  margin-bottom: 28px;
}

.pricing-title {
  margin: 0 0 8px;
  font-family: 'Space Grotesk', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-size: clamp(24px, 3.2vw, 36px);
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.2;
}

.pricing-subtitle {
  margin: 0;
  font-size: 14px;
  color: var(--pricing-muted);
  font-weight: 500;
}

.plan-toolbar {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 14px;
  margin-bottom: 28px;
}

.toolbar-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 42px;
  padding: 0 16px;
  border: 1px solid transparent;
  border-radius: 999px;
  background: var(--surface-chip);
  color: var(--pricing-muted);
  font-size: 13px;
  font-weight: 650;
  letter-spacing: 0.01em;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.2s ease, color 0.2s ease, border-color 0.2s ease;
}

.toolbar-pill:hover {
  background: var(--bg-hover);
  color: var(--pricing-ink);
}

.toolbar-pill.is-active {
  background: var(--pricing-accent);
  color: var(--pricing-accent-fg);
  box-shadow: none;
}

.toolbar-pill.is-action {
  padding-right: 12px;
}

.toolbar-pill.is-action:hover {
  border-color: var(--pricing-line);
  color: var(--pricing-accent);
  background: var(--surface-chip);
}

.toolbar-pill__dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--pricing-accent-fg) 28%, transparent);
  box-shadow: inset 0 0 0 3px color-mix(in srgb, var(--pricing-accent-fg) 55%, transparent);
  flex-shrink: 0;
}

.toolbar-pill.is-active .toolbar-pill__dot {
  background: var(--pricing-card);
  box-shadow: inset 0 0 0 3px var(--surface-faint);
}

.toolbar-pill__chevron {
  font-size: 16px;
  line-height: 1;
  font-weight: 500;
  opacity: 0.75;
  transform: translateY(-0.5px);
}

.tier-switch {
  display: flex;
  justify-self: center;
  width: min(420px, 100%);
  padding: 4px;
  border-radius: 999px;
  background: var(--surface-chip);
  border: 1px solid transparent;
  gap: 4px;
}

.tier-btn {
  flex: 1;
  min-width: 0;
  padding: 10px 12px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: var(--pricing-muted);
  font-size: 13px;
  font-weight: 650;
  cursor: pointer;
  transition: background 0.2s ease, color 0.2s ease;
}

.tier-btn:hover:not(:disabled) {
  color: var(--pricing-ink);
}

.tier-btn.active {
  background: var(--pricing-accent);
  color: var(--pricing-accent-fg);
  box-shadow: none;
  border: 1px solid transparent;
}

.tier-btn:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.plan-matrix {
  position: relative;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0;
  align-items: stretch;
  min-height: 460px;
  margin-bottom: 48px;
  border-top: 1px solid var(--pricing-line);
}

.plan-col {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 460px;
  padding: 24px 16px 8px;
  background: transparent;
  border: none;
  border-right: 1px solid var(--pricing-line);
  box-shadow: none;
  border-radius: 0;
}

.plan-col:last-child {
  border-right: none;
}

.plan-col.is-recommended,
.plan-col.is-current {
  background: var(--surface-soft);
}

.plan-col.is-empty {
  opacity: 0.72;
}

.plan-col__head {
  padding-bottom: 16px;
}

.plan-col__title-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
}

.plan-col__name {
  margin: 0;
  font-size: 20px;
  font-weight: 800;
  letter-spacing: -0.02em;
  font-family: 'Space Grotesk', 'PingFang SC', sans-serif;
}

.plan-col__badge {
  display: inline-flex;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--pricing-accent);
  color: var(--pricing-accent-fg);
  font-size: 11px;
  font-weight: 700;
}

.plan-col__badge.is-current {
  background: var(--accent-color-light);
}

.plan-col__desc {
  margin: 0 0 16px;
  font-size: 13px;
  line-height: 1.55;
  color: var(--pricing-muted);
  min-height: 40px;
}

.plan-col__price {
  display: flex;
  align-items: baseline;
  gap: 4px;
  margin-bottom: 8px;
}

.price-amount {
  font-size: 32px;
  font-weight: 800;
  letter-spacing: -0.04em;
  line-height: 1;
  font-family: 'Space Grotesk', sans-serif;
}

.price-unit {
  font-size: 14px;
  font-weight: 600;
  color: var(--pricing-muted);
}

.plan-col__discount {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 14px;
}

.price-original {
  font-size: 13px;
  color: var(--surface-faint);
  text-decoration: line-through;
}

.discount-chip {
  display: inline-flex;
  padding: 2px 8px;
  border-radius: 6px;
  background: rgba(87, 83, 78, 0.12);
  color: var(--pricing-warm);
  font-size: 11px;
  font-weight: 700;
}

.buy-btn {
  width: 100%;
  margin-top: 4px;
  padding: 12px 16px;
  border: 1px solid transparent;
  border-radius: 999px;
  background: var(--pricing-accent);
  color: var(--pricing-accent-fg);
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.15s ease;
}

.buy-btn:hover:not(:disabled) {
  background: var(--pricing-ink);
  color: var(--pricing-card);
}

.buy-btn.is-primary {
  background: var(--pricing-accent);
}

.buy-btn.is-primary:hover:not(:disabled) {
  background: var(--pricing-ink);
  color: var(--pricing-card);
}

.buy-btn.is-current,
.buy-btn:disabled {
  background: var(--surface-chip);
  color: var(--surface-faint);
  cursor: not-allowed;
}

.plan-col__row {
  padding: 14px 0;
  border-top: 1px solid var(--pricing-line);
}

.plan-col__row-label {
  margin-bottom: 8px;
  font-size: 12px;
  font-weight: 700;
  color: var(--pricing-muted);
}

.plan-col__row-value {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 6px 8px;
}

.gift-quota__value {
  font-size: 22px;
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1;
  font-family: 'Space Grotesk', sans-serif;
}

.gift-quota__unit {
  font-size: 13px;
  font-weight: 650;
  color: var(--pricing-muted);
}

.gift-quota__note {
  font-size: 12px;
  color: var(--pricing-muted);
}

.gift-quota__note::before {
  content: '(';
}

.gift-quota__note::after {
  content: ')';
}

.plan-col__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.plan-col__tag {
  display: inline-flex;
  padding: 3px 8px;
  border-radius: 6px;
  border: 1px solid var(--pricing-line);
  background: transparent;
  font-size: 11px;
  font-weight: 650;
  color: var(--pricing-muted);
}

.plan-col__features {
  list-style: none;
  margin: 0;
  padding: 8px 0 12px;
  border-top: 1px solid var(--pricing-line);
  display: flex;
  flex-direction: column;
  gap: 0;
}

.plan-col__features li {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 0;
  border-bottom: 1px solid var(--pricing-line);
  font-size: 13px;
  font-weight: 600;
  color: var(--pricing-muted);
  line-height: 1.45;
}

.plan-col__features li:last-child {
  border-bottom: none;
}

.feature-mark {
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  margin-top: 1px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--surface-chip);
  color: var(--pricing-accent);
}

.credit-pack-section {
  margin: 40px 0 24px;
}

.credit-pack-desc {
  margin: 8px 0 20px;
  color: var(--pricing-muted);
  font-size: 14px;
}

.credit-pack-lock {
  margin: 0 0 18px;
  color: var(--pricing-muted);
  font-size: 13px;
  line-height: 1.6;
}

.credit-tier-groups {
  display: grid;
  gap: 28px;
}

.credit-tier {
  display: grid;
  gap: 12px;
}

.credit-tier__header {
  display: grid;
  grid-template-columns: 108px minmax(0, 1fr);
  align-items: start;
  gap: 16px;
  padding: 4px 4px 0;
}

.credit-tier__name {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  line-height: 1.4;
}

.credit-tier__desc {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: var(--pricing-muted);
}

.credit-pack-panel {
  margin-top: 8px;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  background: var(--surface-chip, #f7f7f7);
  border-radius: 28px;
  overflow: hidden;
  border: 1px solid var(--pricing-line);
}

.credit-pack-card {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 0;
  padding: 20px 16px 18px;
  background: transparent;
  border-right: 1px solid var(--pricing-line);
  border-bottom: 1px solid var(--pricing-line);
}

.credit-pack-card:nth-child(5n),
.credit-pack-card:last-child {
  border-right: none;
}

.credit-pack-card__head {
  display: grid;
  gap: 8px;
  min-height: 132px;
}

.credit-pack-card__title-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  flex-wrap: nowrap;
}

.credit-pack-card h4 {
  margin: 0;
  min-width: 0;
  flex: 1;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.35;
}

.credit-pack-bonus {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  background: #e11d48;
  color: #fff;
  font-size: 14px;
  font-weight: 800;
  letter-spacing: 0.02em;
}

.credit-pack-quota,
.credit-pack-rate {
  margin: 0;
  color: var(--pricing-ink, #111);
  font-size: 16px;
  font-weight: 650;
  line-height: 1.45;
}

.credit-pack-quota strong,
.credit-pack-rate strong,
.credit-pack-role strong {
  font-weight: 800;
}

.credit-pack-role {
  margin: 0;
  color: var(--pricing-muted);
  font-size: 14px;
  line-height: 1.5;
}

.credit-pack-card__foot {
  margin-top: auto;
  display: grid;
  gap: 14px;
}

.credit-pack-price {
  display: flex;
  align-items: baseline;
  gap: 2px;
  margin: 0;
}

.credit-pack-price__currency {
  font-size: 18px;
  font-weight: 700;
}

.credit-pack-price__amount {
  font-size: 32px;
  font-weight: 750;
  letter-spacing: -0.03em;
  line-height: 1;
}

.credit-pack-section .buy-btn {
  height: 44px;
  margin-top: 0;
}

.credit-pack-section .buy-btn.is-locked {
  background: #e5e5e5;
  color: #9a9a9a;
  cursor: pointer;
}

.credit-pack-section .buy-btn.is-locked:hover {
  background: #e5e5e5;
}

.empty-packages {
  text-align: center;
  margin: -24px 0 36px;
  color: var(--pricing-muted);
  font-size: 14px;
  font-weight: 600;
}

.compare-section {
  margin-top: 4px;
  padding: 8px 0 0;
  border-radius: 0;
  background: transparent;
  border: none;
  box-shadow: none;
}

.compare-title {
  margin: 0 0 18px;
  text-align: center;
  font-size: 20px;
  font-weight: 800;
  letter-spacing: -0.02em;
  font-family: 'Space Grotesk', 'PingFang SC', sans-serif;
}

.compare-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 28px 12px;
  color: var(--pricing-muted);
  font-size: 14px;
  font-weight: 600;
}

.compare-table-wrap {
  overflow-x: auto;
}

.compare-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  min-width: 680px;
}

.compare-col-feature {
  width: 28%;
}

.compare-col-tier {
  width: 18%;
}

.compare-table th,
.compare-table td {
  padding: 12px 10px;
  text-align: center;
  border-bottom: 1px solid var(--pricing-line);
  font-size: 13px;
  vertical-align: top;
  word-break: break-word;
  overflow-wrap: anywhere;
}

.compare-table thead th {
  font-weight: 750;
}

.compare-table tbody th {
  text-align: left;
  font-weight: 650;
  color: var(--pricing-muted);
}

.compare-table .is-current {
  background: var(--surface-soft);
}

.compare-yes {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--pricing-accent-soft);
  color: var(--pricing-accent);
}

.compare-quota {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-width: 0;
}

.compare-quota__item {
  display: block;
  max-width: 100%;
  font-size: 12px;
  font-weight: 650;
  color: var(--pricing-muted);
  line-height: 1.35;
  word-break: break-word;
  overflow-wrap: anywhere;
}

.compare-quota__item.is-text {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 4px;
  width: 100%;
  text-align: left;
  font-weight: 500;
}

.compare-quota__label {
  font-size: 11px;
  font-weight: 700;
  color: var(--pricing-muted);
}

.compare-quota__paragraph {
  display: block;
  white-space: pre-wrap;
  word-break: break-word;
  overflow-wrap: anywhere;
  line-height: 1.5;
}

.compare-no {
  color: var(--surface-faint);
  font-weight: 600;
}

.compare-empty {
  text-align: center;
  color: var(--pricing-muted);
  padding: 28px 12px !important;
}

.loading-overlay {
  position: absolute;
  inset: 0;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: var(--pricing-muted);
  font-size: 14px;
  font-weight: 600;
  background: color-mix(in srgb, var(--pricing-card) 72%, transparent);
  pointer-events: none;
  border-radius: 16px;
}

.skeleton-card {
  pointer-events: none;
}

.skeleton-line,
.skeleton-btn {
  border-radius: 10px;
  background: linear-gradient(
    90deg,
    var(--surface-chip) 25%,
    var(--bg-hover) 37%,
    var(--surface-chip) 63%
  );
  background-size: 400% 100%;
  animation: skeleton-shimmer 1.2s ease infinite;
}

.skeleton-line {
  height: 14px;
  margin-bottom: 12px;
}

.skeleton-title {
  width: 42%;
  height: 22px;
  margin-bottom: 16px;
}

.skeleton-desc {
  width: 88%;
  margin-bottom: 24px;
}

.skeleton-price {
  width: 48%;
  height: 34px;
  margin-bottom: 18px;
}

.skeleton-short {
  width: 58%;
}

.skeleton-btn {
  height: 44px;
  margin-top: 18px;
  border-radius: 12px;
}

@keyframes skeleton-shimmer {
  0% {
    background-position: 100% 50%;
  }
  100% {
    background-position: 0 50%;
  }
}

.skeleton-col {
  pointer-events: none;
}

@media (max-width: 1200px) {
  .credit-pack-panel {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .credit-pack-card:nth-child(5n) {
    border-right: 1px solid var(--pricing-line);
  }

  .credit-pack-card:nth-child(3n),
  .credit-pack-card:last-child {
    border-right: none;
  }

  .plan-matrix {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    min-height: 400px;
  }

  .plan-col {
    min-height: 400px;
  }

  .plan-col:nth-child(2n) {
    border-right: none;
  }

  .plan-col:nth-child(n + 3) {
    border-top: 1px solid var(--pricing-line);
  }
}

/* 移动端与官网定价页对齐：去掉标题区与左右胶囊，仅保留版本切换 */
.plans-view.is-mobile {
  gap: 16px;
  padding-top: 0;
}

.plans-view.is-mobile .pricing-hero {
  display: none;
}

.plans-view.is-mobile .plan-toolbar {
  display: block;
  margin-bottom: 20px;
}

.plans-view.is-mobile .toolbar-pill {
  display: none;
}

.plans-view.is-mobile .tier-switch {
  width: 100%;
  padding: 3px;
  background: var(--bg-secondary);
  border: 1px solid var(--pricing-line);
}

.plans-view.is-mobile .tier-btn {
  padding: 11px 10px;
  font-size: 13px;
}

.plans-view.is-mobile .tier-btn.active {
  background: var(--bg-tertiary);
  color: var(--pricing-ink);
  border: 1px solid var(--pricing-line);
}

.plans-view.is-mobile .plan-matrix {
  margin-bottom: 28px;
  border-top: none;
  border-radius: 14px;
  border: 1px solid var(--pricing-line);
  background: var(--bg-secondary, var(--pricing-card));
  overflow: hidden;
  min-height: 0;
  grid-template-columns: 1fr;
  gap: 0;
}

.plans-view.is-mobile .plan-col {
  min-height: 0;
  border-right: none;
  border-top: 1px solid var(--pricing-line);
  padding: 22px 16px 16px;
}

.plans-view.is-mobile .plan-col:first-child {
  border-top: none;
}

.plans-view.is-mobile .plan-col__desc {
  min-height: 0;
}

.plans-view.is-mobile .buy-btn {
  min-height: 44px;
  margin-top: 10px;
  font-size: 15px;
  background: var(--bg-tertiary);
  color: var(--pricing-ink);
  border: 1px solid var(--pricing-line);
}

.plans-view.is-mobile .buy-btn:hover:not(:disabled) {
  background: var(--pricing-ink);
  color: var(--bg-primary);
}

.plans-view.is-mobile .buy-btn.is-primary {
  background: var(--pricing-ink);
  color: var(--bg-primary);
  border-color: transparent;
}

.plans-view.is-mobile .buy-btn.is-primary:hover:not(:disabled) {
  opacity: 0.9;
  background: var(--pricing-ink);
  color: var(--bg-primary);
}

.plans-view.is-mobile .buy-btn.is-current,
.plans-view.is-mobile .buy-btn:disabled {
  background: var(--surface-soft);
  color: var(--surface-faint);
  border-color: transparent;
}

.plans-view.is-mobile .plan-col__badge {
  background: var(--pricing-ink);
  color: var(--bg-primary);
}

.plans-view.is-mobile .compare-section {
  padding: 0;
}

.plans-view.is-mobile .compare-title {
  font-size: 18px;
  margin-bottom: 14px;
}

.plans-view.is-mobile .compare-table-wrap {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  border-radius: 12px;
  border: 1px solid var(--pricing-line);
  background: var(--bg-secondary, var(--pricing-card));
}

.plans-view.is-mobile .compare-table {
  min-width: 640px;
}

@media (max-width: 960px) {
  .plans-view {
    gap: 20px;
    padding-top: 0;
  }

  .pricing-hero {
    display: none;
  }

  .plan-toolbar {
    display: block;
    margin-bottom: 20px;
  }

  .toolbar-pill {
    display: none;
  }

  .tier-switch {
    width: 100%;
    justify-self: stretch;
    padding: 3px;
    background: var(--surface-chip);
  }

  .plan-matrix {
    margin-bottom: 32px;
  }

  .compare-section {
    padding: 0;
  }

  .credit-tier__header {
    grid-template-columns: 1fr;
    gap: 6px;
  }

  .credit-pack-panel {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .credit-pack-card:nth-child(3n),
  .credit-pack-card:nth-child(5n),
  .credit-pack-card:last-child {
    border-right: 1px solid var(--pricing-line);
  }

  .credit-pack-card:nth-child(2n),
  .credit-pack-card:last-child {
    border-right: none;
  }
}

@media (max-width: 640px) {
  .pricing-title {
    font-size: 22px;
  }

  .plan-matrix {
    grid-template-columns: 1fr;
    min-height: 0;
    border-top: none;
    border-radius: 14px;
    border: 1px solid var(--pricing-line);
    background: var(--bg-secondary, var(--pricing-card));
    overflow: hidden;
  }

  .plan-col {
    min-height: 0;
    border-right: none;
    border-top: 1px solid var(--pricing-line);
    padding: 22px 16px 16px;
  }

  .plan-col:first-child {
    border-top: none;
  }

  .plan-col__desc {
    min-height: 0;
  }

  .price-amount {
    font-size: 30px;
  }

  .plan-col__name {
    font-size: 18px;
  }

  .buy-btn {
    min-height: 44px;
    margin-top: 10px;
    font-size: 15px;
  }

  .credit-pack-panel {
    grid-template-columns: 1fr;
  }

  .credit-pack-card,
  .credit-pack-card:nth-child(2n),
  .credit-pack-card:nth-child(3n),
  .credit-pack-card:nth-child(5n),
  .credit-pack-card:last-child {
    border-right: none;
  }

  .credit-pack-section .buy-btn {
    margin-top: 0;
  }
}
</style>
