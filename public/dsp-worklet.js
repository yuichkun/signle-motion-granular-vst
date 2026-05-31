// SingleMotionGranular DSP — minimal polyphonic sine synth (= `suara create` hello-world)。
// MIDI ring (SAB) を drain して held note を sine で鳴らすだけ。ここから自分の
// DSP を育てる (= filter / envelope / wavetable など)。
//
// MIDI ring layout は SDK の src/suara/ring.ts と同一 (Int32):
//   [0] write_seq  [1] capacity  [2..3] reserved
//   [4 + i*4 + {0,1,2,3}] = { type(0=on/1=off), pitch, velocity_milli, sampleOffset }
const HEADER_INTS = 4;
const EVENT_INTS = 4;
const SLOT_WRITE_SEQ = 0;
const SLOT_CAPACITY = 1;

class SuaraDsp extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const sab = options.processorOptions.midiSab;
    this.view = new Int32Array(sab);
    this.tail = 0;
    this.voices = new Map(); // pitch -> { phase, freq, gain }
  }

  drainMidi() {
    const writeSeq = Atomics.load(this.view, SLOT_WRITE_SEQ);
    const cap = this.view[SLOT_CAPACITY] || 256;
    while (this.tail < writeSeq) {
      const base = HEADER_INTS + (this.tail % cap) * EVENT_INTS;
      const type = this.view[base];
      const pitch = this.view[base + 1];
      const velMilli = this.view[base + 2];
      if (type === 0) {
        const freq = 440 * Math.pow(2, (pitch - 69) / 12);
        this.voices.set(pitch, { phase: 0, freq, gain: (velMilli / 1000) * 0.2 });
      } else {
        this.voices.delete(pitch);
      }
      this.tail++;
    }
  }

  process(_inputs, outputs) {
    this.drainMidi();
    const out = outputs[0];
    const n = out[0].length;
    const inc = (2 * Math.PI) / sampleRate;
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (const v of this.voices.values()) {
        s += Math.sin(v.phase) * v.gain;
        v.phase += v.freq * inc;
      }
      for (let ch = 0; ch < out.length; ch++) out[ch][i] = s;
    }
    return true;
  }
}

registerProcessor('suara-dsp', SuaraDsp);
