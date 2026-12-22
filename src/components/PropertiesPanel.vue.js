import { computed } from 'vue';
import { useEditorStore } from '../store';
import { PARAM_DEFS, TYPE_LABELS, PALETTE, MATERIAL_PRESETS, isCloth } from '../model';
const store = useEditorStore();
const piece = computed(() => store.selectedIds.length === 1 ? store.pieceById(store.selectedIds[0]) : undefined);
const group = computed(() => store.selectedIds.length === 1 ? store.groupById(store.selectedIds[0]) : undefined);
const multiUngrouped = computed(() => store.selectedIds.filter(id => { const p = store.pieceById(id); return p && !p.groupId; }).length);
const axes = ['x', 'y', 'z'];
function hist() { store.pushHistory(); }
function onMaterial() { const p = piece.value; if (!p)
    return; if (p.material !== 'tela')
    p.telaShape = null; hist(); }
function onParams() { const p = piece.value; if (p?.telaShape)
    p.telaShape = null; if (p?.fluidShape)
    p.fluidShape = null; hist(); }
debugger; /* PartiallyEnd: #3632/scriptSetup.vue */
const __VLS_ctx = {};
let __VLS_components;
let __VLS_directives;
/** @type {__VLS_StyleScopedClasses['panel']} */ ;
/** @type {__VLS_StyleScopedClasses['panel']} */ ;
/** @type {__VLS_StyleScopedClasses['fld']} */ ;
/** @type {__VLS_StyleScopedClasses['fld']} */ ;
/** @type {__VLS_StyleScopedClasses['fld']} */ ;
/** @type {__VLS_StyleScopedClasses['btn']} */ ;
/** @type {__VLS_StyleScopedClasses['btn']} */ ;
/** @type {__VLS_StyleScopedClasses['btn']} */ ;
/** @type {__VLS_StyleScopedClasses['btn']} */ ;
/** @type {__VLS_StyleScopedClasses['primary']} */ ;
/** @type {__VLS_StyleScopedClasses['btn']} */ ;
/** @type {__VLS_StyleScopedClasses['sw']} */ ;
/** @type {__VLS_StyleScopedClasses['palette']} */ ;
// CSS variable injection 
// CSS variable injection end 
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "panel" },
});
if (__VLS_ctx.store.selectedIds.length > 1) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.h3, __VLS_intrinsicElements.h3)({});
    (__VLS_ctx.store.selectedIds.length);
    __VLS_asFunctionalElement(__VLS_intrinsicElements.p, __VLS_intrinsicElements.p)({
        ...{ class: "hint" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
        ...{ onClick: (...[$event]) => {
                if (!(__VLS_ctx.store.selectedIds.length > 1))
                    return;
                __VLS_ctx.store.groupSelected();
            } },
        ...{ class: "btn primary" },
        disabled: (__VLS_ctx.multiUngrouped < 2),
    });
    (__VLS_ctx.multiUngrouped);
    __VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
        ...{ onClick: (...[$event]) => {
                if (!(__VLS_ctx.store.selectedIds.length > 1))
                    return;
                __VLS_ctx.store.duplicateSelection();
            } },
        ...{ class: "btn" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
        ...{ onClick: (...[$event]) => {
                if (!(__VLS_ctx.store.selectedIds.length > 1))
                    return;
                __VLS_ctx.store.removeSelection();
            } },
        ...{ class: "btn danger" },
    });
}
else if (__VLS_ctx.piece) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.h3, __VLS_intrinsicElements.h3)({});
    (__VLS_ctx.TYPE_LABELS[__VLS_ctx.piece.type]);
    __VLS_asFunctionalElement(__VLS_intrinsicElements.label, __VLS_intrinsicElements.label)({
        ...{ class: "fld" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.input)({
        ...{ onChange: (__VLS_ctx.hist) },
    });
    (__VLS_ctx.piece.name);
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "grid3" },
    });
    for (const [ax] of __VLS_getVForSourceType((__VLS_ctx.axes))) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.label, __VLS_intrinsicElements.label)({
            key: (ax),
            ...{ class: "fld" },
        });
        (ax.toUpperCase());
        __VLS_asFunctionalElement(__VLS_intrinsicElements.input)({
            ...{ onChange: (__VLS_ctx.hist) },
            type: "number",
            step: "1",
        });
        (__VLS_ctx.piece.pos[ax]);
    }
    if (__VLS_ctx.piece.groupId) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.p, __VLS_intrinsicElements.p)({
            ...{ class: "hint" },
        });
    }
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "grid3" },
    });
    for (const [ax] of __VLS_getVForSourceType((__VLS_ctx.axes))) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.label, __VLS_intrinsicElements.label)({
            key: (ax),
            ...{ class: "fld" },
        });
        (ax.toUpperCase());
        __VLS_asFunctionalElement(__VLS_intrinsicElements.input)({
            ...{ onChange: (__VLS_ctx.hist) },
            type: "number",
            step: "15",
        });
        (__VLS_ctx.piece.rot[ax]);
    }
    __VLS_asFunctionalElement(__VLS_intrinsicElements.h4, __VLS_intrinsicElements.h4)({});
    for (const [def] of __VLS_getVForSourceType((__VLS_ctx.PARAM_DEFS[__VLS_ctx.piece.type]))) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.label, __VLS_intrinsicElements.label)({
            key: (def.key),
            ...{ class: "fld" },
        });
        (def.label);
        __VLS_asFunctionalElement(__VLS_intrinsicElements.input)({
            ...{ onChange: (__VLS_ctx.onParams) },
            type: "number",
            step: (def.step),
            min: (def.min),
        });
        (__VLS_ctx.piece.params[def.key]);
    }
    __VLS_asFunctionalElement(__VLS_intrinsicElements.h4, __VLS_intrinsicElements.h4)({});
    if (__VLS_ctx.piece.type !== 'fluido') {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.label, __VLS_intrinsicElements.label)({
            ...{ class: "fld" },
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.select, __VLS_intrinsicElements.select)({
            ...{ onChange: (__VLS_ctx.onMaterial) },
            value: (__VLS_ctx.piece.material),
        });
        for (const [preset, key] of __VLS_getVForSourceType((__VLS_ctx.MATERIAL_PRESETS))) {
            __VLS_asFunctionalElement(__VLS_intrinsicElements.option, __VLS_intrinsicElements.option)({
                key: (key),
                value: (key),
            });
            (preset.label);
        }
        __VLS_asFunctionalElement(__VLS_intrinsicElements.option, __VLS_intrinsicElements.option)({
            value: "tela",
        });
    }
    if (__VLS_ctx.piece.type !== 'fluido' && __VLS_ctx.piece.material !== 'tela' && __VLS_ctx.piece.material in __VLS_ctx.MATERIAL_PRESETS) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.p, __VLS_intrinsicElements.p)({
            ...{ class: "hint" },
        });
        (__VLS_ctx.MATERIAL_PRESETS[__VLS_ctx.piece.material].density);
        (__VLS_ctx.MATERIAL_PRESETS[__VLS_ctx.piece.material].friction);
        (__VLS_ctx.MATERIAL_PRESETS[__VLS_ctx.piece.material].restitution);
        __VLS_asFunctionalElement(__VLS_intrinsicElements.br)({});
    }
    if (__VLS_ctx.isCloth(__VLS_ctx.piece)) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.label, __VLS_intrinsicElements.label)({
            ...{ class: "check" },
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.input)({
            ...{ onChange: (__VLS_ctx.hist) },
            type: "checkbox",
        });
        (__VLS_ctx.piece.pinned);
        __VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
            ...{ onClick: (...[$event]) => {
                    if (!!(__VLS_ctx.store.selectedIds.length > 1))
                        return;
                    if (!(__VLS_ctx.piece))
                        return;
                    if (!(__VLS_ctx.isCloth(__VLS_ctx.piece)))
                        return;
                    __VLS_ctx.piece.telaShape = null;
                    __VLS_ctx.hist();
                } },
            ...{ class: "btn" },
            disabled: (!__VLS_ctx.piece.telaShape),
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.p, __VLS_intrinsicElements.p)({
            ...{ class: "hint" },
        });
    }
    if (__VLS_ctx.piece.type !== 'fluido' && __VLS_ctx.piece.material !== 'tela') {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.h4, __VLS_intrinsicElements.h4)({});
        __VLS_asFunctionalElement(__VLS_intrinsicElements.label, __VLS_intrinsicElements.label)({
            ...{ class: "fld" },
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.input)({
            ...{ onChange: (__VLS_ctx.hist) },
            type: "number",
            min: "0",
            max: "3",
            step: "0.05",
        });
        (__VLS_ctx.piece.frictionMult);
        if (['cilindro', 'barra', 'rueda'].includes(__VLS_ctx.piece.type)) {
            __VLS_asFunctionalElement(__VLS_intrinsicElements.label, __VLS_intrinsicElements.label)({
                ...{ class: "fld" },
            });
            __VLS_asFunctionalElement(__VLS_intrinsicElements.input)({
                ...{ onChange: (__VLS_ctx.hist) },
                type: "number",
                min: "0",
                max: "0.15",
                step: "0.005",
            });
            (__VLS_ctx.piece.rollingFriction);
        }
        __VLS_asFunctionalElement(__VLS_intrinsicElements.p, __VLS_intrinsicElements.p)({
            ...{ class: "hint" },
        });
    }
    if (__VLS_ctx.piece.type === 'fluido') {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.p, __VLS_intrinsicElements.p)({
            ...{ class: "hint" },
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.b, __VLS_intrinsicElements.b)({});
        __VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
            ...{ onClick: (...[$event]) => {
                    if (!!(__VLS_ctx.store.selectedIds.length > 1))
                        return;
                    if (!(__VLS_ctx.piece))
                        return;
                    if (!(__VLS_ctx.piece.type === 'fluido'))
                        return;
                    __VLS_ctx.piece.fluidShape = null;
                    __VLS_ctx.hist();
                } },
            ...{ class: "btn" },
            disabled: (!__VLS_ctx.piece.fluidShape),
        });
    }
    __VLS_asFunctionalElement(__VLS_intrinsicElements.h4, __VLS_intrinsicElements.h4)({});
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "palette" },
    });
    for (const [c] of __VLS_getVForSourceType((__VLS_ctx.PALETTE))) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.button)({
            ...{ onClick: (...[$event]) => {
                    if (!!(__VLS_ctx.store.selectedIds.length > 1))
                        return;
                    if (!(__VLS_ctx.piece))
                        return;
                    __VLS_ctx.piece.color = c;
                    __VLS_ctx.hist();
                } },
            key: (c),
            ...{ class: "sw" },
            ...{ style: ({ background: c }) },
            ...{ class: ({ on: __VLS_ctx.piece.color === c }) },
        });
    }
    __VLS_asFunctionalElement(__VLS_intrinsicElements.input)({
        ...{ onChange: (__VLS_ctx.hist) },
        type: "color",
        title: "Color personalizado",
    });
    (__VLS_ctx.piece.color);
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "rowbtns" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
        ...{ onClick: (...[$event]) => {
                if (!!(__VLS_ctx.store.selectedIds.length > 1))
                    return;
                if (!(__VLS_ctx.piece))
                    return;
                __VLS_ctx.piece.locked = !__VLS_ctx.piece.locked;
                __VLS_ctx.hist();
            } },
        ...{ class: "btn" },
    });
    (__VLS_ctx.piece.locked ? '🔒 Bloqueado' : '🔓 Bloquear');
    __VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
        ...{ onClick: (...[$event]) => {
                if (!!(__VLS_ctx.store.selectedIds.length > 1))
                    return;
                if (!(__VLS_ctx.piece))
                    return;
                __VLS_ctx.store.select(__VLS_ctx.piece.id);
                __VLS_ctx.store.duplicateSelection();
            } },
        ...{ class: "btn" },
    });
    if (__VLS_ctx.piece.groupId) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
            ...{ onClick: (...[$event]) => {
                    if (!!(__VLS_ctx.store.selectedIds.length > 1))
                        return;
                    if (!(__VLS_ctx.piece))
                        return;
                    if (!(__VLS_ctx.piece.groupId))
                        return;
                    __VLS_ctx.store.select(__VLS_ctx.piece.groupId);
                    __VLS_ctx.store.ungroup(__VLS_ctx.piece.groupId);
                } },
            ...{ class: "btn" },
        });
    }
    __VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
        ...{ onClick: (...[$event]) => {
                if (!!(__VLS_ctx.store.selectedIds.length > 1))
                    return;
                if (!(__VLS_ctx.piece))
                    return;
                __VLS_ctx.store.select(__VLS_ctx.piece.id);
                __VLS_ctx.store.removeSelection();
            } },
        ...{ class: "btn danger" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.p, __VLS_intrinsicElements.p)({
        ...{ class: "hint" },
    });
}
else if (__VLS_ctx.group) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.h3, __VLS_intrinsicElements.h3)({});
    (__VLS_ctx.group.name);
    __VLS_asFunctionalElement(__VLS_intrinsicElements.label, __VLS_intrinsicElements.label)({
        ...{ class: "fld" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.input)({
        ...{ onChange: (__VLS_ctx.hist) },
    });
    (__VLS_ctx.group.name);
    __VLS_asFunctionalElement(__VLS_intrinsicElements.p, __VLS_intrinsicElements.p)({
        ...{ class: "hint" },
    });
    (__VLS_ctx.store.pieces.filter(p => p.groupId === __VLS_ctx.group.id).length);
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "grid3" },
    });
    for (const [ax] of __VLS_getVForSourceType((__VLS_ctx.axes))) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.label, __VLS_intrinsicElements.label)({
            key: (ax),
            ...{ class: "fld" },
        });
        (ax.toUpperCase());
        __VLS_asFunctionalElement(__VLS_intrinsicElements.input)({
            ...{ onChange: (__VLS_ctx.hist) },
            type: "number",
            step: "1",
        });
        (__VLS_ctx.group.pos[ax]);
    }
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "grid3" },
    });
    for (const [ax] of __VLS_getVForSourceType((__VLS_ctx.axes))) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.label, __VLS_intrinsicElements.label)({
            key: (ax),
            ...{ class: "fld" },
        });
        (ax.toUpperCase());
        __VLS_asFunctionalElement(__VLS_intrinsicElements.input)({
            ...{ onChange: (__VLS_ctx.hist) },
            type: "number",
            step: "15",
        });
        (__VLS_ctx.group.rot[ax]);
    }
    __VLS_asFunctionalElement(__VLS_intrinsicElements.label, __VLS_intrinsicElements.label)({
        ...{ class: "fld" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.input)({
        ...{ onChange: (__VLS_ctx.hist) },
        type: "number",
        step: "0.1",
        min: "0.1",
    });
    (__VLS_ctx.group.scale);
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ class: "rowbtns" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
        ...{ onClick: (...[$event]) => {
                if (!!(__VLS_ctx.store.selectedIds.length > 1))
                    return;
                if (!!(__VLS_ctx.piece))
                    return;
                if (!(__VLS_ctx.group))
                    return;
                __VLS_ctx.group.locked = !__VLS_ctx.group.locked;
                __VLS_ctx.hist();
            } },
        ...{ class: "btn" },
    });
    (__VLS_ctx.group.locked ? '🔒 Bloqueado' : '🔓 Bloquear');
    __VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
        ...{ onClick: (...[$event]) => {
                if (!!(__VLS_ctx.store.selectedIds.length > 1))
                    return;
                if (!!(__VLS_ctx.piece))
                    return;
                if (!(__VLS_ctx.group))
                    return;
                __VLS_ctx.store.select(__VLS_ctx.group.id);
                __VLS_ctx.store.duplicateSelection();
            } },
        ...{ class: "btn" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
        ...{ onClick: (...[$event]) => {
                if (!!(__VLS_ctx.store.selectedIds.length > 1))
                    return;
                if (!!(__VLS_ctx.piece))
                    return;
                if (!(__VLS_ctx.group))
                    return;
                __VLS_ctx.store.ungroup(__VLS_ctx.group.id);
            } },
        ...{ class: "btn" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
        ...{ onClick: (...[$event]) => {
                if (!!(__VLS_ctx.store.selectedIds.length > 1))
                    return;
                if (!!(__VLS_ctx.piece))
                    return;
                if (!(__VLS_ctx.group))
                    return;
                __VLS_ctx.store.select(__VLS_ctx.group.id);
                __VLS_ctx.store.removeSelection();
            } },
        ...{ class: "btn danger" },
    });
}
else {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.h3, __VLS_intrinsicElements.h3)({});
    __VLS_asFunctionalElement(__VLS_intrinsicElements.p, __VLS_intrinsicElements.p)({
        ...{ class: "hint" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.p, __VLS_intrinsicElements.p)({
        ...{ class: "hint" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.h4, __VLS_intrinsicElements.h4)({});
    __VLS_asFunctionalElement(__VLS_intrinsicElements.label, __VLS_intrinsicElements.label)({
        ...{ class: "fld" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.input)({
        ...{ onChange: (__VLS_ctx.hist) },
        type: "number",
        min: "0",
        max: "2",
        step: "0.05",
    });
    (__VLS_ctx.store.groundFriction);
    __VLS_asFunctionalElement(__VLS_intrinsicElements.p, __VLS_intrinsicElements.p)({
        ...{ class: "hint" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.ul, __VLS_intrinsicElements.ul)({
        ...{ class: "tips" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.li, __VLS_intrinsicElements.li)({});
    __VLS_asFunctionalElement(__VLS_intrinsicElements.b, __VLS_intrinsicElements.b)({});
    __VLS_asFunctionalElement(__VLS_intrinsicElements.li, __VLS_intrinsicElements.li)({});
    __VLS_asFunctionalElement(__VLS_intrinsicElements.b, __VLS_intrinsicElements.b)({});
    __VLS_asFunctionalElement(__VLS_intrinsicElements.li, __VLS_intrinsicElements.li)({});
    __VLS_asFunctionalElement(__VLS_intrinsicElements.b, __VLS_intrinsicElements.b)({});
    __VLS_asFunctionalElement(__VLS_intrinsicElements.b, __VLS_intrinsicElements.b)({});
    __VLS_asFunctionalElement(__VLS_intrinsicElements.li, __VLS_intrinsicElements.li)({});
    __VLS_asFunctionalElement(__VLS_intrinsicElements.p, __VLS_intrinsicElements.p)({
        ...{ class: "hint" },
    });
    (__VLS_ctx.store.pieces.length);
    (__VLS_ctx.store.groups.length);
    __VLS_asFunctionalElement(__VLS_intrinsicElements.br)({});
}
/** @type {__VLS_StyleScopedClasses['panel']} */ ;
/** @type {__VLS_StyleScopedClasses['hint']} */ ;
/** @type {__VLS_StyleScopedClasses['btn']} */ ;
/** @type {__VLS_StyleScopedClasses['primary']} */ ;
/** @type {__VLS_StyleScopedClasses['btn']} */ ;
/** @type {__VLS_StyleScopedClasses['btn']} */ ;
/** @type {__VLS_StyleScopedClasses['danger']} */ ;
/** @type {__VLS_StyleScopedClasses['fld']} */ ;
/** @type {__VLS_StyleScopedClasses['grid3']} */ ;
/** @type {__VLS_StyleScopedClasses['fld']} */ ;
/** @type {__VLS_StyleScopedClasses['hint']} */ ;
/** @type {__VLS_StyleScopedClasses['grid3']} */ ;
/** @type {__VLS_StyleScopedClasses['fld']} */ ;
/** @type {__VLS_StyleScopedClasses['fld']} */ ;
/** @type {__VLS_StyleScopedClasses['fld']} */ ;
/** @type {__VLS_StyleScopedClasses['hint']} */ ;
/** @type {__VLS_StyleScopedClasses['check']} */ ;
/** @type {__VLS_StyleScopedClasses['btn']} */ ;
/** @type {__VLS_StyleScopedClasses['hint']} */ ;
/** @type {__VLS_StyleScopedClasses['fld']} */ ;
/** @type {__VLS_StyleScopedClasses['fld']} */ ;
/** @type {__VLS_StyleScopedClasses['hint']} */ ;
/** @type {__VLS_StyleScopedClasses['hint']} */ ;
/** @type {__VLS_StyleScopedClasses['btn']} */ ;
/** @type {__VLS_StyleScopedClasses['palette']} */ ;
/** @type {__VLS_StyleScopedClasses['sw']} */ ;
/** @type {__VLS_StyleScopedClasses['on']} */ ;
/** @type {__VLS_StyleScopedClasses['rowbtns']} */ ;
/** @type {__VLS_StyleScopedClasses['btn']} */ ;
/** @type {__VLS_StyleScopedClasses['btn']} */ ;
/** @type {__VLS_StyleScopedClasses['btn']} */ ;
/** @type {__VLS_StyleScopedClasses['btn']} */ ;
/** @type {__VLS_StyleScopedClasses['danger']} */ ;
/** @type {__VLS_StyleScopedClasses['hint']} */ ;
/** @type {__VLS_StyleScopedClasses['fld']} */ ;
/** @type {__VLS_StyleScopedClasses['hint']} */ ;
/** @type {__VLS_StyleScopedClasses['grid3']} */ ;
/** @type {__VLS_StyleScopedClasses['fld']} */ ;
/** @type {__VLS_StyleScopedClasses['grid3']} */ ;
/** @type {__VLS_StyleScopedClasses['fld']} */ ;
/** @type {__VLS_StyleScopedClasses['fld']} */ ;
/** @type {__VLS_StyleScopedClasses['rowbtns']} */ ;
/** @type {__VLS_StyleScopedClasses['btn']} */ ;
/** @type {__VLS_StyleScopedClasses['btn']} */ ;
/** @type {__VLS_StyleScopedClasses['btn']} */ ;
/** @type {__VLS_StyleScopedClasses['btn']} */ ;
/** @type {__VLS_StyleScopedClasses['danger']} */ ;
/** @type {__VLS_StyleScopedClasses['hint']} */ ;
/** @type {__VLS_StyleScopedClasses['hint']} */ ;
/** @type {__VLS_StyleScopedClasses['fld']} */ ;
/** @type {__VLS_StyleScopedClasses['hint']} */ ;
/** @type {__VLS_StyleScopedClasses['tips']} */ ;
/** @type {__VLS_StyleScopedClasses['hint']} */ ;
var __VLS_dollars;
const __VLS_self = (await import('vue')).defineComponent({
    setup() {
        return {
            PARAM_DEFS: PARAM_DEFS,
            TYPE_LABELS: TYPE_LABELS,
            PALETTE: PALETTE,
            MATERIAL_PRESETS: MATERIAL_PRESETS,
            isCloth: isCloth,
            store: store,
            piece: piece,
            group: group,
            multiUngrouped: multiUngrouped,
            axes: axes,
            hist: hist,
            onMaterial: onMaterial,
            onParams: onParams,
        };
    },
});
export default (await import('vue')).defineComponent({
    setup() {
        return {};
    },
});
; /* PartiallyEnd: #4569/main.vue */
