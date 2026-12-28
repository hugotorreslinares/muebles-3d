<script setup lang="ts">
import { computed } from 'vue'
import { useEditorStore } from '../store'
import { dimsLabel, TYPE_LABELS, isCloth } from '../model'
const store = useEditorStore()
const ungrouped = computed(() => store.pieces.filter((p) => !p.groupId))
const childrenOf = (gid: string) => store.pieces.filter((p) => p.groupId === gid)
function rowClick(id: string, e: MouseEvent) {
  ;(document.activeElement as HTMLElement | null)?.blur?.()
  store.select(id, e.ctrlKey || e.metaKey || e.shiftKey)
}
function isSel(id: string) {
  return store.selectedIds.includes(id)
}
</script>
<template>
  <div class="outliner">
    <div v-for="g in store.groups" :key="g.id">
      <div class="row group-row" :class="{ sel: isSel(g.id) }" @click="rowClick(g.id, $event)">
        <span class="ico">▣</span>
        <span class="nm">{{ g.name }}</span>
        <span class="badge">{{ Math.round(g.scale * 100) }}%</span>
        <button
          class="mini"
          :title="g.locked ? 'Desbloquear' : 'Bloquear'"
          @click.stop="
            g.locked = !g.locked
            store.pushHistory()
          "
        >
          {{ g.locked ? '🔒' : '🔓' }}
        </button>
        <button
          class="mini"
          title="Desagrupar"
          @click.stop="
            store.select(g.id)
            store.ungroup(g.id)
          "
        >
          ⤢
        </button>
      </div>
      <div
        v-for="p in childrenOf(g.id)"
        :key="p.id"
        class="row child"
        :class="{ sel: isSel(p.id) }"
        @click="rowClick(p.id, $event)"
      >
        <span class="swatch" :style="{ background: p.color }"></span>
        <span class="nm">{{ p.name }}</span>
        <span class="dims">{{ dimsLabel(p) }}</span
        ><span v-if="isCloth(p)" class="tag flex">flexible</span
        ><span v-if="p.type === 'fluido'" class="tag fluid">líquido</span>
        <span v-if="p.locked" class="lk">🔒</span>
      </div>
    </div>
    <div
      v-for="p in ungrouped"
      :key="p.id"
      class="row"
      :class="{ sel: isSel(p.id) }"
      @click="rowClick(p.id, $event)"
    >
      <span class="swatch" :style="{ background: p.color }"></span>
      <span class="nm">{{ p.name }}</span>
      <span class="dims">{{ dimsLabel(p) }}</span
      ><span v-if="isCloth(p)" class="tag flex">flexible</span
      ><span v-if="p.type === 'fluido'" class="tag fluid">líquido</span>
      <span class="tag">{{ TYPE_LABELS[p.type] }}</span>
      <span v-if="p.locked" class="lk">🔒</span>
    </div>
    <p v-if="!store.pieces.length" class="empty">Sin piezas. Agrega una desde arriba.</p>
  </div>
</template>
<style scoped>
.outliner {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.row {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 6px 8px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  color: #292524;
  border: 1px solid transparent;
}
.row:hover {
  background: #f0ebe0;
}
.row.sel {
  background: #fdeeda;
  border-color: #e8b26a;
}
.row.child {
  margin-left: 18px;
}
.group-row {
  font-weight: 600;
  background: #f5f1e8;
}
.nm {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dims {
  font-size: 11px;
  color: #78716c;
  font-variant-numeric: tabular-nums;
}
.tag.fluid {
  background: #e0f2fe;
  color: #0369a1;
}
.tag.flex {
  background: #dbeafe;
  color: #1d4ed8;
}
.badge,
.tag {
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 99px;
  background: #e7e0d0;
  color: #57534e;
}
.swatch {
  width: 12px;
  height: 12px;
  border-radius: 3px;
  border: 1px solid rgba(0, 0, 0, 0.25);
  flex: none;
}
.ico {
  color: #b45309;
}
.mini {
  border: none;
  background: transparent;
  cursor: pointer;
  font-size: 12px;
  padding: 2px;
}
.mini:hover {
  transform: scale(1.15);
}
.lk {
  font-size: 11px;
}
.empty {
  font-size: 12px;
  color: #a8a29e;
  padding: 8px;
}
</style>
