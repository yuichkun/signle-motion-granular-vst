<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch, watchEffect } from "vue";
import { useMidi, useParam } from "@suara/sdk";
import { readFileAsArrayBuffer } from "../fileReader";
import type { RnboModule } from "../rnbo";
import type { ChangeBufferEventPayload } from "../types";
import { normalizePos } from "../utils";

const props = defineProps<{
  rnboModule: RnboModule;
  fileName: string;
}>();

const emit = defineEmits<{
  changeBuffer: [payload: ChangeBufferEventPayload];
}>();

// XY パッドの2値を DAW automation param として表出する。
// id (0 = pos / 1 = pitch) は VST controller の addParameter tag と SSoT。
// 範囲・初期値は RNBO の pos / pitch (0..1, default 0.5) に一致させる。
const posParam = useParam(0, { min: 0, max: 1, default: 0.5 });
const pitchParam = useParam(1, { min: 0, max: 1, default: 0.5 });

const PAD = 500;
const POINTER = 46;
const RANGE = PAD - POINTER; // 0..454

const parentDiv = ref<HTMLDivElement | null>(null);
const x = ref(0);
const y = ref(0);
const padPressed = ref(false);
const isDragging = ref(false);

function clampRange(v: number): number {
  return Math.min(Math.max(0, v), RANGE);
}

// param → (pointer 位置 + RNBO)。マウス drag も DAW automation も同じ経路を通るので
// pad は automation で動き、ドラッグは automation lane へ記録される。
// normalizePos の逆関数: x = pos*468 - 1, y = (1 - pitch)*468 - 1。
watch(
  () => posParam.value,
  (pos) => {
    x.value = clampRange(pos * 468 - 1);
    props.rnboModule.changePos(pos);
  },
  { immediate: true },
);
watch(
  () => pitchParam.value,
  (pitch) => {
    y.value = clampRange((1 - pitch) * 468 - 1);
    props.rnboModule.changePitch(pitch);
  },
  { immediate: true },
);

// pointer 位置に応じた 3D perspective (x→rotateY, y→rotateX, ±3deg)。
const padTransform = computed(() => {
  const amount = 3;
  const yDeg = (1 - ((x.value / PAD) * amount) / amount) * amount * 2 - amount;
  const xDeg = (1 - ((y.value / PAD) * amount) / amount) * amount * 2 - amount;
  return `perspective(550px) rotateY(${yDeg}deg) rotateX(${xDeg}deg)`;
});

// 発音ゲート: MIDI ノート保持中 OR パッドをマウス押下中なら play=1。
const midi = useMidi();
const midiHeld = computed(() => midi.activeNotes.size > 0);
watchEffect(() => {
  if (midiHeld.value || padPressed.value) props.rnboModule.startPlaying();
  else props.rnboModule.stopPlaying();
});

// マウス座標 → 正規化 pos/pitch → param。pad の 3D transform は offsetLeft/Top に
// 影響しないので元実装と同じマッピングになる。
function pointerToParam(e: MouseEvent): void {
  const el = parentDiv.value;
  if (!el) return;
  const px = clampRange(e.pageX - el.offsetLeft - POINTER / 2);
  const py = clampRange(e.pageY - el.offsetTop - POINTER / 2);
  const { x: pos, y: pitch } = normalizePos({ x: px, y: py });
  posParam.setFromUser(pos);
  pitchParam.setFromUser(pitch);
}

function onPadMouseDown(e: MouseEvent): void {
  e.preventDefault();
  padPressed.value = true;
  posParam.begin();
  pitchParam.begin();
  pointerToParam(e);
}

function onWindowMouseMove(e: MouseEvent): void {
  if (!padPressed.value) return;
  pointerToParam(e);
}

function onWindowMouseUp(): void {
  if (!padPressed.value) return;
  padPressed.value = false;
  posParam.end();
  pitchParam.end();
}

onMounted(() => {
  window.addEventListener("mousemove", onWindowMouseMove);
  window.addEventListener("mouseup", onWindowMouseUp);
});
onBeforeUnmount(() => {
  window.removeEventListener("mousemove", onWindowMouseMove);
  window.removeEventListener("mouseup", onWindowMouseUp);
});

async function loadDroppedFile(file: File): Promise<void> {
  const arrayBuffer = await readFileAsArrayBuffer(file);
  emit("changeBuffer", { arrayBuffer, fileName: file.name });
}

function onDragOver(e: DragEvent): void {
  e.preventDefault();
  isDragging.value = true;
}
function onDragLeave(e: DragEvent): void {
  e.preventDefault();
  isDragging.value = false;
}
function onDrop(e: DragEvent): void {
  e.preventDefault();
  isDragging.value = false;
  const files = e.dataTransfer?.files;
  if (files && files.length > 0) {
    const [file] = files;
    if (file.type.startsWith("audio")) void loadDroppedFile(file);
    else alert("Select an audio file");
  }
}
</script>

<template>
  <div
    id="dragarea"
    :class="{ dragging: isDragging }"
    @dragover="onDragOver"
    @dragleave="onDragLeave"
    @drop="onDrop"
  >
    <div>drag and drop your sample here</div>
    <div id="file-name">file: {{ fileName }}</div>
  </div>

  <div
    id="parent"
    ref="parentDiv"
    :style="{ transform: padTransform }"
    @mousedown="onPadMouseDown"
  >
    <div
      id="pointer"
      :class="{ dragging: padPressed }"
      :style="{ transform: `translate(${x}px, ${y}px)` }"
    />
  </div>
</template>

<style scoped>
#dragarea {
  background: transparent;
  border: 1.5px rgb(246, 249, 228) solid;
  width: 350px;
  height: 55px;
  padding: 8px 0;
  text-align: center;
  margin: 0 auto;
  margin-bottom: 18px;
}

#file-name {
  padding-top: 2px;
  color: rgb(160, 160, 160);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
#parent {
  width: 500px;
  height: 500px;
  border-radius: 2%;
  background: rgb(33, 33, 33);
  margin: 0 auto;
  cursor: pointer;
}
#pointer {
  width: 46px;
  height: 46px;
  border: 3px solid rgb(246, 249, 228);
  border-radius: 50%;
}
.dragging {
  color: rgb(33, 33, 33) !important;
  background: rgb(246, 249, 228) !important;
  cursor: none !important;
}
</style>
