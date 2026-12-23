<template>
  <div class="pricing-page">
    <div class="pricing-container">
      <header class="pricing-hero">
        <h1 class="pricing-title">选择你最合适的计划</h1>
        <p class="pricing-subtitle">按版本挑选周卡到年卡，权益即时生效</p>
      </header>

      <!-- 图一结构：会员计划 | 版本切换 | 采购咨询；侧栏胶囊样式参考图二 -->
      <div class="plan-toolbar">
        <button type="button" class="toolbar-pill is-plan is-active" aria-current="page">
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

        <div class="toolbar-actions">
          <button type="button" class="toolbar-pill is-credit" @click="openCreditMarket">
            <span>积分超市</span>
          </button>
          <button type="button" class="toolbar-pill is-action" @click="handleProcurement">
            <span>采购咨询</span>
            <span class="toolbar-pill__chevron" aria-hidden="true">›</span>
          </button>
        </div>
      </div>

      <!-- 加载骨架：列式，无卡片 -->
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
          <span>正在加载套餐...</span>
        </div>
      </div>

      <!-- 周 / 月 / 季 / 年：参考 Cursor 列式布局，不用卡片分割 -->
      <div v-else class="plan-matrix" role="list">
        <article
          v-for="slot in durationCards"
          :key="slot.key"
          role="listitem"
          :class="[
            'plan-col',
            {
              'is-recommended': slot.pkg?.isRecommended,
              'is-empty': !slot.pkg,
            },
          ]"
        >
          <template v-if="slot.pkg">
            <div class="plan-col__head">
              <div class="plan-col__title-row">
                <h3 class="plan-col__name">{{ slot.pkg.cardTitle }}</h3>
                <span v-if="slot.pkg.isRecommended" class="plan-col__badge">推荐</span>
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
                :class="['buy-btn', { 'is-primary': slot.pkg.isRecommended }]"
                :disabled="checkoutVisible && checkoutPkg?.id === slot.pkg.id"
                @click="handleSubscribe(slot.pkg)"
              >
                {{ buyButtonText }}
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
        当前版本暂无可用套餐
      </div>

      <!-- 各版本功能比较：扁平表格，无卡片外壳 -->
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
                <th scope="col" class="compare-feature-col">功能</th>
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
      :price-unit="checkoutPriceUnit"
      @success="onCheckoutSuccess"
    />

    <Teleport to="body">
      <div
        v-if="creditMarketVisible"
        class="credit-market"
        role="dialog"
        aria-modal="true"
        aria-labelledby="credit-market-title"
      >
        <div class="credit-market__panel">
          <header class="credit-market__header">
            <div>
              <h2 id="credit-market-title" class="credit-market__title">积分超市</h2>
              <p class="credit-market__desc">
                会员积分不够用时可单独购买。需开通对应角色的付费或试用会员；仅补充积分，不改变会员身份。
              </p>
            </div>
            <button
              type="button"
              class="credit-market__close"
              aria-label="关闭积分超市"
              @click="closeCreditMarket"
            >
              关闭
            </button>
          </header>

          <p v-if="isLoggedIn && !canBuyAnyCredit" class="credit-market__lock">
            当前是免费套餐，开通付费或试用会员后才能购买积分套餐。
          </p>
          <div v-if="creditTierGroups.length" class="credit-tier-groups">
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
                      <span class="credit-pack-price__amount">{{ formatPrice(creditSaleAmount(pkg)) }}</span>
                    </div>
                    <button
                      type="button"
                      class="buy-btn"
                      :class="{
                        'is-primary': !isLoggedIn || canBuyThisCreditPackage(pkg),
                        'is-locked': isLoggedIn && !canBuyThisCreditPackage(pkg),
                      }"
                      @click="handleSubscribeCredit(pkg)"
                    >
                      {{ isLoggedIn ? '立即购买' : '登录并购买' }}
                    </button>
                  </div>
                </article>
              </div>
            </section>
          </div>
          <p v-else class="credit-market__empty">暂无上架的积分套餐</p>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from "vue";
import { useRouter, useRoute } from "vue-router";
import { ElMessage } from "element-plus";
import { Select, Loading } from "@element-plus/icons-vue";
import { getToken } from "@/utils/storage";
import { useUserStore } from "@/stores";
import { getAvailablePackages, getFeatureCompare, getMyPackages } from "@/api/pricing";
import {
  canBuyCreditPackage,
  canPurchaseCreditPackages,
  creditBonusLabel,
  creditDurationParts,
  creditPackagePurchaseBlockReason,
  creditRateNumber,
  creditRoleNames,
  formatCreditQuota,
  groupCreditPackages,
  extractMyPackageList,
  isVisibleCreditPackage,
} from "@/utils/creditPackage";
import { getPackagePayableAmount } from "@/utils/packagePrice";
import PaymentCheckout from "@/components/PaymentCheckout.vue";
import {
  getPackageDiscountInfo,
  formatPackagePrice,
  formatDiscountLabel,
} from "@/utils/packagePrice";
import {
  getCompareQuotaType,
  formatCompareQuotaText,
} from "@/utils/featureCompareQuota";

const router = useRouter();
const route = useRoute();
const userStore = useUserStore();
const isLoggedIn = computed(() => !!userStore.token || !!getToken());
const buyButtonText = computed(() =>
  isLoggedIn.value ? "立即购买" : "登录并购买",
);

const tiers = [
  { label: "基础版", roleKey: "custom_base_user" },
  { label: "高级版", roleKey: "custom_pro_user" },
  { label: "至尊版", roleKey: "custom_super_user" },
];

/** 功能对比列：免费版本对应注册默认角色 basic_user */
const compareTiers = [
  { label: "免费版本", roleKey: "basic_user" },
  ...tiers,
];

const DURATION_SLOTS = [
  {
    key: "week",
    label: "周卡",
    unitLabel: "周",
    fallbackDesc: "按周灵活体验，适合轻度试用",
  },
  {
    key: "month",
    label: "月卡",
    unitLabel: "月",
    fallbackDesc: "按月续订，适合持续创作",
  },
  {
    key: "quarter",
    label: "季卡",
    unitLabel: "季",
    fallbackDesc: "三个月周期，性价比更优",
  },
  {
    key: "year",
    label: "年卡",
    unitLabel: "年",
    fallbackDesc: "全年权益，适合重度生产",
  },
];

const selectedTier = ref("custom_base_user");
const packages = ref([]);
const creditPackages = ref([]);
const myPackages = ref([]);
const compareRows = ref([]);
const loading = ref(true);
const compareLoading = ref(true);
const checkoutVisible = ref(false);
const checkoutPkg = ref(null);
const checkoutPriceUnit = ref("/月");
const creditMarketVisible = ref(false);

/** 客户端结论：套餐积分可用于的主要 AI 创作能力（展示标签） */
const QUOTA_USAGE_TAGS = [
  "封面生成",
  "绘火 Agent",
  "剧本分镜",
  "角色定妆",
  "场景视频",
  "AI 画布",
];

const enrichPackage = (pkg) => {
  const info = getPackageDiscountInfo(pkg);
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
  };
};

/** 将套餐归入周 / 月 / 季 / 年 */
const resolveDurationSlot = (pkg) => {
  const name = `${pkg.displayName || ""} ${pkg.name || ""}`;
  if (/周卡|周会员|weekly/i.test(name)) return "week";
  if (/季卡|季度|quarter/i.test(name)) return "quarter";
  if (/年卡|年度|yearly|annual/i.test(name)) return "year";
  if (/月卡|月度|monthly/i.test(name)) return "month";

  const unit = pkg.durationUnit;
  const duration = Number(pkg.duration) || 0;

  if (!unit) return null;

  if (unit === "year") return "year";

  if (unit === "month") {
    if (duration >= 12) return "year";
    if (duration >= 3) return "quarter";
    return "month";
  }

  if (unit === "day") {
    if (duration >= 360) return "year";
    if (duration >= 80) return "quarter";
    if (duration >= 25) return "month";
    if (duration >= 5) return "week";
  }

  return null;
};

const resolveCardTitle = (pkg) => {
  const slot = resolveDurationSlot(pkg);
  const found = DURATION_SLOTS.find((s) => s.key === slot);
  if (found) return found.label;
  return pkg.displayName || pkg.name || "套餐";
};

const buildValidityText = (pkg) => {
  const unit = pkg.durationUnit;
  const duration = Number(pkg.duration) || 0;
  if (!unit || !duration) return "";
  if (unit === "day") return `有效期 ${duration} 天`;
  if (unit === "month") return `有效期 ${duration} 个月`;
  if (unit === "year") return `有效期 ${duration} 年`;
  return "";
};

const buildCardDesc = (pkg) => {
  const title = resolveCardTitle(pkg);
  const raw = String(pkg.description || "").trim();
  const isUseless =
    !raw ||
    raw === title ||
    raw === pkg.displayName ||
    raw === pkg.name;

  const devicePart = pkg.maxDevices
    ? `最多仅限 ${pkg.maxDevices} 台设备同时使用`
    : "设备数量不限制";
  const validity = buildValidityText(pkg);

  if (!isUseless) return raw;
  if (validity) return `${validity}，${devicePart}`;
  return devicePart;
};

const pickBestForSlot = (list) => {
  if (!list.length) return null;
  const recommended = list.find((p) => p.isRecommend);
  if (recommended) return recommended;
  return [...list].sort((a, b) => (b.priority || 0) - (a.priority || 0))[0];
};

const durationCards = computed(() => {
  const enriched = packages.value
    .filter((pkg) => pkg.showOnWebsite !== false && pkg.isGift !== true)
    .map((pkg) => enrichPackage(pkg));

  const grouped = {
    week: [],
    month: [],
    quarter: [],
    year: [],
  };

  for (const pkg of enriched) {
    const slot = resolveDurationSlot(pkg);
    if (slot && grouped[slot]) grouped[slot].push(pkg);
  }

  const picked = DURATION_SLOTS.map((slot) => ({
    ...slot,
    pkg: pickBestForSlot(grouped[slot.key]),
  }));

  const backendRecommended = picked.some((slot) => slot.pkg?.isRecommend);
  return picked.map((slot) => {
    if (!slot.pkg) return slot;
    const isRecommended = backendRecommended
      ? Boolean(slot.pkg.isRecommend)
      : slot.key === "quarter";
    return {
      ...slot,
      pkg: { ...slot.pkg, isRecommended },
    };
  });
});

const hasAnyPackage = computed(() =>
  durationCards.value.some((slot) => Boolean(slot.pkg)),
);

const extractFeatureLabels = (pkg) => {
  const texts =
    (Array.isArray(pkg.effectivePermissionTexts) &&
      pkg.effectivePermissionTexts) ||
    (Array.isArray(pkg.permissionTexts) && pkg.permissionTexts) ||
    (Array.isArray(pkg.clientRole?.permissionTexts) &&
      pkg.clientRole.permissionTexts) ||
    [];
  return texts
    .map((item) => String(item || "").trim())
    .filter(Boolean)
    // 积分额度已在「赠送积分」区块展示，不再重复进权限列表
    .filter(
      (label) =>
        !/套餐积分额度内调用|积分额度内调用|^积分额度|^无限积分|^套餐积分额度/.test(
          label,
        ),
    );
};

/** 黄框：仅展示后台配置的权限文案，不做额度/描述兜底 */
const getPackageFeatures = (pkg) => {
  return extractFeatureLabels(pkg).map((label) => ({
    label,
    included: true,
  }));
};

const formatPrice = (price) => formatPackagePrice(price);

const creditTierGroups = computed(() => groupCreditPackages(creditPackages.value));
const canBuyAnyCredit = computed(() => canPurchaseCreditPackages(myPackages.value));

const creditSaleAmount = (pkg) => getPackagePayableAmount(pkg);

const canBuyThisCreditPackage = (pkg) =>
  canBuyCreditPackage(pkg, myPackages.value, isLoggedIn.value);

const loadMyPackages = async () => {
  if (!getToken()) {
    myPackages.value = [];
    return;
  }
  try {
    const response = await getMyPackages({ activeOnly: false, page: 1, pageSize: 100 });
    myPackages.value = response?.success ? extractMyPackageList(response) : [];
  } catch (error) {
    console.error("加载我的会员失败:", error);
    myPackages.value = [];
  }
};

const formatGiftQuota = (quota) => {
  if (quota === null || quota === undefined || quota === "") return "无限";
  const quotaNum = typeof quota === "string" ? parseFloat(quota) : Number(quota);
  if (!Number.isFinite(quotaNum)) return "无限";
  if (Number.isInteger(quotaNum) || Math.abs(quotaNum - Math.round(quotaNum)) < 1e-9) {
    return String(Math.round(quotaNum));
  }
  return parseFloat(quotaNum.toFixed(2)).toString();
};

const handleTierChange = async (roleKey) => {
  if (loading.value || selectedTier.value === roleKey) return;
  selectedTier.value = roleKey;
  await loadPackages();
};

const loadPackages = async () => {
  try {
    loading.value = true;
    const [response, creditResponse] = await Promise.all([
      getAvailablePackages("paid", undefined, selectedTier.value),
      getAvailablePackages("credit"),
    ]);
    if (response.success && response.data) {
      packages.value = Array.isArray(response.data) ? response.data : [];
    } else {
      packages.value = [];
    }
    creditPackages.value =
      creditResponse?.success && Array.isArray(creditResponse.data)
        ? creditResponse.data.filter(isVisibleCreditPackage)
        : [];
  } catch (error) {
    console.error("加载套餐失败:", error);
    packages.value = [];
    creditPackages.value = [];
    ElMessage.error("加载套餐信息失败，请稍后重试");
  } finally {
    loading.value = false;
  }
};

const loadCompareData = async () => {
  try {
    compareLoading.value = true;
    const response = await getFeatureCompare(compareTiers.map((t) => t.roleKey));
    if (response.success && response.data?.rows) {
      compareRows.value = Array.isArray(response.data.rows)
        ? response.data.rows
        : [];
    } else {
      compareRows.value = [];
    }
  } catch (error) {
    console.error("加载版本对比失败:", error);
    compareRows.value = [];
  } finally {
    compareLoading.value = false;
  }
};

const handleSubscribe = (pkg) => {
  if (!getToken()) {
    router.push({
      path: "/auth/login",
      query: { redirect: route.fullPath },
    });
    return;
  }

  const slot = resolveDurationSlot(pkg);
  const unit = DURATION_SLOTS.find((s) => s.key === slot)?.unitLabel || "期";
  checkoutPriceUnit.value = `/${unit}`;
  checkoutPkg.value = pkg;
  checkoutVisible.value = true;
};

const handleSubscribeCredit = async (pkg) => {
  if (!getToken()) {
    router.push({
      path: "/auth/login",
      query: { redirect: "/pricing?creditMarket=1" },
    });
    return;
  }
  if (!myPackages.value.length) {
    await loadMyPackages();
  }
  const blockReason = creditPackagePurchaseBlockReason(pkg, myPackages.value, true);
  if (blockReason) {
    ElMessage.warning(blockReason);
    return;
  }
  checkoutPriceUnit.value = "";
  checkoutPkg.value = {
    ...pkg,
    displayPrice: creditSaleAmount(pkg),
  };
  checkoutVisible.value = true;
};

const handleProcurement = () => {
  if (!getToken()) {
    router.push({
      path: "/auth/login",
      query: { redirect: "/dashboard/account/contact" },
    });
    return;
  }
  router.push("/dashboard/account/contact");
};

const openCreditMarket = async () => {
  creditMarketVisible.value = true;
  await loadMyPackages();
};

const closeCreditMarket = () => {
  creditMarketVisible.value = false;
};

const onCreditMarketKeydown = (event) => {
  if (event.key === "Escape" && creditMarketVisible.value && !checkoutVisible.value) {
    closeCreditMarket();
  }
};

const onCheckoutSuccess = () => {};

watch(creditMarketVisible, (visible) => {
  document.body.style.overflow = visible ? "hidden" : "";
});

onMounted(() => {
  loadPackages();
  loadCompareData();
  loadMyPackages();
  if (route.query.creditMarket === "1") {
    openCreditMarket();
  }
  window.addEventListener("keydown", onCreditMarketKeydown);
});

onUnmounted(() => {
  window.removeEventListener("keydown", onCreditMarketKeydown);
  document.body.style.overflow = "";
});
</script>

<style scoped>
.pricing-page {
  --pricing-ink: #1c1917;
  --pricing-muted: rgba(28, 25, 23, 0.58);
  --pricing-line: rgba(28, 25, 23, 0.1);
  --pricing-card: rgba(255, 253, 249, 0.88);
  --pricing-accent: #111111;
  --pricing-accent-soft: rgba(17, 17, 17, 0.12);
  --pricing-warm: #57534e;

  min-height: 100vh;
  background:
    radial-gradient(ellipse at 12% 0%, rgba(17, 17, 17, 0.06), transparent 46%),
    radial-gradient(ellipse at 88% 8%, rgba(82, 82, 82, 0.05), transparent 40%),
    linear-gradient(180deg, #f7f7f4 0%, #f2f1ed 48%, #f7f7f4 100%);
  color: var(--pricing-ink);
  padding-top: 88px;
  position: relative;
  overflow-x: hidden;
}

.pricing-container {
  max-width: 1180px;
  margin: 0 auto;
  padding: 56px 28px 112px;
  position: relative;
  z-index: 10;
}

.pricing-hero {
  text-align: center;
  margin-bottom: 36px;
}

.pricing-title {
  margin: 0 0 10px;
  font-family: "Space Grotesk", "PingFang SC", "Microsoft YaHei", sans-serif;
  font-size: clamp(28px, 4vw, 42px);
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.2;
}

.pricing-subtitle {
  margin: 0;
  font-size: 15px;
  color: var(--pricing-muted);
  font-weight: 500;
}

.plan-toolbar {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 14px;
  margin-bottom: 40px;
}

/* 左右侧胶囊：统一轨道色与圆角，弱化实心黑块 */
.toolbar-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 42px;
  padding: 0 16px;
  border: 1px solid transparent;
  border-radius: 999px;
  background: rgba(28, 25, 23, 0.06);
  color: rgba(28, 25, 23, 0.72);
  font-size: 13px;
  font-weight: 650;
  letter-spacing: 0.01em;
  cursor: pointer;
  white-space: nowrap;
  transition:
    background 0.2s ease,
    color 0.2s ease,
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.toolbar-pill:hover {
  background: rgba(28, 25, 23, 0.09);
  color: var(--pricing-ink);
}

.toolbar-pill.is-active {
  background: rgba(28, 25, 23, 0.88);
  color: #faf7f2;
  box-shadow: 0 6px 16px rgba(28, 25, 23, 0.12);
}

.toolbar-pill.is-action {
  padding-right: 12px;
}

.toolbar-pill.is-action:hover {
  border-color: rgba(17, 17, 17, 0.22);
  color: var(--pricing-accent);
  background: rgba(17, 17, 17, 0.08);
}

.toolbar-actions {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
}

.toolbar-pill.is-credit {
  background: rgba(28, 25, 23, 0.88);
  color: #faf7f2;
}

.toolbar-pill.is-credit:hover {
  background: #1c1917;
  color: #fffdf9;
}

.toolbar-pill__dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: rgba(255, 253, 249, 0.28);
  box-shadow: inset 0 0 0 3px rgba(255, 253, 249, 0.55);
  flex-shrink: 0;
}

.toolbar-pill.is-active .toolbar-pill__dot {
  background: #fffdf9;
  box-shadow: inset 0 0 0 3px rgba(28, 25, 23, 0.35);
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
  background: rgba(28, 25, 23, 0.06);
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
  transition: background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
}

.tier-btn:hover:not(:disabled) {
  color: var(--pricing-ink);
}

.tier-btn.active {
  background: #fffdf9;
  color: var(--pricing-ink);
  box-shadow: 0 1px 3px rgba(28, 25, 23, 0.08);
}

.tier-btn:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

/* 列式套餐矩阵：无卡片边框 / 阴影 / 圆角底 */
.plan-matrix {
  position: relative;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0;
  align-items: stretch;
  min-height: 480px;
  margin-bottom: 72px;
  border-top: 1px solid var(--pricing-line);
}

.plan-col {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 480px;
  padding: 28px 20px 8px;
  background: transparent;
  border: none;
  border-right: 1px solid var(--pricing-line);
  box-shadow: none;
  border-radius: 0;
}

.plan-col:last-child {
  border-right: none;
}

.plan-col.is-recommended {
  background: rgba(28, 25, 23, 0.03);
}

.plan-col.is-empty {
  opacity: 0.72;
}

.plan-col__head {
  padding-bottom: 20px;
  margin-bottom: 4px;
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
  font-size: 22px;
  font-weight: 800;
  letter-spacing: -0.02em;
  font-family: "Space Grotesk", "PingFang SC", sans-serif;
}

.plan-col__badge {
  display: inline-flex;
  padding: 3px 10px;
  border-radius: 999px;
  background: #111;
  color: #fff;
  font-size: 11px;
  font-weight: 700;
}

.plan-col__desc {
  margin: 0 0 18px;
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
  font-size: 36px;
  font-weight: 800;
  letter-spacing: -0.04em;
  line-height: 1;
  font-family: "Space Grotesk", sans-serif;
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
  margin-bottom: 16px;
}

.price-original {
  font-size: 13px;
  color: rgba(28, 25, 23, 0.4);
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
  background: rgba(28, 25, 23, 0.08);
  color: var(--pricing-ink);
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.buy-btn:hover:not(:disabled) {
  background: rgba(28, 25, 23, 0.14);
}

.buy-btn.is-primary {
  background: #111;
  color: #fff;
}

.buy-btn.is-primary:hover:not(:disabled) {
  background: #000;
}

.buy-btn:disabled {
  opacity: 0.5;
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
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1;
  font-family: "Space Grotesk", sans-serif;
  color: var(--pricing-ink);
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
  content: "(";
}

.gift-quota__note::after {
  content: ")";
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
  color: rgba(28, 25, 23, 0.78);
  line-height: 1.3;
}

.plan-col__features {
  list-style: none;
  margin: 0;
  padding: 8px 0 16px;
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
  border-bottom: 1px solid rgba(28, 25, 23, 0.06);
  font-size: 13px;
  font-weight: 600;
  color: rgba(28, 25, 23, 0.78);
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
  background: rgba(17, 17, 17, 0.08);
  color: #111;
}

.credit-market {
  --pricing-ink: #111111;
  --pricing-muted: #666666;
  --pricing-line: #e8e8e8;
  --pricing-card: #f7f7f7;
  --pricing-accent: #111111;

  position: fixed;
  inset: 0;
  z-index: 1800;
  overflow: auto;
  background: #f3f3f3;
  color: var(--pricing-ink);
}

.credit-market__panel {
  max-width: 1360px;
  min-height: 100%;
  margin: 0 auto;
  padding: 40px 28px 72px;
}

.credit-market__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 28px;
}

.credit-market__title {
  margin: 0 0 8px;
  font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  font-size: clamp(26px, 3.4vw, 32px);
  font-weight: 700;
  letter-spacing: -0.02em;
}

.credit-market__desc {
  margin: 0;
  max-width: 720px;
  color: #64748b;
  font-size: 14px;
  line-height: 1.65;
}

.credit-market__close {
  flex-shrink: 0;
  min-height: 40px;
  padding: 0 16px;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.9);
  color: #334155;
  font-size: 13px;
  font-weight: 650;
  cursor: pointer;
}

.credit-market__close:hover {
  background: #fff;
  border-color: #94a3b8;
}

.credit-market__lock {
  margin: 0 4px 18px;
  color: #666;
  font-size: 13px;
  line-height: 1.6;
}

.credit-market__empty {
  margin: 48px 0 0;
  text-align: center;
  color: #94a3b8;
  font-size: 14px;
  font-weight: 600;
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
  color: #666;
}

.credit-pack-panel {
  margin-top: 8px;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  background: #f7f7f7;
  border-radius: 28px;
  overflow: hidden;
  border: 1px solid #ececec;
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

.credit-market .buy-btn {
  height: 44px;
  margin-top: 0;
  padding: 0 16px;
  font-size: 15px;
  font-weight: 650;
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
  box-shadow: 0 4px 10px rgba(225, 29, 72, 0.22);
}

.credit-pack-quota,
.credit-pack-rate {
  margin: 0;
  color: #111;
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
  color: #666;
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

.credit-market .buy-btn.is-locked {
  background: #e5e5e5;
  color: #9a9a9a;
  cursor: pointer;
}

.credit-market .buy-btn.is-locked:hover {
  background: #e5e5e5;
}

.empty-packages {
  text-align: center;
  margin: -40px 0 48px;
  color: var(--pricing-muted);
  font-size: 14px;
  font-weight: 600;
}

.compare-section {
  margin-top: 8px;
  padding: 8px 0 0;
  border: none;
  border-radius: 0;
  background: transparent;
}

.compare-title {
  margin: 0 0 24px;
  text-align: center;
  font-size: 22px;
  font-weight: 800;
  letter-spacing: -0.02em;
  font-family: "Space Grotesk", "PingFang SC", sans-serif;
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
  padding: 14px 12px;
  text-align: center;
  border-bottom: 1px solid var(--pricing-line);
  font-size: 14px;
  vertical-align: top;
  word-break: break-word;
  overflow-wrap: anywhere;
}

.compare-table thead th {
  font-weight: 750;
  color: var(--pricing-ink);
}

.compare-table tbody th {
  text-align: left;
  font-weight: 650;
  color: rgba(28, 25, 23, 0.82);
}

.compare-table .is-current {
  background: rgba(17, 17, 17, 0.05);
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
  color: rgba(28, 25, 23, 0.82);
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
  color: rgba(28, 25, 23, 0.28);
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
  background: rgba(247, 247, 244, 0.72);
  pointer-events: none;
}

.skeleton-col {
  pointer-events: none;
}

.skeleton-line,
.skeleton-btn {
  border-radius: 8px;
  background: linear-gradient(
    90deg,
    rgba(28, 25, 23, 0.06) 25%,
    rgba(28, 25, 23, 0.12) 37%,
    rgba(28, 25, 23, 0.06) 63%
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

.skeleton-price {
  width: 48%;
  height: 34px;
  margin-bottom: 18px;
}

.skeleton-short {
  width: 58%;
}

.skeleton-btn {
  height: 42px;
  margin: 8px 0 18px;
  border-radius: 999px;
}

@keyframes skeleton-shimmer {
  0% {
    background-position: 100% 50%;
  }
  100% {
    background-position: 0 50%;
  }
}

@media (max-width: 1100px) {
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
    min-height: 420px;
  }

  .plan-col {
    min-height: 420px;
  }

  .plan-col:nth-child(2n) {
    border-right: none;
  }

  .plan-col:nth-child(n + 3) {
    border-top: 1px solid var(--pricing-line);
  }
}

@media (max-width: 960px) {
  .pricing-page {
    padding-top: 72px;
    padding-bottom: 64px;
    background:
      radial-gradient(ellipse 90% 40% at 50% 0%, rgba(17, 17, 17, 0.05), transparent 55%),
      linear-gradient(180deg, #f6f5f2 0%, #f1f0ec 100%);
  }

  .pricing-container {
    padding: 28px 18px 64px;
  }

  .pricing-hero {
    margin-bottom: 22px;
  }

  .pricing-title {
    font-size: 26px;
    letter-spacing: -0.02em;
  }

  .pricing-subtitle {
    font-size: 13px;
    line-height: 1.5;
    padding: 0 8px;
  }

  .plan-toolbar {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
    margin-bottom: 28px;
  }

  /* 移动端隐藏：会员计划 / 采购咨询 */
  .toolbar-pill.is-plan,
  .toolbar-pill.is-action {
    display: none;
  }

  .toolbar-actions {
    width: 100%;
  }

  .toolbar-pill.is-credit {
    width: 100%;
  }

  .tier-switch {
    width: 100%;
    justify-self: stretch;
    padding: 3px;
    background: rgba(28, 25, 23, 0.07);
  }

  .credit-market__panel {
    padding: 28px 16px 56px;
  }

  .credit-market__header {
    flex-direction: column;
  }

  .credit-tier__header {
    grid-template-columns: 1fr;
    gap: 6px;
  }

  .credit-pack-panel {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .credit-pack-card:nth-child(5n),
  .credit-pack-card:last-child {
    border-right: 1px solid var(--pricing-line);
  }

  .credit-pack-card:nth-child(2n),
  .credit-pack-card:last-child {
    border-right: none;
  }

  .tier-btn {
    padding: 11px 10px;
    font-size: 13px;
  }

  .plan-matrix {
    margin-bottom: 40px;
    border-top: none;
    gap: 12px;
  }

  .compare-section {
    padding: 0;
  }

  .compare-title {
    font-size: 18px;
    margin-bottom: 16px;
  }
}

@media (max-width: 640px) {
  .pricing-container {
    padding: 20px 16px 56px;
  }

  .pricing-hero {
    margin-bottom: 18px;
  }

  .pricing-title {
    font-size: 24px;
  }

  .plan-toolbar {
    margin-bottom: 20px;
  }

  .plan-matrix {
    grid-template-columns: 1fr;
    min-height: 0;
    gap: 0;
    border-radius: 14px;
    border: 1px solid var(--pricing-line);
    background: rgba(255, 255, 255, 0.55);
    overflow: hidden;
  }

  .plan-col {
    min-height: 0;
    border-right: none;
    border-top: 1px solid var(--pricing-line);
    padding: 22px 18px 18px;
  }

  .plan-col:first-child {
    border-top: none;
  }

  .plan-col.is-recommended {
    background: rgba(28, 25, 23, 0.035);
  }

  .plan-col__head {
    padding-bottom: 16px;
  }

  .plan-col__name {
    font-size: 19px;
  }

  .plan-col__desc {
    margin-bottom: 14px;
    min-height: 0;
    font-size: 13px;
  }

  .price-amount {
    font-size: 30px;
  }

  .buy-btn {
    margin-top: 10px;
    min-height: 44px;
    padding: 12px 16px;
    font-size: 15px;
  }

  .plan-col__row {
    padding: 12px 0;
  }

  .plan-col__features {
    padding-bottom: 4px;
  }

  .plan-col__features li {
    padding: 9px 0;
    font-size: 13px;
  }

  .compare-table-wrap {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    border-radius: 12px;
    border: 1px solid var(--pricing-line);
    background: rgba(255, 255, 255, 0.55);
  }

  .compare-table {
    min-width: 640px;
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
}
</style>
