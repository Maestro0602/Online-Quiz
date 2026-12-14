<template>
  <div v-if="codeSnippet || safeImageUrl" class="question-media">
    <pre v-if="codeSnippet" class="q-code-block" :class="{ compact }"><code>{{ codeSnippet }}</code></pre>
    <img v-if="safeImageUrl" :src="safeImageUrl" alt="Question illustration" class="q-media-img" :class="{ compact }" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  codeSnippet?: string;
  imageUrl?: string;
  compact?: boolean;
}>();

const safeImageUrl = computed(() => {
  const raw = props.imageUrl?.trim();
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? raw : '';
  } catch {
    return '';
  }
});
</script>

<style scoped>
.q-code-block {
  margin: 16px auto 0;
  max-width: 780px;
  text-align: left;
  background: #1e1e2f;
  color: #f8f8f2;
  padding: 14px 18px;
  border-radius: 10px;
  font-family: 'Consolas', 'Courier New', monospace;
  font-size: 1rem;
  overflow-x: auto;
  white-space: pre-wrap;
}

.q-code-block.compact {
  margin-top: 12px;
  padding: 12px 14px;
  border-radius: 8px;
  font-size: 0.9rem;
}

.q-media-img {
  display: block;
  margin: 16px auto 0;
  max-width: 100%;
  max-height: 240px;
  border-radius: 10px;
  object-fit: contain;
}

.q-media-img.compact {
  margin-top: 12px;
  max-height: 180px;
  border-radius: 8px;
}
</style>
