<script setup lang="ts">
import { ref } from "vue";
import type { RnboModule } from "../rnbo";
import type { ChangeBufferEventPayload } from "../types";
import XYPad from "./XYPad.vue";

const props = defineProps<{
  rnboModule: RnboModule;
}>();

const fileName = ref("Plaits_20200805_10.wav");

function onChangeBuffer({
  arrayBuffer,
  fileName: newFileName,
}: ChangeBufferEventPayload): void {
  void props.rnboModule.changeBuffer(arrayBuffer).then(() => {
    fileName.value = newFileName;
  });
}
</script>

<template>
  <XYPad
    :rnbo-module="rnboModule"
    :file-name="fileName"
    @change-buffer="onChangeBuffer"
  />
</template>
