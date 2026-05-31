import { createDevice, type Device } from "@rnbo/js";

export type RnboModule = {
  device: Device;
  changeBuffer: (arrayBuf: ArrayBuffer) => Promise<void>;
  changePos: (newPos: number) => void;
  changePitch: (newPitch: number) => void;
  startPlaying: () => void;
  stopPlaying: () => void;
};

// RNBO patch を Web Audio グラフとして起こす。device.node は標準 AudioNode なので
// destination へ繋げば Suara が VST / web 両 runtime でそのまま出力をキャプチャする。
export async function setupDevice(context: AudioContext): Promise<RnboModule> {
  const rawPatcher = await fetch("patch.export.json");
  const patcher = await rawPatcher.json();
  const device = await createDevice({ context, patcher });
  device.node.connect(context.destination);

  const dependencies = await (await fetch("dependencies.json")).json();
  const results = await device.loadDataBufferDependencies(dependencies);
  const isSuccess = results.every((result) => result.type === "success");
  if (!isSuccess) throw new Error("RNBO patch failed to load sample data");

  const setParam = (id: string, value: number): void => {
    const param = device.parametersById.get(id);
    if (!param) throw new Error(`RNBO parameter not found: ${id}`);
    param.value = value;
  };

  const changeBuffer = async (arrayBuf: ArrayBuffer): Promise<void> => {
    const audioBuf = await context.decodeAudioData(arrayBuf);
    await device.setDataBuffer("buf_sample", audioBuf);
  };
  const changePos = (newPos: number): void => setParam("pos", newPos);
  const changePitch = (newPitch: number): void => setParam("pitch", newPitch);
  const startPlaying = (): void => setParam("play", 1);
  const stopPlaying = (): void => setParam("play", 0);

  return {
    device,
    changeBuffer,
    changePos,
    changePitch,
    startPlaying,
    stopPlaying,
  };
}
