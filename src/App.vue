<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useEditorStore } from './store'
import Viewport3D from './three/Viewport3D.vue'
import Outliner from './components/Outliner.vue'
import PropertiesPanel from './components/PropertiesPanel.vue'
import { TYPE_DEFAULTS, TYPE_LABELS, PieceType } from './model'

const store = useEditorStore()
const viewport = ref<InstanceType<typeof Viewport3D> | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const status = ref('')
let statusTimer: ReturnType<typeof setTimeout> | undefined
let saveTimer: ReturnType<typeof setTimeout> | undefined

function say(msg: string) {
  status.value = msg
  clearTimeout(statusTimer)
  statusTimer = setTimeout(() => (status.value = ''), 3500)
}
function defDims(t: PieceType) {
  const p = TYPE_DEFAULTS[t].params
  if (t === 'tela') return `${p.w}×${p.h} tela`
  if (t === 'rueda') return `Ø${p.d}×${p.w} rueda`
  return t === 'cilindro' || t === 'barra' ? `Ø${p.d}×${p.h}` : `${p.w}×${p.h}×${p.d}`
}
function doExportAll() {
  const n = viewport.value?.exportSTLAll() ?? 0
  say(n ? `STL generado: ${n} pieza(s), en mm` : 'Sin piezas para exportar')
}
function doExportEach() {
  const n = viewport.value?.exportSTLEach() ?? 0
  say(n ? `STL por pieza: ${n} archivo(s)` : 'Sin piezas')
}
function doExportJSON() {
  const blob = new Blob([JSON.stringify(store.serialize(), null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'mueble.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
  say('Proyecto guardado en JSON')
}
async function onFile(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (!f) return
  try {
    store.loadProject(JSON.parse(await f.text()))
    say('Proyecto cargado')
  } catch {
    say('Archivo no válido')
  }
  ;(e.target as HTMLInputElement).value = ''
}
function newScene() {
  if (!confirm('¿Crear escena nueva? Se pierde el mueble actual (hay autoguardado local).')) return
  store.loadProject({ app: 'muebles-3d', version: 1, pieces: [], groups: [], counter: 0 })
  say('Escena nueva')
}
function setMode(m: 'translate' | 'rotate' | 'scale') {
  if (m === 'scale' && store.pieceById(store.selectedIds[0] ?? '')) {
    say('Escala libre solo para grupos. En pieza usa las dimensiones.')
    return
  }
  store.mode = m
}
const modes = [
  { id: 'translate' as const, label: 'Mover', key: '1' },
  { id: 'rotate' as const, label: 'Rotar', key: '2' },
  { id: 'scale' as const, label: 'Escalar grupo', key: '3' },
]
function onKey(e: KeyboardEvent) {
  const t = e.target as HTMLElement | null
  const typing =
    !!t &&
    (t.tagName === 'TEXTAREA' ||
      t.isContentEditable ||
      (t.tagName === 'INPUT' &&
        ['text', 'search', 'url', 'tel', 'password', 'email', 'number'].includes(
          (t as HTMLInputElement).type,
        )))
  if (typing) return
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    e.shiftKey ? store.redo() : store.undo()
  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
    e.preventDefault()
    store.redo()
  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
    e.preventDefault()
    store.duplicateSelection()
  } else if (
    e.key === 'Delete' ||
    e.key === 'Backspace' ||
    (e.key.toLowerCase() === 'x' && !e.ctrlKey && !e.metaKey && !e.altKey)
  ) {
    e.preventDefault()
    store.removeSelection()
  } else if (e.key === 'Escape') store.select(null)
  else if (e.key === '1') store.mode = 'translate'
  else if (e.key === '2') store.mode = 'rotate'
  else if (e.key === '3' && !store.pieceById(store.selectedIds[0] ?? '')) store.mode = 'scale'
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
watch(
  () => [store.pieces, store.groups],
  () => {
    clearTimeout(saveTimer)
    saveTimer = setTimeout(() => store.saveLocal(), 500)
  },
  { deep: true },
)
</script>

<template>
  <div class="app">
    <header class="toolbar">
      <div class="brand">🪑 Muebles <b>3D</b></div>
      <div class="tools">
        <button
          v-for="m in modes"
          :key="m.id"
          class="tbtn"
          :class="{ on: store.mode === m.id }"
          @click="setMode(m.id)"
          :title="m.label + ' (' + m.key + ')'"
        >
          {{ m.label }}
        </button>
        <label class="snap"><input type="checkbox" v-model="store.snap" /> Snap 1cm</label>
        <label
          class="grav"
          title="Gravedad global (m/s²). Tierra 9.8 · Luna 1.6 · 0 = ingravidez. Aplica en vivo a sólidos, tela y fluido."
        >
          <input type="range" min="0" max="25" step="0.1" v-model.number="store.gravity" />
          {{ store.gravity.toFixed(1) }} m/s²
        </label>
        <button
          class="tbtn"
          :class="{ on: store.simulating }"
          @click="store.simulating = !store.simulating"
          title="Sólidos caen/colisionan (cannon-es). Telas se deforman y drapean sobre sólidos y suelo. Detener aplica el resultado. Arrastra una pieza sólida para empujarla/lanzarla; jala la tela durante la simulación."
        >
          {{ store.simulating ? '⏹ Detener sim' : '▶ Simular física' }}
        </button>
        <button
          v-if="store.simulating"
          class="tbtn"
          @click="store.restartSim()"
          title="Reiniciar simulación desde la escena editada"
        >
          ↺ Reiniciar
        </button>
        <button
          class="tbtn"
          :disabled="store.historyIndex <= 0"
          @click="store.undo()"
          title="Ctrl+Z"
        >
          ↶
        </button>
        <button
          class="tbtn"
          :disabled="store.historyIndex >= store.history.length - 1"
          @click="store.redo()"
          title="Ctrl+Y"
        >
          ↷
        </button>
      </div>
      <div class="sep"></div>
      <div class="tools">
        <button class="tbtn" @click="viewport?.setView('iso')">Iso</button>
        <button class="tbtn" @click="viewport?.setView('front')">Frente</button>
        <button class="tbtn" @click="viewport?.setView('top')">Arriba</button>
        <button class="tbtn" @click="viewport?.setView('right')">Derecha</button>
      </div>
      <div class="sep"></div>
      <div class="tools">
        <button class="tbtn" @click="doExportJSON">Guardar JSON</button>
        <button class="tbtn" @click="fileInput?.click()">Abrir</button>
        <button class="tbtn danger" @click="newScene">Nuevo</button>
      </div>
      <div class="export">
        <button class="tbtn main" @click="doExportAll">⬇ STL todo</button>
        <button class="tbtn" @click="doExportEach">STL por pieza</button>
      </div>
      <input ref="fileInput" type="file" accept=".json,application/json" hidden @change="onFile" />
    </header>

    <main class="main">
      <aside class="left">
        <h3>Agregar pieza</h3>
        <div class="addgrid">
          <button
            v-for="(def, t) in TYPE_DEFAULTS"
            :key="t"
            class="addbtn"
            @click="store.addPiece(t as PieceType)"
          >
            <b>{{ TYPE_LABELS[t as PieceType] }}</b
            ><span>{{ defDims(t as PieceType) }} cm</span>
          </button>
        </div>
        <h3 class="mt">Escena</h3>
        <Outliner />
      </aside>
      <section class="center"><Viewport3D ref="viewport" /></section>
      <aside class="right"><PropertiesPanel /></aside>
    </main>
    <div v-if="status" class="toast">{{ status }}</div>
  </div>
</template>

<style scoped>
.app {
  display: flex;
  flex-direction: column;
  height: 100vh;
}
.toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding: 8px 12px;
  background: #292524;
  color: #f5f4f0;
}
.brand {
  font-size: 16px;
  letter-spacing: 0.01em;
}
.brand b {
  color: #f0b269;
}
.tools {
  display: flex;
  align-items: center;
  gap: 6px;
}
.sep {
  width: 1px;
  height: 22px;
  background: #57534e;
}
.export {
  margin-left: auto;
  display: flex;
  gap: 6px;
}
.tbtn {
  padding: 6px 10px;
  border-radius: 7px;
  border: 1px solid #57534e;
  background: #3f3a36;
  color: #f5f4f0;
  cursor: pointer;
  font-size: 12.5px;
}
.tbtn:hover:not(:disabled) {
  background: #57534e;
}
.tbtn.on {
  background: #b45309;
  border-color: #b45309;
}
.tbtn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.tbtn.main {
  background: #b45309;
  border-color: #d97706;
  font-weight: 700;
}
.tbtn.main:hover {
  background: #92400e;
}
.tbtn.danger:hover {
  background: #7f1d1d;
}
.grav {
  font-size: 12px;
  display: flex;
  gap: 6px;
  align-items: center;
  cursor: pointer;
  white-space: nowrap;
}
.grav input {
  width: 88px;
  accent-color: #d97706;
}
.snap {
  font-size: 12px;
  display: flex;
  gap: 5px;
  align-items: center;
  cursor: pointer;
}
.main {
  flex: 1;
  display: flex;
  min-height: 0;
}
.left {
  width: 272px;
  flex: none;
  overflow-y: auto;
  padding: 14px;
  background: #faf8f3;
  border-right: 1px solid #e7e0d0;
}
.right {
  width: 296px;
  flex: none;
  overflow-y: auto;
  padding: 14px;
  background: #faf8f3;
  border-left: 1px solid #e7e0d0;
}
.left h3,
.right h3 {
  font-size: 13px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #78716c;
  margin: 0 0 10px;
}
.left h3.mt {
  margin-top: 18px;
}
.center {
  flex: 1;
  min-width: 0;
}
.addgrid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.addbtn {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 9px 10px;
  border: 1px solid #ddd5c3;
  background: #fff;
  border-radius: 9px;
  cursor: pointer;
}
.addbtn:hover {
  border-color: #b45309;
  background: #fff7ea;
}
.addbtn b {
  font-size: 13px;
  color: #292524;
}
.addbtn span {
  font-size: 11px;
  color: #a8a29e;
}
.toast {
  position: fixed;
  bottom: 18px;
  left: 50%;
  transform: translateX(-50%);
  background: #292524;
  color: #fff;
  padding: 9px 16px;
  border-radius: 99px;
  font-size: 13px;
  z-index: 50;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.3);
}
@media (max-width: 880px) {
  .main {
    flex-direction: column;
    overflow-y: auto;
  }
  .left,
  .right {
    width: auto;
    border: none;
  }
  .center {
    min-height: 55vh;
  }
  .app {
    height: auto;
    min-height: 100vh;
  }
}
</style>
