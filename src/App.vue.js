import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useEditorStore } from './store';
import Viewport3D from './three/Viewport3D.vue';
import Outliner from './components/Outliner.vue';
import PropertiesPanel from './components/PropertiesPanel.vue';
import { TYPE_DEFAULTS, TYPE_LABELS } from './model';
const store = useEditorStore();
const viewport = ref(null);
const fileInput = ref(null);
const status = ref('');
let statusTimer;
let saveTimer;
function say(msg) {
    status.value = msg;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => (status.value = ''), 3500);
}
function defDims(t) {
    const p = TYPE_DEFAULTS[t].params;
    if (t === 'tela')
        return `${p.w}×${p.h} tela`;
    if (t === 'rueda')
        return `Ø${p.d}×${p.w} rueda`;
    return t === 'cilindro' || t === 'barra' ? `Ø${p.d}×${p.h}` : `${p.w}×${p.h}×${p.d}`;
}
function doExportAll() { const n = viewport.value?.exportSTLAll() ?? 0; say(n ? `STL generado: ${n} pieza(s), en mm` : 'Sin piezas para exportar'); }
function doExportEach() { const n = viewport.value?.exportSTLEach() ?? 0; say(n ? `STL por pieza: ${n} archivo(s)` : 'Sin piezas'); }
function doExportJSON() {
    const blob = new Blob([JSON.stringify(store.serialize(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'mueble.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    say('Proyecto guardado en JSON');
}
async function onFile(e) {
    const f = e.target.files?.[0];
    if (!f)
        return;
    try {
        store.loadProject(JSON.parse(await f.text()));
        say('Proyecto cargado');
    }
    catch {
        say('Archivo no válido');
    }
    ;
    e.target.value = '';
}
function newScene() {
    if (!confirm('¿Crear escena nueva? Se pierde el mueble actual (hay autoguardado local).'))
        return;
    store.loadProject({ app: 'muebles-3d', version: 1, pieces: [], groups: [], counter: 0 });
    say('Escena nueva');
}
function setMode(m) {
    if (m === 'scale' && store.pieceById(store.selectedIds[0] ?? '')) {
        say('Escala libre solo para grupos. En pieza usa las dimensiones.');
        return;
    }
    store.mode = m;
}
const modes = [
    { id: 'translate', label: 'Mover', key: '1' },
    { id: 'rotate', label: 'Rotar', key: '2' },
    { id: 'scale', label: 'Escalar grupo', key: '3' },
];
function onKey(e) {
    const t = e.target;
    if (t && ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))
        return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        e.shiftKey ? store.redo() : store.undo();
    }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        store.redo();
    }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        store.duplicateSelection();
    }
    else if (e.key === 'Delete' || e.key === 'Backspace')
        store.removeSelection();
    else if (e.key === 'Escape')
        store.select(null);
    else if (e.key === '1')
        store.mode = 'translate';
    else if (e.key === '2')
        store.mode = 'rotate';
    else if (e.key === '3' && !store.pieceById(store.selectedIds[0] ?? ''))
        store.mode = 'scale';
}
onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
watch(() => [store.pieces, store.groups], () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => store.saveLocal(), 500); }, { deep: true });
debugger; /* PartiallyEnd: #3632/scriptSetup.vue */
const __VLS_ctx = {};
let __VLS_components;
let __VLS_directives;
/** @type {__VLS_StyleScopedClasses['brand']} */ ;
/** @type {__VLS_StyleScopedClasses['tbtn']} */ ;
/** @type {__VLS_StyleScopedClasses['tbtn']} */ ;
/** @type {__VLS_StyleScopedClasses['tbtn']} */ ;
/** @type {__VLS_StyleScopedClasses['tbtn']} */ ;
/** @type {__VLS_StyleScopedClasses['tbtn']} */ ;
/** @type {__VLS_StyleScopedClasses['main']} */ ;
/** @type {__VLS_StyleScopedClasses['tbtn']} */ ;
/** @type {__VLS_StyleScopedClasses['grav']} */ ;
/** @type {__VLS_StyleScopedClasses['main']} */ ;
/** @type {__VLS_StyleScopedClasses['left']} */ ;
/** @type {__VLS_StyleScopedClasses['right']} */ ;
/** @type {__VLS_StyleScopedClasses['left']} */ ;
/** @type {__VLS_StyleScopedClasses['addbtn']} */ ;
/** @type {__VLS_StyleScopedClasses['addbtn']} */ ;
/** @type {__VLS_StyleScopedClasses['addbtn']} */ ;
/** @type {__VLS_StyleScopedClasses['main']} */ ;
/** @type {__VLS_StyleScopedClasses['left']} */ ;
/** @type {__VLS_StyleScopedClasses['right']} */ ;
/** @type {__VLS_StyleScopedClasses['center']} */ ;
/** @type {__VLS_StyleScopedClasses['app']} */ ;
// CSS variable injection 
// CSS variable injection end 
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "app" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.header, __VLS_intrinsicElements.header)({
    ...{ class: "toolbar" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "brand" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.b, __VLS_intrinsicElements.b)({});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "tools" },
});
for (const [m] of __VLS_getVForSourceType((__VLS_ctx.modes))) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
        ...{ onClick: (...[$event]) => {
                __VLS_ctx.setMode(m.id);
            } },
        key: (m.id),
        ...{ class: "tbtn" },
        ...{ class: ({ on: __VLS_ctx.store.mode === m.id }) },
        title: (m.label + ' (' + m.key + ')'),
    });
    (m.label);
}
__VLS_asFunctionalElement(__VLS_intrinsicElements.label, __VLS_intrinsicElements.label)({
    ...{ class: "snap" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.input)({
    type: "checkbox",
});
(__VLS_ctx.store.snap);
__VLS_asFunctionalElement(__VLS_intrinsicElements.label, __VLS_intrinsicElements.label)({
    ...{ class: "grav" },
    title: "Gravedad global (m/s²). Tierra 9.8 · Luna 1.6 · 0 = ingravidez. Aplica en vivo a sólidos, tela y fluido.",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.input)({
    type: "range",
    min: "0",
    max: "25",
    step: "0.1",
});
(__VLS_ctx.store.gravity);
(__VLS_ctx.store.gravity.toFixed(1));
__VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
    ...{ onClick: (...[$event]) => {
            __VLS_ctx.store.simulating = !__VLS_ctx.store.simulating;
        } },
    ...{ class: "tbtn" },
    ...{ class: ({ on: __VLS_ctx.store.simulating }) },
    title: "Sólidos caen/colisionan (cannon-es). Telas se deforman y drapean sobre sólidos y suelo. Detener aplica el resultado.",
});
(__VLS_ctx.store.simulating ? '⏹ Detener sim' : '▶ Simular física');
if (__VLS_ctx.store.simulating) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
        ...{ onClick: (...[$event]) => {
                if (!(__VLS_ctx.store.simulating))
                    return;
                __VLS_ctx.store.restartSim();
            } },
        ...{ class: "tbtn" },
        title: "Reiniciar simulación desde la escena editada",
    });
}
__VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
    ...{ onClick: (...[$event]) => {
            __VLS_ctx.store.undo();
        } },
    ...{ class: "tbtn" },
    disabled: (__VLS_ctx.store.historyIndex <= 0),
    title: "Ctrl+Z",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
    ...{ onClick: (...[$event]) => {
            __VLS_ctx.store.redo();
        } },
    ...{ class: "tbtn" },
    disabled: (__VLS_ctx.store.historyIndex >= __VLS_ctx.store.history.length - 1),
    title: "Ctrl+Y",
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "sep" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "tools" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
    ...{ onClick: (...[$event]) => {
            __VLS_ctx.viewport?.setView('iso');
        } },
    ...{ class: "tbtn" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
    ...{ onClick: (...[$event]) => {
            __VLS_ctx.viewport?.setView('front');
        } },
    ...{ class: "tbtn" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
    ...{ onClick: (...[$event]) => {
            __VLS_ctx.viewport?.setView('top');
        } },
    ...{ class: "tbtn" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
    ...{ onClick: (...[$event]) => {
            __VLS_ctx.viewport?.setView('right');
        } },
    ...{ class: "tbtn" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "sep" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "tools" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
    ...{ onClick: (__VLS_ctx.doExportJSON) },
    ...{ class: "tbtn" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
    ...{ onClick: (...[$event]) => {
            __VLS_ctx.fileInput?.click();
        } },
    ...{ class: "tbtn" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
    ...{ onClick: (__VLS_ctx.newScene) },
    ...{ class: "tbtn danger" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "export" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
    ...{ onClick: (__VLS_ctx.doExportAll) },
    ...{ class: "tbtn main" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
    ...{ onClick: (__VLS_ctx.doExportEach) },
    ...{ class: "tbtn" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.input)({
    ...{ onChange: (__VLS_ctx.onFile) },
    ref: "fileInput",
    type: "file",
    accept: ".json,application/json",
    hidden: true,
});
/** @type {typeof __VLS_ctx.fileInput} */ ;
__VLS_asFunctionalElement(__VLS_intrinsicElements.main, __VLS_intrinsicElements.main)({
    ...{ class: "main" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.aside, __VLS_intrinsicElements.aside)({
    ...{ class: "left" },
});
__VLS_asFunctionalElement(__VLS_intrinsicElements.h3, __VLS_intrinsicElements.h3)({});
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "addgrid" },
});
for (const [def, t] of __VLS_getVForSourceType((__VLS_ctx.TYPE_DEFAULTS))) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
        ...{ onClick: (...[$event]) => {
                __VLS_ctx.store.addPiece(t);
            } },
        key: (t),
        ...{ class: "addbtn" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.b, __VLS_intrinsicElements.b)({});
    (__VLS_ctx.TYPE_LABELS[t]);
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({});
    (__VLS_ctx.defDims(t));
}
__VLS_asFunctionalElement(__VLS_intrinsicElements.h3, __VLS_intrinsicElements.h3)({
    ...{ class: "mt" },
});
/** @type {[typeof Outliner, ]} */ ;
// @ts-ignore
const __VLS_0 = __VLS_asFunctionalComponent(Outliner, new Outliner({}));
const __VLS_1 = __VLS_0({}, ...__VLS_functionalComponentArgsRest(__VLS_0));
__VLS_asFunctionalElement(__VLS_intrinsicElements.section, __VLS_intrinsicElements.section)({
    ...{ class: "center" },
});
/** @type {[typeof Viewport3D, ]} */ ;
// @ts-ignore
const __VLS_3 = __VLS_asFunctionalComponent(Viewport3D, new Viewport3D({
    ref: "viewport",
}));
const __VLS_4 = __VLS_3({
    ref: "viewport",
}, ...__VLS_functionalComponentArgsRest(__VLS_3));
/** @type {typeof __VLS_ctx.viewport} */ ;
var __VLS_6 = {};
var __VLS_5;
__VLS_asFunctionalElement(__VLS_intrinsicElements.aside, __VLS_intrinsicElements.aside)({
    ...{ class: "right" },
});
/** @type {[typeof PropertiesPanel, ]} */ ;
// @ts-ignore
const __VLS_8 = __VLS_asFunctionalComponent(PropertiesPanel, new PropertiesPanel({}));
const __VLS_9 = __VLS_8({}, ...__VLS_functionalComponentArgsRest(__VLS_8));
if (__VLS_ctx.status) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "toast" },
    });
    (__VLS_ctx.status);
}
/** @type {__VLS_StyleScopedClasses['app']} */ ;
/** @type {__VLS_StyleScopedClasses['toolbar']} */ ;
/** @type {__VLS_StyleScopedClasses['brand']} */ ;
/** @type {__VLS_StyleScopedClasses['tools']} */ ;
/** @type {__VLS_StyleScopedClasses['tbtn']} */ ;
/** @type {__VLS_StyleScopedClasses['on']} */ ;
/** @type {__VLS_StyleScopedClasses['snap']} */ ;
/** @type {__VLS_StyleScopedClasses['grav']} */ ;
/** @type {__VLS_StyleScopedClasses['tbtn']} */ ;
/** @type {__VLS_StyleScopedClasses['on']} */ ;
/** @type {__VLS_StyleScopedClasses['tbtn']} */ ;
/** @type {__VLS_StyleScopedClasses['tbtn']} */ ;
/** @type {__VLS_StyleScopedClasses['tbtn']} */ ;
/** @type {__VLS_StyleScopedClasses['sep']} */ ;
/** @type {__VLS_StyleScopedClasses['tools']} */ ;
/** @type {__VLS_StyleScopedClasses['tbtn']} */ ;
/** @type {__VLS_StyleScopedClasses['tbtn']} */ ;
/** @type {__VLS_StyleScopedClasses['tbtn']} */ ;
/** @type {__VLS_StyleScopedClasses['tbtn']} */ ;
/** @type {__VLS_StyleScopedClasses['sep']} */ ;
/** @type {__VLS_StyleScopedClasses['tools']} */ ;
/** @type {__VLS_StyleScopedClasses['tbtn']} */ ;
/** @type {__VLS_StyleScopedClasses['tbtn']} */ ;
/** @type {__VLS_StyleScopedClasses['tbtn']} */ ;
/** @type {__VLS_StyleScopedClasses['danger']} */ ;
/** @type {__VLS_StyleScopedClasses['export']} */ ;
/** @type {__VLS_StyleScopedClasses['tbtn']} */ ;
/** @type {__VLS_StyleScopedClasses['main']} */ ;
/** @type {__VLS_StyleScopedClasses['tbtn']} */ ;
/** @type {__VLS_StyleScopedClasses['main']} */ ;
/** @type {__VLS_StyleScopedClasses['left']} */ ;
/** @type {__VLS_StyleScopedClasses['addgrid']} */ ;
/** @type {__VLS_StyleScopedClasses['addbtn']} */ ;
/** @type {__VLS_StyleScopedClasses['mt']} */ ;
/** @type {__VLS_StyleScopedClasses['center']} */ ;
/** @type {__VLS_StyleScopedClasses['right']} */ ;
/** @type {__VLS_StyleScopedClasses['toast']} */ ;
// @ts-ignore
var __VLS_7 = __VLS_6;
var __VLS_dollars;
const __VLS_self = (await import('vue')).defineComponent({
    setup() {
        return {
            Viewport3D: Viewport3D,
            Outliner: Outliner,
            PropertiesPanel: PropertiesPanel,
            TYPE_DEFAULTS: TYPE_DEFAULTS,
            TYPE_LABELS: TYPE_LABELS,
            store: store,
            viewport: viewport,
            fileInput: fileInput,
            status: status,
            defDims: defDims,
            doExportAll: doExportAll,
            doExportEach: doExportEach,
            doExportJSON: doExportJSON,
            onFile: onFile,
            newScene: newScene,
            setMode: setMode,
            modes: modes,
        };
    },
});
export default (await import('vue')).defineComponent({
    setup() {
        return {};
    },
});
; /* PartiallyEnd: #4569/main.vue */
