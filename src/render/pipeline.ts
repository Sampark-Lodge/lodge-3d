/**
 * The film camera. One picture is made in steps, all in high dynamic range:
 * depth, ambient occlusion, mirror picture for polished floors, the lit scene, sunlit haze, dust, motion blur, glow, and at last the film look.
 * While nothing moves, up to 48 pictures with a slightly shifted camera and sun are averaged: true soft shadows and clean edges.
 */
import * as THREE from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { small } from '../device'
import { MIRROR_HEIGHT, shared } from './surface'

const vertexShader = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 1., 1. ); }'
type U = Record<string, THREE.IUniform>
const pass = (uniforms: U, fragmentShader: string, more: THREE.ShaderMaterialParameters = {}) => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader: 'varying vec2 vUv;\n' + fragmentShader, depthTest: false, depthWrite: false, toneMapped: false, ...more }))
const target = (type: THREE.TextureDataType, more: THREE.RenderTargetOptions = {}) => new THREE.WebGLRenderTarget(1, 1, { type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...more })

const VIEW = /* glsl */`
uniform sampler2D tDepth; uniform mat4 uInvProj; uniform vec2 uSize; uniform float uSeed;
vec3 viewAt( vec2 u ) { vec4 p = uInvProj * vec4( vec3( u, texture2D( tDepth, u ).r ) * 2. - 1., 1. ); return p.xyz / p.w; }
float ign( vec2 p ) { return fract( 52.9829189 * fract( dot( p + uSeed * 5.588238, vec2( .06711056, .00583715 ) ) ) ); }
`
/** Horizon search in three slices through the hemisphere, weighted by the cosine: after Jimenez et al. 2016. */
const AO = VIEW + /* glsl */`
uniform float uScale;
void main() {
  float d = texture2D( tDepth, vUv ).r; if ( d >= 1. ) { gl_FragColor = vec4( 1. ); return; }
  vec2 px = 1. / uSize; vec3 p = viewAt( vUv );
  vec3 l = p - viewAt( vUv - vec2( px.x, 0 ) ), r = viewAt( vUv + vec2( px.x, 0 ) ) - p, b = p - viewAt( vUv - vec2( 0, px.y ) ), t = viewAt( vUv + vec2( 0, px.y ) ) - p;
  vec3 n = normalize( cross( abs( l.z ) < abs( r.z ) ? l : r, abs( b.z ) < abs( t.z ) ? b : t ) ), v = normalize( - p );
  const float RADIUS = .8; float reach = min( RADIUS * uScale / - p.z, .18 ), turn = ign( gl_FragCoord.xy ), start = fract( turn * 7.31 + .37 ), sum = 0.;
  if ( reach * uSize.y < 1.5 ) { gl_FragColor = vec4( 1. ); return; }
  for ( int s = 0; s < 3; s ++ ) {
    float a = ( float( s ) + turn ) * 1.0471976; vec2 dir = vec2( cos( a ), sin( a ) );
    vec3 d3 = vec3( dir, 0. ), ortho = d3 - dot( d3, v ) * v, axis = normalize( cross( ortho, v ) ), pn = n - axis * dot( n, axis );
    float len = max( length( pn ), 1e-4 ), gamma = sign( dot( ortho, pn ) ) * acos( clamp( dot( pn, v ) / len, -1., 1. ) ), h[ 2 ];
    for ( int k = 0; k < 2; k ++ ) {
      float side = k == 0 ? -1. : 1., low = cos( gamma + side * 1.5707963 ), c = low;
      for ( int i = 0; i < 5; i ++ ) {
        float f = ( float( i ) + start ) / 5.; vec2 u = vUv + side * dir * vec2( uSize.y / uSize.x, 1. ) * ( f * f * reach + 1.2 * px.y );
        vec3 q = viewAt( u ) - p; float m = length( q );
        c = max( c, mix( low, dot( q / m, v ), clamp( 1.6 - 1.6 * m / RADIUS, 0., 1. ) ) );
      }
      h[ k ] = side * acos( clamp( c, -1., 1. ) );
    }
    h[ 0 ] = gamma + max( h[ 0 ] - gamma, -1.5707963 ); h[ 1 ] = gamma + min( h[ 1 ] - gamma, 1.5707963 );
    sum += len * .25 * ( - cos( 2. * h[ 0 ] - gamma ) + cos( gamma ) + 2. * h[ 0 ] * sin( gamma ) - cos( 2. * h[ 1 ] - gamma ) + cos( gamma ) + 2. * h[ 1 ] * sin( gamma ) );
  }
  gl_FragColor = vec4( vec3( clamp( sum / 3., 0., 1. ) ), 1. );
}`
const SMOOTH = VIEW + /* glsl */`
uniform sampler2D tIn;
void main() {
  float z = viewAt( vUv ).z, w = 0.; vec4 s = vec4( 0. );
  for ( int x = -2; x < 2; x ++ ) for ( int y = -2; y < 2; y ++ ) { vec2 u = vUv + ( vec2( x, y ) + .5 ) / uSize; float k = exp( - abs( viewAt( u ).z - z ) * 12. / ( 1. - z * .12 ) ) + 1e-4; s += texture2D( tIn, u ) * k; w += k; }
  gl_FragColor = s / w;
}`
/** Sunlight scattered by haze: walk along each line of sight and look at every step whether the sun reaches it. */
const HAZE = VIEW + /* glsl */`
uniform highp sampler2DShadow tShadow; uniform mat4 uShadow, uWorld; uniform vec3 uEye, uSun, uSunColor; uniform float uDensity;
void main() {
  vec3 end = ( uWorld * vec4( viewAt( vUv ), 1. ) ).xyz, ray = end - uEye; float l = length( ray ); ray /= l; l = min( l, 70. );
  float mu = dot( ray, uSun ), g = .72, phase = .0795775 * ( ( 1. - g * g ) / pow( 1. + g * g - 2. * g * mu, 1.5 ) * .75 + .25 ), jitter = ign( gl_FragCoord.xy ), lit = 0., last = 0.;
  for ( int i = 0; i < 26; i ++ ) {
    float f = ( float( i ) + 1. ) / 26., next = l * f * f, t = mix( last, next, jitter ), step = next - last; last = next;
    vec4 q = uShadow * vec4( uEye + ray * t, 1. ); vec3 c = q.xyz / q.w;
    float s = all( greaterThan( c, vec3( 0. ) ) ) && all( lessThan( c, vec3( 1. ) ) ) ? texture( tShadow, vec3( c.xy, c.z - .0004 ) ) : 1.;
    lit += s * step * exp( - t * uDensity );
  }
  gl_FragColor = vec4( uSunColor * lit * uDensity * phase, exp( - l * uDensity ) );
}`
const MIX = /* glsl */`
uniform sampler2D tScene, tHaze, tDepth; uniform vec2 uSize; uniform float uHaze;
void main() { vec4 c = texture2D( tScene, vUv ); vec4 h = texture2D( tHaze, vUv ); c.rgb = mix( c.rgb, c.rgb * h.a + h.rgb * c.a, uHaze ); gl_FragColor = vec4( min( c.rgb, vec3( 400. ) ), c.a ); }`
/** How far each point moved on the picture since the last one gives the blur of an open shutter. */
const MOTION = /* glsl */`
uniform sampler2D tScene, tDepth; uniform mat4 uBack; uniform float uShutter;
void main() {
  vec4 now = vec4( vec3( vUv, texture2D( tDepth, vUv ).r ) * 2. - 1., 1. ), old = uBack * now; vec2 v = ( now.xy - old.xy / old.w ) * .5 * uShutter; v *= min( 1., .035 / max( length( v ), 1e-5 ) );
  vec4 s = vec4( 0. ); for ( int i = 0; i < 9; i ++ ) s += texture2D( tScene, vUv + v * ( float( i ) / 8. - .5 ) ); gl_FragColor = s / 9.;
}`
const DOWN = /* glsl */`
uniform sampler2D tIn; uniform vec2 uPx; uniform float uFirst;
vec3 s( float x, float y ) { vec3 c = texture2D( tIn, vUv + vec2( x, y ) * uPx ).rgb; if ( uFirst > 0. ) { float m = max( c.r, max( c.g, c.b ) ); c *= smoothstep( .8, 3., m ) / ( 1. + m * .08 ); } return c; }
void main() { gl_FragColor = vec4( s( 0., 0. ) * .25 + ( s( -1., -1. ) + s( 1., -1. ) + s( -1., 1. ) + s( 1., 1. ) ) * .125 + ( s( -2., 0. ) + s( 2., 0. ) + s( 0., 2. ) + s( 0., -2. ) ) * .0625, 1. ); }`
const UP = /* glsl */`
uniform sampler2D tIn; uniform vec2 uPx;
void main() { vec3 c = vec3( 0. ); for ( int x = -1; x < 2; x ++ ) for ( int y = -1; y < 2; y ++ ) c += texture2D( tIn, vUv + vec2( x, y ) * uPx ).rgb * float( ( 2 - abs( x ) ) * ( 2 - abs( y ) ) ) / 16.; gl_FragColor = vec4( c * .8, 1. ); }`
const KEEP = 'uniform sampler2D tIn; uniform float uMix; void main() { gl_FragColor = vec4( texture2D( tIn, vUv ).rgba * uMix ); }'
/** Film look: AgX curve, a little more contrast and colour, warm lights over cool shades, darker corners, fine grain. The same numbers are used in scripts/trace/finish.mjs. */
const FILM = /* glsl */`
uniform sampler2D tIn, tGlow; uniform float toneMappingExposure, uSeed, uGlow, uCorner;
#define saturate( a ) clamp( a, 0., 1. )
${THREE.ShaderChunk.tonemapping_pars_fragment.replace('uniform float toneMappingExposure;', '').replace('#ifndef saturate', '#ifndef saturate')}
void main() {
  vec4 t = texture2D( tIn, vUv ); vec3 c = t.a > .001 ? t.rgb / t.a : vec3( 0. ); c += texture2D( tGlow, vUv ).rgb * uGlow;
  vec2 q = vUv - .5; c *= 1. - uCorner * smoothstep( .15, .75, dot( q, q ) * 2. );
  c = AgXToneMapping( c ); c = mix( c * 12.92, 1.055 * pow( max( c, vec3( 0. ) ), vec3( .4166667 ) ) - .055, step( .0031308, c ) );
  float l = dot( c, vec3( .2126, .7152, .0722 ) ); c = mix( vec3( l ), c, 1.28 );
  c = mix( c, c * c * ( 3. - 2. * c ), .42 ); c += mix( vec3( -.012, 0., .016 ), vec3( .016, .004, -.018 ), smoothstep( .15, .75, l ) );
  c += ( fract( sin( dot( gl_FragCoord.xy + uSeed, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - .5 ) * .014;
  gl_FragColor = vec4( saturate( c ) * t.a, t.a );
}`

export interface Shot { moving: boolean; walking: boolean; evening: boolean; mirror: boolean; exposure: number; dt: number }
export class Pipeline {
  private depth = target(THREE.UnsignedByteType, { depthBuffer: true, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) })
  private ao = target(THREE.UnsignedByteType); private aoSoft = target(THREE.UnsignedByteType)
  private lit = target(THREE.HalfFloatType, { depthBuffer: true, samples: small ? 0 : 4 })
  private haze = target(THREE.HalfFloatType); private hazeSoft = target(THREE.HalfFloatType)
  private a = target(THREE.HalfFloatType); private b = target(THREE.HalfFloatType); private sum = target(THREE.FloatType, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
  private glow = Array.from({ length: 6 }, () => target(THREE.HalfFloatType))
  private view = { tDepth: { value: this.depth.depthTexture }, uInvProj: { value: new THREE.Matrix4() }, uSize: { value: new THREE.Vector2() }, uSeed: { value: 0 } }
  private pAO = pass({ ...this.view, uScale: { value: 1 } }, AO); private pSmooth = pass({ ...this.view, tIn: { value: null } }, SMOOTH)
  private pHaze = pass({ ...this.view, tShadow: { value: null }, uShadow: { value: new THREE.Matrix4() }, uWorld: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3() }, uSunColor: { value: new THREE.Color() }, uDensity: { value: 0.01 } }, HAZE)
  private pMix = pass({ ...this.view, tScene: { value: null }, tHaze: { value: null }, uHaze: { value: 1 } }, MIX)
  private pMotion = pass({ tScene: { value: null }, tDepth: this.view.tDepth, uBack: { value: new THREE.Matrix4() }, uShutter: { value: 0.5 } }, MOTION)
  private pDown = pass({ tIn: { value: null }, uPx: { value: new THREE.Vector2() }, uFirst: { value: 0 } }, DOWN)
  private pUp = pass({ tIn: { value: null }, uPx: { value: new THREE.Vector2() } }, UP, { blending: THREE.AdditiveBlending, transparent: true })
  private pAdd = pass({ tIn: { value: null }, uMix: { value: 1 } }, KEEP, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true })
  private pKeep = pass({ tIn: { value: null }, uMix: { value: 1 } }, KEEP)
  private pFilm = pass({ tIn: { value: null }, tGlow: { value: null }, toneMappingExposure: { value: 1 }, uSeed: { value: 0 }, uGlow: { value: 0.1 }, uCorner: { value: 0 } }, FILM)
  private flat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })
  private mirror = new Reflector(new THREE.PlaneGeometry(1, 1), { multisample: 0, textureWidth: 512, textureHeight: 512 })
  private back = new THREE.Matrix4(); private count = 0; private dust: THREE.Points; private dustScene = new THREE.Scene()
  private w = 1; private h = 1
  /** Part of the full sharpness used while moving, lowered by itself on slower graphics chips. */
  private ease = 1; private late = 0
  readonly most = 48

  constructor(private r: THREE.WebGLRenderer, private scene: THREE.Scene, private cam: THREE.PerspectiveCamera, private sun: THREE.DirectionalLight) {
    this.mirror.rotateX(-Math.PI / 2); this.mirror.position.y = MIRROR_HEIGHT; this.mirror.updateMatrixWorld()
    const m = this.mirror.getRenderTarget().texture; m.generateMipmaps = true; m.minFilter = THREE.LinearMipmapLinearFilter; shared.lzMirror.value = m
    // dust in the air: every grain is lit only where the sun really reaches it
    const n = 1500, p = new Float32Array(n * 3); for (let i = 0; i < p.length; i++) p[i] = Math.random()
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    const h = (this.pHaze.material as THREE.ShaderMaterial).uniforms
    this.dust = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { tShadow: h.tShadow, uShadow: h.uShadow, uEye: h.uEye, uSunColor: h.uSunColor, tDepth: this.view.tDepth, uSize: this.view.uSize, uTime: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      vertexShader: `uniform highp sampler2DShadow tShadow; uniform mat4 uShadow; uniform vec3 uEye; uniform float uTime; uniform vec2 uSize; varying float vLit; varying float vZ;
        void main() { vec3 q = position * 9. + vec3( sin( uTime * .11 + position.y * 40. ), - uTime * .02, cos( uTime * .13 + position.x * 40. ) ) * .25; vec3 p = uEye + mod( q - uEye, 9. ) - 4.5;
          vec4 s = uShadow * vec4( p, 1. ); vLit = texture( tShadow, s.xyz / s.w ); vec4 v = viewMatrix * vec4( p, 1. ); gl_Position = projectionMatrix * v; vZ = gl_Position.z / gl_Position.w * .5 + .5;
          gl_PointSize = clamp( uSize.y * .0022 * ( .5 + position.z ) / - v.z, 1., 5. ); vLit *= smoothstep( .3, .8, - v.z ) * smoothstep( 4.5, 3., - v.z ); }`,
      fragmentShader: `uniform sampler2D tDepth; uniform vec3 uSunColor; uniform vec2 uSize; varying float vLit; varying float vZ;
        void main() { vec2 q = gl_PointCoord - .5; if ( vLit < .01 || texture2D( tDepth, gl_FragCoord.xy / uSize ).r < vZ ) discard; gl_FragColor = vec4( uSunColor * vLit * .1 * smoothstep( .5, .1, length( q ) ), 0. ); }`,
    })); this.dust.frustumCulled = false; this.dustScene.add(this.dust)
    const old = this.sun.shadow; old.radius = 1.6
  }
  size() { this.resize(this.ease); this.count = 0 }
  private resize(f: number) {
    const s = this.r.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(2, Math.round(s.x * f)), h = Math.max(2, Math.round(s.y * f))
    if (w === this.w && h === this.h) return
    this.w = w; this.h = h
    for (const t of [this.depth, this.ao, this.aoSoft, this.lit, this.a, this.b, this.sum]) t.setSize(w, h)
    for (const t of [this.haze, this.hazeSoft]) t.setSize(Math.ceil(w / 2), Math.ceil(h / 2))
    this.glow.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))))
    this.mirror.getRenderTarget().setSize(Math.ceil(w / 2), Math.ceil(h / 2)); shared.lzScreen.value.set(w, h)
  }
  private draw(p: FullScreenQuad, t: THREE.WebGLRenderTarget | null, set: Record<string, unknown> = {}) {
    const u = (p.material as THREE.ShaderMaterial).uniforms; for (const k in set) u[k].value = set[k]
    this.view.uSize.value.set(t?.width ?? this.w, t?.height ?? this.h); this.r.setRenderTarget(t); p.render(this.r)
  }
  /** One more picture for the average while everything stands still. False when it is good enough. */
  refine(s: Shot): boolean {
    if (this.count >= this.most) return false
    const { cam, sun, r } = this, n = this.count, halton = (i: number, b: number) => { let f = 1, v = 0; while (i > 0) { f /= b; v += f * (i % b); i = Math.floor(i / b) } return v }
    const place = sun.position.clone(), d = place.clone().sub(sun.target.position), l = d.length(), side = new THREE.Vector3(0, 1, 0).cross(d).normalize(), up = d.clone().cross(side).normalize()
    const a = halton(n + 1, 5) * 6.2832, q = Math.sqrt(halton(n + 1, 7)) * l * 0.0075 // the sun's disc, with a little haze around it
    sun.position.addScaledVector(side, Math.cos(a) * q).addScaledVector(up, Math.sin(a) * q); r.shadowMap.needsUpdate = true
    this.resize(1); cam.setViewOffset(this.w, this.h, halton(n + 1, 2) - 0.5, halton(n + 1, 3) - 0.5, this.w, this.h)
    this.compose({ ...s, moving: false }, n + 1)
    if (n === 0) this.draw(this.pKeep, this.sum, { tIn: this.a.texture, uMix: 1 }); else { r.autoClear = false; this.draw(this.pAdd, this.sum, { tIn: this.a.texture, uMix: 1 }); r.autoClear = true }
    this.count++
    this.draw(this.pKeep, this.b, { tIn: this.sum.texture, uMix: 1 / this.count })
    cam.clearViewOffset(); sun.position.copy(place)
    if (this.count >= 3) this.finish(this.b, s, 0) // the first pictures alone would look rougher than what is on the screen
    if (this.count >= this.most) r.shadowMap.needsUpdate = true
    return true
  }
  render(s: Shot) {
    this.count = 0
    // keep it fluent: fewer pixels while moving when the graphics chip cannot follow
    if (s.moving) { this.late = this.late * 0.9 + s.dt * 0.1; if (this.late > 0.036 && this.ease > 0.5) { this.ease = Math.max(0.5, this.ease * 0.88); this.late = 0.02 } }
    this.resize(s.moving ? this.ease : 1); this.compose(s, performance.now() % 64 | 0)
    const now = new THREE.Matrix4().multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse)
    let out = this.a
    if (s.moving) { this.draw(this.pMotion, this.b, { tScene: this.a.texture, uBack: this.back.clone().multiply(now.clone().invert()), uShutter: 0.5 * Math.min(1, 0.0167 / Math.max(s.dt, 0.004)) }); out = this.b }
    this.back.copy(now); this.finish(out, s, performance.now() % 100)
  }
  private compose(s: Shot, seed: number) {
    const { r, scene, cam, sun, view } = this, back = scene.background
    cam.updateMatrixWorld(); view.uInvProj.value.copy(cam.projectionMatrixInverse); view.uSeed.value = seed % 64
    shared.lzAOOn.value = 0
    scene.overrideMaterial = this.flat; scene.background = null; r.setRenderTarget(this.depth); r.render(scene, cam); scene.overrideMaterial = null
    this.draw(this.pAO, this.ao, { uScale: cam.projectionMatrix.elements[5] * 0.5 }); this.draw(this.pSmooth, this.aoSoft, { tIn: this.ao.texture })
    shared.lzMirrorOn.value = 0; scene.background = back
    if (s.mirror && cam.position.y > MIRROR_HEIGHT) {
      ;(this.mirror.onBeforeRender as unknown as (r: THREE.WebGLRenderer, s: THREE.Scene, c: THREE.Camera) => void)(r, scene, cam)
      const m = (this.mirror.material as THREE.ShaderMaterial).uniforms.textureMatrix.value as THREE.Matrix4
      shared.lzMirrorAt.value.copy(m).multiply(this.mirror.matrixWorld.clone().invert()); shared.lzMirrorOn.value = 1
    }
    shared.lzAO.value = this.aoSoft.texture; shared.lzAOOn.value = 1
    r.setRenderTarget(this.lit); r.render(scene, cam); shared.lzAOOn.value = 0
    const hazy = !s.evening && !!sun.shadow.map
    if (hazy) {
      this.draw(this.pHaze, this.haze, { tShadow: sun.shadow.map!.depthTexture, uShadow: sun.shadow.matrix, uWorld: cam.matrixWorld, uEye: cam.getWorldPosition(new THREE.Vector3()), uSun: sun.position.clone().sub(sun.target.position).normalize(), uSunColor: sun.color.clone().multiplyScalar(sun.intensity), uDensity: s.walking ? 0.006 : 0.0012 })
      this.draw(this.pSmooth, this.hazeSoft, { tIn: this.haze.texture })
    }
    this.draw(this.pMix, this.a, { tScene: this.lit.texture, tHaze: this.hazeSoft.texture, uHaze: hazy ? 1 : 0 })
    if (hazy && s.walking) { (this.dust.material as THREE.ShaderMaterial).uniforms.uTime.value = performance.now() / 1000; r.autoClear = false; r.render(this.dustScene, cam); r.autoClear = true }
  }
  private finish(t: THREE.WebGLRenderTarget, s: Shot, seed: number) {
    const { r, glow } = this; let from = t
    for (const [i, g] of glow.entries()) { this.draw(this.pDown, g, { tIn: from.texture, uPx: new THREE.Vector2(1 / from.width, 1 / from.height), uFirst: i ? 0 : 1 }); from = g }
    r.autoClear = false
    for (let i = glow.length - 1; i > 0; i--) this.draw(this.pUp, glow[i - 1], { tIn: glow[i].texture, uPx: new THREE.Vector2(1 / glow[i].width, 1 / glow[i].height) })
    r.autoClear = true
    this.draw(this.pFilm, null, { tIn: t.texture, tGlow: glow[0].texture, toneMappingExposure: s.exposure, uSeed: seed, uGlow: s.evening ? 0.09 : 0.045, uCorner: s.walking ? 0.3 : 0 })
  }
}
