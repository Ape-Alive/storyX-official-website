/** 全站页脚配置（备案号请按实际工信部信息填写） */

export const footerBrand = {
  name: '绘火AI',
  company: '杭州慧火传媒科技有限责任公司',
  tagline: 'AI 影视创作工作台',
  email: 'vip@huihuo.ai',
}

/** 网站 ICP 备案号；为空时仅展示公司名与版权 */
export const footerIcp = {
  number: '浙ICP备2026107812号-1',
  url: 'https://beian.miit.gov.cn/',
}

export const footerColumns = [
  {
    title: '产品',
    links: [
      { label: '首页', to: '/' },
      { label: '制作流程', to: '/workflow' },
      { label: '资源中心', to: '/resources' },
      { label: '定价', to: '/pricing' },
      { label: '开放文档', to: '/docs' },
    ],
  },
  {
    title: '帮助中心',
    links: [
      { label: '使用文档', to: '/docs' },
      { label: '常见问题', to: '/docs' },
      { label: '联系支持', href: 'mailto:vip@huihuo.ai' },
      { label: '控制台', to: '/dashboard/usage' },
    ],
  },
  {
    title: '关于',
    links: [
      { label: '用户协议', href: '#' },
      { label: '隐私政策', href: '#' },
      { label: '版权声明', href: '#' },
      { label: '下载客户端', to: '/pricing' },
    ],
  },
]
