/**
 * Turns the plain materials into full physical ones: relief and roughness pictures, fine procedural grain, light through leaves and cloth,
 * indirect light baked by the path tracer (scripts/trace), screen-space occlusion of that indirect light, and true mirror pictures in polished floors.
 */
import * as THREE from 'three'

const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true
const empty3 = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1); empty3.needsUpdate = true
/** Shared by every finished material, set by the pipeline. */
export const shared = {
  lzAO: { value: white as THREE.Texture }, lzScreen: { value: new THREE.Vector2(1, 1) }, lzAOOn: { value: 0 },
  lzMirror: { value: white as THREE.Texture }, lzMirrorAt: { value: new THREE.Matrix4() }, lzMirrorOn: { value: 0 },
  lzGI: { value: empty3 as THREE.Data3DTexture }, lzGIMin: { value: new THREE.Vector3() }, lzGISize: { value: new THREE.Vector3(1, 1, 1) }, lzGICells: { value: new THREE.Vector3(1, 1, 1) }, lzGITint: { value: new THREE.Color(1, 1, 1) }, lzGIOn: { value: 0 },
}
export const MIRROR_HEIGHT = 0.156

/** Relief and roughness worked out from a painted picture: joints, grain and stains are lower and rougher. */
const made = new Map<THREE.Texture, { normal: THREE.Texture; rough: THREE.Texture }>()
function derive(map: THREE.Texture, strength: number, spread: number) {
  const old = made.get(map); if (old) return old
  const src = map.image as HTMLCanvasElement, w = Math.min(512, src.width), h = Math.min(512, src.height), c = document.createElement('canvas'); c.width = w; c.height = h
  const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(src, 0, 0, w, h)
  const d = g.getImageData(0, 0, w, h).data, high = new Float32Array(w * h), n = new Uint8Array(w * h * 4), q = new Uint8Array(w * h * 4)
  let mean = 0
  for (let i = 0; i < w * h; i++) { high[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255; mean += high[i] }
  mean /= w * h
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, l = high[y * w + (x + w - 1) % w], r = high[y * w + (x + 1) % w], u = high[((y + h - 1) % h) * w + x], v = high[((y + 1) % h) * w + x]
    const dx = (l - r) * strength, dy = (v - u) * strength, s = 127.5 / Math.hypot(dx, dy, 1)
    n.set([dx * s + 127.5, dy * s + 127.5, s + 127.5, 255], i * 4)
    const k = Math.min(255, Math.max(0, 190 - (high[i] - mean) * spread * 255)); q.set([k, k, k, 255], i * 4)
  }
  const tex = (a: Uint8Array) => { const t = new THREE.DataTexture(a, w, h); t.wrapS = map.wrapS; t.wrapT = map.wrapT; t.repeat.copy(map.repeat); t.offset.copy(map.offset); t.flipY = map.flipY; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t }
  const out = { normal: tex(n), rough: tex(q) }; made.set(map, out); return out
}

const NOISE = /* glsl */`
varying vec3 lzWorld;
uniform sampler2D lzAO, lzMirror; uniform vec2 lzScreen; uniform float lzAOOn, lzMirrorOn, lzGIOn, lzGrain, lzThrough; uniform mat4 lzMirrorAt;
uniform highp sampler3D lzGI; uniform vec3 lzGIMin, lzGISize, lzGICells, lzGITint;
float lzHash( vec3 p ) { p = fract( p * vec3( .1031, .1030, .0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }
float lzNoise( vec3 p ) {
  vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f );
  return mix( mix( mix( lzHash( i ), lzHash( i + vec3( 1, 0, 0 ) ), f.x ), mix( lzHash( i + vec3( 0, 1, 0 ) ), lzHash( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
    mix( mix( lzHash( i + vec3( 0, 0, 1 ) ), lzHash( i + vec3( 1, 0, 1 ) ), f.x ), mix( lzHash( i + vec3( 0, 1, 1 ) ), lzHash( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z );
}
// Light arriving from all sides, stored for six directions in a grid through the building
vec3 lzFace( vec3 c, float face ) { return texture( lzGI, vec3( c.xy, ( face * lzGICells.z + clamp( c.z * lzGICells.z, .5, lzGICells.z - .5 ) ) / ( 6. * lzGICells.z ) ) ).rgb; }
vec3 lzLight( vec3 p, vec3 n ) {
  vec3 c = ( p - lzGIMin ) / lzGISize, q = n * n;
  return ( lzFace( c, n.x > 0. ? 0. : 1. ) * q.x + lzFace( c, n.y > 0. ? 2. : 3. ) * q.y + lzFace( c, n.z > 0. ? 4. : 5. ) * q.z ) * lzGITint;
}
float lzInside( vec3 p ) { vec3 c = ( p - lzGIMin ) / lzGISize, e = min( c, 1. - c ) * lzGISize; return lzGIOn * smoothstep( 0., .6, min( e.x, min( e.z, e.y + .7 ) ) ); }
`
const THROUGH = /* glsl */`
#undef RE_Direct
void RE_Direct_Through( const in IncidentLight l, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 cn, const in PhysicalMaterial m, inout ReflectedLight o ) {
  RE_Direct_Physical( l, p, n, v, cn, m, o );
  o.directDiffuse *= 1.; o.directDiffuse += saturate( - dot( n, l.direction ) ) * l.color * BRDF_Lambert( m.diffuseContribution ) * lzThrough;
}
#define RE_Direct RE_Direct_Through
`
export function finish(root: THREE.Object3D) {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return
    const m = o.material as THREE.MeshStandardMaterial
    if (!m.isMeshStandardMaterial || m.userData.finished) return
    m.userData.finished = true
    const flat = !m.map || m.map.magFilter === THREE.NearestFilter || (m.map.image as HTMLCanvasElement).width <= 64
    if (!flat && !m.normalMap && !m.transparent && !m.emissiveMap && !m.alphaTest) {
      const d = derive(m.map!, m.roughness < 0.3 ? 0.35 : 1.7, m.roughness < 0.3 ? 0.9 : 0.55)
      m.normalMap = d.normal; m.roughnessMap = d.rough; m.roughness = Math.min(1, m.roughness * 1.34)
    }
    const polished = m.map && m.roughness < 0.3 && !m.transparent && !m.emissiveMap
    m.defines = { ...m.defines, ...(polished ? { LZ_MIRROR: '' } : {}), ...(m.userData.through ? { LZ_THROUGH: '' } : {}) }
    const own = { lzGrain: { value: m.metalness > 0.6 || m.transparent ? 0 : m.roughness > 0.6 ? 0.5 : 0.18 }, lzThrough: { value: m.userData.through ?? 0 } }
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, shared, own)
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 lzWorld;').replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 q = vec4( transformed, 1. );
        #ifdef USE_INSTANCING
          q = instanceMatrix * q;
        #endif
        lzWorld = ( modelMatrix * q ).xyz; }`)
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE)
        .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
          #ifdef LZ_THROUGH
          ${THROUGH}
          #endif`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          float lzFade = 1. / ( 1. + dot( vViewPosition, vViewPosition ) * .02 ), lzBig = lzNoise( lzWorld * 1.7 ) * .6 + lzNoise( lzWorld * 5.3 ) * .4;
          if ( lzGrain > 0. ) { roughnessFactor = clamp( roughnessFactor * ( .78 + .44 * lzBig ), .04, 1. ); diffuseColor.rgb *= 1. + ( lzBig - .5 ) * .16 * min( 1., lzGrain * 2.5 ); }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          if ( lzGrain * lzFade > .02 ) {
            vec3 q = lzWorld * 140.; float b = lzNoise( q );
            vec3 g = vec3( lzNoise( q + vec3( .5, 0, 0 ) ) - b, lzNoise( q + vec3( 0, .5, 0 ) ) - b, lzNoise( q + vec3( 0, 0, .5 ) ) - b );
            g = ( viewMatrix * vec4( g, 0. ) ).xyz; normal = normalize( normal - ( g - normal * dot( g, normal ) ) * lzGrain * lzFade * .5 );
          }`)
        .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
          vec3 lzN = inverseTransformDirection( geometryNormal, viewMatrix );
          float lzIn = lzInside( lzWorld );
          if ( lzIn > 0. ) {
            vec3 at = lzWorld + lzN * .38, got = lzLight( at, lzN );
            #ifdef LZ_THROUGH
              got += lzLight( at, - lzN ) * lzThrough;
            #endif
            float open = clamp( dot( got, vec3( .33 ) ) / max( dot( irradiance, vec3( .33 ) ), .001 ), 0., 1. );
            irradiance = mix( irradiance, got, lzIn );
            vec3 r = reflect( - normalize( cameraPosition - lzWorld ), lzN );
            radiance = mix( radiance, mix( radiance * open, lzLight( at, r ) * RECIPROCAL_PI, smoothstep( .1, .5, material.roughness + ( 1. - open ) * .5 ) ), lzIn );
          }
          #ifdef LZ_MIRROR
          if ( lzMirrorOn > 0. && lzN.y > .7 && abs( lzWorld.y - ${MIRROR_HEIGHT} ) < .02 ) {
            vec4 q = lzMirrorAt * vec4( lzWorld, 1. ); vec2 u = q.xy / q.w + ( geometryNormal - normalize( ( viewMatrix * vec4( 0, 1, 0, 0 ) ).xyz ) ).xy * .05;
            radiance = textureLod( lzMirror, u, material.roughness * 9. ).rgb;
          }
          #endif`)
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>
          if ( lzAOOn > 0. ) {
            float a = texture2D( lzAO, gl_FragCoord.xy / lzScreen ).r;
            reflectedLight.indirectDiffuse *= computeMultiBounceOcclusion( a, material.diffuseColor );
            reflectedLight.indirectSpecular *= computeSpecularOcclusion( saturate( dot( geometryNormal, geometryViewDir ) ), a, material.roughness );
          }`)
    }
    m.needsUpdate = true
  })
}

/** Bounced light baked by scripts/trace/bake.mjs: header (min, size, cells), then one grid with roof and one without. */
export async function loadLight(): Promise<((roof: boolean) => void) | null> {
  try {
    const r = await fetch('light.bin'); if (!r.ok || r.headers.get('content-type')?.includes('html')) return null
    const b = await r.arrayBuffer(), head = new Float32Array(b, 0, 12), [nx, ny, nz] = head.slice(6, 9), n = nx * ny * nz * 6
    const grids = [0, 1].map((i) => {
      const t = new THREE.Data3DTexture(new Uint32Array(b, 48 + i * n * 4, n), nx, ny, nz * 6)
      t.format = THREE.RGBFormat; t.type = THREE.UnsignedInt5999Type; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 4; t.needsUpdate = true; return t
    })
    shared.lzGIMin.value.fromArray(head, 0); shared.lzGISize.value.fromArray(head, 3); shared.lzGICells.value.set(nx, ny, nz); shared.lzGIOn.value = 1
    return (roof) => { shared.lzGI.value = grids[roof ? 0 : 1] }
  } catch { return null }
}
