<script setup lang="ts">
import { ScanLine } from '@lucide/vue'

defineProps<{
  message: string
}>()
</script>

<template>
  <div class="analysis-overlay" role="status" aria-live="polite">
    <div class="analysis-grid" aria-hidden="true" />
    <div class="analysis-sweep" aria-hidden="true" />

    <div class="analysis-target target-one" aria-hidden="true">
      <span />
    </div>

    <div class="analysis-target target-two" aria-hidden="true">
      <span />
    </div>

    <div class="analysis-target target-three" aria-hidden="true">
      <span />
    </div>

    <div class="analysis-top">
      <span class="analysis-tag">
        <span class="status-dot" />
        Processamento local
      </span>

      <span class="analysis-coordinate">
        LAB / 001
      </span>
    </div>

    <div class="analysis-bottom">
      <div class="analysis-status">
        <ScanLine :size="22" :stroke-width="1.5" />

        <div class="analysis-text">
          <span>Identificação botânica</span>
          <strong>{{ message || 'Iniciando análise' }}</strong>
        </div>
      </div>

      <div class="analysis-progress" aria-hidden="true">
        <span />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.analysis-overlay {
  position: absolute;
  inset: 0;
  z-index: 2;
  overflow: hidden;
  pointer-events: none;
  color: var(--color-primary);
  background: rgba(20, 25, 18, .16);
  animation: overlay-enter 350ms ease both;
}

.analysis-grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(#c6d87518 1px, transparent 1px),
    linear-gradient(90deg, #c6d87518 1px, transparent 1px);
  background-size: 28px 28px;
  mask-image: linear-gradient(
    transparent,
    #000 20%,
    #000 80%,
    transparent
  );
}

.analysis-sweep {
  position: absolute;
  top: -25%;
  left: 0;
  right: 0;
  height: 25%;
  border-bottom: 2px solid var(--color-primary);
  background: linear-gradient(
    to bottom,
    transparent,
    #c6d87508 30%,
    #c6d87535
  );
  box-shadow: 0 8px 24px -12px var(--color-primary);
  animation: scan-sweep 3s ease-in-out infinite alternate;
  will-change: transform;
}

.analysis-target {
  position: absolute;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border: 1px solid var(--color-primary);
  border-radius: 50%;
  animation: target-pulse 2.4s ease-in-out infinite;

  span {
    position: relative;
    width: 10px;
    height: 10px;

    &::before,
    &::after {
      position: absolute;
      content: '';
      background: var(--color-primary);
    }

    &::before {
      width: 10px;
      height: 1px;
      top: 4px;
      left: 0;
    }

    &::after {
      width: 1px;
      height: 10px;
      top: 0;
      left: 4px;
    }
  }
}

.target-one {
  top: 25%;
  left: 28%;
}

.target-two {
  top: 36%;
  right: 25%;
  animation-delay: .6s;
}

.target-three {
  top: 58%;
  left: 46%;
  animation-delay: 1.2s;
}

.analysis-top {
  position: absolute;
  top: 24px;
  left: 24px;
  right: 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.analysis-tag,
.analysis-coordinate {
  padding: 8px 10px;
  background: rgba(34, 37, 31, .85);
  backdrop-filter: blur(8px);
  font-family: var(--font-mono);
  font-size: 9px;
  text-transform: uppercase;
}

.analysis-tag {
  display: flex;
  align-items: center;
  gap: 8px;
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--color-primary);
  animation: target-pulse 1.4s infinite;
}

.analysis-bottom {
  position: absolute;
  bottom: 24px;
  left: 24px;
  right: 24px;
  border: 1px solid #c6d87565;
  background: rgba(34, 37, 31, .88);
  backdrop-filter: blur(12px);
}

.analysis-status {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px;

  svg {
    flex-shrink: 0;
  }
}

.analysis-text {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;

  span {
    font-family: var(--font-mono);
    font-size: 9px;
    text-transform: uppercase;
    opacity: .65;
  }

  strong {
    font-size: 12px;
    font-weight: 500;
  }
}

.analysis-progress {
  height: 2px;
  overflow: hidden;
  background: #c6d87520;

  span {
    display: block;
    width: 35%;
    height: 100%;
    background: var(--color-primary);
    animation: progress-sweep 1.8s linear infinite;
    will-change: transform;
  }
}

@keyframes scan-sweep {
  from {
    transform: translateY(0);
  }

  to {
    transform: translateY(400%);
  }
}

@keyframes target-pulse {
  0%, 100% {
    opacity: .95;
  }

  50% {
    opacity: .25;
  }
}

@keyframes progress-sweep {
  from {
    transform: translateX(-100%);
  }

  to {
    transform: translateX(390%);
  }
}

@keyframes overlay-enter {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@media (max-width: 600px) {
  .analysis-top {
    top: 12px;
    left: 12px;
    right: 12px;
  }

  .analysis-bottom {
    bottom: 12px;
    left: 12px;
    right: 12px;
  }

  .analysis-target {
    width: 24px;
    height: 24px;
  }

  .analysis-status {
    gap: 10px;
    padding: 12px;
  }

  .analysis-coordinate {
    display: none;
  }

  .analysis-grid {
    background-size: 22px 22px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .analysis-overlay,
  .analysis-sweep,
  .analysis-target,
  .status-dot,
  .analysis-progress span {
    animation: none;
  }

  .analysis-sweep {
    top: 35%;
  }
}
</style>