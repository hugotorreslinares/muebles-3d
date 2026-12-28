<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { TransformControls } from 'three/addons/controls/TransformControls.js'
import { STLExporter } from 'three/addons/exporters/STLExporter.js'
import { useEditorStore } from '../store'
import {
  buildGeometry,
  round2,
  Piece,
  isCloth,
  clothDims,
  clothGrid,
  MATERIAL_PRESETS,
} from '../model'
import { PhysicsSim, SolidSpec, ClothInput, FluidInput } from '../physics/sim'

const store = useEditorStore()
const container = ref<HTMLDivElement | null>(null)
let renderer: THREE.WebGLRenderer | undefined
let scene: THREE.Scene
let camera: THREE.PerspectiveCamera
let controls: OrbitControls
let gizmo: TransformControls
let gizmoHelper: THREE.Object3D
let selectionBox: THREE.BoxHelper | null = null
let raf = 0
let ro: ResizeObserver | undefined
const groupObjs = new Map<string, THREE.Group>()
const pieceMeshes = new Map<string, THREE.Mesh>()
const geoSig = new Map<string, string>()
const shapeRefCache = new Map<string, unknown>()
const shapeSigCache = new Map<string, string>()
let curPR = Math.min(devicePixelRatio || 1, 2)
let resizeFn: (() => void) | null = null
let emaDt = 16.7,
  perfWin = 0,
  workEma = 4
let rafScheduled = false,
  controlsMoved = false
let frameCallback: (() => void) | null = null
const fpsEl = ref<HTMLSpanElement | null>(null)
let sim: PhysicsSim | null = null
let simDynamicIds: string[] = []
let simTelaIds: string[] = []
let simFluidIds: string[] = []
let pushDragId: string | null = null
let clothGrabbing = false
let lastGizmoKey = ''
const grabPlane = new THREE.Plane()
const lastPickPoint = new THREE.Vector3()
const pushPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
const pushTarget = new THREE.Vector3()
const fluidInstanced = new Map<string, THREE.InstancedMesh>()
const fluidSphereGeo = new THREE.SphereGeometry(1, 12, 9)
const _m4 = new THREE.Matrix4(),
  _qI = new THREE.Quaternion(),
  _vP = new THREE.Vector3(),
  _vS = new THREE.Vector3()
function ensureFluidInstanced(p: Piece, parent: THREE.Object3D) {
  let inst = fluidInstanced.get(p.id)
  if (!inst) {
    inst = new THREE.InstancedMesh(
      fluidSphereGeo,
      new THREE.MeshStandardMaterial({
        color: p.color,
        roughness: 0.18,
        metalness: 0,
        transparent: true,
        opacity: 0.92,
      }),
      2400,
    )
    inst.castShadow = true
    inst.frustumCulled = false
    fluidInstanced.set(p.id, inst)
    parent.add(inst)
  }
  ;(inst.material as THREE.MeshStandardMaterial).color.set(p.color)
  return inst
}
const simStartMatrices = new Map<string, THREE.Matrix4>()
const simClock = new THREE.Clock()
const raycaster = new THREE.Raycaster()
const pointer = new THREE.Vector2()
let downX = 0,
  downY = 0,
  downT = 0
const deg = THREE.MathUtils.degToRad
const rad2deg = THREE.MathUtils.radToDeg

function setFromStore(
  obj: THREE.Object3D,
  pos: { x: number; y: number; z: number },
  rot: { x: number; y: number; z: number },
  scale = 1,
) {
  obj.position.set(pos.x, pos.y, pos.z)
  obj.rotation.set(deg(rot.x), deg(rot.y), deg(rot.z))
  obj.scale.setScalar(scale)
}
function syncScene() {
  if (!scene || sim) return
  for (const g of store.groups) {
    let obj = groupObjs.get(g.id)
    if (!obj) {
      obj = new THREE.Group()
      obj.name = g.id
      groupObjs.set(g.id, obj)
    }
    if (obj.parent !== scene) scene.add(obj)
    setFromStore(obj, g.pos, g.rot, g.scale)
  }
  for (const p of store.pieces) {
    let mesh = pieceMeshes.get(p.id)
    let shapePart = ''
    const shp = p.telaShape || p.fluidShape
    if (shp) {
      if (shapeRefCache.get(p.id) !== shp) {
        shapeSigCache.set(p.id, shp.positions.join(','))
        shapeRefCache.set(p.id, shp)
      }
      shapePart = shapeSigCache.get(p.id) || ''
    }
    const sig =
      p.type + '|' + Object.values(p.params).join(',') + '|' + (p.material || '') + '|' + shapePart
    if (!mesh) {
      const mat = new THREE.MeshStandardMaterial({
        color: p.color,
        roughness: 0.72,
        metalness: 0.08,
        side: THREE.DoubleSide,
      })
      mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat)
      mesh.name = p.id
      mesh.userData.pieceId = p.id
      mesh.castShadow = true
      mesh.receiveShadow = true
      pieceMeshes.set(p.id, mesh)
      geoSig.set(p.id, '')
    }
    const sigChanged = geoSig.get(p.id) !== sig
    if (sigChanged) {
      const geo = buildGeometry(p)
      mesh.geometry.dispose()
      mesh.geometry = geo
      const edgeChild = mesh.children.find((ch) => ch.name === '__edge') as
        THREE.LineSegments | undefined
      if (edgeChild) {
        mesh.remove(edgeChild)
        edgeChild.geometry.dispose()
        ;(edgeChild.material as THREE.Material).dispose()
      }
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo, 24),
        new THREE.LineBasicMaterial({ color: 0x1c1917, transparent: true, opacity: 0.22 }),
      )
      edges.name = '__edge'
      if (isCloth(p)) edges.visible = false
      mesh.add(edges)
      geoSig.set(p.id, sig)
    }
    ;(mesh.material as THREE.MeshStandardMaterial).color.set(p.color)
    const parent: THREE.Object3D = (p.groupId && groupObjs.get(p.groupId)) || scene
    if (mesh.parent !== parent) parent.add(mesh)
    setFromStore(mesh, p.pos, p.rot, 1)
    if (p.type === 'fluido') {
      const inst = ensureFluidInstanced(p, mesh)
      const shape = p.fluidShape
      const hasShape = !!shape && shape.positions.length >= 3
      const mat = mesh.material as THREE.MeshStandardMaterial
      if (mat.transparent === hasShape) {
        mat.transparent = !hasShape
        mat.opacity = hasShape ? 1 : 0.35
        mat.needsUpdate = true
      }
      mesh.visible = !hasShape
      inst.visible = hasShape
      if (inst.parent !== mesh) mesh.add(inst)
      if (hasShape && sigChanged) {
        const n = shape!.positions.length / 3
        inst.count = n
        const r = shape!.spacing * 0.72
        for (let i = 0; i < n; i++) {
          _m4.compose(
            _vP.set(
              shape!.positions[i * 3],
              shape!.positions[i * 3 + 1],
              shape!.positions[i * 3 + 2],
            ),
            _qI,
            _vS.setScalar(r),
          )
          inst.setMatrixAt(i, _m4)
        }
        inst.instanceMatrix.needsUpdate = true
      }
      mesh.children.forEach((ch) => {
        if (ch.name === '__edge') ch.visible = !hasShape
      })
    }
  }
  for (const [id, mesh] of [...pieceMeshes]) {
    if (!store.pieceById(id)) {
      mesh.parent?.remove(mesh)
      mesh.geometry.dispose()
      ;(mesh.material as THREE.Material).dispose()
      mesh.children.forEach((ch) => {
        const l = ch as THREE.LineSegments
        ;(l.geometry as THREE.BufferGeometry)?.dispose()
        ;(l.material as THREE.Material)?.dispose()
      })
      pieceMeshes.delete(id)
      geoSig.delete(id)
      shapeRefCache.delete(id)
      shapeSigCache.delete(id)
      const fi = fluidInstanced.get(id)
      if (fi) {
        fi.parent?.remove(fi)
        ;(fi.material as THREE.Material).dispose()
        fluidInstanced.delete(id)
      }
    }
  }
  for (const [id, obj] of [...groupObjs])
    if (!store.groupById(id)) {
      obj.parent?.remove(obj)
      groupObjs.delete(id)
    }
  if (selectionBox) {
    try {
      selectionBox.update()
    } catch {}
  }
  if (renderer) renderer.shadowMap.needsUpdate = true
  requestRender()
}
function selectedObject(): THREE.Object3D | null {
  if (store.selectedIds.length !== 1) return null
  const id = store.selectedIds[0]
  return groupObjs.get(id) || pieceMeshes.get(id) || null
}
function isLockedSelected(): boolean {
  if (store.selectedIds.length !== 1) return false
  const id = store.selectedIds[0]
  return !!(store.groupById(id)?.locked || store.pieceById(id)?.locked)
}
function refreshGizmo() {
  if (!gizmo) return
  if (sim) {
    gizmo.detach()
    gizmoHelper.visible = false
    lastGizmoKey = ''
    if (selectionBox) {
      scene.remove(selectionBox)
      selectionBox.geometry.dispose()
      selectionBox = null
    }
    return
  }
  const obj = selectedObject()
  const gKey =
    store.selectedIds.join(',') + '|' + store.mode + '|' + store.snap + '|' + isLockedSelected()
  if (gKey === lastGizmoKey) return
  lastGizmoKey = gKey
  const single = obj && store.selectedIds.length === 1 ? store.selectedIds[0] : null
  const isPiece = single ? !!store.pieceById(single) : false
  gizmo.setMode(store.mode === 'scale' && isPiece ? 'translate' : store.mode)
  gizmo.setTranslationSnap(store.snap ? 1 : null)
  gizmo.setRotationSnap(store.snap ? deg(15) : null)
  gizmo.setScaleSnap(store.snap ? 0.1 : null)
  const show = !!obj && !isLockedSelected()
  if (show && obj) gizmo.attach(obj)
  else gizmo.detach()
  gizmoHelper.visible = show
  if (selectionBox) {
    scene.remove(selectionBox)
    selectionBox.geometry.dispose()
    selectionBox = null
  }
  if (obj) {
    selectionBox = new THREE.BoxHelper(obj, 0xd97706)
    selectionBox.material.depthTest = false
    selectionBox.renderOrder = 10
    scene.add(selectionBox)
  }
  requestRender()
}
function writeback(obj: THREE.Object3D) {
  const id = obj.name
  const pos = { x: round2(obj.position.x), y: round2(obj.position.y), z: round2(obj.position.z) }
  const rot = {
    x: round2(rad2deg(obj.rotation.x)),
    y: round2(rad2deg(obj.rotation.y)),
    z: round2(rad2deg(obj.rotation.z)),
  }
  const g = store.groupById(id)
  if (g) {
    g.pos = pos
    g.rot = rot
    g.scale = round2(obj.scale.x) || 1
    return
  }
  const p = store.pieceById(id)
  if (p) {
    p.pos = pos
    p.rot = rot
  }
}
function pickPieceAt(e: PointerEvent): string | null {
  if (!renderer || !camera) return null
  const rect = renderer.domElement.getBoundingClientRect()
  pointer.set(
    ((e.clientX - rect.left) / rect.width) * 2 - 1,
    -((e.clientY - rect.top) / rect.height) * 2 + 1,
  )
  raycaster.setFromCamera(pointer, camera)
  const hits = raycaster.intersectObjects([...pieceMeshes.values()], false)
  if (!hits.length) return null
  lastPickPoint.copy(hits[0].point)
  return hits[0].object.userData.pieceId as string
}
function updatePushTarget(e: PointerEvent) {
  if (!renderer || !camera) return
  const rect = renderer.domElement.getBoundingClientRect()
  pointer.set(
    ((e.clientX - rect.left) / rect.width) * 2 - 1,
    -((e.clientY - rect.top) / rect.height) * 2 + 1,
  )
  raycaster.setFromCamera(pointer, camera)
  const pt = new THREE.Vector3()
  if (raycaster.ray.intersectPlane(clothGrabbing ? grabPlane : pushPlane, pt)) pushTarget.copy(pt)
}
function onPointerDown(e: PointerEvent) {
  ;(document.activeElement as HTMLElement | null)?.blur?.()
  downX = e.clientX
  downY = e.clientY
  downT = performance.now()
  if (sim) {
    const id = pickPieceAt(e)
    if (id && sim.clothById(id)) {
      sim.grabCloth(id, lastPickPoint.clone())
      clothGrabbing = true
      controls.enabled = false
      const dir = new THREE.Vector3()
      camera.getWorldDirection(dir)
      grabPlane.setFromNormalAndCoplanarPoint(dir, lastPickPoint)
      updatePushTarget(e)
      if (sim.grab) sim.moveGrab(pushTarget.clone())
      try {
        renderer!.domElement.setPointerCapture(e.pointerId)
      } catch {}
    } else if (id && simDynamicIds.includes(id)) {
      const body = sim.solidBody(id)
      if (body) {
        pushDragId = id
        controls.enabled = false
        pushPlane.constant = -body.position.y * 100
        updatePushTarget(e)
        try {
          renderer!.domElement.setPointerCapture(e.pointerId)
        } catch {}
      }
    }
  }
}
function onPointerMove(e: PointerEvent) {
  if (pushDragId || clothGrabbing) updatePushTarget(e)
}
function onPointerUp(e: PointerEvent) {
  if (!renderer || !camera) return
  if (clothGrabbing) {
    clothGrabbing = false
    sim?.releaseGrab()
    if (controls) controls.enabled = true
    return
  }
  if (pushDragId) {
    pushDragId = null
    if (controls) controls.enabled = true
    return
  }
  if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6 || performance.now() - downT > 500)
    return
  const hitId = pickPieceAt(e)
  const additive = e.ctrlKey || e.metaKey || e.shiftKey
  if (hitId) store.select(hitId, additive)
  else if (!additive) store.select(null)
}
function makeExportRoot(meshes: THREE.Mesh[]): THREE.Group {
  scene.updateMatrixWorld(true)
  const root = new THREE.Group()
  root.scale.setScalar(10)
  for (const m of meshes) {
    const c = m.clone()
    c.position.set(0, 0, 0)
    c.quaternion.identity()
    c.scale.setScalar(1)
    c.updateMatrix()
    c.applyMatrix4(m.matrixWorld)
    root.add(c)
  }
  root.updateMatrixWorld(true)
  return root
}
function downloadBlob(blob: Blob, filename: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}
function stlBlob(meshes: THREE.Mesh[]): Blob {
  const data = new STLExporter().parse(makeExportRoot(meshes), { binary: true }) as DataView
  return new Blob([data as unknown as BlobPart], { type: 'application/octet-stream' })
}
function exportSTLAll() {
  const meshes = store.pieces.map((p) => pieceMeshes.get(p.id)).filter(Boolean) as THREE.Mesh[]
  if (!meshes.length) return 0
  downloadBlob(stlBlob(meshes), 'mueble-todo.stl')
  return meshes.length
}
function exportSTLEach() {
  let n = 0
  for (const p of store.pieces) {
    const m = pieceMeshes.get(p.id)
    if (!m) continue
    downloadBlob(stlBlob([m]), p.name.replace(/[^a-z0-9-_]+/gi, '-').toLowerCase() + '.stl')
    n++
  }
  return n
}
function setView(v: 'iso' | 'top' | 'front' | 'right') {
  const pos: Record<string, [number, number, number]> = {
    iso: [165, 130, 175],
    top: [0, 300, 0.01],
    front: [0, 70, 255],
    right: [255, 70, 0],
  }
  camera.position.set(...pos[v])
  controls.target.set(0, 40, 0)
  controls.update()
  requestRender()
}

function startSim() {
  if (!scene || sim) return
  scene.updateMatrixWorld(true)
  const specs: SolidSpec[] = []
  const clothInputs: ClothInput[] = []
  const fluidInputs: FluidInput[] = []
  simDynamicIds = []
  simTelaIds = []
  simFluidIds = []
  simStartMatrices.clear()
  for (const p of store.pieces) {
    const mesh = pieceMeshes.get(p.id)
    if (!mesh) continue
    const center = new THREE.Vector3(),
      quat = new THREE.Quaternion(),
      scl = new THREE.Vector3()
    mesh.getWorldPosition(center)
    mesh.getWorldQuaternion(quat)
    mesh.getWorldScale(scl)
    if (p.type === 'fluido') {
      simStartMatrices.set(p.id, mesh.matrixWorld.clone())
      let spacing = 4
      let positions: number[] = []
      if (p.fluidShape && p.fluidShape.positions.length >= 3) {
        spacing = p.fluidShape.spacing
        positions = [...p.fluidShape.positions]
      } else {
        const w = p.params.w || 36,
          hh = p.params.h || 28,
          d = p.params.d || 36
        let nx = Math.max(2, Math.round(w / spacing)),
          ny = Math.max(2, Math.round(hh / spacing)),
          nz = Math.max(2, Math.round(d / spacing))
        while (nx * ny * nz > 2200) {
          spacing *= 1.25
          nx = Math.max(2, Math.round(w / spacing))
          ny = Math.max(2, Math.round(hh / spacing))
          nz = Math.max(2, Math.round(d / spacing))
        }
        for (let iz = 0; iz < nz; iz++)
          for (let iy = 0; iy < ny; iy++)
            for (let ix = 0; ix < nx; ix++)
              positions.push(
                -w / 2 + (ix + 0.5) * (w / nx),
                -hh / 2 + (iy + 0.5) * (hh / ny),
                -d / 2 + (iz + 0.5) * (d / nz),
              )
      }
      const worldPts: THREE.Vector3[] = []
      for (let i = 0; i < positions.length; i += 3)
        worldPts.push(
          new THREE.Vector3(positions[i], positions[i + 1], positions[i + 2]).applyMatrix4(
            mesh.matrixWorld,
          ),
        )
      fluidInputs.push({
        id: p.id,
        positionsCm: worldPts,
        spacingCm: spacing,
        viscosity01: Math.min(1, Math.max(0, (p.params.visc ?? 10) / 100)),
      })
      simFluidIds.push(p.id)
    } else if (isCloth(p)) {
      simStartMatrices.set(p.id, mesh.matrixWorld.clone())
      const { w, h } = clothDims(p)
      let nx = clothGrid(p).nx,
        ny = clothGrid(p).ny
      let local: THREE.Vector3[]
      if (p.telaShape && p.telaShape.positions.length === p.telaShape.nx * p.telaShape.ny * 3) {
        nx = p.telaShape.nx
        ny = p.telaShape.ny
        local = []
        for (let i = 0; i < p.telaShape.positions.length; i += 3)
          local.push(
            new THREE.Vector3(
              p.telaShape.positions[i],
              p.telaShape.positions[i + 1],
              p.telaShape.positions[i + 2],
            ),
          )
      } else {
        local = []
        for (let j = 0; j < ny; j++)
          for (let i = 0; i < nx; i++)
            local.push(
              new THREE.Vector3(
                -w / 2 + i * (w / (nx - 1)),
                h / 2 - j * (h / (ny - 1)),
                Math.sin((i * 7 + j * 13) * 1.7) * 0.45,
              ),
            )
      }
      const worldPts = local.map((v) => v.clone().applyMatrix4(mesh.matrixWorld))
      clothInputs.push({ id: p.id, nx, ny, positionsCm: worldPts, pinnedTop: !!p.pinned })
      simTelaIds.push(p.id)
    } else {
      mesh.geometry.computeBoundingBox()
      const size = new THREE.Vector3()
      mesh.geometry.boundingBox!.getSize(size)
      const half = new THREE.Vector3(
        Math.abs(size.x * scl.x) / 2,
        Math.abs(size.y * scl.y) / 2,
        Math.abs(size.z * scl.z) / 2,
      )
      const isCyl = p.type === 'cilindro' || p.type === 'barra' || p.type === 'rueda'
      const preset =
        MATERIAL_PRESETS[
          (p.material as Exclude<typeof p.material, 'tela'>) in MATERIAL_PRESETS
            ? (p.material as Exclude<typeof p.material, 'tela'>)
            : 'madera'
        ]
      const volM3 = isCyl
        ? (Math.PI * half.x * half.x * (2 * half.y)) / 1e6
        : (2 * half.x * (2 * half.y) * (2 * half.z)) / 1e6
      const dynamic = !p.locked && !p.groupId
      specs.push({
        id: p.id,
        centerCm: center,
        quat,
        halfCm: half,
        shape: isCyl ? 'cylinder' : 'box',
        radiusM: half.x / 100,
        heightM: (2 * half.y) / 100,
        mass: preset.density * volM3,
        friction: Math.min(3, Math.max(0.01, preset.friction * (p.frictionMult ?? 1))),
        restitution: preset.restitution,
        dynamic,
        matKey: p.material === 'tela' ? 'madera' : p.material,
        rollingFriction: p.rollingFriction ?? (p.type === 'rueda' ? 0.01 : 0.004),
      })
      if (dynamic) simDynamicIds.push(p.id)
    }
  }
  sim = new PhysicsSim(specs, clothInputs, fluidInputs, store.gravity, store.groundFriction)
  // Desacoplar mallas de tela a raíz con geometría dinámica en coordenadas mundo
  for (const ci of clothInputs) {
    const mesh = pieceMeshes.get(ci.id)
    if (!mesh) continue
    const posArr = new Float32Array(ci.nx * ci.ny * 3)
    ci.positionsCm.forEach((v, i) => {
      posArr[i * 3] = v.x
      posArr[i * 3 + 1] = v.y
      posArr[i * 3 + 2] = v.z
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(posArr, 3))
    const idx: number[] = []
    for (let j = 0; j < ci.ny - 1; j++)
      for (let i = 0; i < ci.nx - 1; i++) {
        const a = j * ci.nx + i,
          b = a + 1,
          c = a + ci.nx,
          d = c + 1
        idx.push(a, c, b, b, c, d)
      }
    g.setIndex(idx)
    g.computeVertexNormals()
    mesh.geometry.dispose()
    mesh.geometry = g
    scene.add(mesh)
    mesh.position.set(0, 0, 0)
    mesh.quaternion.identity()
    mesh.scale.setScalar(1)
    mesh.children.forEach((ch) => (ch.visible = false))
  }
  for (const fid of simFluidIds) {
    const fmesh = pieceMeshes.get(fid),
      inst = fluidInstanced.get(fid)
    if (!fmesh || !inst) continue
    fmesh.visible = false
    scene.add(inst)
    inst.visible = true
    const fl = sim.fluidById(fid)
    if (fl) inst.count = fl.pos.length
  }
  simClock.getDelta()
}
function teardownSim(bake: boolean) {
  if (!sim) return
  if (bake) {
    for (const id of simDynamicIds) {
      const body = sim.solidBody(id),
        piece = store.pieceById(id)
      if (!body || !piece) continue
      piece.pos = {
        x: round2(body.position.x * 100),
        y: round2(body.position.y * 100),
        z: round2(body.position.z * 100),
      }
      const q = new THREE.Quaternion(
        body.quaternion.x,
        body.quaternion.y,
        body.quaternion.z,
        body.quaternion.w,
      )
      const e = new THREE.Euler().setFromQuaternion(q, 'XYZ')
      piece.rot = {
        x: round2(THREE.MathUtils.radToDeg(e.x)),
        y: round2(THREE.MathUtils.radToDeg(e.y)),
        z: round2(THREE.MathUtils.radToDeg(e.z)),
      }
    }
    for (const id of simTelaIds) {
      const piece = store.pieceById(id),
        cloth = sim.clothById(id),
        startM = simStartMatrices.get(id)
      if (!piece || !cloth || !startM) continue
      const inv = startM.clone().invert()
      const flat: number[] = []
      cloth.pos.forEach((v) => {
        const l = v.clone().applyMatrix4(inv)
        flat.push(round2(l.x), round2(l.y), round2(l.z))
      })
      piece.telaShape = { nx: cloth.nx, ny: cloth.ny, positions: flat }
    }
    for (const id of simFluidIds) {
      const piece = store.pieceById(id),
        fluid = sim.fluidById(id),
        startM = simStartMatrices.get(id)
      if (!piece || !fluid || !startM) continue
      const invF = startM.clone().invert()
      const flatF: number[] = []
      fluid.pos.forEach((v) => {
        const l = v.clone().applyMatrix4(invF)
        flatF.push(round2(l.x), round2(l.y), round2(l.z))
      })
      piece.fluidShape = { spacing: fluid.spacing, positions: flatF }
    }
  }
  sim = null
  simDynamicIds = []
  simTelaIds = []
  simFluidIds = []
  simTelaIds = []
  for (const id of [...geoSig.keys()]) geoSig.delete(id)
  syncScene()
  if (bake) store.pushHistory()
}
function requestRender() {
  if (rafScheduled || !renderer) return
  rafScheduled = true
  raf = requestAnimationFrame(() => frameCallback?.())
}
function updateSimMeshes(dt: number) {
  if (!sim) return
  if (pushDragId) {
    const b = sim.solidBody(pushDragId)
    if (b) {
      b.wakeUp()
      const vx = (pushTarget.x / 100 - b.position.x) * 6,
        vz = (pushTarget.z / 100 - b.position.z) * 6
      const sp = Math.hypot(vx, vz),
        sc = sp > 5 ? 5 / sp : 1
      b.velocity.x = vx * sc
      b.velocity.z = vz * sc
      b.velocity.y *= 0.5
    }
  }
  if (clothGrabbing && sim.grab) sim.moveGrab(pushTarget.clone())
  sim.step(dt)
  if (renderer) renderer.shadowMap.needsUpdate = true
  for (const id of simDynamicIds) {
    const body = sim.solidBody(id),
      mesh = pieceMeshes.get(id)
    if (!body || !mesh) continue
    mesh.position.set(body.position.x * 100, body.position.y * 100, body.position.z * 100)
    mesh.quaternion.set(body.quaternion.x, body.quaternion.y, body.quaternion.z, body.quaternion.w)
  }
  for (const cloth of sim.cloths) {
    const mesh = pieceMeshes.get(cloth.id)
    if (!mesh) continue
    const attr = mesh.geometry.getAttribute('position') as THREE.BufferAttribute
    cloth.pos.forEach((v, i) => attr.setXYZ(i, v.x, v.y, v.z))
    attr.needsUpdate = true
    mesh.geometry.computeVertexNormals()
  }
  for (const id of simFluidIds) {
    const fluid = sim.fluidById(id),
      inst = fluidInstanced.get(id)
    if (!fluid || !inst) continue
    inst.count = fluid.pos.length
    for (let i = 0; i < fluid.pos.length; i++) {
      _m4.compose(
        _vP.set(fluid.pos[i].x, fluid.pos[i].y, fluid.pos[i].z),
        _qI,
        _vS.setScalar(fluid.radiusCm),
      )
      inst.setMatrixAt(i, _m4)
    }
    inst.instanceMatrix.needsUpdate = true
  }
}
onMounted(() => {
  const el = container.value!
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  curPR = Math.min(devicePixelRatio || 1, 2)
  renderer.setPixelRatio(curPR)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  el.appendChild(renderer.domElement)
  renderer.domElement.addEventListener('pointerdown', onPointerDown)
  renderer.domElement.addEventListener('pointerup', onPointerUp)
  renderer.domElement.addEventListener('pointermove', onPointerMove)
  scene = new THREE.Scene()
  scene.background = new THREE.Color(0xece9e2)
  scene.fog = new THREE.Fog(0xece9e2, 500, 1100)
  camera = new THREE.PerspectiveCamera(45, 1, 0.5, 5000)
  camera.position.set(165, 130, 175)
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7f70, 1.15))
  const sun = new THREE.DirectionalLight(0xffffff, 2.4)
  sun.position.set(120, 190, 90)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, {
    left: -180,
    right: 180,
    top: 180,
    bottom: -180,
    near: 20,
    far: 600,
  })
  sun.shadow.bias = -0.0004
  scene.add(sun)
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(190, 48),
    new THREE.MeshStandardMaterial({ color: 0xded7ca, roughness: 1 }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.02
  ground.receiveShadow = true
  scene.add(ground)
  const grid = new THREE.GridHelper(320, 32, 0x9a938a, 0xc9c1b0)
  grid.position.y = 0.03
  ;(grid.material as THREE.Material).transparent = true
  ;(grid.material as THREE.Material).opacity = 0.55
  scene.add(grid)
  controls = new OrbitControls(camera, renderer.domElement)
  controls.target.set(0, 40, 0)
  controls.enableDamping = true
  controls.maxPolarAngle = Math.PI * 0.495
  controls.minDistance = 15
  controls.maxDistance = 900
  controls.addEventListener('change', () => {
    controlsMoved = true
    requestRender()
  })
  gizmo = new TransformControls(camera, renderer.domElement)
  gizmo.setSize(0.85)
  gizmoHelper =
    (gizmo as unknown as { getHelper?: () => THREE.Object3D }).getHelper?.() ||
    (gizmo as unknown as THREE.Object3D)
  scene.add(gizmoHelper)
  gizmo.addEventListener('dragging-changed', (e: unknown) => {
    const ev = e as { value: boolean }
    controls.enabled = !ev.value
    if (!ev.value) {
      const o = selectedObject()
      if (o) writeback(o)
      store.pushHistory()
    }
  })
  gizmo.addEventListener('objectChange', () => {
    const o = selectedObject()
    if (o) writeback(o)
    requestRender()
  })
  const resize = () => {
    const w = el.clientWidth || 1,
      h = el.clientHeight || 1
    renderer!.setSize(w, h)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    requestRender()
  }
  resizeFn = resize
  ro = new ResizeObserver(resize)
  ro.observe(el)
  resize()
  syncScene()
  refreshGizmo()
  frameCallback = function frame() {
    rafScheduled = false
    const t0 = performance.now()
    const dt = simClock.getDelta()
    if (sim) {
      updateSimMeshes(dt)
      requestRender()
    }
    controls.update()
    renderer!.render(scene, camera)
    const work = performance.now() - t0
    const dtMs = dt * 1000
    if (dtMs < 250) {
      emaDt = emaDt * 0.95 + dtMs * 0.05
      workEma = workEma * 0.9 + work * 0.1
      if (++perfWin >= 30) {
        perfWin = 0
        const maxPR = Math.min(devicePixelRatio || 1, 2)
        if (workEma > 26 && curPR > 1) {
          curPR = Math.max(1, +(curPR - 0.25).toFixed(2))
          renderer!.setPixelRatio(curPR)
          resizeFn?.()
        } else if (workEma < 9 && curPR < maxPR) {
          curPR = Math.min(maxPR, +(curPR + 0.25).toFixed(2))
          renderer!.setPixelRatio(curPR)
          resizeFn?.()
        }
        if (fpsEl.value) fpsEl.value.textContent = Math.round(1000 / Math.max(emaDt, 0.01)) + ' fps'
      }
    } else {
      emaDt = 16.7
      workEma = work
      perfWin = 0
    }
    if (controlsMoved) {
      controlsMoved = false
      requestRender()
    }
  }
  requestRender()
})
watch(
  () => [store.pieces, store.groups],
  () => syncScene(),
  { deep: true },
)
watch(
  () => [store.selectedIds.join(','), store.mode, store.snap],
  () => refreshGizmo(),
)
watch(
  () => store.simulating,
  (v) => {
    if (v) startSim()
    else teardownSim(true)
    refreshGizmo()
  },
)
watch(
  () => store.simRunId,
  () => {
    if (store.simulating && sim) {
      teardownSim(false)
      startSim()
    }
  },
)
watch(
  () => store.gravity,
  (g) => {
    if (sim) sim.setGravity(g)
  },
)
watch(
  () => store.groundFriction,
  (g) => {
    if (sim) sim.setGroundFriction(g)
  },
)
watch(
  () => isLockedSelected(),
  () => refreshGizmo(),
)
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  ro?.disconnect()
  renderer?.domElement.removeEventListener('pointerdown', onPointerDown)
  renderer?.domElement.removeEventListener('pointerup', onPointerUp)
  renderer?.domElement.removeEventListener('pointermove', onPointerMove)
  renderer?.dispose()
})
defineExpose({ setView, exportSTLAll, exportSTLEach })
</script>
<template>
  <div ref="container" class="viewport" :class="{ simming: store.simulating }">
    <div class="viewport-hud">
      <span v-if="store.simulating"
        >▶ Simulación — arrastra sólidos para empujar/lanzar · jala la tela · Detener aplica
        todo</span
      ><span v-else>Ctrl+clic: multi-selección</span
      ><span>Rueda: zoom · Botón derecho: desplazar</span><span ref="fpsEl" class="fps"></span>
    </div>
  </div>
</template>
<style scoped>
.viewport {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 320px;
  overflow: hidden;
}
.viewport :deep(canvas) {
  display: block;
}
.viewport.simming :deep(canvas) {
  cursor: grab;
}
.viewport-hud .fps {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  color: #b45309;
}
.viewport-hud {
  position: absolute;
  left: 10px;
  bottom: 10px;
  z-index: 5;
  display: flex;
  gap: 12px;
  pointer-events: none;
  font-size: 11px;
  color: #57534e;
  background: rgba(255, 255, 255, 0.82);
  border: 1px solid #d6d0c4;
  padding: 5px 10px;
  border-radius: 6px;
  backdrop-filter: blur(4px);
}
</style>
