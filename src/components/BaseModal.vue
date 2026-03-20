<script setup lang="ts">
import AppIcon from '@/components/AppIcon.vue'

withDefaults(
  defineProps<{
    open: boolean
    title: string
    description?: string
    confirmText?: string
    cancelText?: string
    confirmVariant?: 'primary' | 'danger'
    loading?: boolean
  }>(),
  {
    description: '',
    confirmText: '确定',
    cancelText: '取消',
    confirmVariant: 'primary',
    loading: false,
  },
)

const emit = defineEmits<{
  close: []
  confirm: []
}>()
</script>

<template>
  <Transition name="fade">
    <div v-if="open" class="modal-overlay" @click.self="emit('close')">
      <div class="modal-card">
        <button class="modal-close" type="button" @click="emit('close')">
          <AppIcon name="x" :size="18" />
        </button>

        <div class="modal-header">
          <h3>{{ title }}</h3>
          <p v-if="description">{{ description }}</p>
        </div>

        <div class="modal-body">
          <slot />
        </div>

        <div class="modal-actions">
          <button class="modal-button modal-button--ghost" type="button" @click="emit('close')">
            {{ cancelText }}
          </button>
          <button
            class="modal-button"
            :class="confirmVariant === 'danger' ? 'modal-button--danger' : 'modal-button--primary'"
            type="button"
            :disabled="loading"
            @click="emit('confirm')"
          >
            {{ loading ? '处理中...' : confirmText }}
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.22s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 70;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(9, 14, 28, 0.4);
  backdrop-filter: blur(8px);
}

.modal-card {
  position: relative;
  width: min(520px, 100%);
  border: 1px solid rgba(255, 255, 255, 0.45);
  border-radius: 24px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(247, 249, 255, 0.96)),
    #fff;
  padding: 24px;
  box-shadow: 0 30px 90px rgba(18, 28, 58, 0.18);
}

.modal-close {
  position: absolute;
  top: 16px;
  right: 16px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 12px;
  background: rgba(233, 238, 250, 0.88);
  color: #4e5969;
  cursor: pointer;
}

.modal-header {
  margin-bottom: 18px;
  padding-right: 40px;
}

.modal-header h3 {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  color: #1d2129;
}

.modal-header p {
  margin: 8px 0 0;
  font-size: 14px;
  line-height: 1.7;
  color: #4e5969;
}

.modal-body {
  padding-bottom: 8px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 18px;
}

.modal-button {
  min-width: 108px;
  border: 0;
  border-radius: 14px;
  padding: 12px 18px;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    opacity 0.2s ease;
}

.modal-button:hover {
  transform: translateY(-1px);
}

.modal-button:disabled {
  cursor: wait;
  opacity: 0.7;
  transform: none;
}

.modal-button--ghost {
  background: rgba(233, 238, 250, 0.85);
  color: #344055;
}

.modal-button--primary {
  background: linear-gradient(135deg, #165dff, #3b82f6);
  color: #fff;
  box-shadow: 0 18px 36px rgba(22, 93, 255, 0.24);
}

.modal-button--danger {
  background: linear-gradient(135deg, #f53f3f, #ff7d45);
  color: #fff;
  box-shadow: 0 18px 36px rgba(245, 63, 63, 0.22);
}

@media (max-width: 768px) {
  .modal-card {
    padding: 20px;
    border-radius: 20px;
  }

  .modal-actions {
    flex-direction: column-reverse;
  }

  .modal-button {
    width: 100%;
  }
}
</style>
