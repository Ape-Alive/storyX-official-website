/** 全站页脚配置（备案号请按实际工信部信息填写） */

export const footerBrand = {
  name: '绘火AI',
  company: '杭州慧火传媒科技有限责任公司',
  tagline: 'AI 影视创作工作台',
  email: 'huihuo@huihuomedia.cn',
}

/** 网站 ICP 备案号；为空时仅展示公司名与版权 */
export const footerIcp = {
  number: '浙ICP备2026107812号-1',
  url: 'https://beian.miit.gov.cn/',
}

/** 网站公安备案号；为空时不展示 */
export const footerGongan = {
  number: '浙公网安备33010802015099号',
  url: 'https://beian.mps.gov.cn/#/query/webSearch?code=33010802015099',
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
      { label: '联系支持', href: 'mailto:huihuo@huihuomedia.cn' },
      { label: '控制台', to: '/dashboard/usage' },
    ],
  },
  {
    title: '关于',
    links: [
      {
        label: '用户协议',
        to: '/docs?tab=cmxcu4kgh000xjp1f89af8tn3&doc=cmxfyikem001d10qxjtdl0ij1',
      },
      {
        label: '隐私政策',
        to: '/docs?tab=cmxcu4kgh000xjp1f89af8tn3&doc=cmxfyj61u001f10qxpddvj8hm',
      },
      { label: '版权声明', href: '#' },
    ],
  },
]
