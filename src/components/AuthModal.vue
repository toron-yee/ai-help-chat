<script setup lang="ts">
import { reactive, ref } from 'vue'
import BaseModal from '@/components/BaseModal.vue'
import type { LoginPayload, RegisterPayload } from '@/types/ai'

defineProps<{
  open: boolean
  loading: boolean
  sendingCode: boolean
  error: string
  notice: string
}>()

const emit = defineEmits<{
  close: []
  login: [payload: LoginPayload]
  register: [payload: RegisterPayload]
  sendCode: [email: string]
}>()

const mode = ref<'login' | 'register'>('login')

const loginForm = reactive({
  identifier: '',
  password: '',
})

const registerForm = reactive<RegisterPayload>({
  email: '',
  code: '',
  username: '',
  password: '',
  nickname: '',
  website: '',
  intro: '',
})

function handleConfirm() {
  if (mode.value === 'login') {
    const identifier = loginForm.identifier.trim()
    const payload: LoginPayload = {
      password: loginForm.password,
    }

    if (identifier.includes('@')) {
      payload.email = identifier
    } else {
      payload.username = identifier
    }

    emit('login', payload)
    return
  }

  emit('register', {
    email: registerForm.email.trim(),
    code: registerForm.code.trim(),
    username: registerForm.username.trim(),
    password: registerForm.password,
    nickname: registerForm.nickname.trim(),
    website: registerForm.website?.trim() || undefined,
    intro: registerForm.intro?.trim() || undefined,
  })
}

function handleLoginEnter() {
  if (mode.value !== 'login') {
    return
  }

  handleConfirm()
}
</script>

<template>
  <BaseModal
    :open="open"
    title="登录 / 注册"
    :description="
      mode === 'login'
        ? '未登录时点击头像会直接拉起这个弹窗。登录成功后，侧边栏底部就会切成你的真实头像和账户信息。'
        : '注册继续走邮箱验证码流程，后端已经支持，前端这里只负责把入口收干净。'
    "
    :confirm-text="mode === 'login' ? '登录' : '注册并登录'"
    :loading="loading"
    @close="emit('close')"
    @confirm="handleConfirm"
  >
    <div class="auth-shell">
      <div class="auth-tabs">
        <button
          class="auth-tab"
          :class="{ 'auth-tab--active': mode === 'login' }"
          type="button"
          @click="mode = 'login'"
        >
          登录
        </button>
        <button
          class="auth-tab"
          :class="{ 'auth-tab--active': mode === 'register' }"
          type="button"
          @click="mode = 'register'"
        >
          注册
        </button>
      </div>

      <div v-if="mode === 'login'" class="auth-form">
        <label class="auth-field">
          <span>邮箱或用户名</span>
          <input
            v-model="loginForm.identifier"
            type="text"
            placeholder="输入邮箱或用户名都行"
            @keydown.enter.prevent="handleLoginEnter"
          />
        </label>
        <label class="auth-field">
          <span>密码</span>
          <input
            v-model="loginForm.password"
            type="password"
            placeholder="请输入密码"
            @keydown.enter.prevent="handleLoginEnter"
          />
        </label>
      </div>

      <div v-else class="auth-form">
        <label class="auth-field">
          <span>邮箱</span>
          <input v-model="registerForm.email" type="email" placeholder="接收验证码用" />
        </label>

        <div class="auth-row">
          <label class="auth-field auth-field--grow">
            <span>验证码</span>
            <input v-model="registerForm.code" type="text" maxlength="6" placeholder="6 位验证码" />
          </label>
          <button
            class="auth-send-code"
            type="button"
            :disabled="sendingCode || !registerForm.email.trim()"
            @click="emit('sendCode', registerForm.email.trim())"
          >
            {{ sendingCode ? '发送中...' : '发送验证码' }}
          </button>
        </div>

        <label class="auth-field">
          <span>用户名</span>
          <input v-model="registerForm.username" type="text" placeholder="2 到 30 位" />
        </label>
        <label class="auth-field">
          <span>昵称</span>
          <input v-model="registerForm.nickname" type="text" placeholder="展示给用户看的名字" />
        </label>
        <label class="auth-field">
          <span>密码</span>
          <input v-model="registerForm.password" type="password" placeholder="至少 6 位" />
        </label>
      </div>

      <p v-if="error" class="auth-message auth-message--error">{{ error }}</p>
      <p v-else-if="notice" class="auth-message auth-message--notice">{{ notice }}</p>
    </div>
  </BaseModal>
</template>

<style scoped>
.auth-shell {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.auth-tabs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.auth-tab {
  border-radius: 14px;
  background: rgba(237, 242, 252, 0.9);
  padding: 12px 14px;
  font-size: 14px;
  font-weight: 700;
  color: #4e5969;
  cursor: pointer;
}

.auth-tab--active {
  background: linear-gradient(135deg, #165dff, #3b82f6);
  color: #fff;
  box-shadow: 0 16px 28px rgba(22, 93, 255, 0.18);
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.auth-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.auth-field span {
  font-size: 13px;
  font-weight: 700;
  color: #1d2129;
}

.auth-field input {
  width: 100%;
  border: 1px solid rgba(139, 152, 180, 0.28);
  border-radius: 14px;
  background: rgba(247, 249, 255, 0.92);
  padding: 12px 14px;
  font: inherit;
  color: #1d2129;
}

.auth-field input:focus {
  outline: none;
  border-color: rgba(22, 93, 255, 0.45);
  box-shadow: 0 0 0 4px rgba(22, 93, 255, 0.12);
}

.auth-row {
  display: flex;
  align-items: flex-end;
  gap: 12px;
}

.auth-field--grow {
  flex: 1;
}

.auth-send-code {
  height: 44px;
  border-radius: 14px;
  background: rgba(22, 93, 255, 0.12);
  padding: 0 14px;
  font-size: 13px;
  font-weight: 700;
  color: #165dff;
  cursor: pointer;
  white-space: nowrap;
}

.auth-send-code:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.auth-message {
  margin: 0;
  border-radius: 14px;
  padding: 12px 14px;
  font-size: 13px;
  line-height: 1.7;
}

.auth-message--error {
  background: rgba(255, 236, 232, 0.9);
  color: #b53f31;
}

.auth-message--notice {
  background: rgba(232, 243, 255, 0.92);
  color: #165dff;
}

@media (max-width: 768px) {
  .auth-row {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
