/** Hands the whole scene to the path tracer (scripts/trace). Used only while making pictures, never by visitors. */
import * as THREE from 'three'

export function dump(scene: THREE.Scene, groups: THREE.Object3D[], roof: boolean, sky: THREE.DataTexture, sun: THREE.Vector3, light: number[]) {
  scene.updateMatrixWorld(true)
  const mats: object[] = [], ids = new Map<THREE.Material, number>(), pics: { w: number; h: number }[] = [], picIds = new Map<THREE.Texture, number>(), bin: ArrayBuffer[] = []
  const pic = (t: THREE.Texture | null, srgb: boolean) => {
    if (!t) return null
    let i = picIds.get(t)
    if (i === undefined) {
      const m = t.image as { width: number; height: number; data?: Uint8Array }; let d: Uint8Array
      if (m.data) d = new Uint8Array(m.data)
      else { const c = document.createElement('canvas'); c.width = m.width; c.height = m.height; const g = c.getContext('2d')!; g.drawImage(m as unknown as CanvasImageSource, 0, 0); d = new Uint8Array(g.getImageData(0, 0, m.width, m.height).data.buffer) }
      i = pics.length; pics.push({ w: m.width, h: m.height }); picIds.set(t, i); bin.push(d.buffer as ArrayBuffer)
    }
    return { i, srgb, flip: t.flipY, repeat: t.repeat.toArray(), offset: t.offset.toArray(), wrap: t.wrapS === THREE.RepeatWrapping, sharp: t.magFilter === THREE.NearestFilter }
  }
  const mat = (m: THREE.MeshStandardMaterial) => {
    let i = ids.get(m)
    if (i === undefined) {
      i = mats.length; ids.set(m, i)
      mats.push({ color: m.color.toArray(), rough: m.roughness, metal: m.metalness, emit: m.emissive.clone().multiplyScalar(m.emissiveIntensity).toArray(), opacity: m.transparent ? m.opacity : 1, clear: m.transparent && !m.map, cut: m.alphaTest, blend: m.transparent && !!m.map, two: m.side === THREE.DoubleSide, through: m.userData.through ?? 0, vertex: m.vertexColors, bump: m.normalScale.x,
        map: pic(m.map, true), normal: pic(m.normalMap, false), roughMap: pic(m.roughnessMap, false), emitMap: pic(m.emissiveMap, true) })
    }
    return i
  }
  let count = 0; const jobs: { o: THREE.Mesh; m: THREE.Matrix4 }[] = []
  for (const g of groups) {
    if (g === groups[1] && !roof) continue
    if (g.name === 'hidden' || (!g.visible && g !== groups[1])) continue
    g.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      const n = (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3
      if (o instanceof THREE.InstancedMesh) for (let i = 0; i < o.count; i++) { const m = new THREE.Matrix4(); o.getMatrixAt(i, m); jobs.push({ o, m: m.premultiply(o.matrixWorld) }); count += n }
      else { jobs.push({ o, m: o.matrixWorld.clone() }); count += n }
    })
  }
  const pos = new Float32Array(count * 9), nor = new Float32Array(count * 9), uv = new Float32Array(count * 6), col = new Uint8Array(count * 9).fill(255), id = new Uint16Array(count)
  let k = 0; const v = new THREE.Vector3(), nm = new THREE.Matrix3()
  for (const { o, m } of jobs) {
    const g = o.geometry as THREE.BufferGeometry, P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, C = g.attributes.color, ix = g.index, n = ix?.count ?? P.count, q = mat(o.material as THREE.MeshStandardMaterial); nm.getNormalMatrix(m)
    for (let i = 0; i < n; i++) {
      const j = ix ? ix.getX(i) : i, a = k * 3 + i % 3
      v.fromBufferAttribute(P, j).applyMatrix4(m).toArray(pos, a * 3); v.fromBufferAttribute(N, j).applyMatrix3(nm).normalize().toArray(nor, a * 3)
      if (T) { uv[a * 2] = T.getX(j); uv[a * 2 + 1] = T.getY(j) }
      if (C) for (let c = 0; c < 3; c++) col[a * 3 + c] = Math.min(255, C.getComponent(j, c) * 255)
      if (i % 3 === 2) { id[k] = q; k++ }
    }
  }
  const skyData = sky.image.data as unknown as Uint16Array, S = new Float32Array(skyData.length); for (let i = 0; i < S.length; i++) S[i] = THREE.DataUtils.fromHalfFloat(skyData[i])
  const parts = [pos, nor, uv, col, id, S], head = { count, mats, pics, sky: { w: sky.image.width, h: sky.image.height }, sun: sun.toArray(), light }
  return { head: JSON.stringify(head), blob: new Blob([...parts, ...bin] as BlobPart[]) }
}
