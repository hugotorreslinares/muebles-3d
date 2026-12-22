import { computed } from 'vue';
import { useEditorStore } from '../store';
import { dimsLabel, TYPE_LABELS, isCloth } from '../model';
const store = useEditorStore();
const ungrouped = computed(() => store.pieces.filter(p => !p.groupId));
const childrenOf = (gid) => store.pieces.filter(p => p.groupId === gid);
function rowClick(id, e) { store.select(id, e.ctrlKey || e.metaKey || e.shiftKey); }
function isSel(id) { return store.selectedIds.includes(id); }
debugger; /* PartiallyEnd: #3632/scriptSetup.vue */
const __VLS_ctx = {};
let __VLS_components;
let __VLS_directives;
/** @type {__VLS_StyleScopedClasses['row']} */ ;
/** @type {__VLS_StyleScopedClasses['row']} */ ;
/** @type {__VLS_StyleScopedClasses['row']} */ ;
/** @type {__VLS_StyleScopedClasses['tag']} */ ;
/** @type {__VLS_StyleScopedClasses['tag']} */ ;
/** @type {__VLS_StyleScopedClasses['mini']} */ ;
// CSS variable injection 
// CSS variable injection end 
__VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
    ...{ class: "outliner" },
});
for (const [g] of __VLS_getVForSourceType((__VLS_ctx.store.groups))) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        key: (g.id),
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ onClick: (...[$event]) => {
                __VLS_ctx.rowClick(g.id, $event);
            } },
        ...{ class: "row group-row" },
        ...{ class: ({ sel: __VLS_ctx.isSel(g.id) }) },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
        ...{ class: "ico" },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
        ...{ class: "nm" },
    });
    (g.name);
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
        ...{ class: "badge" },
    });
    (Math.round(g.scale * 100));
    __VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
        ...{ onClick: (...[$event]) => {
                g.locked = !g.locked;
                __VLS_ctx.store.pushHistory();
            } },
        ...{ class: "mini" },
        title: (g.locked ? 'Desbloquear' : 'Bloquear'),
    });
    (g.locked ? '🔒' : '🔓');
    __VLS_asFunctionalElement(__VLS_intrinsicElements.button, __VLS_intrinsicElements.button)({
        ...{ onClick: (...[$event]) => {
                __VLS_ctx.store.select(g.id);
                __VLS_ctx.store.ungroup(g.id);
            } },
        ...{ class: "mini" },
        title: "Desagrupar",
    });
    for (const [p] of __VLS_getVForSourceType((__VLS_ctx.childrenOf(g.id)))) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
            ...{ onClick: (...[$event]) => {
                    __VLS_ctx.rowClick(p.id, $event);
                } },
            key: (p.id),
            ...{ class: "row child" },
            ...{ class: ({ sel: __VLS_ctx.isSel(p.id) }) },
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
            ...{ class: "swatch" },
            ...{ style: ({ background: p.color }) },
        });
        __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
            ...{ class: "nm" },
        });
        (p.name);
        __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
            ...{ class: "dims" },
        });
        (__VLS_ctx.dimsLabel(p));
        if (__VLS_ctx.isCloth(p)) {
            __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
                ...{ class: "tag flex" },
            });
        }
        if (p.type === 'fluido') {
            __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
                ...{ class: "tag fluid" },
            });
        }
        if (p.locked) {
            __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
                ...{ class: "lk" },
            });
        }
    }
}
for (const [p] of __VLS_getVForSourceType((__VLS_ctx.ungrouped))) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.div, __VLS_intrinsicElements.div)({
        ...{ onClick: (...[$event]) => {
                __VLS_ctx.rowClick(p.id, $event);
            } },
        key: (p.id),
        ...{ class: "row" },
        ...{ class: ({ sel: __VLS_ctx.isSel(p.id) }) },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
        ...{ class: "swatch" },
        ...{ style: ({ background: p.color }) },
    });
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
        ...{ class: "nm" },
    });
    (p.name);
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
        ...{ class: "dims" },
    });
    (__VLS_ctx.dimsLabel(p));
    if (__VLS_ctx.isCloth(p)) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
            ...{ class: "tag flex" },
        });
    }
    if (p.type === 'fluido') {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
            ...{ class: "tag fluid" },
        });
    }
    __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
        ...{ class: "tag" },
    });
    (__VLS_ctx.TYPE_LABELS[p.type]);
    if (p.locked) {
        __VLS_asFunctionalElement(__VLS_intrinsicElements.span, __VLS_intrinsicElements.span)({
            ...{ class: "lk" },
        });
    }
}
if (!__VLS_ctx.store.pieces.length) {
    __VLS_asFunctionalElement(__VLS_intrinsicElements.p, __VLS_intrinsicElements.p)({
        ...{ class: "empty" },
    });
}
/** @type {__VLS_StyleScopedClasses['outliner']} */ ;
/** @type {__VLS_StyleScopedClasses['row']} */ ;
/** @type {__VLS_StyleScopedClasses['group-row']} */ ;
/** @type {__VLS_StyleScopedClasses['sel']} */ ;
/** @type {__VLS_StyleScopedClasses['ico']} */ ;
/** @type {__VLS_StyleScopedClasses['nm']} */ ;
/** @type {__VLS_StyleScopedClasses['badge']} */ ;
/** @type {__VLS_StyleScopedClasses['mini']} */ ;
/** @type {__VLS_StyleScopedClasses['mini']} */ ;
/** @type {__VLS_StyleScopedClasses['row']} */ ;
/** @type {__VLS_StyleScopedClasses['child']} */ ;
/** @type {__VLS_StyleScopedClasses['sel']} */ ;
/** @type {__VLS_StyleScopedClasses['swatch']} */ ;
/** @type {__VLS_StyleScopedClasses['nm']} */ ;
/** @type {__VLS_StyleScopedClasses['dims']} */ ;
/** @type {__VLS_StyleScopedClasses['tag']} */ ;
/** @type {__VLS_StyleScopedClasses['flex']} */ ;
/** @type {__VLS_StyleScopedClasses['tag']} */ ;
/** @type {__VLS_StyleScopedClasses['fluid']} */ ;
/** @type {__VLS_StyleScopedClasses['lk']} */ ;
/** @type {__VLS_StyleScopedClasses['row']} */ ;
/** @type {__VLS_StyleScopedClasses['sel']} */ ;
/** @type {__VLS_StyleScopedClasses['swatch']} */ ;
/** @type {__VLS_StyleScopedClasses['nm']} */ ;
/** @type {__VLS_StyleScopedClasses['dims']} */ ;
/** @type {__VLS_StyleScopedClasses['tag']} */ ;
/** @type {__VLS_StyleScopedClasses['flex']} */ ;
/** @type {__VLS_StyleScopedClasses['tag']} */ ;
/** @type {__VLS_StyleScopedClasses['fluid']} */ ;
/** @type {__VLS_StyleScopedClasses['tag']} */ ;
/** @type {__VLS_StyleScopedClasses['lk']} */ ;
/** @type {__VLS_StyleScopedClasses['empty']} */ ;
var __VLS_dollars;
const __VLS_self = (await import('vue')).defineComponent({
    setup() {
        return {
            dimsLabel: dimsLabel,
            TYPE_LABELS: TYPE_LABELS,
            isCloth: isCloth,
            store: store,
            ungrouped: ungrouped,
            childrenOf: childrenOf,
            rowClick: rowClick,
            isSel: isSel,
        };
    },
});
export default (await import('vue')).defineComponent({
    setup() {
        return {};
    },
});
; /* PartiallyEnd: #4569/main.vue */
