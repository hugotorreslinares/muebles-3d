<script setup lang="ts">
import { computed } from 'vue'
import { useEditorStore } from '../store'
import { PARAM_DEFS, TYPE_LABELS, PALETTE, MATERIAL_PRESETS, isCloth, MaterialKind } from '../model'
const store = useEditorStore()
const piece = computed(() => store.selectedIds.length===1 ? store.pieceById(store.selectedIds[0]) : undefined)
const group = computed(() => store.selectedIds.length===1 ? store.groupById(store.selectedIds[0]) : undefined)
const multiUngrouped = computed(() => store.selectedIds.filter(id => { const p = store.pieceById(id); return p && !p.groupId }).length)
const axes = ['x','y','z'] as const
function hist() { store.pushHistory() }
function onMaterial() { const p = piece.value; if (!p) return; if (p.material !== 'tela') p.telaShape = null; hist() }
function onParams() { const p = piece.value; if (p?.telaShape) p.telaShape = null; if (p?.fluidShape) p.fluidShape = null; hist() }
</script>
<template>
  <div class="panel">
    <template v-if="store.selectedIds.length > 1">
      <h3>{{ store.selectedIds.length }} elementos</h3>
      <p class="hint">Para agrupar, selecciona piezas sueltas (sin grupo).</p>
      <button class="btn primary" :disabled="multiUngrouped < 2" @click="store.groupSelected()">Agrupar piezas ({{ multiUngrouped }})</button>
      <button class="btn" @click="store.duplicateSelection()">Duplicar</button>
      <button class="btn danger" @click="store.removeSelection()">Eliminar</button>
    </template>

    <template v-else-if="piece">
      <h3>{{ TYPE_LABELS[piece.type] }}</h3>
      <label class="fld">Nombre<input v-model="piece.name" @change="hist" /></label>
      <div class="grid3">
        <label v-for="ax in axes" :key="ax" class="fld">Pos {{ ax.toUpperCase() }}
          <input type="number" step="1" v-model.number="piece.pos[ax]" @change="hist" />
        </label>
      </div>
      <p class="hint" v-if="piece.groupId">Posición local al grupo.</p>
      <div class="grid3">
        <label v-for="ax in axes" :key="ax" class="fld">Rot {{ ax.toUpperCase() }}°
          <input type="number" step="15" v-model.number="piece.rot[ax]" @change="hist" />
        </label>
      </div>
      <h4>Dimensiones (cm)</h4>
      <label v-for="def in PARAM_DEFS[piece.type]" :key="def.key" class="fld">{{ def.label }}
        <input type="number" :step="def.step" :min="def.min" v-model.number="piece.params[def.key]" @change="onParams" />
      </label>
      <h4>Material / física</h4>
      <label class="fld" v-if="piece.type !== 'fluido'">Tipo de material
        <select v-model="piece.material" @change="onMaterial">
          <option v-for="(preset, key) in MATERIAL_PRESETS" :key="key" :value="key">{{ preset.label }}</option>
          <option value="tela">Tela (flexible)</option>
        </select>
      </label>
      <p class="hint" v-if="piece.type !== 'fluido' && piece.material !== 'tela' && piece.material in MATERIAL_PRESETS">
        Densidad {{ MATERIAL_PRESETS[piece.material as Exclude<MaterialKind,'tela'>].density }} kg/m³ · fricción {{ MATERIAL_PRESETS[piece.material as Exclude<MaterialKind,'tela'>].friction }} · rebote {{ MATERIAL_PRESETS[piece.material as Exclude<MaterialKind,'tela'>].restitution }}.<br/>
        En simulación cae si está suelto; bloqueado o en grupo actúa como obstáculo fijo.
      </p>
      <template v-if="isCloth(piece)">
        <label class="check"><input type="checkbox" v-model="piece.pinned" @change="hist" /> Pinchar borde superior (cortina)</label>
        <button class="btn" :disabled="!piece.telaShape" @click="piece.telaShape = null; hist()">Restablecer forma plana</button>
        <p class="hint">Tela flexible: se deforma, cae y drapea sobre sólidos/suelo al simular. Al detener la simulación se guarda la forma deformada.</p>
      </template>
      <template v-if="piece.type !== 'fluido' && piece.material !== 'tela'">
        <h4>Rozamiento</h4>
        <label class="fld">Fricción superficie (×) <input type="number" min="0" max="3" step="0.05" v-model.number="piece.frictionMult" @change="hist" /></label>
        <template v-if="['cilindro','barra','rueda'].includes(piece.type)">
          <label class="fld">Fricción al rodar (0–0.15) <input type="number" min="0" max="0.15" step="0.005" v-model.number="piece.rollingFriction" @change="hist" /></label>
        </template>
        <p class="hint">Fricción alta: la rueda agarra y gira. Baja: desliza/patina. Fricción al rodar alta: se detiene antes. Se combina con la fricción del suelo.</p>
      </template>
      <template v-if="piece.type === 'fluido'">
        <p class="hint">Fluido de partículas: al simular se vierte, salpica y se apoya en sólidos/suelo. <b>Viscosidad</b> 0 = agua, 100 = miel (en Dimensiones). Gravedad global en la barra superior.</p>
        <button class="btn" :disabled="!piece.fluidShape" @click="piece.fluidShape = null; hist()">Restablecer volumen inicial</button>
      </template>
      <h4>Color</h4>
      <div class="palette">
        <button v-for="c in PALETTE" :key="c" class="sw" :style="{ background: c }" :class="{ on: piece.color===c }" @click="piece.color=c; hist()" />
        <input type="color" v-model="piece.color" @change="hist" title="Color personalizado" />
      </div>
      <div class="rowbtns">
        <button class="btn" @click="piece.locked = !piece.locked; hist()">{{ piece.locked ? '🔒 Bloqueado' : '🔓 Bloquear' }}</button>
        <button class="btn" @click="store.select(piece.id); store.duplicateSelection()">Duplicar</button>
      </div>
      <button v-if="piece.groupId" class="btn" @click="store.select(piece.groupId); store.ungroup(piece.groupId)">Desagrupar todo</button>
      <button class="btn danger" @click="store.select(piece.id); store.removeSelection()">Eliminar pieza</button>
      <p class="hint">Escala de pieza: usa las dimensiones. Escala libre solo en grupos.</p>
    </template>

    <template v-else-if="group">
      <h3>▣ {{ group.name }}</h3>
      <label class="fld">Nombre<input v-model="group.name" @change="hist" /></label>
      <p class="hint">{{ store.pieces.filter(p=>p.groupId===group!.id).length }} piezas · escala uniforme del conjunto</p>
      <div class="grid3">
        <label v-for="ax in axes" :key="ax" class="fld">Pos {{ ax.toUpperCase() }}
          <input type="number" step="1" v-model.number="group.pos[ax]" @change="hist" />
        </label>
      </div>
      <div class="grid3">
        <label v-for="ax in axes" :key="ax" class="fld">Rot {{ ax.toUpperCase() }}°
          <input type="number" step="15" v-model.number="group.rot[ax]" @change="hist" />
        </label>
      </div>
      <label class="fld">Escala del grupo (1 = 100%)
        <input type="number" step="0.1" min="0.1" v-model.number="group.scale" @change="hist" />
      </label>
      <div class="rowbtns">
        <button class="btn" @click="group.locked = !group.locked; hist()">{{ group.locked ? '🔒 Bloqueado' : '🔓 Bloquear' }}</button>
        <button class="btn" @click="store.select(group.id); store.duplicateSelection()">Duplicar</button>
      </div>
      <button class="btn" @click="store.ungroup(group.id)">Desagrupar (aplica escala a piezas)</button>
      <button class="btn danger" @click="store.select(group.id); store.removeSelection()">Eliminar grupo</button>
    </template>

    <template v-else>
      <h3>Sin selección</h3>
      <p class="hint">Clic en una pieza o en el panel izquierdo.</p>
      <p class="hint">Ctrl+clic agrega a la selección → botón «Agrupar».</p>
      <h4>Superficie (suelo)</h4>
      <label class="fld">Fricción del suelo <input type="number" min="0" max="2" step="0.05" v-model.number="store.groundFriction" @change="hist" /></label>
      <p class="hint">Superficie donde apoyan piezas, tela y fluido. Baja = resbaloso (ruedas deslizan), alta = agarra y rueda.</p>
      <ul class="tips">
        <li><b>1 / 2 / 3</b> mover, rotar, escalar grupo</li>
        <li><b>Ctrl+Z / Ctrl+Y</b> deshacer / rehacer</li>
        <li><b>Supr / Retroceso / X</b> eliminar selección (mesa incluida)</li>
        <li><b>Ctrl+D</b> duplicar</li>
        <li>Arrastrar gizmo mueve con snap de 1 cm</li>
      </ul>
      <p class="hint">{{ store.pieces.length }} piezas · {{ store.groups.length }} grupos<br/>Unidades en cm. STL se exporta en mm.</p>
    </template>
  </div>
</template>
<style scoped>
.panel { display: flex; flex-direction: column; gap: 10px; }
.panel h3 { font-size: 15px; margin: 2px 0; }
.panel h4 { font-size: 12px; text-transform: uppercase; letter-spacing: .06em; color: #78716c; margin: 8px 0 0; }
.hint { font-size: 12px; color: #78716c; line-height: 1.45; }
.fld { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: #57534e; }
.fld input, .fld select { padding: 7px 8px; border: 1px solid #d6d3d1; border-radius: 6px; font-size: 13px; width: 100%; box-sizing: border-box; background: #fff; }
.fld input:focus { outline: 2px solid #f0b269; border-color: transparent; }
.grid3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; }
.btn { padding: 8px 10px; border: 1px solid #d6d3d1; background: #fff; border-radius: 7px; cursor: pointer; font-size: 13px; text-align: left; }
.btn:hover:not(:disabled) { background: #f5f1e8; }
.btn:disabled { opacity: .45; cursor: not-allowed; }
.btn.primary { background: #b45309; color: #fff; border-color: #b45309; font-weight: 600; }
.btn.primary:hover:not(:disabled) { background: #92400e; }
.btn.danger { color: #b91c1c; }
.rowbtns { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.palette { display: flex; flex-wrap: wrap; gap: 7px; align-items: center; }
.sw { width: 26px; height: 26px; border-radius: 7px; border: 2px solid rgba(0,0,0,.15); cursor: pointer; padding: 0; }
.sw.on { border-color: #b45309; box-shadow: 0 0 0 2px #fdeeda; }
.palette input[type=color] { width: 34px; height: 28px; border: 1px solid #d6d3d1; border-radius: 6px; padding: 2px; background: #fff; cursor: pointer; }
.check { display: flex; gap: 8px; align-items: center; font-size: 13px; color: #44403c; cursor: pointer; }
.tips { font-size: 12px; color: #57534e; line-height: 1.7; padding-left: 16px; margin: 0; }
</style>
