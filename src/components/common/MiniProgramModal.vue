<script setup lang="ts">
import { onUnmounted, ref, watch } from 'vue'
import { CheckOutlined, CopyOutlined } from '@antdv-next/icons'
import { MINI_PROGRAM_NAME, MINI_PROGRAM_QR_SRC } from '@/config/ecosystem'

const props = defineProps<{
    open: boolean
}>()

const emit = defineEmits<{
    'update:open': [boolean]
}>()

const copyState = ref<'idle' | 'copied' | 'failed'>('idle')
let copyTimer: number | null = null

const clearCopyTimer = () => {
    if (copyTimer !== null) {
        window.clearTimeout(copyTimer)
        copyTimer = null
    }
}

const resetCopyState = () => {
    clearCopyTimer()
    copyState.value = 'idle'
}

const handleOpenChange = (value: boolean) => {
    emit('update:open', value)
    if (!value) {
        resetCopyState()
    }
}

watch(
    () => props.open,
    (isOpen) => {
        if (!isOpen) {
            resetCopyState()
        }
    }
)

onUnmounted(() => {
    clearCopyTimer()
})

const writeClipboardText = async (text: string): Promise<boolean> => {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
            await navigator.clipboard.writeText(text)
            return true
        } catch {
            // fallback below
        }
    }

    try {
        const textarea = document.createElement('textarea')
        textarea.value = text
        textarea.setAttribute('readonly', '')
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        textarea.style.pointerEvents = 'none'
        document.body.appendChild(textarea)
        textarea.select()
        const ok = document.execCommand('copy')
        document.body.removeChild(textarea)
        return ok
    } catch {
        return false
    }
}

const handleCopyName = async () => {
    clearCopyTimer()
    const ok = await writeClipboardText(MINI_PROGRAM_NAME)
    copyState.value = ok ? 'copied' : 'failed'
    copyTimer = window.setTimeout(() => {
        resetCopyState()
    }, 2200)
}
</script>

<template>
    <a-modal
        :open="open"
        centered
        width="min(360px, calc(100vw - 24px))"
        :footer="null"
        @update:open="handleOpenChange"
    >
        <div class="miniprogram-modal-body">
            <div class="qr-plate">
                <img
                    :src="MINI_PROGRAM_QR_SRC"
                    alt="轮换先知微信小程序码"
                    width="184"
                    height="184"
                    class="qr-image"
                />
            </div>

            <div class="heading-row">
                <h3 class="title">{{ MINI_PROGRAM_NAME }}</h3>
                <a-tag color="orange" class="badge">微信小程序</a-tag>
            </div>

            <p class="desc">
                微信扫码查英雄联盟神话商城轮换<br />
                臻彩原画 · 云顶商城 · 圣堂等信息
            </p>
            <p class="hint">手机访问可长按识别，或复制名称在微信搜索</p>

            <a-button
                class="copy-btn"
                aria-live="polite"
                :title="`复制小程序名称「${MINI_PROGRAM_NAME}」`"
                @click="handleCopyName"
            >
                <template #icon>
                    <CheckOutlined v-if="copyState === 'copied'" />
                    <CopyOutlined v-else />
                </template>
                <span v-if="copyState === 'copied'">已复制</span>
                <span v-else-if="copyState === 'failed'">复制失败，请重试</span>
                <span v-else>复制名称</span>
            </a-button>
        </div>
    </a-modal>
</template>

<style scoped lang="scss">
.miniprogram-modal-body {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 8px 4px 4px;
    text-align: center;
}

.qr-plate {
    padding: 12px;
    line-height: 0;
    background-color: #fff;
    border: 1px solid var(--colorBorderSecondary, rgb(0 0 0 / 10%));
    border-radius: 10px;
}

.qr-image {
    display: block;
    width: 184px;
    height: 184px;
    border-radius: 4px;
}

.heading-row {
    display: inline-flex;
    gap: 8px;
    align-items: center;
    justify-content: center;
    margin-top: 14px;
}

.title {
    margin: 0;
    color: var(--colorText);
    font-weight: 600;
    font-size: 16px;
    line-height: 1.4;
}

.badge {
    margin-inline-end: 0;
}

.desc {
    margin: 8px 0 0;
    color: var(--colorTextSecondary);
    font-size: 13px;
    line-height: 1.65;
}

.hint {
    margin: 6px 0 0;
    color: var(--colorTextSecondary);
    font-size: 12px;
    line-height: 1.5;
    opacity: 0.78;
}

.copy-btn {
    margin-top: 16px;
}
</style>
