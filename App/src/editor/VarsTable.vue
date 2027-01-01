<script setup lang="ts">
import type { Vars } from "../core/vars";

/** 全体の値を、プレビューの代わりに表で見せる */
defineProps<{ vars: Vars }>();
</script>

<template>
  <div class="vars-table">
    <p v-if="vars.size === 0" class="text-muted">
      値はまだありません。&lt;vars&gt; の中に、&lt;var name="名前" value="値" /&gt; のように書いてください
    </p>
    <template v-else>
      <p class="text-muted">画面と共通部品で「%名前%」と書いた所に、この値が入ります</p>
      <table>
        <thead>
          <tr>
            <th scope="col">名前</th>
            <th scope="col">値</th>
            <th scope="col">説明</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="[name, { value, description }] in vars" :key="name">
            <th scope="row">{{ name }}</th>
            <td :class="{ 'text-muted': value === '' }">{{ value || "（空）" }}</td>
            <td>{{ description }}</td>
          </tr>
        </tbody>
      </table>
    </template>
  </div>
</template>

<style scoped>
.vars-table {
  display: grid;
  gap: 12px;
  max-width: 800px;
  padding: 16px;
  border-radius: 4px;
  background: var(--ui-bg);
  font-size: 14px;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th,
td {
  padding: 6px 10px;
  border: 1px solid var(--ui-border-accented);
  overflow-wrap: anywhere;
  text-align: left;
  vertical-align: top;
}

th {
  min-width: 5em;
}

thead th {
  background: var(--ui-bg-muted);
}
</style>
