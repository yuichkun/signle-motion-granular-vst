<script setup lang="ts">
// SingleMotionGranular — Suara instrument plugin (= `suara create` scaffold)。
// SDK の useMidi() で DAW(またはweb helper)の MIDI を受け、 最小 sine synth
// worklet で発音する hello-world。ここから自分の DSP / UI を育てる。
import { onMounted, ref } from 'vue';
import { runtime, useMidi, useTransport } from '@suara/sdk';
import SuaraHostPanel from '@suara/sdk/helper/SuaraHostPanel.vue';

const midi = useMidi();
const transport = useTransport();
const started = ref(false);

// AudioContext は user gesture で start (= web)。VST runtime は DAW が
// auto-init するので mounted で即 start してよい。
async function startAudio(): Promise<void> {
  if (started.value) return;
  const ctx = new AudioContext();
  await ctx.resume();
  await ctx.audioWorklet.addModule('/dsp-worklet.js');
  const node = new AudioWorkletNode(ctx, 'suara-dsp', {
    numberOfInputs: 0,
    numberOfOutputs: 1,
    outputChannelCount: [2],
    // worklet に MIDI ring (SAB) を渡す。両 runtime 同一 layout。
    processorOptions: { midiSab: midi.sab },
  });
  node.connect(ctx.destination);
  started.value = true;
}

onMounted(() => {
  if (runtime.isVst) void startAudio(); // VST は gesture 不要
});
</script>

<template>
  <main class="te">
    <header class="te-bar">
      <span class="te-mark">suara</span>
      <span class="te-led" :class="{ on: runtime.isVst }">
        <i class="dot" />{{ runtime.kind }}
      </span>
    </header>

    <section class="te-id">
      <span class="te-index">01</span>
      <h1 class="te-name">SingleMotionGranular</h1>
      <span class="te-kind">instrument</span>
    </section>

    <section class="te-readouts">
      <div class="te-cell">
        <span class="te-label">tempo</span>
        <span class="te-value">{{ Math.round(transport.state.tempo) }}<small>bpm</small></span>
      </div>
      <div class="te-cell">
        <span class="te-label">transport</span>
        <span class="te-value">{{ transport.state.isPlaying ? 'play' : 'stop' }}</span>
      </div>
      <div class="te-cell wide">
        <span class="te-label">notes</span>
        <span class="te-value mono">{{ [...midi.activeNotes].sort((a, b) => a - b).join(' ') || '—' }}</span>
      </div>
    </section>

    <button v-if="!started" class="te-run" @click="startAudio">
      <i class="tri" /> start
    </button>

    <!-- web runtime だけ出る DAW 代役 (= virtual 鍵盤 / transport)。VST では DAW が供給。 -->
    <SuaraHostPanel v-if="runtime.isWeb" />
  </main>
</template>

<style scoped>
/* Teenage Engineering 風: near-black + 単一アクセント + monospace 数値。 */
.te {
  --bg: #0d0d0d;
  --surface: #161616;
  --line: #262626;
  --fg: #f4f4f4;
  --muted: #6e6e6e;
  --accent: #fe5000;
  font-family: ui-monospace, "SF Mono", "JetBrains Mono", Menlo, monospace;
  color: var(--fg);
  background: var(--bg);
  min-height: 100vh;
  margin: 0;
  padding: 28px;
  box-sizing: border-box;
  max-width: 520px;
}
.te-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--line);
  padding-bottom: 14px;
}
.te-mark {
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  font-size: 0.78rem;
}
.te-led {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 0.62rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--muted);
}
.te-led .dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--muted);
}
.te-led.on { color: var(--accent); }
.te-led.on .dot { background: var(--accent); box-shadow: 0 0 8px var(--accent); }

.te-id {
  display: flex;
  align-items: baseline;
  gap: 12px;
  margin: 30px 0 26px;
}
.te-index {
  color: var(--accent);
  font-weight: 700;
  font-size: 0.9rem;
}
.te-name {
  margin: 0;
  font-size: 1.7rem;
  font-weight: 700;
  letter-spacing: -0.01em;
}
.te-kind {
  margin-left: auto;
  font-size: 0.6rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--muted);
}

.te-readouts {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1px;
  background: var(--line);
  border: 1px solid var(--line);
  border-radius: 6px;
  overflow: hidden;
}
.te-cell {
  background: var(--surface);
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.te-cell.wide { grid-column: 1 / -1; }
.te-label {
  font-size: 0.58rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--muted);
}
.te-value {
  font-size: 1.3rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.te-value small {
  font-size: 0.62rem;
  color: var(--muted);
  margin-left: 4px;
  text-transform: uppercase;
  letter-spacing: 0.1em;
}
.te-value.mono { font-size: 1.05rem; }

.te-run {
  margin-top: 22px;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  background: transparent;
  color: var(--accent);
  border: 1px solid var(--accent);
  border-radius: 999px;
  padding: 11px 22px;
  font: inherit;
  font-size: 0.74rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  cursor: pointer;
  transition: background 0.12s, color 0.12s;
}
.te-run:hover { background: var(--accent); color: #0d0d0d; }
.te-run .tri {
  width: 0;
  height: 0;
  border-left: 8px solid currentColor;
  border-top: 5px solid transparent;
  border-bottom: 5px solid transparent;
}
</style>
