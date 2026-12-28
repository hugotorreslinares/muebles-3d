import * as THREE from 'three'

export interface Vec3 {
  x: number
  y: number
  z: number
}
export type PieceType =
  | 'panel'
  | 'bloque'
  | 'cilindro'
  | 'estante'
  | 'pata'
  | 'puerta'
  | 'barra'
  | 'tela'
  | 'fluido'
  | 'rueda'
export type MaterialKind = 'madera' | 'metal' | 'plastico' | 'tela'
export interface TelaShape {
  nx: number
  ny: number
  positions: number[]
}
export interface FluidShape {
  spacing: number
  positions: number[]
}
export const MATERIAL_PRESETS: Record<
  Exclude<MaterialKind, 'tela'>,
  { label: string; density: number; friction: number; restitution: number }
> = {
  madera: { label: 'Madera (sólido)', density: 600, friction: 0.5, restitution: 0.08 },
  metal: { label: 'Metal (sólido)', density: 7800, friction: 0.35, restitution: 0.25 },
  plastico: { label: 'Plástico (sólido)', density: 1050, friction: 0.3, restitution: 0.4 },
}
export interface Piece {
  id: string
  type: PieceType
  name: string
  params: Record<string, number>
  pos: Vec3
  rot: Vec3
  color: string
  groupId: string | null
  locked: boolean
  material: MaterialKind
  pinned?: boolean
  telaShape?: TelaShape | null
  fluidShape?: FluidShape | null
  frictionMult?: number
  rollingFriction?: number
}
export interface GroupNode {
  id: string
  name: string
  pos: Vec3
  rot: Vec3
  scale: number
  locked: boolean
}
export interface ProjectData {
  app: string
  version: number
  pieces: Piece[]
  groups: GroupNode[]
  counter: number
  gravity?: number
  groundFriction?: number
}

export const TYPE_LABELS: Record<PieceType, string> = {
  panel: 'Panel',
  bloque: 'Bloque',
  cilindro: 'Cilindro',
  estante: 'Estante',
  pata: 'Pata',
  puerta: 'Puerta',
  barra: 'Barra',
  tela: 'Tela',
  fluido: 'Fluido',
  rueda: 'Rueda',
}

export interface ParamDef {
  key: string
  label: string
  step: number
  min: number
}
const L = (key: string, label: string, step = 0.5, min = 0.1): ParamDef => ({
  key,
  label,
  step,
  min,
})
export const PARAM_DEFS: Record<PieceType, ParamDef[]> = {
  panel: [L('w', 'Ancho (cm)'), L('h', 'Alto (cm)'), L('d', 'Grosor (cm)', 0.1)],
  bloque: [L('w', 'Ancho (cm)'), L('h', 'Alto (cm)'), L('d', 'Profundidad (cm)')],
  estante: [L('w', 'Ancho (cm)'), L('h', 'Grosor (cm)', 0.1), L('d', 'Profundidad (cm)')],
  puerta: [L('w', 'Ancho (cm)'), L('h', 'Alto (cm)'), L('d', 'Grosor (cm)', 0.1)],
  pata: [L('w', 'Ancho (cm)', 0.1), L('h', 'Alto (cm)'), L('d', 'Profundidad (cm)', 0.1)],
  cilindro: [L('d', 'Diámetro (cm)'), L('h', 'Altura (cm)')],
  barra: [L('d', 'Diámetro (cm)', 0.1), L('h', 'Largo (cm)')],
  tela: [L('w', 'Ancho (cm)'), L('h', 'Alto (cm)')],
  fluido: [
    L('w', 'Ancho (cm)'),
    L('h', 'Alto (cm)'),
    L('d', 'Profundidad (cm)'),
    L('visc', 'Viscosidad (0-100)', 1, 0),
  ],
  rueda: [L('d', 'Diámetro (cm)'), L('w', 'Grosor (cm)', 0.1)],
}

export interface TypeDefault {
  params: Record<string, number>
  color: string
  pos: Vec3
  rot: Vec3
}
export const TYPE_DEFAULTS: Record<PieceType, TypeDefault> = {
  panel: {
    params: { w: 60, h: 40, d: 1.8 },
    color: '#b08968',
    pos: { x: 0, y: 20, z: 0 },
    rot: { x: 0, y: 0, z: 0 },
  },
  bloque: {
    params: { w: 20, h: 20, d: 20 },
    color: '#a8a29e',
    pos: { x: 0, y: 10, z: 0 },
    rot: { x: 0, y: 0, z: 0 },
  },
  cilindro: {
    params: { d: 12, h: 50 },
    color: '#9db4c0',
    pos: { x: 0, y: 25, z: 0 },
    rot: { x: 0, y: 0, z: 0 },
  },
  estante: {
    params: { w: 90, h: 1.8, d: 30 },
    color: '#b08968',
    pos: { x: 0, y: 40, z: 0 },
    rot: { x: 0, y: 0, z: 0 },
  },
  pata: {
    params: { w: 6, h: 70, d: 6 },
    color: '#44403c',
    pos: { x: 0, y: 35, z: 0 },
    rot: { x: 0, y: 0, z: 0 },
  },
  puerta: {
    params: { w: 58, h: 68, d: 2 },
    color: '#c8a97e',
    pos: { x: 0, y: 34, z: 0 },
    rot: { x: 0, y: 0, z: 0 },
  },
  barra: {
    params: { d: 3, h: 44 },
    color: '#8a8d91',
    pos: { x: 0, y: 50, z: 18 },
    rot: { x: 0, y: 0, z: 90 },
  },
  tela: {
    params: { w: 100, h: 140 },
    color: '#cfd8dc',
    pos: { x: 0, y: 130, z: 0 },
    rot: { x: 0, y: 0, z: 0 },
  },
  fluido: {
    params: { w: 36, h: 28, d: 36, visc: 10 },
    color: '#5b8db8',
    pos: { x: 0, y: 110, z: 0 },
    rot: { x: 0, y: 0, z: 0 },
  },
  rueda: {
    params: { d: 40, w: 8 },
    color: '#3f4a54',
    pos: { x: 0, y: 20, z: 0 },
    rot: { x: 0, y: 0, z: 90 },
  },
}

export const PALETTE = [
  '#b08968',
  '#6f4e37',
  '#c8a97e',
  '#f2ede4',
  '#26221f',
  '#9aa0a6',
  '#7d8c74',
  '#5b7a99',
  '#b55242',
  '#d9a441',
]

const isRound = (t: PieceType) => t === 'cilindro' || t === 'barra' || t === 'rueda'
export const isCloth = (p: Piece) => p.material === 'tela' || p.type === 'tela'
export function clothDims(p: Piece): { w: number; h: number } {
  return { w: Math.max(p.params.w ?? p.params.d ?? 50, 5), h: Math.max(p.params.h ?? 50, 5) }
}
export function clothGrid(p: Piece): { nx: number; ny: number } {
  const { w, h } = clothDims(p)
  const cl = (n: number) => Math.min(41, Math.max(5, n))
  return { nx: cl(Math.round(w / 6) + 1), ny: cl(Math.round(h / 6) + 1) }
}
export function telaGeometry(shape: TelaShape): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(shape.positions, 3))
  const idx: number[] = []
  for (let j = 0; j < shape.ny - 1; j++)
    for (let i = 0; i < shape.nx - 1; i++) {
      const a = j * shape.nx + i,
        b = a + 1,
        c = a + shape.nx,
        d = c + 1
      idx.push(a, c, b, b, c, d)
    }
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

export function buildGeometry(piece: Piece): THREE.BufferGeometry {
  const p = piece.params
  if (isCloth(piece)) {
    if (
      piece.telaShape &&
      piece.telaShape.positions.length === piece.telaShape.nx * piece.telaShape.ny * 3
    )
      return telaGeometry(piece.telaShape)
    const { w, h } = clothDims(piece)
    const { nx, ny } = clothGrid(piece)
    return new THREE.PlaneGeometry(w, h, nx - 1, ny - 1)
  }
  if (piece.type === 'rueda') {
    return new THREE.CylinderGeometry(
      Math.max(p.d / 2, 0.05),
      Math.max(p.d / 2, 0.05),
      Math.max(p.w, 0.1),
      40,
    )
  }
  if (isRound(piece.type)) {
    return new THREE.CylinderGeometry(
      Math.max(p.d / 2, 0.05),
      Math.max(p.d / 2, 0.05),
      Math.max(p.h, 0.1),
      40,
    )
  }
  return new THREE.BoxGeometry(Math.max(p.w, 0.1), Math.max(p.h, 0.1), Math.max(p.d, 0.1))
}

export function dimsLabel(piece: Piece): string {
  const p = piece.params,
    f = (n: number) => Math.round(n * 10) / 10
  if (piece.type === 'tela' || isCloth(piece)) {
    const c = clothDims(piece)
    return `${f(c.w)}×${f(c.h)} tela`
  }
  if (piece.type === 'rueda') return `Ø${f(p.d)} × ${f(p.w)} rueda`
  if (isRound(piece.type)) return `Ø${f(p.d)} × ${f(p.h)}`
  return `${f(p.w)}×${f(p.h)}×${f(p.d)}`
}

export const round2 = (n: number) => Math.round(n * 100) / 100
