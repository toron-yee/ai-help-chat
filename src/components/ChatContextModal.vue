<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import BaseModal from '@/components/BaseModal.vue'
import type { ChatContextPayload, ChatContextSection } from '@/types/ai'

const props = defineProps<{
  open: boolean
  loading: boolean
  section: ChatContextSection
  modelValue: ChatContextPayload
}>()

const emit = defineEmits<{
  close: []
  save: [payload: ChatContextPayload]
}>()

const genderOptions = ['未知', '男', '女'] as const
const relationshipOptions = ['朋友', '同事', '同学', '暧昧对象', '刚认识', '恋人', '损友'] as const
const atmosphereOptions = [
  '轻松自然一点，像日常聊天，不要太端着',
  '可以带点暧昧感，但别太冲，慢慢拉近',
  '礼貌克制一些，保持分寸感，不要冒犯',
  '真诚走心一点，像认真了解对方，不油腻',
  '轻松带点幽默，聊天别太平，适当有来回感',
] as const
const toneOptions = [
  '像微信真实聊天，短句一点，别太书面',
  '温柔一点，像在认真接对方的话，但别太腻',
  '带一点俏皮感，偶尔能逗一下，但别硬撩',
  '直接一点，少绕弯，但语气别生硬',
  '高情商一点，多顺着对方情绪回应，少自说自话',
] as const
const goalOptions = [
  '先把话题聊顺，让对方愿意继续接话',
  '慢慢拉近关系，增加一点熟悉感和亲近感',
  '把聊天自然延长，别太快冷场',
  '找机会埋下下次继续聊的话题',
  '如果氛围合适，顺势把话题带到见面或邀约',
] as const
const activeSection = ref<ChatContextSection>('target')

const form = reactive<Required<ChatContextPayload>>({
  targetName: '',
  targetGender: '未知',
  targetIntro: '',
  relationship: '',
  chatAtmosphere: '',
  toneTemplate: '',
  goalDirection: '',
})

const sectionMeta = {
  target: {
    title: '对方信息',
    description: '把对方是谁先说清楚，AI 才不至于闭眼乱猜。',
    icon: 'user' as const,
  },
  atmosphere: {
    title: '聊天氛围',
    description: '定一下这轮聊天的空气感，是轻松、暧昧、克制还是正式。',
    icon: 'sparkles' as const,
  },
  tone: {
    title: '语气模板',
    description: '告诉 AI 该怎么说，短句、俏皮、温柔还是干脆。',
    icon: 'fileText' as const,
  },
  goal: {
    title: '目标方向',
    description: '这轮聊天想往哪推，是拉近关系、延长对话还是自然邀约。',
    icon: 'target' as const,
  },
}

const currentMeta = computed(() => sectionMeta[activeSection.value])
const selectedRelationshipTemplate = computed({
  get: () => relationshipOptions.find((option) => option === form.relationship) ?? '',
  set: (value: string) => {
    form.relationship = value
  },
})
const selectedAtmosphereTemplate = computed({
  get: () => atmosphereOptions.find((option) => option === form.chatAtmosphere) ?? '',
  set: (value: string) => {
    form.chatAtmosphere = value
  },
})
const selectedToneTemplate = computed({
  get: () => toneOptions.find((option) => option === form.toneTemplate) ?? '',
  set: (value: string) => {
    form.toneTemplate = value
  },
})
const selectedGoalTemplate = computed({
  get: () => goalOptions.find((option) => option === form.goalDirection) ?? '',
  set: (value: string) => {
    form.goalDirection = value
  },
})

watch(
  () => [props.open, props.section, props.modelValue] as const,
  ([open, section]) => {
    if (!open) {
      return
    }

    activeSection.value = section
    form.targetName = props.modelValue.targetName ?? ''
    form.targetGender = props.modelValue.targetGender?.trim() || '未知'
    form.targetIntro = props.modelValue.targetIntro ?? ''
    form.relationship = props.modelValue.relationship ?? ''
    form.chatAtmosphere = props.modelValue.chatAtmosphere ?? ''
    form.toneTemplate = props.modelValue.toneTemplate ?? ''
    form.goalDirection = props.modelValue.goalDirection ?? ''
  },
  { immediate: true, deep: true },
)

function handleSubmit() {
  emit('save', {
    targetName: form.targetName.trim() || undefined,
    targetGender: form.targetGender,
    targetIntro: form.targetIntro.trim() || undefined,
    relationship: form.relationship.trim() || undefined,
    chatAtmosphere: form.chatAtmosphere.trim() || undefined,
    toneTemplate: form.toneTemplate.trim() || undefined,
    goalDirection: form.goalDirection.trim() || undefined,
  })
}
</script>

<template>
  <BaseModal
    :open="open"
    title="聊天辅助设置"
    :description="currentMeta.description"
    confirm-text="保存设置"
    :loading="loading"
    @close="emit('close')"
    @confirm="handleSubmit"
  >
    <div class="context-modal">
      <div class="context-tabs">
        <button
          v-for="(meta, key) in sectionMeta"
          :key="key"
          class="context-tab"
          :class="{ 'context-tab--active': activeSection === key }"
          type="button"
          @click="activeSection = key as ChatContextSection"
        >
          <AppIcon :name="meta.icon" :size="16" />
          <span>{{ meta.title }}</span>
        </button>
      </div>

      <div v-if="activeSection === 'target'" class="context-stack">
        <div class="context-grid">
          <label class="context-field">
            <span>对方名称</span>
            <input v-model="form.targetName" type="text" maxlength="50" placeholder="比如：小雨" />
          </label>

          <label class="context-field">
            <span>对方性别</span>
            <select v-model="form.targetGender">
              <option v-for="option in genderOptions" :key="option" :value="option">
                {{ option }}
              </option>
            </select>
          </label>
        </div>

        <label class="context-field">
          <span>关系</span>
          <div class="context-combo">
            <select v-model="selectedRelationshipTemplate">
              <option value="">选择关系模板</option>
              <option v-for="option in relationshipOptions" :key="option" :value="option">
                {{ option }}
              </option>
            </select>
            <input
              v-model="form.relationship"
              type="text"
              maxlength="50"
              placeholder="比如：朋友、暧昧对象、刚认识"
            />
          </div>
        </label>

        <label class="context-field">
          <span>简介</span>
          <textarea
            v-model="form.targetIntro"
            rows="4"
            maxlength="500"
            placeholder="比如：慢热一点，喜欢旅行、拍照，不太吃油腻话术。"
          />
        </label>
      </div>

      <div v-else-if="activeSection === 'atmosphere'" class="context-stack">
        <label class="context-field">
          <span>聊天氛围</span>
          <div class="context-combo context-combo--stack">
            <select v-model="selectedAtmosphereTemplate">
              <option value="">选择氛围模板</option>
              <option v-for="option in atmosphereOptions" :key="option" :value="option">
                {{ option }}
              </option>
            </select>
            <textarea
              v-model="form.chatAtmosphere"
              rows="5"
              maxlength="300"
              placeholder="比如：轻松自然一点，可以带点暧昧，但别太冲。"
            />
          </div>
        </label>
      </div>

      <div v-else-if="activeSection === 'tone'" class="context-stack">
        <label class="context-field">
          <span>语气模板</span>
          <div class="context-combo context-combo--stack">
            <select v-model="selectedToneTemplate">
              <option value="">选择语气模板</option>
              <option v-for="option in toneOptions" :key="option" :value="option">
                {{ option }}
              </option>
            </select>
            <textarea
              v-model="form.toneTemplate"
              rows="5"
              maxlength="300"
              placeholder="比如：像微信短句聊天，别太书面，偶尔带点俏皮。"
            />
          </div>
        </label>
      </div>

      <div v-else class="context-stack">
        <label class="context-field">
          <span>目标方向</span>
          <div class="context-combo context-combo--stack">
            <select v-model="selectedGoalTemplate">
              <option value="">选择目标模板</option>
              <option v-for="option in goalOptions" :key="option" :value="option">
                {{ option }}
              </option>
            </select>
            <textarea
              v-model="form.goalDirection"
              rows="5"
              maxlength="300"
              placeholder="比如：先顺着聊开，再自然把话题往下次见面带。"
            />
          </div>
        </label>
      </div>
    </div>
  </BaseModal>
</template>

<style scoped>
.context-modal {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.context-tabs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.context-tab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border-radius: 14px;
  background: rgba(237, 242, 252, 0.9);
  padding: 12px 14px;
  font-size: 14px;
  font-weight: 700;
  color: #4e5969;
  cursor: pointer;
}

.context-tab--active {
  background: linear-gradient(135deg, #165dff, #3b82f6);
  color: #fff;
  box-shadow: 0 16px 28px rgba(22, 93, 255, 0.18);
}

.context-stack {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.context-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.context-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.context-field span {
  font-size: 13px;
  font-weight: 700;
  color: #1d2129;
}

.context-field input,
.context-field select,
.context-field textarea {
  width: 100%;
  border: 1px solid rgba(139, 152, 180, 0.28);
  border-radius: 14px;
  background: rgba(247, 249, 255, 0.92);
  padding: 12px 14px;
  font: inherit;
  color: #1d2129;
}

.context-field textarea {
  resize: vertical;
}

.context-combo {
  display: grid;
  grid-template-columns: minmax(0, 160px) minmax(0, 1fr);
  gap: 10px;
}

.context-combo--stack {
  grid-template-columns: 1fr;
}

.context-field input:focus,
.context-field select:focus,
.context-field textarea:focus {
  outline: none;
  border-color: rgba(22, 93, 255, 0.45);
  box-shadow: 0 0 0 4px rgba(22, 93, 255, 0.12);
}

@media (max-width: 768px) {
  .context-tabs,
  .context-grid,
  .context-combo {
    grid-template-columns: 1fr;
  }
}
</style>
