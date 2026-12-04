<template>
  <div v-if="codeSnippet || imageUrl" class="question-media">
    <pre v-if="codeSnippet" class="q-code-block" :class="{ compact }"><code>{{ codeSnippet }}</code></pre>
    <img v-if="imageUrl" :src="imageUrl" alt="Question illustration" class="q-media-img" :class="{ compact }" />
  </div>
</template>

<script setup lang="ts">
defineProps<{
  codeSnippet?: string;
  imageUrl?: string;
  compact?: boolean;
}>();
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
