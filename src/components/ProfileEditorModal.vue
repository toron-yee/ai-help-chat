<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import BaseModal from '@/components/BaseModal.vue'
import type { ProfilePayload } from '@/types/ai'

const props = defineProps<{
  open: boolean
  loading: boolean
  profileMissing: boolean
  modelValue: ProfilePayload
}>()

const emit = defineEmits<{
  close: []
  save: [payload: ProfilePayload]
}>()

const genderOptions = ['未知', '男', '女'] as const
const personalityOptions = [
  '理性冷静，遇到问题会先分析再表达',
  '外向直接，情绪和态度都比较明显',
  '温和细腻，比较会照顾别人的感受',
  '幽默随性，聊天不喜欢太端着',
  '慢热克制，熟了之后才会放开一点',
] as const
const hobbiesOptions = [
  '读书、写作、研究效率工具',
  '旅行、拍照、到处吃点新鲜东西',
  '健身、跑步、户外活动',
  '电影、音乐、刷展览',
  '折腾数码产品、AI 工具和新技术',
] as const

const form = reactive<ProfilePayload>({
  name: '',
  gender: '未知',
  age: null,
  personality: '',
  hobbies: '',
  occupation: '',
  remarks: '',
})

const selectedPersonalityTemplate = computed({
  get: () => personalityOptions.find((option) => option === form.personality) ?? '',
  set: (value: string) => {
    form.personality = value
  },
})
const selectedHobbiesTemplate = computed({
  get: () => hobbiesOptions.find((option) => option === form.hobbies) ?? '',
  set: (value: string) => {
    form.hobbies = value
  },
})

watch(
  () => props.open,
  (open) => {
    if (!open) {
      return
    }

    form.name = props.modelValue.name
    form.gender = props.modelValue.gender?.trim() || '未知'
    form.age = props.modelValue.age ?? null
    form.personality = props.modelValue.personality ?? ''
    form.hobbies = props.modelValue.hobbies ?? ''
    form.occupation = props.modelValue.occupation ?? ''
    form.remarks = props.modelValue.remarks ?? ''
  },
  { immediate: true },
)

function handleSubmit() {
  emit('save', {
    name: form.name.trim(),
    gender: form.gender || '未知',
    age: form.age ?? null,
    personality: form.personality?.trim() || undefined,
    hobbies: form.hobbies?.trim() || undefined,
    occupation: form.occupation?.trim() || undefined,
    remarks: form.remarks?.trim() || undefined,
  })
}
</script>

<template>
  <BaseModal
    :open="open"
    :title="profileMissing ? '创建个人资料' : '编辑个人资料'"
    description="建议还是填一下，不然 AI 只能自由发挥，有时候容易跑偏。"
    confirm-text="保存资料"
    :loading="loading"
    @close="emit('close')"
    @confirm="handleSubmit"
  >
    <div class="profile-form">
      <div class="profile-grid">
        <label class="profile-field">
          <span>名称</span>
          <input v-model="form.name" type="text" maxlength="50" placeholder="比如：赛博小助手" />
        </label>

        <label class="profile-field">
          <span>性别</span>
          <select v-model="form.gender">
            <option v-for="option in genderOptions" :key="option" :value="option">
              {{ option }}
            </option>
          </select>
        </label>

        <label class="profile-field">
          <span>年龄</span>
          <input v-model.number="form.age" type="number" min="0" max="150" placeholder="可选" />
        </label>

        <label class="profile-field">
          <span>职业</span>
          <input v-model="form.occupation" type="text" maxlength="100" placeholder="比如：产品经理" />
        </label>
      </div>

      <label class="profile-field">
        <span>性格</span>
        <div class="profile-combo">
          <select v-model="selectedPersonalityTemplate">
            <option value="">选择性格模板</option>
            <option v-for="option in personalityOptions" :key="option" :value="option">
              {{ option }}
            </option>
          </select>
          <input
            v-model="form.personality"
            type="text"
            maxlength="100"
            placeholder="比如：理性、直接、会主动拆解问题"
          />
        </div>
      </label>

      <label class="profile-field">
        <span>爱好</span>
        <div class="profile-combo">
          <select v-model="selectedHobbiesTemplate">
            <option value="">选择爱好模板</option>
            <option v-for="option in hobbiesOptions" :key="option" :value="option">
              {{ option }}
            </option>
          </select>
          <input
            v-model="form.hobbies"
            type="text"
            maxlength="200"
            placeholder="比如：读书、旅行、研究效率工具"
          />
        </div>
      </label>

      <label class="profile-field">
        <span>备注</span>
        <textarea
          v-model="form.remarks"
          rows="4"
          maxlength="500"
          placeholder="比如：讨厌空话，回答要直接一点"
        />
      </label>
    </div>
  </BaseModal>
</template>

<style scoped>
.profile-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.profile-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.profile-field {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.profile-field span {
  font-size: 14px;
  font-weight: 700;
  color: #1d2129;
}

.profile-field input,
.profile-field select,
.profile-field textarea {
  width: 100%;
  border: 1px solid rgba(139, 152, 180, 0.28);
  border-radius: 16px;
  background: rgba(247, 249, 255, 0.92);
  padding: 13px 16px;
  font: inherit;
  color: #1d2129;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.profile-field textarea {
  resize: vertical;
}

.profile-combo {
  display: grid;
  grid-template-columns: minmax(0, 180px) minmax(0, 1fr);
  gap: 10px;
}

.profile-field input:focus,
.profile-field select:focus,
.profile-field textarea:focus {
  outline: none;
  border-color: rgba(22, 93, 255, 0.45);
  box-shadow: 0 0 0 4px rgba(22, 93, 255, 0.12);
}

@media (max-width: 768px) {
  .profile-grid,
  .profile-combo {
    grid-template-columns: 1fr;
  }
}
</style>
