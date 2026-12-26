<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import UFormField from "@nuxt/ui/components/FormField.vue";
import UInput from "@nuxt/ui/components/Input.vue";
import UModal from "@nuxt/ui/components/Modal.vue";
import { computed, ref, watch } from "vue";
import { nameRequest } from "./useNamePrompt";

const name = ref("");
watch(nameRequest, (request) => request && (name.value = request.initial));

const trimmed = computed(() => name.value.replace(/\s+/g, " ").trim());
const problem = computed(() => (trimmed.value === "" ? null : nameRequest.value?.validate(trimmed.value)));

function submit() {
  if (trimmed.value !== "" && !problem.value) nameRequest.value?.resolve(trimmed.value);
}
</script>

<template>
  <UModal
    :open="nameRequest !== null"
    :title="nameRequest?.title"
    description="後から変えられます"
    :ui="{ footer: 'justify-end' }"
    @update:open="(open: boolean) => !open && nameRequest?.resolve(null)"
  >
    <template #body>
      <form id="name-form" @submit.prevent="submit">
        <UFormField label="名前" :error="problem ?? undefined">
          <UInput
            v-model="name"
            class="w-full"
            autocomplete="off"
            autofocus
            @focus="($event.target as HTMLInputElement).select()"
          />
        </UFormField>
      </form>
    </template>
    <template #footer>
      <UButton label="キャンセル" color="neutral" variant="outline" @click="nameRequest?.resolve(null)" />
      <UButton
        type="submit"
        form="name-form"
        :label="nameRequest?.action"
        :disabled="trimmed === '' || Boolean(problem)"
      />
    </template>
  </UModal>
</template>
