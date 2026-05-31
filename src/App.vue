<script setup lang="ts">
// single motion granular — RNBO グラニュラーを Suara instrument として動かす root。
// DSP は RNBO patch (= 旧 Svelte 版と同一)。MIDI ノートで発音をゲートし、XY パッドの
// 2値を DAW automation param として表出する。
import { markRaw, onMounted, shallowRef } from "vue";
import { runtime } from "@suara/sdk";
import SuaraHostPanel from "@suara/sdk/helper/SuaraHostPanel.vue";
import Granular from "./components/Granular.vue";
import { setupDevice, type RnboModule } from "./rnbo";

// RNBO device には Vue の deep reactive proxy を被せたくないので markRaw + shallowRef。
const rnboModule = shallowRef<RnboModule | null>(null);

async function start(): Promise<void> {
  if (rnboModule.value) return;
  const ctx = new AudioContext();
  await ctx.resume();
  rnboModule.value = markRaw(await setupDevice(ctx));
}

onMounted(() => {
  // VST runtime は DAW が auto-init するので user gesture 不要。web のみ PLAY ボタン。
  if (runtime.isVst) void start();
});
</script>

<template>
  <main>
    <Granular v-if="rnboModule" :rnbo-module="rnboModule" />
    <template v-else-if="runtime.isWeb">
      <h1>single motion granular</h1>
      <button class="play" @click="start">PLAY</button>
    </template>

    <!-- web runtime だけ出る DAW 代役 (= virtual 鍵盤 / transport)。VST では DAW が供給。 -->
    <SuaraHostPanel v-if="runtime.isWeb" />
  </main>
</template>

<style scoped>
.play {
  margin-top: 32px;
  width: 164px;
  background: transparent;
  border: 1px solid rgb(246, 249, 228);
  border-radius: 32px;
}
</style>
