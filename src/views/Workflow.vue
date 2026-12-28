<template>
  <div class="workflow-page">
    <section
      class="workflow-hero"
      :style="{ '--hero-banner': `url('${BANNER_IMAGE}')` }"
    >
      <p class="workflow-hero__eyebrow">制作流程</p>
      <h1 class="workflow-hero__title">让故事能看，也能听</h1>
      <p class="workflow-hero__desc">
        内容、分镜、角色、镜头、画布和声音，都在绘火里接上。每一步看得见，也改得动，做完一个还想做下一个。
      </p>
    </section>

    <div class="workflow-list">
      <section
        v-for="(phase, index) in phases"
        :key="phase.id"
        class="workflow-phase"
        :class="{ 'is-reverse': index % 2 === 1 }"
      >
        <div class="workflow-phase__copy">
          <p class="workflow-phase__index">{{ phase.index }}</p>
          <h2 class="workflow-phase__title">{{ phase.title }}</h2>
          <p
            v-for="(paragraph, pIndex) in phase.paragraphs"
            :key="pIndex"
            class="workflow-phase__desc"
          >
            {{ paragraph }}
          </p>
        </div>
        <div class="workflow-phase__visual">
          <img
            class="workflow-phase__image"
            :src="phase.image"
            :alt="phase.title"
            loading="lazy"
            decoding="async"
          />
          <span class="workflow-phase__visual-tag">{{ phase.tag }}</span>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { BANNER_IMAGE, WORKFLOW_IMAGES } from '@/config/cdn'

const phases = [
  {
    id: 'story',
    index: '01',
    title: '先把故事放进内容中心',
    paragraphs: [
      '小说、剧本、商业短片，直接开写，或导入 TXT、EPUB。',
      '故事剧情和品牌宣传都能从文字起步。创意有了落点，后面的分镜、角色和镜头才接得上。',
    ],
    tag: '内容中心',
    image: WORKFLOW_IMAGES.storyWriting,
  },
  {
    id: 'style',
    index: '02',
    title: '一次定下整部作品的气质',
    paragraphs: [
      '从风格库挑选，或上传参考图识别画风。风格、模型和生成策略一次设定。',
      '角色、场景、镜头图和视频都沿同一套美学往下走，整片看起来像同一部作品。',
    ],
    tag: '生产基础设定',
    image: WORKFLOW_IMAGES.visualDirection,
  },
  {
    id: 'storyboard',
    index: '03',
    title: '把长文拆成可以开拍的分镜',
    paragraphs: [
      'AI 把故事整理成幕、场景与镜头，画面、运镜、情绪和对白一目了然。',
      '你可以逐段审阅和改写，分镜跟着你的判断走，长篇也能按章节继续推进。',
    ],
    tag: '内容结构化',
    image: WORKFLOW_IMAGES.storyboard,
  },
  {
    id: 'assets',
    index: '04',
    title: '先给角色和世界定妆',
    paragraphs: [
      '角色、道具可以建模，也能对话创建、批量出图，再绑定造型与声线。',
      '服饰和道具会留在资产库里。同一张脸、同一套造型，会在后面的镜头里继续出现。',
    ],
    tag: '资产建模',
    image: WORKFLOW_IMAGES.assetCreation,
  },
  {
    id: 'generate',
    index: '05',
    title: '按场景做出画面、镜头和声音',
    paragraphs: [
      '场景图、故事板、镜头视频和对白配音，沿着时间线往前推。',
      '单帧到二十五宫格，首尾帧自然衔接。改一镜、再生一镜，再预览整幕画面和声音。',
    ],
    tag: '音视频生成',
    image: WORKFLOW_IMAGES.avGeneration,
  },
  {
    id: 'canvas',
    index: '06',
    title: 'AI 画布，灵感来了就当场试',
    paragraphs: [
      '图片、视频、音频和文本节点自由连接，改图、圈涂、打光、多角度、三视图、全景和画质增强都能在画布上完成。',
      '主流程负责把片子往前推，画布负责把那个差一点的镜头救回来。试到满意，再回到作品里继续成片。',
    ],
    tag: 'AI 画布',
    image: WORKFLOW_IMAGES.drawCanvas,
  },
  {
    id: 'voice',
    index: '07',
    title: '智能语音，让角色真正开口',
    paragraphs: [
      '语音合成、声音复刻、AI 声音设计，系统音色和你的音色都能试听、筛选和管理。',
      '给角色绑上声线，对白才有辨识度。没有合适的声音时，录一段样本，或用一段文字设计一个新音色。',
    ],
    tag: '智能语音',
    image: WORKFLOW_IMAGES.intelligentVoice,
  },
]
</script>

<style scoped>
.workflow-page {
  min-height: 100vh;
  background:
    radial-gradient(ellipse at 20% 0%, rgba(17, 17, 17, 0.06), transparent 50%),
    radial-gradient(ellipse at 90% 20%, rgba(82, 82, 82, 0.06), transparent 45%),
    #f5f5f4;
  color: #1c1917;
  padding: 0 0 64px;
}

.workflow-hero {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  width: 100%;
  max-width: none;
  margin: 0 0 72px;
  min-height: 370px;
  padding: 115px 28px 71px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  border-radius: 0;
  border: 0;
  box-shadow: none;
  background:
    linear-gradient(180deg, rgba(250, 247, 242, 0.42), rgba(250, 247, 242, 0.58)),
    var(--hero-banner) center / cover no-repeat;
}

.workflow-hero__eyebrow {
  margin: 0 0 14px;
  font-family: 'Inter', sans-serif;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: rgba(28, 25, 23, 0.55);
}

.workflow-hero__title {
  margin: 0 0 18px;
  font-family: 'Space Grotesk', sans-serif;
  font-size: clamp(36px, 5vw, 56px);
  font-weight: 500;
  letter-spacing: -0.03em;
  line-height: 1.15;
  color: #1c1917;
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.35);
}

.workflow-hero__desc {
  margin: 0 auto;
  max-width: 640px;
  font-family: 'Inter', sans-serif;
  font-size: 16px;
  line-height: 1.75;
  color: rgba(28, 25, 23, 0.72);
}

.workflow-list {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 28px;
  display: flex;
  flex-direction: column;
  gap: 56px;
}

.workflow-phase {
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
  gap: 48px;
  align-items: center;
}

.workflow-phase.is-reverse .workflow-phase__copy {
  order: 2;
}

.workflow-phase.is-reverse .workflow-phase__visual {
  order: 1;
}

.workflow-phase__index {
  margin: 0 0 8px;
  font-family: 'Space Grotesk', sans-serif;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.16em;
  color: rgba(28, 25, 23, 0.35);
}

.workflow-phase__title {
  margin: 0 0 16px;
  font-family: 'Space Grotesk', sans-serif;
  font-size: clamp(28px, 3.5vw, 42px);
  font-weight: 500;
  letter-spacing: -0.02em;
  line-height: 1.2;
}

.workflow-phase__desc {
  margin: 0 0 12px;
  font-family: 'Inter', sans-serif;
  font-size: 15px;
  line-height: 1.8;
  color: rgba(28, 25, 23, 0.62);
  max-width: 460px;
}

.workflow-phase__desc:last-child {
  margin-bottom: 0;
}

.workflow-phase__visual {
  position: relative;
  overflow: hidden;
  border-radius: 28px;
  aspect-ratio: 16 / 10;
  background: rgba(255, 255, 255, 0.4);
  border: 1px solid rgba(28, 25, 23, 0.06);
  box-shadow: 0 18px 50px rgba(28, 25, 23, 0.06);
}

.workflow-phase__image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
  transform: scale(1);
  transition: transform 0.45s ease;
}

.workflow-phase__visual:hover .workflow-phase__image {
  transform: scale(1.06);
}

@media (prefers-reduced-motion: reduce) {
  .workflow-phase__image {
    transition: none;
  }

  .workflow-phase__visual:hover .workflow-phase__image {
    transform: none;
  }
}

.workflow-phase__visual-tag {
  position: absolute;
  left: 16px;
  bottom: 16px;
  padding: 8px 14px;
  border-radius: 999px;
  font-family: 'Inter', sans-serif;
  font-size: 12px;
  font-weight: 600;
  color: #faf7f2;
  background: rgba(28, 25, 23, 0.78);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

@media (max-width: 900px) {
  .workflow-page {
    padding: 0 0 48px;
  }

  .workflow-hero {
    margin-bottom: 48px;
    min-height: 270px;
    padding: 80px 16px 44px;
    border-radius: 0;
  }

  .workflow-list {
    padding: 0 16px;
  }

  .workflow-phase,
  .workflow-phase.is-reverse {
    grid-template-columns: 1fr;
    gap: 24px;
  }

  .workflow-phase.is-reverse .workflow-phase__copy,
  .workflow-phase.is-reverse .workflow-phase__visual {
    order: 0;
  }

  .workflow-phase__visual {
    aspect-ratio: 16 / 10;
  }
}
</style>
