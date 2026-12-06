<template>
  <footer class="site-footer" :class="{ 'is-compact': compact }">
    <div class="site-footer__inner">
      <div class="site-footer__row">
        <router-link to="/" class="site-footer__brand">
          <img src="/icon.svg" alt="" class="site-footer__mark" />
          <span>{{ brand.name }}</span>
        </router-link>

        <nav class="site-footer__nav" aria-label="页脚导航">
          <template v-for="(link, index) in flatLinks" :key="link.label">
            <span v-if="index > 0" class="site-footer__sep" aria-hidden="true" />
            <router-link
              v-if="link.to"
              :to="link.to"
              class="site-footer__link"
            >
              {{ link.label }}
            </router-link>
            <a
              v-else
              class="site-footer__link"
              :href="link.href || '#'"
              :target="link.href?.startsWith('http') ? '_blank' : undefined"
              :rel="link.href?.startsWith('http') ? 'noopener noreferrer' : undefined"
            >
              {{ link.label }}
            </a>
          </template>
        </nav>
      </div>

      <div class="site-footer__cred">
        <p class="site-footer__copy">
          © {{ year }} {{ brand.company }}
        </p>
        <div class="site-footer__aside">
          <a class="site-footer__quiet" :href="`mailto:${brand.email}`">
            {{ brand.email }}
          </a>
          <a
            v-if="icp.number"
            class="site-footer__quiet"
            :href="icp.url"
            target="_blank"
            rel="noopener noreferrer"
          >
            {{ icp.number }}
          </a>
        </div>
      </div>
    </div>
  </footer>
</template>

<script setup>
import { computed } from 'vue'
import { footerBrand, footerColumns, footerIcp } from '@/config/footer'

defineProps({
  compact: { type: Boolean, default: false },
})

const brand = footerBrand
const icp = footerIcp
const year = new Date().getFullYear()

/** 压成一行：产品入口 + 帮助/关于各取关键项，避免三列说明书感 */
const flatLinks = computed(() => {
  const product = footerColumns.find((c) => c.title === '产品')?.links || []
  const help = footerColumns.find((c) => c.title === '帮助中心')?.links || []
  const about = footerColumns.find((c) => c.title === '关于')?.links || []
  return [
    ...product,
    help.find((l) => l.label === '使用文档') || help[0],
    help.find((l) => l.label === '联系支持'),
    about.find((l) => l.label === '用户协议'),
    about.find((l) => l.label === '隐私政策'),
  ].filter(Boolean)
})
</script>

<style scoped>
.site-footer {
  --ink: #f5f2ec;
  --mute: rgba(245, 242, 236, 0.62);
  --faint: rgba(245, 242, 236, 0.4);
  --line: rgba(245, 242, 236, 0.12);

  position: relative;
  z-index: 5;
  margin-top: 0;
  min-height: 168px;
  box-sizing: border-box;
  padding: 48px 28px 28px;
  display: flex;
  align-items: flex-end;
  background: #000000;
  color: var(--ink);
}

.site-footer.is-compact {
  min-height: 128px;
  padding: 32px 20px 20px;
}

.site-footer__inner {
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
}

.site-footer__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px 32px;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--line);
}

.site-footer__brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
  text-decoration: none;
  color: var(--ink);
  font-family: 'Space Grotesk', 'PingFang SC', sans-serif;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.site-footer__mark {
  width: 22px;
  height: 22px;
  border-radius: 6px;
  object-fit: contain;
  display: block;
}

.site-footer__nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 0;
}

.site-footer__sep {
  width: 3px;
  height: 3px;
  margin: 0 12px;
  border-radius: 50%;
  background: var(--faint);
  flex-shrink: 0;
}

.site-footer__link {
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 13px;
  font-weight: 500;
  color: var(--mute);
  text-decoration: none;
  white-space: nowrap;
  transition: color 0.15s ease;
}

.site-footer__link:hover {
  color: var(--ink);
}

.site-footer__cred {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px 20px;
  padding-top: 14px;
}

.site-footer__copy {
  margin: 0;
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 12px;
  color: var(--faint);
}

.site-footer__aside {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
}

.site-footer__quiet {
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 12px;
  color: var(--faint);
  text-decoration: none;
  transition: color 0.15s ease;
}

.site-footer__quiet:hover {
  color: var(--ink);
}

@media (max-width: 900px) {
  .site-footer {
    min-height: 156px;
    padding: 36px 16px calc(20px + 64px + env(safe-area-inset-bottom, 0px));
  }

  .site-footer.is-compact {
    min-height: 120px;
    padding: 24px 16px calc(16px + env(safe-area-inset-bottom, 0px));
  }

  .site-footer__row {
    flex-direction: column;
    align-items: flex-start;
    gap: 14px;
  }

  .site-footer__nav {
    justify-content: flex-start;
  }

  .site-footer__cred {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
