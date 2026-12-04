<template>
  <div class="wheel-side-card">
    <h3 class="wheel-side-title">Team Picker Wheel</h3>
    <p class="wheel-side-sub">
      {{ statusText || 'Click START in the center to spin & shuffle teams' }}
    </p>

    <div class="wheel-spinner-wrapper">
      <div class="wheel-pointer">▼</div>
      <svg
        class="wheel-svg"
        viewBox="-120 -120 240 240"
        :style="{ transform: `rotate(${rotation}deg)` }"
      >
        <g v-for="(slice, idx) in wheelSlices" :key="idx">
          <path
            :d="slice.path"
            :fill="slice.color"
            stroke="#ffffff"
            stroke-width="2"
          />
          <text
            :transform="`rotate(${slice.textAngle}) translate(70, 4)`"
            text-anchor="middle"
            fill="#ffffff"
            font-family="'Fredoka', sans-serif"
            font-weight="800"
            font-size="11.5px"
            class="wheel-svg-label"
          >
            {{ slice.label }}
          </text>
        </g>
      </svg>
      <button
        type="button"
        class="wheel-center-start-btn"
        :disabled="disabled || isSpinning"
        @click="$emit('spin')"
        title="Spin Wheel to Randomize Teams"
      >
        {{ isSpinning ? '...' : 'START' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Team } from '@quizchaos/shared';

export interface WheelParticipant {
  id: string;
  user_name: string;
  teamColor?: string;
}

const props = defineProps<{
  participants: WheelParticipant[];
  teams: Team[];
  rotation: number;
  isSpinning: boolean;
  disabled?: boolean;
  statusText?: string;
}>();

defineEmits<{
  (e: 'spin'): void;
}>();

const FALLBACK_COLORS = ['#e21b3c', '#1368ce', '#d88b02', '#26890c', '#8e44ad', '#e67e22'];

const wheelSlices = computed(() => {
  const r = 116;
  const count = props.participants.length;

  if (count === 0) {
    const tCount = Math.max(1, props.teams.length);
    const sliceAngle = 360 / tCount;
    return props.teams.map((team, idx) => {
      const startAngle = (idx * sliceAngle - 90) * (Math.PI / 180);
      const endAngle = ((idx + 1) * sliceAngle - 90) * (Math.PI / 180);
      const x1 = Math.cos(startAngle) * r;
      const y1 = Math.sin(startAngle) * r;
      const x2 = Math.cos(endAngle) * r;
      const y2 = Math.sin(endAngle) * r;
      const largeArc = sliceAngle > 180 ? 1 : 0;
      return {
        label: team.name,
        color: team.color,
        path: `M 0 0 L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`,
        textAngle: idx * sliceAngle + sliceAngle / 2 - 90
      };
    });
  }

  const sliceAngle = 360 / count;
  return props.participants.map((p, idx) => {
    if (count === 1) {
      return {
        label: p.user_name,
        color: p.teamColor || FALLBACK_COLORS[0],
        path: `M -${r} 0 A ${r} ${r} 0 1 0 ${r} 0 A ${r} ${r} 0 1 0 -${r} 0`,
        textAngle: -90
      };
    }

    const startAngle = (idx * sliceAngle - 90) * (Math.PI / 180);
    const endAngle = ((idx + 1) * sliceAngle - 90) * (Math.PI / 180);
    const x1 = Math.cos(startAngle) * r;
    const y1 = Math.sin(startAngle) * r;
    const x2 = Math.cos(endAngle) * r;
    const y2 = Math.sin(endAngle) * r;
    const largeArc = sliceAngle > 180 ? 1 : 0;

    return {
      label: p.user_name,
      color: p.teamColor || FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
      path: `M 0 0 L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`,
      textAngle: idx * sliceAngle + sliceAngle / 2 - 90
    };
  });
});
</script>

<style scoped>
.wheel-side-card {
  background: rgba(255, 255, 255, 0.55);
  border: 2px solid var(--theme-card-border);
  border-radius: 12px;
  padding: 20px;
  text-align: center;
}

.wheel-side-title {
  font-size: 1.2rem;
  font-weight: 800;
  color: var(--theme-card-text);
  margin: 0 0 4px;
}

.wheel-side-sub {
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--theme-card-text);
  opacity: 0.8;
  margin: 0 0 18px;
}

.wheel-spinner-wrapper {
  position: relative;
  width: 240px;
  height: 240px;
  margin: 0 auto;
}

.wheel-pointer {
  position: absolute;
  top: -18px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 1.8rem;
  color: var(--theme-card-text);
  z-index: 10;
  line-height: 1;
}

.wheel-svg {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  border: 4px solid var(--theme-card-border);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
  transition: transform 2.5s cubic-bezier(0.15, 0.9, 0.2, 1);
  display: block;
}

.wheel-svg-label {
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.85);
  pointer-events: none;
}

.wheel-center-start-btn {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: #1b1b1b;
  color: #ffffff;
  border: 4px solid #ffffff;
  font-family: inherit;
  font-weight: 900;
  font-size: 0.95rem;
  letter-spacing: 1px;
  cursor: pointer;
  z-index: 15;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
  transition: transform 0.15s ease, background 0.15s ease;
}

.wheel-center-start-btn:hover:not(:disabled) {
  transform: translate(-50%, -50%) scale(1.06);
  background: var(--theme-button-primary);
}

.wheel-center-start-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
