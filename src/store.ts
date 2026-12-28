import { defineStore } from 'pinia'
import * as THREE from 'three'
import {
  Piece,
  GroupNode,
  PieceType,
  ProjectData,
  Vec3,
  TYPE_DEFAULTS,
  TYPE_LABELS,
  round2,
} from './model'

const LS_KEY = 'muebles-3d-proyecto-v1'
type Mode = 'translate' | 'rotate' | 'scale'
interface Snapshot {
  pieces: Piece[]
  groups: GroupNode[]
  counter: number
}
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v))

function initialGravity(): number {
  try {
    const g = JSON.parse(localStorage.getItem(LS_KEY) || '{}').gravity
    if (typeof g === 'number' && g >= 0 && g <= 30) return g
  } catch {}
  return 9.82
}
function initialGroundFriction(): number {
  try {
    const g = JSON.parse(localStorage.getItem(LS_KEY) || '{}').groundFriction
    if (typeof g === 'number' && g >= 0 && g <= 3) return g
  } catch {}
  return 0.5
}
function seed(): Snapshot {
  const wood = '#b08968'
  const pieces: Piece[] = [
    {
      id: 'pieza-2',
      type: 'estante',
      name: 'Tapa mesa',
      params: { w: 120, h: 3, d: 60 },
      pos: { x: 0, y: 36.5, z: 0 },
      rot: { x: 0, y: 0, z: 0 },
      color: wood,
      groupId: 'grupo-1',
      locked: false,
      material: 'madera',
    },
    ...(
      [
        [-54, -24],
        [54, -24],
        [-54, 24],
        [54, 24],
      ] as const
    ).map(([x, z], i) => ({
      id: `pieza-${3 + i}`,
      type: 'pata' as const,
      name: `Pata ${i + 1}`,
      params: { w: 6, h: 72, d: 6 },
      pos: { x, y: -1, z },
      rot: { x: 0, y: 0, z: 0 },
      color: '#44403c',
      groupId: 'grupo-1',
      locked: false,
      material: 'madera' as const,
    })),
  ]
  return {
    pieces,
    groups: [
      {
        id: 'grupo-1',
        name: 'Mesa',
        pos: { x: 0, y: 37, z: 0 },
        rot: { x: 0, y: 0, z: 0 },
        scale: 1,
        locked: false,
      },
    ],
    counter: 6,
  }
}

function normalize(pieces: Piece[]): Piece[] {
  return pieces.map((p) => ({
    ...p,
    material: p.material ?? 'madera',
    pinned: p.pinned ?? false,
    telaShape: p.telaShape ?? null,
    fluidShape: p.fluidShape ?? null,
    frictionMult: p.frictionMult ?? 1,
    rollingFriction: p.rollingFriction ?? 0.004,
  }))
}
function initialState(): Snapshot {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) {
      const d = JSON.parse(raw)
      if (Array.isArray(d.pieces) && Array.isArray(d.groups)) {
        return {
          pieces: normalize(d.pieces),
          groups: d.groups,
          counter: d.counter ?? d.pieces.length + d.groups.length,
        }
      }
    }
  } catch {
    /* proyecto corrupto: nueva escena */
  }
  return seed()
}

export const useEditorStore = defineStore('editor', {
  state: () => {
    const s = initialState()
    return {
      pieces: s.pieces as Piece[],
      groups: s.groups as GroupNode[],
      counter: s.counter,
      selectedIds: [] as string[],
      mode: 'translate' as Mode,
      snap: true,
      simulating: false,
      simRunId: 0,
      gravity: initialGravity(),
      groundFriction: initialGroundFriction(),
      history: [clone(s)] as Snapshot[],
      historyIndex: 0,
    }
  },
  getters: {
    selectedSingle: (s) => (s.selectedIds.length === 1 ? s.selectedIds[0] : null),
    pieceById: (s) => (id: string) => s.pieces.find((p) => p.id === id),
    groupById: (s) => (id: string) => s.groups.find((g) => g.id === id),
    isGroup: (s) => (id: string) => s.groups.some((g) => g.id === id),
  },
  actions: {
    snapshot(): Snapshot {
      return clone({ pieces: this.pieces, groups: this.groups, counter: this.counter })
    },
    pushHistory() {
      const cur = this.snapshot()
      if (JSON.stringify(cur) === JSON.stringify(this.history[this.historyIndex])) return
      this.history = this.history.slice(0, this.historyIndex + 1)
      this.history.push(cur)
      if (this.history.length > 80) this.history.shift()
      this.historyIndex = this.history.length - 1
    },
    restore(s: Snapshot) {
      this.pieces = clone(s.pieces)
      this.groups = clone(s.groups)
      this.counter = s.counter
      this.selectedIds = this.selectedIds.filter((id) => this.pieceById(id) || this.groupById(id))
    },
    undo() {
      if (this.historyIndex > 0) {
        this.historyIndex--
        this.restore(this.history[this.historyIndex])
      }
    },
    redo() {
      if (this.historyIndex < this.history.length - 1) {
        this.historyIndex++
        this.restore(this.history[this.historyIndex])
      }
    },

    select(id: string | null, additive = false) {
      if (id === null) {
        if (!additive) this.selectedIds = []
        return
      }
      if (additive) {
        this.selectedIds = this.selectedIds.includes(id)
          ? this.selectedIds.filter((x) => x !== id)
          : [...this.selectedIds, id]
      } else this.selectedIds = [id]
    },
    nextId(prefix: string) {
      return `${prefix}-${++this.counter}`
    },

    addPiece(type: PieceType) {
      const d = TYPE_DEFAULTS[type]
      const off = (this.pieces.length % 6) * 10 - 20
      const count = this.pieces.filter((p) => p.type === type).length + 1
      const piece: Piece = {
        id: this.nextId('pieza'),
        type,
        name: `${TYPE_LABELS[type]} ${count}`,
        params: { ...d.params },
        color: d.color,
        groupId: null,
        locked: false,
        pos: { x: d.pos.x + off, y: d.pos.y, z: d.pos.z + off * 0.6 },
        rot: { ...d.rot },
        material: type === 'tela' ? 'tela' : 'madera',
        pinned: false,
        telaShape: null,
        fluidShape: null,
        frictionMult: 1,
        rollingFriction: type === 'rueda' ? 0.01 : 0.004,
      }
      this.pieces.push(piece)
      this.selectedIds = [piece.id]
      this.pushHistory()
      return piece
    },

    groupSelected() {
      const ids = this.selectedIds.filter((id) => {
        const p = this.pieceById(id)
        return p && !p.groupId
      })
      if (ids.length < 2) return
      const center: Vec3 = { x: 0, y: 0, z: 0 }
      ids.forEach((id) => {
        const p = this.pieceById(id)!
        center.x += p.pos.x
        center.y += p.pos.y
        center.z += p.pos.z
      })
      center.x = round2(center.x / ids.length)
      center.y = round2(center.y / ids.length)
      center.z = round2(center.z / ids.length)
      const g: GroupNode = {
        id: this.nextId('grupo'),
        name: `Grupo ${this.groups.length + 1}`,
        pos: center,
        rot: { x: 0, y: 0, z: 0 },
        scale: 1,
        locked: false,
      }
      this.groups.push(g)
      ids.forEach((id) => {
        const p = this.pieceById(id)!
        p.groupId = g.id
        p.pos = {
          x: round2(p.pos.x - center.x),
          y: round2(p.pos.y - center.y),
          z: round2(p.pos.z - center.z),
        }
      })
      this.selectedIds = [g.id]
      this.pushHistory()
    },

    ungroup(groupId: string) {
      const g = this.groupById(groupId)
      if (!g) return
      const q = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(
          THREE.MathUtils.degToRad(g.rot.x),
          THREE.MathUtils.degToRad(g.rot.y),
          THREE.MathUtils.degToRad(g.rot.z),
        ),
      )
      const kept: string[] = []
      this.pieces.forEach((p) => {
        if (p.groupId !== groupId) return
        const local = new THREE.Vector3(
          p.pos.x * g.scale,
          p.pos.y * g.scale,
          p.pos.z * g.scale,
        ).applyQuaternion(q)
        p.pos = {
          x: round2(local.x + g.pos.x),
          y: round2(local.y + g.pos.y),
          z: round2(local.z + g.pos.z),
        }
        const pq = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(
            THREE.MathUtils.degToRad(p.rot.x),
            THREE.MathUtils.degToRad(p.rot.y),
            THREE.MathUtils.degToRad(p.rot.z),
          ),
        )
        const e = new THREE.Euler().setFromQuaternion(q.multiply(pq), 'XYZ')
        p.rot = {
          x: round2(THREE.MathUtils.radToDeg(e.x)),
          y: round2(THREE.MathUtils.radToDeg(e.y)),
          z: round2(THREE.MathUtils.radToDeg(e.z)),
        }
        Object.keys(p.params).forEach((k) => {
          p.params[k] = round2(p.params[k] * g.scale)
        })
        p.groupId = null
        kept.push(p.id)
      })
      this.groups = this.groups.filter((x) => x.id !== groupId)
      this.selectedIds = kept
      this.pushHistory()
    },

    duplicateSelection() {
      const newIds: string[] = []
      ;[...this.selectedIds].forEach((id) => {
        const g = this.groupById(id)
        if (g) {
          const ng: GroupNode = {
            ...clone(g),
            id: this.nextId('grupo'),
            name: g.name + ' copia',
            pos: { x: g.pos.x + 12, y: g.pos.y, z: g.pos.z + 12 },
          }
          this.groups.push(ng)
          this.pieces
            .filter((p) => p.groupId === id)
            .forEach((p) => {
              const np: Piece = {
                ...clone(p),
                id: this.nextId('pieza'),
                name: p.name + ' copia',
                groupId: ng.id,
              }
              this.pieces.push(np)
            })
          newIds.push(ng.id)
          return
        }
        const p = this.pieceById(id)
        if (!p) return
        const np: Piece = {
          ...clone(p),
          id: this.nextId('pieza'),
          name: p.name + ' copia',
          pos: { x: p.pos.x + 8, y: p.pos.y, z: p.pos.z + 8 },
        }
        this.pieces.push(np)
        newIds.push(np.id)
      })
      if (newIds.length) this.selectedIds = newIds
      this.pushHistory()
    },

    removeSelection() {
      if (!this.selectedIds.length) return
      const gids = this.selectedIds.filter((id) => this.groupById(id))
      this.pieces = this.pieces.filter(
        (p) => !this.selectedIds.includes(p.id) && !gids.includes(p.groupId ?? ''),
      )
      this.groups = this.groups.filter((g) => !gids.includes(g.id))
      this.selectedIds = []
      this.pushHistory()
    },

    serialize(): ProjectData {
      return {
        app: 'muebles-3d',
        version: 1,
        pieces: clone(this.pieces),
        groups: clone(this.groups),
        counter: this.counter,
        gravity: this.gravity,
        groundFriction: this.groundFriction,
      }
    },
    loadProject(d: ProjectData) {
      if (!Array.isArray(d.pieces) || !Array.isArray(d.groups)) throw new Error('Archivo no válido')
      this.pieces = normalize(d.pieces)
      this.groups = d.groups
      this.counter = d.counter ?? d.pieces.length + d.groups.length + 10
      if (typeof d.gravity === 'number' && d.gravity >= 0 && d.gravity <= 30)
        this.gravity = d.gravity
      if (typeof d.groundFriction === 'number' && d.groundFriction >= 0 && d.groundFriction <= 3)
        this.groundFriction = d.groundFriction
      this.selectedIds = []
      this.history = [this.snapshot()]
      this.historyIndex = 0
    },
    restartSim() {
      if (this.simulating) this.simRunId++
    },
    saveLocal() {
      try {
        localStorage.setItem(LS_KEY, JSON.stringify(this.serialize()))
      } catch {}
    },
  },
})
