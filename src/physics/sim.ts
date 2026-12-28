import * as THREE from 'three'
import * as CANNON from 'cannon-es'

export interface SolidSpec {
  id: string
  centerCm: THREE.Vector3
  quat: THREE.Quaternion
  halfCm: THREE.Vector3
  shape: 'box' | 'cylinder'
  radiusM: number
  heightM: number
  mass: number
  friction: number
  restitution: number
  dynamic: boolean
  matKey: string
  rollingFriction: number
}
export interface FluidInput {
  id: string
  positionsCm: THREE.Vector3[]
  spacingCm: number
  viscosity01: number // 0 agua, 1 miel
}
interface Fluid {
  id: string
  pos: THREE.Vector3[]
  prev: THREE.Vector3[]
  vel: THREE.Vector3[]
  deltas: THREE.Vector3[]
  spacing: number
  radiusCm: number
  visc: number
}
export interface ClothInput {
  id: string
  nx: number
  ny: number
  positionsCm: THREE.Vector3[] // world, orden fila a fila
  pinnedTop: boolean
}
interface Cloth {
  id: string
  nx: number
  ny: number
  pos: THREE.Vector3[]
  prev: THREE.Vector3[]
  startPos: THREE.Vector3[]
  pinned: boolean[]
  constraints: [number, number, number][]
}
interface Collider {
  center: THREE.Vector3
  quat: THREE.Quaternion
  invQuat: THREE.Quaternion
  half: THREE.Vector3
}
const _tmpV = new THREE.Vector3(),
  _la = new THREE.Vector3(),
  _lb = new THREE.Vector3(),
  _lc = new THREE.Vector3(),
  _grabV = new THREE.Vector3(),
  _tmpMid = new THREE.Vector3(),
  _tmpDelta = new THREE.Vector3()
const _sa = [0, 0, 0],
  _sb = [0, 0, 0],
  _sh = [0, 0, 0]

const PARTICLE_R = 1.6

export class PhysicsSim {
  world: CANNON.World
  bodies = new Map<string, CANNON.Body>()
  cloths: Cloth[] = []
  private colliders: { spec: SolidSpec; col: Collider }[] = []
  private accumulator = 0
  private physicsAcc = 0
  private fluidAcc = 0
  private fixedH = 1 / 240
  gravityCm = 982
  groundFriction = 0.5
  private specsById = new Map<string, SolidSpec>()
  private groundContacts: { cm: CANNON.ContactMaterial; kindFriction: number }[] = []
  fluids: Fluid[] = []

  constructor(
    solids: SolidSpec[],
    clothInputs: ClothInput[],
    fluidInputs: FluidInput[] = [],
    gravityMps2 = 9.82,
    groundFriction = 0.5,
  ) {
    this.gravityCm = gravityMps2 * 100
    this.groundFriction = groundFriction
    let minThickM = Infinity
    for (const s of solids) {
      const t =
        s.shape === 'cylinder'
          ? Math.min(2 * s.radiusM, s.heightM)
          : Math.min((2 * s.halfCm.x) / 100, (2 * s.halfCm.y) / 100, (2 * s.halfCm.z) / 100)
      if (t > 0) minThickM = Math.min(minThickM, t)
    }
    // Anti-tunneling: paso tal que a velocidad maxima (7 m/s) avance <= mitad del espesor minimo
    this.fixedH = Number.isFinite(minThickM)
      ? Math.min(1 / 240, Math.max(1 / 1920, minThickM / 14))
      : 1 / 240
    this.world = new CANNON.World({ gravity: new CANNON.Vec3(0, -gravityMps2, 0) })
    this.world.broadphase =
      solids.length > 24 ? new CANNON.SAPBroadphase(this.world) : new CANNON.NaiveBroadphase()
    ;(this.world.solver as CANNON.GSSolver).iterations = 12
    this.world.allowSleep = true

    // Materiales de contacto por tipo (+ contacto suelo por tipo, friccion combinada pieza x superficie)
    const mats = new Map<string, CANNON.Material>()
    const matOf = (key: string) => {
      if (!mats.has(key)) mats.set(key, new CANNON.Material(key))
      return mats.get(key)!
    }
    const groundMat = new CANNON.Material('ground')
    const kindInfo = new Map<string, { friction: number; restitution: number }>()
    for (const s of solids)
      if (!kindInfo.has(s.matKey))
        kindInfo.set(s.matKey, { friction: s.friction, restitution: s.restitution })
    for (const [key, info] of kindInfo) {
      const cm = new CANNON.ContactMaterial(matOf(key), groundMat, {
        friction: Math.sqrt(Math.max(info.friction * this.groundFriction, 0.0001)),
        restitution: info.restitution * 0.4,
        contactEquationStiffness: 1e8,
        contactEquationRelaxation: 4,
      })
      this.world.addContactMaterial(cm)
      this.groundContacts.push({ cm, kindFriction: info.friction })
    }
    const kinds = [...kindInfo.keys()]
    for (let i = 0; i < kinds.length; i++)
      for (let j = i; j < kinds.length; j++) {
        const a = kindInfo.get(kinds[i])!,
          b = kindInfo.get(kinds[j])!
        this.world.addContactMaterial(
          new CANNON.ContactMaterial(matOf(kinds[i]), matOf(kinds[j]), {
            friction: Math.sqrt(Math.max(a.friction * b.friction, 0.0001)),
            restitution: Math.max(a.restitution, b.restitution),
            contactEquationStiffness: 1e8,
            contactEquationRelaxation: 4,
          }),
        )
      }
    this.world.defaultContactMaterial.friction = 0.45
    this.world.defaultContactMaterial.restitution = 0.08
    this.world.defaultContactMaterial.contactEquationStiffness = 1e8

    const ground = new CANNON.Body({ mass: 0, material: groundMat, shape: new CANNON.Plane() })
    ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0)
    this.world.addBody(ground)

    for (const s of solids) {
      const body = new CANNON.Body({
        mass: s.dynamic ? Math.max(s.mass, 0.05) : 0,
        material: matOf(s.matKey),
        linearDamping: 0.01,
        angularDamping: 0.08,
        allowSleep: s.dynamic,
      })
      if (s.shape === 'box') {
        body.addShape(
          new CANNON.Box(new CANNON.Vec3(s.halfCm.x / 100, s.halfCm.y / 100, s.halfCm.z / 100)),
        )
      } else {
        const cyl = new CANNON.Cylinder(s.radiusM, s.radiusM, s.heightM, 18)
        const q = new CANNON.Quaternion()
        q.setFromEuler(-Math.PI / 2, 0, 0)
        body.addShape(cyl, new CANNON.Vec3(), q)
      }
      body.position.set(s.centerCm.x / 100, s.centerCm.y / 100, s.centerCm.z / 100)
      body.quaternion.set(s.quat.x, s.quat.y, s.quat.z, s.quat.w)
      if (s.dynamic) {
        body.sleepSpeedLimit = 0.18
        body.sleepTimeLimit = 0.5
      }
      this.world.addBody(body)
      this.bodies.set(s.id, body)
      this.specsById.set(s.id, s)
      this.colliders.push({
        spec: s,
        col: {
          center: s.centerCm.clone(),
          quat: s.quat.clone(),
          invQuat: s.quat.clone().invert(),
          half: s.halfCm.clone(),
        },
      })
    }

    for (const ci of clothInputs) {
      const pos = ci.positionsCm.map((p) => p.clone())
      const prev = pos.map((p) => p.clone())
      const pinned = pos.map((_, i) => ci.pinnedTop && i < ci.nx)
      const constraints: [number, number, number][] = []
      const at = (i: number, j: number) => j * ci.nx + i
      for (let j = 0; j < ci.ny; j++)
        for (let i = 0; i < ci.nx; i++) {
          if (i < ci.nx - 1)
            constraints.push([at(i, j), at(i + 1, j), pos[at(i, j)].distanceTo(pos[at(i + 1, j)])])
          if (j < ci.ny - 1)
            constraints.push([at(i, j), at(i, j + 1), pos[at(i, j)].distanceTo(pos[at(i, j + 1)])])
          if (i < ci.nx - 1 && j < ci.ny - 1) {
            constraints.push([
              at(i, j),
              at(i + 1, j + 1),
              pos[at(i, j)].distanceTo(pos[at(i + 1, j + 1)]),
            ])
            constraints.push([
              at(i + 1, j),
              at(i, j + 1),
              pos[at(i + 1, j)].distanceTo(pos[at(i, j + 1)]),
            ])
          }
        }
      this.cloths.push({
        id: ci.id,
        nx: ci.nx,
        ny: ci.ny,
        pos,
        prev,
        startPos: pos.map((p) => p.clone()),
        pinned,
        constraints,
      })
    }
    for (const fi of fluidInputs) {
      this.fluids.push({
        id: fi.id,
        pos: fi.positionsCm.map((p) => p.clone()),
        prev: fi.positionsCm.map((p) => p.clone()),
        vel: fi.positionsCm.map(() => new THREE.Vector3()),
        deltas: fi.positionsCm.map(() => new THREE.Vector3()),
        spacing: fi.spacingCm,
        radiusCm: fi.spacingCm * 0.72,
        visc: Math.min(1, Math.max(0, fi.viscosity01)),
      })
    }
  }

  setGroundFriction(gf: number) {
    this.groundFriction = gf
    for (const gc of this.groundContacts)
      gc.cm.friction = Math.sqrt(Math.max(gc.kindFriction * gf, 0.0001))
  }
  setGravity(gMps2: number) {
    this.world.gravity.y = -gMps2
    this.gravityCm = gMps2 * 100
  }
  fluidById(id: string) {
    return this.fluids.find((f) => f.id === id)
  }
  grab: {
    clothId: string
    map: Map<number, { offset: THREE.Vector3; weight: number }>
    target: THREE.Vector3
  } | null = null
  grabCloth(id: string, pointCm: THREE.Vector3) {
    const c = this.clothById(id)
    if (!c) return
    let nearest = 0,
      bd = Infinity
    c.pos.forEach((p, i) => {
      const d = p.distanceToSquared(pointCm)
      if (d < bd) {
        bd = d
        nearest = i
      }
    })
    const origin = c.pos[nearest].clone()
    const map = new Map<number, { offset: THREE.Vector3; weight: number }>()
    c.pos.forEach((p, i) => {
      if (c.pinned[i]) return
      const d = p.distanceTo(origin)
      if (d < 16) map.set(i, { offset: p.clone().sub(origin), weight: Math.exp(-(d * d) / 128) })
    })
    this.grab = { clothId: id, map, target: pointCm.clone() }
  }
  moveGrab(pointCm: THREE.Vector3) {
    if (this.grab) this.grab.target.copy(pointCm)
  }
  releaseGrab() {
    this.grab = null
  }

  // Barrido de segmento vs OBBs expandidos: impide atravesar solidos aunque un paso salte sobre ellos
  private sweptPoint(a: THREE.Vector3, b: THREE.Vector3, radius: number) {
    if (b.y < radius) b.y = radius
    for (const { col } of this.colliders) {
      _la.copy(a).sub(col.center).applyQuaternion(col.invQuat)
      _lb.copy(b).sub(col.center).applyQuaternion(col.invQuat)
      _sa[0] = _la.x
      _sa[1] = _la.y
      _sa[2] = _la.z
      _sb[0] = _lb.x
      _sb[1] = _lb.y
      _sb[2] = _lb.z
      _sh[0] = col.half.x + radius
      _sh[1] = col.half.y + radius
      _sh[2] = col.half.z + radius
      let tmin = 0,
        tmax = 1,
        axis = -1,
        sign = 1
      for (let k = 0; k < 3; k++) {
        const lo = -_sh[k],
          hi = _sh[k],
          d = _sb[k] - _sa[k]
        if (Math.abs(d) < 1e-9) {
          if (_sa[k] < lo || _sa[k] > hi) {
            axis = -1
            tmin = 2
            break
          }
          continue
        }
        let t1 = (lo - _sa[k]) / d,
          t2 = (hi - _sa[k]) / d,
          s = -1
        if (t1 > t2) {
          const tmp = t1
          t1 = t2
          t2 = tmp
          s = 1
        }
        if (t1 > tmin) {
          tmin = t1
          axis = k
          sign = s
        }
        tmax = Math.min(tmax, t2)
        if (tmin > tmax) {
          axis = -1
          break
        }
      }
      if (axis >= 0 && tmin > 0 && tmin <= 1) {
        _lc.set(
          _sa[0] + (_sb[0] - _sa[0]) * tmin,
          _sa[1] + (_sb[1] - _sa[1]) * tmin,
          _sa[2] + (_sb[2] - _sa[2]) * tmin,
        )
        _lc.setComponent(axis, sign * (_sh[axis] + 0.01))
        b.copy(col.center).add(_lc.applyQuaternion(col.quat))
      }
    }
  }

  solidBody(id: string) {
    return this.bodies.get(id)
  }
  clothById(id: string) {
    return this.cloths.find((c) => c.id === id)
  }

  step(dt: number) {
    const clamped = Math.min(dt, 1 / 20)
    // Solidos: substeps fijos adaptativos (anti-tunneling) + clamp de velocidad
    this.physicsAcc += clamped
    let steps = 0
    while (this.physicsAcc >= this.fixedH && steps < 64) {
      for (const body of this.bodies.values()) {
        if (body.mass <= 0) continue
        const v = body.velocity,
          sp = v.length()
        if (sp > 7) v.scale(7 / sp, v)
        const av = body.angularVelocity,
          asp = av.length()
        if (asp > 25) av.scale(25 / asp, av)
      }
      for (const spec of this.specsById.values()) {
        if (!spec.dynamic || spec.shape !== 'cylinder' || spec.rollingFriction <= 0) continue
        const body = this.bodies.get(spec.id)
        if (!body || !(body as unknown as { contacts?: unknown[] }).contacts?.length) continue
        const av = body.angularVelocity,
          asp = av.length()
        if (asp > 0.001) {
          const decel =
            (spec.rollingFriction * 2 * (this.gravityCm / 100)) / Math.max(spec.radiusM, 0.05)
          av.scale(Math.max(0, asp - decel * this.fixedH) / asp, av)
        }
      }
      this.world.step(this.fixedH)
      this.physicsAcc -= this.fixedH
      steps++
    }
    if (steps >= 64) this.physicsAcc = 0
    for (const { spec, col } of this.colliders) {
      const b = this.bodies.get(spec.id)
      if (!b) continue
      col.center.set(b.position.x * 100, b.position.y * 100, b.position.z * 100)
      col.quat.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w)
      col.invQuat.copy(col.quat).invert()
    }
    this.accumulator += clamped
    let guard = 0
    while (this.accumulator >= 1 / 480 && guard++ < 24) {
      this.accumulator -= 1 / 480
      this.stepCloth(1 / 480)
    }
    if (guard >= 24) this.accumulator = 0
    if (this.fluids.length) {
      this.fluidAcc += clamped
      let fg = 0
      while (this.fluidAcc >= 1 / 120 && fg++ < 10) {
        this.fluidAcc -= 1 / 120
        this.stepFluids(1 / 120)
      }
      if (fg >= 10) this.fluidAcc = 0
    }
    if (this.cloths.length > 1) {
      this.collideClothPairs()
      for (const c of this.cloths) {
        this.collideCloth(c)
        this.collideClothEdges(c)
        for (let i = 0; i < c.pos.length; i++)
          if (!c.pinned[i]) this.sweptPoint(c.startPos[i], c.pos[i], PARTICLE_R)
      }
    }
  }

  private buildHash(pos: THREE.Vector3[], cell: number) {
    const grid = new Map<number, number[]>()
    for (let i = 0; i < pos.length; i++) {
      const cx = Math.floor(pos[i].x / cell) + 256,
        cy = Math.floor(pos[i].y / cell) + 256,
        cz = Math.floor(pos[i].z / cell) + 256
      const k = cx + cy * 512 + cz * 512 * 512
      const arr = grid.get(k)
      if (arr) arr.push(i)
      else grid.set(k, [i])
    }
    return grid
  }
  private cellKey(cx: number, cy: number, cz: number) {
    return cx + 256 + (cy + 256) * 512 + (cz + 256) * 512 * 512
  }

  private collidePoint(p: THREE.Vector3, radius: number) {
    if (p.y < radius) p.y = radius
    const tmp = _tmpV
    for (const { col } of this.colliders) {
      tmp.copy(p).sub(col.center).applyQuaternion(col.invQuat)
      const hx = col.half.x + radius,
        hy = col.half.y + radius,
        hz = col.half.z + radius
      if (Math.abs(tmp.x) < hx && Math.abs(tmp.y) < hy && Math.abs(tmp.z) < hz) {
        const px = hx - Math.abs(tmp.x),
          py = hy - Math.abs(tmp.y),
          pz = hz - Math.abs(tmp.z)
        if (px <= py && px <= pz) tmp.x = Math.sign(tmp.x || 1) * hx
        else if (py <= pz) tmp.y = Math.sign(tmp.y || 1) * hy
        else tmp.z = Math.sign(tmp.z || 1) * hz
        p.copy(col.center).add(tmp.applyQuaternion(col.quat))
      }
    }
  }

  private stepFluids(h: number) {
    const g = -this.gravityCm * h
    for (const f of this.fluids) {
      const rest = f.spacing * 0.92
      for (let i = 0; i < f.pos.length; i++) {
        const v = f.vel[i],
          p = f.pos[i]
        v.y += g
        const sp = v.length()
        if (sp > 350) v.multiplyScalar(350 / sp)
        f.prev[i].copy(p)
        p.addScaledVector(v, h)
      }
      for (let it = 0; it < 3; it++) {
        for (const dlt of f.deltas) dlt.set(0, 0, 0)
        const grid = this.buildHash(f.pos, f.spacing)
        for (let i = 0; i < f.pos.length; i++) {
          const pa = f.pos[i],
            da = f.deltas[i]
          const cx = Math.floor(pa.x / f.spacing),
            cy = Math.floor(pa.y / f.spacing),
            cz = Math.floor(pa.z / f.spacing)
          for (let dx = -1; dx <= 1; dx++)
            for (let dy = -1; dy <= 1; dy++)
              for (let dz = -1; dz <= 1; dz++) {
                const cand = grid.get(this.cellKey(cx + dx, cy + dy, cz + dz))
                if (!cand) continue
                for (const j of cand) {
                  if (j <= i) continue
                  const pb = f.pos[j]
                  const ddx = pb.x - pa.x,
                    ddy = pb.y - pa.y,
                    ddz = pb.z - pa.z
                  const d = Math.hypot(ddx, ddy, ddz)
                  if (d < 1e-4 || d >= f.spacing * 1.7) continue
                  const ux = ddx / d,
                    uy = ddy / d,
                    uz = ddz / d
                  let push = 0
                  if (d < rest) push = (rest - d) * 0.45
                  else push = -(d - rest) * 0.004 * (1 + f.visc * 2)
                  da.x -= ux * push
                  da.y -= uy * push
                  da.z -= uz * push
                  const db = f.deltas[j]
                  db.x += ux * push
                  db.y += uy * push
                  db.z += uz * push
                }
              }
        }
        const maxDelta = f.spacing * 0.3
        for (let i = 0; i < f.pos.length; i++) {
          const dlt = f.deltas[i],
            len = dlt.length()
          if (len > maxDelta) dlt.multiplyScalar(maxDelta / len)
          f.pos[i].addScaledVector(dlt, 0.5)
        }
        for (const p of f.pos) this.collidePoint(p, f.radiusCm)
        for (let i = 0; i < f.pos.length; i++) this.sweptPoint(f.prev[i], f.pos[i], f.radiusCm)
      }
      // velocidad desde posiciones (mezclada) + viscosidad XSPH
      for (let i = 0; i < f.pos.length; i++) {
        const p = f.pos[i],
          v = f.vel[i]
        const dvx = (p.x - f.prev[i].x) / h,
          dvy = (p.y - f.prev[i].y) / h,
          dvz = (p.z - f.prev[i].z) / h
        v.x += (dvx - v.x) * 0.35
        v.y += (dvy - v.y) * 0.35
        v.z += (dvz - v.z) * 0.35
        v.multiplyScalar(1 - 1.1 * h)
        let touching = p.y <= f.radiusCm + 0.15
        if (!touching) {
          for (const { col } of this.colliders) {
            _tmpV.copy(p).sub(col.center).applyQuaternion(col.invQuat)
            if (
              Math.abs(_tmpV.x) < col.half.x + f.radiusCm + 0.4 &&
              Math.abs(_tmpV.y) < col.half.y + f.radiusCm + 0.4 &&
              Math.abs(_tmpV.z) < col.half.z + f.radiusCm + 0.4
            ) {
              touching = true
              break
            }
          }
        }
        if (touching) v.multiplyScalar(0.55)
      }
      if (f.visc > 0.001) {
        const cell = f.spacing * 1.7
        const grid = this.buildHash(f.pos, cell)
        const c = f.visc * 0.85
        for (let i = 0; i < f.pos.length; i++) {
          const p = f.pos[i]
          const cx = Math.floor(p.x / cell),
            cy = Math.floor(p.y / cell),
            cz = Math.floor(p.z / cell)
          let sx = 0,
            sy = 0,
            sz = 0,
            n = 0
          for (let dx = -1; dx <= 1; dx++)
            for (let dy = -1; dy <= 1; dy++)
              for (let dz = -1; dz <= 1; dz++) {
                const cand = grid.get(this.cellKey(cx + dx, cy + dy, cz + dz))
                if (!cand) continue
                for (const j of cand) {
                  if (j === i) continue
                  const q = f.pos[j]
                  if (
                    Math.abs(q.x - p.x) > cell ||
                    Math.abs(q.y - p.y) > cell ||
                    Math.abs(q.z - p.z) > cell
                  )
                    continue
                  sx += f.vel[j].x
                  sy += f.vel[j].y
                  sz += f.vel[j].z
                  n++
                }
              }
          if (n) {
            const v = f.vel[i]
            v.x += (sx / n - v.x) * c
            v.y += (sy / n - v.y) * c
            v.z += (sz / n - v.z) * c
          }
        }
      }
      for (let i = 0; i < f.pos.length; i++) {
        const v = f.vel[i],
          p = f.pos[i]
        if (p.y <= f.radiusCm + 0.05) {
          const fr = 1 - Math.min(0.05, this.groundFriction * 0.02)
          v.x *= fr
          v.z *= fr
        }
        f.prev[i].copy(p).addScaledVector(v, -h)
      }
    }
  }

  private stepCloth(h: number) {
    const g = -this.gravityCm * h * h
    for (const c of this.cloths) {
      for (let i = 0; i < c.pos.length; i++) c.startPos[i].copy(c.pos[i])
      for (let i = 0; i < c.pos.length; i++) {
        if (c.pinned[i]) continue
        const p = c.pos[i],
          pr = c.prev[i]
        const ge = this.grab && this.grab.clothId === c.id ? this.grab.map.get(i) : undefined
        if (ge && this.grab) {
          pr.copy(p)
          _grabV.copy(this.grab.target).add(ge.offset).sub(p)
          const gl = _grabV.length()
          if (gl > 1e-6) p.addScaledVector(_grabV, Math.min(ge.weight, 1.2 / gl))
          continue
        }
        let vx = (p.x - pr.x) * 0.99,
          vy = (p.y - pr.y) * 0.99,
          vz = (p.z - pr.z) * 0.99
        const spd = Math.hypot(vx, vy, vz),
          maxStepCm = 650 * h
        if (spd > maxStepCm) {
          const sc = maxStepCm / spd
          vx *= sc
          vy *= sc
          vz *= sc
        }
        pr.copy(p)
        p.x += vx
        p.y += vy + g
        p.z += vz
      }
      for (let it = 0; it < 4; it++) {
        for (const [a, b, rest] of c.constraints) {
          const pa = c.pos[a],
            pb = c.pos[b]
          const dx = pb.x - pa.x,
            dy = pb.y - pa.y,
            dz = pb.z - pa.z
          const d = Math.hypot(dx, dy, dz) || 1e-6
          const diff = ((d - rest) / d) * 0.5
          const wa = c.pinned[a] ? 0 : 1,
            wb = c.pinned[b] ? 0 : 1,
            ws = wa + wb
          if (!ws) continue
          pa.x += dx * diff * 2 * (wa / ws) * 0.5
          pa.y += dy * diff * 2 * (wa / ws) * 0.5
          pa.z += dz * diff * 2 * (wa / ws) * 0.5
          pb.x -= dx * diff * 2 * (wb / ws) * 0.5
          pb.y -= dy * diff * 2 * (wb / ws) * 0.5
          pb.z -= dz * diff * 2 * (wb / ws) * 0.5
        }
        this.collideCloth(c)
        this.collideClothEdges(c)
      }
      for (let i = 0; i < c.pos.length; i++)
        if (!c.pinned[i]) this.sweptPoint(c.startPos[i], c.pos[i], PARTICLE_R)
    }
  }
  // El punto medio de cada arista tampoco puede atravesar solidos (evita que la tela corte esquinas)
  private collideClothEdges(c: Cloth) {
    for (const [a, b] of c.constraints) {
      const gap = Math.abs(b - a)
      if (gap !== 1 && gap !== c.nx) continue
      const wa = c.pinned[a] ? 0 : 1,
        wb = c.pinned[b] ? 0 : 1,
        ws = wa + wb
      if (!ws) continue
      const pa = c.pos[a],
        pb = c.pos[b]
      _tmpMid.copy(pa).add(pb).multiplyScalar(0.5)
      if (_tmpMid.y < PARTICLE_R) {
        const lift = PARTICLE_R - _tmpMid.y
        if (wa) pa.y += lift * 2 * (wa / ws)
        if (wb) pb.y += lift * 2 * (wb / ws)
        continue
      }
      for (const { col } of this.colliders) {
        _tmpV.copy(_tmpMid).sub(col.center).applyQuaternion(col.invQuat)
        const hx = col.half.x + PARTICLE_R,
          hy = col.half.y + PARTICLE_R,
          hz = col.half.z + PARTICLE_R
        if (Math.abs(_tmpV.x) >= hx || Math.abs(_tmpV.y) >= hy || Math.abs(_tmpV.z) >= hz) continue
        const px = hx - Math.abs(_tmpV.x),
          py = hy - Math.abs(_tmpV.y),
          pz = hz - Math.abs(_tmpV.z)
        _tmpDelta.set(0, 0, 0)
        if (px <= py && px <= pz) _tmpDelta.x = Math.sign(_tmpV.x || 1) * (px + 0.02)
        else if (py <= pz) _tmpDelta.y = Math.sign(_tmpV.y || 1) * (py + 0.02)
        else _tmpDelta.z = Math.sign(_tmpV.z || 1) * (pz + 0.02)
        _tmpDelta.applyQuaternion(col.quat)
        if (wa) pa.addScaledVector(_tmpDelta, (2 * wa) / ws)
        if (wb) pb.addScaledVector(_tmpDelta, (2 * wb) / ws)
        break
      }
    }
  }
  private collideClothPairs() {
    for (let a = 0; a < this.cloths.length; a++)
      for (let b = a + 1; b < this.cloths.length; b++) {
        const A = this.cloths[a],
          B = this.cloths[b],
          cell = 3
        const grid = new Map<string, number[]>()
        const key = (x: number, y: number, z: number) =>
          Math.floor(x / cell) + ',' + Math.floor(y / cell) + ',' + Math.floor(z / cell)
        B.pos.forEach((p, j) => {
          const k = key(p.x, p.y, p.z)
          const arr = grid.get(k)
          if (arr) arr.push(j)
          else grid.set(k, [j])
        })
        for (let i = 0; i < A.pos.length; i++) {
          const pa = A.pos[i],
            cx = Math.floor(pa.x / cell),
            cy = Math.floor(pa.y / cell),
            cz = Math.floor(pa.z / cell)
          for (let dx = -1; dx <= 1; dx++)
            for (let dy = -1; dy <= 1; dy++)
              for (let dz = -1; dz <= 1; dz++) {
                const cand = grid.get(cx + dx + ',' + (cy + dy) + ',' + (cz + dz))
                if (!cand) continue
                for (const j of cand) {
                  if (A.pinned[i] && B.pinned[j]) continue
                  const pb = B.pos[j],
                    ddx = pb.x - pa.x,
                    ddy = pb.y - pa.y,
                    ddz = pb.z - pa.z
                  const d2 = ddx * ddx + ddy * ddy + ddz * ddz
                  if (d2 > 9 || d2 < 1e-8) continue
                  const d = Math.sqrt(d2),
                    push = ((3 - d) / d) * 0.5
                  if (!A.pinned[i]) {
                    pa.x -= ddx * push
                    pa.y -= ddy * push
                    pa.z -= ddz * push
                  }
                  if (!B.pinned[j]) {
                    pb.x += ddx * push
                    pb.y += ddy * push
                    pb.z += ddz * push
                  }
                }
              }
        }
      }
  }

  private collideCloth(c: Cloth) {
    const tmp = _tmpV
    for (let i = 0; i < c.pos.length; i++) {
      if (c.pinned[i]) continue
      const p = c.pos[i],
        pr = c.prev[i]
      if (p.y < PARTICLE_R) {
        p.y = PARTICLE_R
        pr.x += (p.x - pr.x) * Math.min(0.7, this.groundFriction * 0.45)
        pr.z += (p.z - pr.z) * Math.min(0.7, this.groundFriction * 0.45)
      }
      for (const { col } of this.colliders) {
        tmp.copy(p).sub(col.center).applyQuaternion(col.invQuat)
        const hx = col.half.x + PARTICLE_R,
          hy = col.half.y + PARTICLE_R,
          hz = col.half.z + PARTICLE_R
        if (Math.abs(tmp.x) < hx && Math.abs(tmp.y) < hy && Math.abs(tmp.z) < hz) {
          const px = hx - Math.abs(tmp.x),
            py = hy - Math.abs(tmp.y),
            pz = hz - Math.abs(tmp.z)
          if (px <= py && px <= pz) tmp.x = Math.sign(tmp.x || 1) * hx
          else if (py <= pz) tmp.y = Math.sign(tmp.y || 1) * hy
          else tmp.z = Math.sign(tmp.z || 1) * hz
          p.copy(col.center).add(tmp.applyQuaternion(col.quat))
          pr.lerp(p, 0.35)
        }
      }
    }
  }
}
