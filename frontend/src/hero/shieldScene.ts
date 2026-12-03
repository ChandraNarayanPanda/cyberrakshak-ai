// The 3D hero scene. Loaded lazily (dynamic import) after the hero text has rendered.
// Plain three.js (no React Three Fiber) to keep the bundle small.
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  DoubleSide,
  EdgesGeometry,
  ExtrudeGeometry,
  FogExp2,
  Group,
  LineBasicMaterial,
  LineSegments,
  Material,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Quaternion,
  Scene,
  ShaderMaterial,
  Shape,
  SphereGeometry,
  Texture,
  TorusGeometry,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
} from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'

export type SceneOptions = {
  reducedMotion: boolean
  mobile: boolean
  onReady?: () => void
  onError?: () => void
}

export type SceneHandle = { dispose: () => void }

const BG = '#050A18'
const CYAN = new Color('#00E5FF')
const SAFFRON = new Color('#FFB300')
const THREAT = new Color('#FF3B5C')
const GREEN = new Color('#00FFA3')

const R = 1.55 // shield radius (corner to centre)
const MAX_RIPPLES = 6
const BURST_SIZE = 46
const MAX_BURSTS = 8

// ---------------------------------------------------------------- helpers

function hexPoints(r: number): Vector2[] {
  return Array.from({ length: 6 }, (_, i) => {
    const a = Math.PI / 2 + (i * Math.PI) / 3
    return new Vector2(Math.cos(a) * r, Math.sin(a) * r)
  })
}

function hexShape(r: number): Shape {
  const s = new Shape(hexPoints(r))
  s.closePath()
  return s
}

function insideHex(x: number, y: number, r: number): boolean {
  const ax = Math.abs(x)
  const ay = Math.abs(y)
  return ax <= (r * Math.sqrt(3)) / 2 && ay <= r - ax / Math.sqrt(3)
}

function roundedRect(w: number, h: number, rad: number): Shape {
  const s = new Shape()
  const x = -w / 2
  const y = -h / 2
  s.moveTo(x + rad, y)
  s.lineTo(x + w - rad, y)
  s.quadraticCurveTo(x + w, y, x + w, y + rad)
  s.lineTo(x + w, y + h - rad)
  s.quadraticCurveTo(x + w, y + h, x + w - rad, y + h)
  s.lineTo(x + rad, y + h)
  s.quadraticCurveTo(x, y + h, x, y + h - rad)
  s.lineTo(x, y + rad)
  s.quadraticCurveTo(x, y, x + rad, y)
  return s
}

function glow(c: Color, k: number): Color {
  // Values above 1 are picked up by the bloom pass.
  return c.clone().multiplyScalar(k)
}

// White icon on a transparent canvas, used as an alpha mask by the glitch shader.
function threatTexture(kind: 'hook' | 'mail' | 'card'): CanvasTexture {
  const size = 128
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const g = c.getContext('2d')!
  g.strokeStyle = '#fff'
  g.fillStyle = '#fff'
  g.lineWidth = 9
  g.lineCap = 'round'
  g.lineJoin = 'round'
  if (kind === 'hook') {
    g.beginPath()
    g.arc(64, 18, 9, 0, Math.PI * 2)
    g.stroke()
    g.beginPath()
    g.moveTo(64, 28)
    g.lineTo(64, 82)
    g.arc(46, 82, 18, 0, Math.PI, false)
    g.lineTo(28, 66)
    g.stroke()
    g.beginPath()
    g.moveTo(28, 64)
    g.lineTo(40, 74)
    g.stroke()
  } else if (kind === 'mail') {
    g.strokeRect(16, 32, 96, 64)
    g.beginPath()
    g.moveTo(18, 36)
    g.lineTo(64, 70)
    g.lineTo(110, 36)
    g.stroke()
    g.font = 'bold 34px sans-serif'
    g.textAlign = 'center'
    g.fillText('!', 100, 30)
  } else {
    g.beginPath()
    g.roundRect(12, 30, 104, 68, 10)
    g.stroke()
    g.fillRect(12, 44, 104, 12)
    g.font = 'bold 34px "Segoe UI", "Noto Sans", sans-serif'
    g.textAlign = 'left'
    g.fillText('₹', 24, 90)
    g.fillRect(70, 74, 34, 8)
  }
  const t = new CanvasTexture(c)
  t.needsUpdate = true
  return t
}

// ---------------------------------------------------------------- shaders

const GRID_VERT = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`
const GRID_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  varying vec3 vWorld;
  void main() {
    vec2 p = vWorld.xz * 0.5;
    p.y += uTime * 0.3;
    vec2 g = abs(fract(p - 0.5) - 0.5) / fwidth(p);
    float line = 1.0 - min(min(g.x, g.y), 1.0);
    float d = length(vWorld.xz - vec2(0.0, 1.0));
    float fade = exp(-d * 0.11);
    // a soft pool of light under the shield stands in for a reflection
    float pool = exp(-d * d * 0.12) * 0.12;
    gl_FragColor = vec4(uColor, line * 0.4 * fade + pool);
  }
`

const DUST_VERT = /* glsl */ `
  attribute float aSpeed;
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    p.y = mod(p.y + uTime * aSpeed + 3.0, 11.0) - 3.0;
    p.x += sin(uTime * 0.2 + position.z) * 0.3;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = 2.2 * uPixelRatio * (8.0 / -mv.z);
    vAlpha = 0.25 + 0.35 * fract(position.x * 13.7);
  }
`
const DUST_FRAG = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(uColor, smoothstep(0.5, 0.0, d) * vAlpha);
  }
`

const GLASS_VERT = /* glsl */ `
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vPos = position;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`
const GLASS_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uFlash;
  uniform vec3 uColor;
  uniform vec4 uRipples[${MAX_RIPPLES}];
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vView;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }

  void main() {
    float fres = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.2);

    // circuit traces: short horizontal and vertical runs with small nodes
    vec2 uv = vPos.xy * 4.2;
    vec2 cell = floor(uv);
    vec2 f = fract(uv);
    float h = hash(cell);
    float lh = smoothstep(0.07, 0.0, abs(f.y - 0.5)) * step(0.55, h);
    float lv = smoothstep(0.07, 0.0, abs(f.x - 0.5)) * step(h, 0.3);
    float node = smoothstep(0.16, 0.08, length(f - 0.5)) * step(0.82, h);
    float circuit = max(max(lh, lv), node);
    float wave = 0.3 + 0.7 * (0.5 + 0.5 * sin(uTime * 1.4 - length(vPos.xy) * 3.5));
    circuit *= wave;

    // impact ripples
    float ripple = 0.0;
    for (int i = 0; i < ${MAX_RIPPLES}; i++) {
      vec4 r = uRipples[i];
      float age = uTime - r.z;
      if (r.w > 0.5 && age > 0.0 && age < 1.4) {
        float d = length(vPos.xy - r.xy);
        ripple += smoothstep(0.09, 0.0, abs(d - age * 2.3)) * (1.0 - age / 1.4);
      }
    }

    vec3 col = uColor * (0.06 + fres * 0.9 + circuit * 1.1) + vec3(0.6, 1.0, 1.0) * ripple * 1.6;
    col *= 1.0 + uFlash * 0.8;
    float a = 0.04 + fres * 0.4 + circuit * 0.3 + ripple * 0.9;
    gl_FragColor = vec4(col, clamp(a, 0.0, 1.0) * uOpacity);
  }
`

const ASSEMBLE_VERT = /* glsl */ `
  attribute vec3 aStart;
  attribute float aDelay;
  attribute float aSize;
  uniform float uProgress;
  uniform float uPixelRatio;
  uniform float uTime;
  varying float vAlpha;
  void main() {
    float p = clamp((uProgress - aDelay * 0.4) / 0.6, 0.0, 1.0);
    float e = 1.0 - pow(1.0 - p, 3.0);
    float ang = (1.0 - e) * 4.0 * (0.5 + aDelay);
    float c = cos(ang);
    float s = sin(ang);
    vec3 st = vec3(aStart.x * c - aStart.z * s, aStart.y, aStart.x * s + aStart.z * c);
    vec3 pos = mix(st, position, e);
    pos.xy += (1.0 - e) * 0.15 * vec2(sin(uTime * 3.0 + aDelay * 40.0), cos(uTime * 2.0 + aDelay * 30.0));
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uPixelRatio * (7.0 / -mv.z);
    vAlpha = 0.35 + 0.65 * e;
  }
`
const ASSEMBLE_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uFade;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(uColor, smoothstep(0.5, 0.05, d) * vAlpha * uFade);
  }
`

const SPRITE_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
// Glitch + chromatic aberration: only the threat sprites use this shader.
const THREAT_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uTime;
  uniform float uSeed;
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec2 uv = vUv;
    float t = floor(uTime * 14.0 + uSeed * 10.0);
    float band = step(0.82, hash(vec2(floor(uv.y * 12.0), t)));
    uv.x += band * (hash(vec2(t, uSeed)) - 0.5) * 0.18;
    float ca = 0.018 + band * 0.04;
    float r = texture2D(uMap, uv + vec2(ca, 0.0)).a;
    float g = texture2D(uMap, uv).a;
    float b = texture2D(uMap, uv - vec2(ca, 0.0)).a;
    float scan = 0.85 + 0.15 * sin(vUv.y * 90.0 + uTime * 30.0);
    vec3 col = vec3(r * uColor.r + b * 0.15, g * uColor.g, b * uColor.b + r * 0.1) * 2.0 * scan;
    float a = max(r, max(g, b));
    gl_FragColor = vec4(col, a * uOpacity);
  }
`
const TRAIL_FRAG = /* glsl */ `
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec2 vUv;
  void main() {
    float along = vUv.x * vUv.x;
    float across = 1.0 - abs(vUv.y - 0.5) * 2.0;
    gl_FragColor = vec4(uColor * 1.6, along * across * uOpacity * 0.8);
  }
`

const BURST_VERT = /* glsl */ `
  attribute vec3 aVel;
  attribute float aBirth;
  attribute float aSize;
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vAlpha;
  void main() {
    float age = uTime - aBirth;
    if (age < 0.0 || age > 1.1) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      vAlpha = 0.0;
      return;
    }
    float drag = (1.0 - exp(-2.5 * age)) / 2.5;
    vec3 p = position + aVel * drag + vec3(0.0, -0.35, 0.0) * age * age;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uPixelRatio * (1.0 - 0.5 * age) * (7.0 / -mv.z);
    vAlpha = 1.0 - age / 1.1;
  }
`
const BURST_FRAG = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;
  void main() {
    // square "pixels", no circle
    gl_FragColor = vec4(uColor * 1.8, vAlpha);
  }
`

// ---------------------------------------------------------------- scene

type Threat = {
  mesh: Mesh<PlaneGeometry, ShaderMaterial>
  trail: Mesh<PlaneGeometry, ShaderMaterial>
  start: Vector3
  ctrl: Vector3
  end: Vector3
  t0: number
  dur: number
  active: boolean
}

export function startShieldScene(canvas: HTMLCanvasElement, opts: SceneOptions): SceneHandle {
  const { reducedMotion, mobile } = opts
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
  const particleCount = mobile ? 1500 : 3000

  const renderer = new WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'high-performance' })
  renderer.setPixelRatio(pixelRatio)

  const scene = new Scene()
  // Use scene.background, not renderer.setClearColor: setClearColor converts the colour
  // for the screen at once, and the composer's output pass then encodes it a second time
  // (#050A18 came out as #263856).
  scene.background = new Color(BG)
  scene.fog = new FogExp2(BG, 0.06)
  const camera = new PerspectiveCamera(42, 1, 0.1, 120)
  camera.position.set(0, 1.2, 9)
  camera.lookAt(0, 0.6, 0)

  const disposables: { dispose: () => void }[] = []
  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x)
    return x
  }

  // ---- floor grid
  const gridMat = track(new ShaderMaterial({
    vertexShader: GRID_VERT,
    fragmentShader: GRID_FRAG,
    uniforms: { uTime: { value: 0 }, uColor: { value: CYAN.clone() } },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  }))
  const grid = new Mesh(track(new PlaneGeometry(90, 90)), gridMat)
  grid.rotation.x = -Math.PI / 2
  grid.position.y = -1.6
  scene.add(grid)

  // ---- data dust
  const dustCount = mobile ? 250 : 500
  const dustPos = new Float32Array(dustCount * 3)
  const dustSpeed = new Float32Array(dustCount)
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 30
    dustPos[i * 3 + 1] = Math.random() * 11 - 3
    dustPos[i * 3 + 2] = -Math.random() * 22 + 4
    dustSpeed[i] = 0.08 + Math.random() * 0.25
  }
  const dustGeo = track(new BufferGeometry())
  dustGeo.setAttribute('position', new BufferAttribute(dustPos, 3))
  dustGeo.setAttribute('aSpeed', new BufferAttribute(dustSpeed, 1))
  const dustMat = track(new ShaderMaterial({
    vertexShader: DUST_VERT,
    fragmentShader: DUST_FRAG,
    uniforms: { uTime: { value: 0 }, uPixelRatio: { value: pixelRatio }, uColor: { value: CYAN.clone() } },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  }))
  scene.add(new Points(dustGeo, dustMat))

  // ---- shield
  const shield = new Group()
  let baseY = 0.9
  shield.position.set(0, baseY, 0)
  scene.add(shield)

  const ripples = Array.from({ length: MAX_RIPPLES }, () => new Vector4(0, 0, -100, 0))
  let rippleIndex = 0
  const glassMat = track(new ShaderMaterial({
    vertexShader: GLASS_VERT,
    fragmentShader: GLASS_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uFlash: { value: 0 },
      uColor: { value: CYAN.clone() },
      uRipples: { value: ripples },
    },
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  }))
  const glassGeo = track(new ExtrudeGeometry(hexShape(R), { depth: 0.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 }))
  glassGeo.translate(0, 0, -0.08)
  const glass = new Mesh(glassGeo, glassMat)
  shield.add(glass)

  const edgeMat = track(new LineBasicMaterial({ color: glow(CYAN, 1.4), transparent: true, opacity: 0 }))
  const edges = new LineSegments(track(new EdgesGeometry(glassGeo, 25)), edgeMat)
  shield.add(edges)

  const frameShape = hexShape(R + 0.07)
  frameShape.holes.push(hexShape(R + 0.01))
  const frameGeo = track(new ExtrudeGeometry(frameShape, { depth: 0.05, bevelEnabled: false }))
  frameGeo.translate(0, 0, 0.1)
  const frameMat = track(new MeshBasicMaterial({ color: glow(CYAN, 1.8), transparent: true, opacity: 0 }))
  shield.add(new Mesh(frameGeo, frameMat))

  const ringGroup = new Group()
  const ringMat = track(new MeshBasicMaterial({ color: glow(SAFFRON, 1.6), transparent: true, opacity: 0 }))
  ringGroup.add(new Mesh(track(new TorusGeometry(R * 1.16, 0.012, 8, 180)), ringMat))
  const nodeGeo = track(new SphereGeometry(0.04, 12, 12))
  for (let i = 0; i < 3; i++) {
    const n = new Mesh(nodeGeo, ringMat)
    const a = (i * Math.PI * 2) / 3
    n.position.set(Math.cos(a) * R * 1.16, Math.sin(a) * R * 1.16, 0)
    ringGroup.add(n)
  }
  shield.add(ringGroup)

  // lock at the core
  const lock = new Group()
  lock.position.set(0, -0.02, 0.17)
  lock.scale.setScalar(1.15)
  const lockBodyGeo = track(new ExtrudeGeometry(roundedRect(0.56, 0.44, 0.07), { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 }))
  const lockBodyMat = track(new MeshBasicMaterial({ color: CYAN.clone().multiplyScalar(0.28), transparent: true, opacity: 0 }))
  const lockBody = new Mesh(lockBodyGeo, lockBodyMat)
  lockBody.position.y = -0.14
  lock.add(lockBody)
  const lockEdgeMat = track(new LineBasicMaterial({ color: glow(CYAN, 1.3), transparent: true, opacity: 0 }))
  const lockEdges = new LineSegments(track(new EdgesGeometry(lockBodyGeo, 30)), lockEdgeMat)
  lockEdges.position.copy(lockBody.position)
  lock.add(lockEdges)
  const shackleMat = track(new MeshBasicMaterial({ color: glow(CYAN, 1.3), transparent: true, opacity: 0 }))
  const shackle = new Mesh(track(new TorusGeometry(0.17, 0.035, 10, 40, Math.PI)), shackleMat)
  shackle.position.set(0, 0.08, 0.03)
  lock.add(shackle)
  const holeMat = track(new MeshBasicMaterial({ color: BG, transparent: true, opacity: 0 }))
  const hole = new Mesh(track(new CircleGeometry(0.055, 24)), holeMat)
  hole.position.set(0, -0.1, 0.09)
  const slot = new Mesh(track(new PlaneGeometry(0.04, 0.11)), holeMat)
  slot.position.set(0, -0.17, 0.09)
  lock.add(hole, slot)
  shield.add(lock)

  const revealMats: [Material & { opacity: number }, number][] = [
    [edgeMat, 0.85], [frameMat, 1], [ringMat, 0.95], [lockBodyMat, 0.85], [lockEdgeMat, 1], [shackleMat, 1], [holeMat, 1],
  ]

  // ---- assembly particles (in shield space, so they follow the tilt)
  const corners = hexPoints(R)
  const target = new Float32Array(particleCount * 3)
  const start = new Float32Array(particleCount * 3)
  const delay = new Float32Array(particleCount)
  const size = new Float32Array(particleCount)
  for (let i = 0; i < particleCount; i++) {
    const roll = Math.random()
    let x: number
    let y: number
    let z = (Math.random() - 0.5) * 0.16
    if (roll < 0.45) {
      const k = Math.floor(Math.random() * 6)
      const a = corners[k]
      const b = corners[(k + 1) % 6]
      const t = Math.random()
      x = a.x + (b.x - a.x) * t
      y = a.y + (b.y - a.y) * t
    } else if (roll < 0.82) {
      do {
        x = (Math.random() - 0.5) * 2 * R
        y = (Math.random() - 0.5) * 2 * R
      } while (!insideHex(x, y, R * 0.97))
    } else {
      const ang = Math.random() * Math.PI
      if (Math.random() < 0.45) {
        x = Math.cos(ang) * 0.2
        y = 0.07 + Math.sin(ang) * 0.2
      } else {
        x = (Math.random() - 0.5) * 0.64
        y = -0.18 + (Math.random() - 0.5) * 0.5
      }
      z = 0.2
    }
    target.set([x, y, z], i * 3)
    const theta = Math.random() * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1)
    const rad = 6 + Math.random() * 6
    start.set([rad * Math.sin(phi) * Math.cos(theta), rad * Math.cos(phi) * 0.6, rad * Math.sin(phi) * Math.sin(theta)], i * 3)
    delay[i] = Math.random()
    size[i] = 1.4 + Math.random() * 2.2
  }
  const assembleGeo = track(new BufferGeometry())
  assembleGeo.setAttribute('position', new BufferAttribute(target, 3))
  assembleGeo.setAttribute('aStart', new BufferAttribute(start, 3))
  assembleGeo.setAttribute('aDelay', new BufferAttribute(delay, 1))
  assembleGeo.setAttribute('aSize', new BufferAttribute(size, 1))
  const assembleMat = track(new ShaderMaterial({
    vertexShader: ASSEMBLE_VERT,
    fragmentShader: ASSEMBLE_FRAG,
    uniforms: {
      uProgress: { value: 0 },
      uTime: { value: 0 },
      uFade: { value: 1 },
      uPixelRatio: { value: pixelRatio },
      uColor: { value: glow(CYAN, 1.3) },
    },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  }))
  const assembly = new Points(assembleGeo, assembleMat)
  assembly.frustumCulled = false
  shield.add(assembly)

  // ---- green bursts (world space)
  const burstTotal = BURST_SIZE * MAX_BURSTS
  const bOrigin = new Float32Array(burstTotal * 3)
  const bVel = new Float32Array(burstTotal * 3)
  const bBirth = new Float32Array(burstTotal).fill(-100)
  const bSize = new Float32Array(burstTotal)
  const burstGeo = track(new BufferGeometry())
  burstGeo.setAttribute('position', new BufferAttribute(bOrigin, 3))
  burstGeo.setAttribute('aVel', new BufferAttribute(bVel, 3))
  burstGeo.setAttribute('aBirth', new BufferAttribute(bBirth, 1))
  burstGeo.setAttribute('aSize', new BufferAttribute(bSize, 1))
  const burstMat = track(new ShaderMaterial({
    vertexShader: BURST_VERT,
    fragmentShader: BURST_FRAG,
    uniforms: { uTime: { value: 0 }, uPixelRatio: { value: pixelRatio }, uColor: { value: GREEN.clone() } },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  }))
  const bursts = new Points(burstGeo, burstMat)
  bursts.frustumCulled = false
  scene.add(bursts)
  let burstSlot = 0

  function burst(at: Vector3, time: number) {
    const base = burstSlot * BURST_SIZE
    burstSlot = (burstSlot + 1) % MAX_BURSTS
    for (let i = 0; i < BURST_SIZE; i++) {
      const j = base + i
      bOrigin.set([at.x, at.y, at.z], j * 3)
      const v = new Vector3(Math.random() - 0.5, Math.random() - 0.3, Math.random() * 0.8).normalize().multiplyScalar(1.2 + Math.random() * 2.2)
      bVel.set([v.x, v.y, v.z], j * 3)
      bBirth[j] = time + Math.random() * 0.05
      bSize[j] = 2.5 + Math.random() * 3.5
    }
    for (const name of ['position', 'aVel', 'aBirth', 'aSize']) burstGeo.getAttribute(name).needsUpdate = true
  }

  // ---- threats
  const textures: Texture[] = (['hook', 'mail', 'card'] as const).map((k) => track(threatTexture(k)))
  const spriteGeo = track(new PlaneGeometry(0.62, 0.62))
  const trailGeo = track(new PlaneGeometry(1.3, 0.14))
  const threats: Threat[] = Array.from({ length: 4 }, (_, i) => {
    const mat = track(new ShaderMaterial({
      vertexShader: SPRITE_VERT,
      fragmentShader: THREAT_FRAG,
      uniforms: { uMap: { value: textures[i % 3] }, uTime: { value: 0 }, uSeed: { value: Math.random() }, uOpacity: { value: 0 }, uColor: { value: THREAT.clone() } },
      transparent: true,
      depthWrite: false,
    }))
    const trailMat = track(new ShaderMaterial({
      vertexShader: SPRITE_VERT,
      fragmentShader: TRAIL_FRAG,
      uniforms: { uOpacity: { value: 0 }, uColor: { value: THREAT.clone() } },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }))
    const mesh = new Mesh(spriteGeo, mat)
    const trail = new Mesh(trailGeo, trailMat)
    mesh.visible = false
    trail.visible = false
    mesh.renderOrder = 5
    scene.add(mesh, trail)
    return { mesh, trail, start: new Vector3(), ctrl: new Vector3(), end: new Vector3(), t0: 0, dur: 1, active: false }
  })
  let nextSpawn = 2.3
  let textureTurn = 0

  function spawn(time: number) {
    const th = threats.find((t) => !t.active)
    if (!th) return
    const ang = Math.random() * Math.PI * 2
    const dist = 7 + Math.random() * 2
    th.start.set(Math.cos(ang) * dist, 0.9 + Math.sin(ang) * dist * 0.55, -1 + Math.random() * 3)
    // land somewhere on the front face of the shield
    let lx: number
    let ly: number
    do {
      lx = (Math.random() - 0.5) * 2 * R
      ly = (Math.random() - 0.5) * 2 * R
    } while (!insideHex(lx, ly, R * 0.75))
    th.end.copy(shield.localToWorld(new Vector3(lx, ly, 0.2)))
    th.ctrl.copy(th.start).lerp(th.end, 0.5).add(new Vector3((Math.random() - 0.5) * 2, 1 + Math.random(), 0))
    th.t0 = time
    th.dur = 1.1 + Math.random() * 0.4
    th.active = true
    th.mesh.material.uniforms.uMap.value = textures[textureTurn++ % 3]
    th.mesh.visible = true
    th.trail.visible = true
  }

  const tmp = new Vector3()
  const prev = new Vector3()
  const zAxis = new Vector3(0, 0, 1)
  const spin = new Quaternion()

  function bezier(out: Vector3, a: Vector3, b: Vector3, c: Vector3, t: number) {
    const u = 1 - t
    return out.set(
      u * u * a.x + 2 * u * t * b.x + t * t * c.x,
      u * u * a.y + 2 * u * t * b.y + t * t * c.y,
      u * u * a.z + 2 * u * t * b.z + t * t * c.z,
    )
  }

  // ---- post-processing
  const composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, camera))
  const bloom = new UnrealBloomPass(new Vector2(256, 256), mobile ? 0.55 : 0.7, 0.35, 0.42)
  composer.addPass(bloom)
  composer.addPass(new OutputPass())

  // ---- interaction
  const pointer = new Vector2()
  const tilt = new Vector2()
  function onPointer(e: PointerEvent) {
    pointer.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1)
  }
  if (!reducedMotion) window.addEventListener('pointermove', onPointer, { passive: true })

  // ---- size
  function resize() {
    const parent = canvas.parentElement
    const w = parent ? parent.clientWidth : window.innerWidth
    const h = parent ? parent.clientHeight : window.innerHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    composer.setSize(w, h)
    bloom.resolution.set(w / (mobile ? 3 : 2), h / (mobile ? 3 : 2))
    camera.aspect = w / h
    // narrow screens: step back so the whole shield fits, and lift it above the text
    const narrow = camera.aspect < 1
    camera.position.z = narrow ? Math.min(9 / camera.aspect * 0.78, 17) : 9
    baseY = narrow ? 2.25 : 1.2
    shield.position.y = baseY
    camera.lookAt(0, narrow ? 0.9 : 0.4, 0)
    camera.updateProjectionMatrix()
    if (!running) renderOnce()
  }
  const ro = new ResizeObserver(resize)
  if (canvas.parentElement) ro.observe(canvas.parentElement)

  // ---- update
  function update(t: number, dt: number) {
    gridMat.uniforms.uTime.value = t
    dustMat.uniforms.uTime.value = t
    glassMat.uniforms.uTime.value = t
    assembleMat.uniforms.uTime.value = t
    burstMat.uniforms.uTime.value = t

    const progress = Math.min(t / 1.5, 1)
    assembleMat.uniforms.uProgress.value = progress
    const reveal = Math.min(Math.max((t - 1.0) / 0.6, 0), 1)
    glassMat.uniforms.uOpacity.value = reveal
    for (const [m, base] of revealMats) m.opacity = reveal * base
    assembleMat.uniforms.uFade.value = 1 - Math.min(Math.max((t - 1.4) / 0.8, 0), 1)
    assembly.visible = assembleMat.uniforms.uFade.value > 0.001

    // idle rotation + gentle tilt toward the pointer
    tilt.lerp(pointer, Math.min(dt * 3, 1))
    shield.rotation.y = Math.sin(t * 0.35) * 0.32 + tilt.x * 0.35
    shield.rotation.x = Math.sin(t * 0.27) * 0.06 + tilt.y * 0.22
    shield.position.y = baseY + Math.sin(t * 0.9) * 0.06
    ringGroup.rotation.z = t * 0.25

    const flash = glassMat.uniforms.uFlash
    flash.value = Math.max(0, flash.value - dt * 2.5)
    frameMat.color.copy(CYAN).multiplyScalar(1.3 + flash.value * 1.5)

    if (t > nextSpawn) {
      spawn(t)
      nextSpawn = t + 1 + Math.random()
    }

    for (const th of threats) {
      if (!th.active) continue
      const k = (t - th.t0) / th.dur
      th.mesh.material.uniforms.uTime.value = t
      if (k >= 1) {
        th.active = false
        th.mesh.visible = false
        th.trail.visible = false
        burst(th.end, t)
        const local = shield.worldToLocal(tmp.copy(th.end))
        ripples[rippleIndex].set(local.x, local.y, t, 1)
        rippleIndex = (rippleIndex + 1) % MAX_RIPPLES
        flash.value = 1
        continue
      }
      const e = k * k * (3 - 2 * k)
      bezier(prev, th.start, th.ctrl, th.end, Math.max(e - 0.04, 0))
      bezier(tmp, th.start, th.ctrl, th.end, e)
      th.mesh.position.copy(tmp)
      th.mesh.quaternion.copy(camera.quaternion)
      const fadeIn = Math.min(k / 0.15, 1)
      th.mesh.material.uniforms.uOpacity.value = fadeIn
      const dx = tmp.x - prev.x
      const dy = tmp.y - prev.y
      const angle = Math.atan2(dy, dx)
      spin.setFromAxisAngle(zAxis, angle)
      th.trail.quaternion.copy(camera.quaternion).multiply(spin)
      const dir = new Vector3(dx, dy, tmp.z - prev.z).normalize()
      th.trail.position.copy(tmp).addScaledVector(dir, -0.7)
      th.trail.material.uniforms.uOpacity.value = fadeIn
    }
  }

  // ---- loop control
  let running = false
  let disposed = false
  let elapsed = 0
  let last = 0
  let onScreen = true
  let readySent = false

  function renderOnce() {
    composer.render()
    if (!readySent) {
      readySent = true
      opts.onReady?.()
    }
  }

  function frame(now: number) {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016
    last = now
    elapsed += dt
    update(elapsed, dt)
    renderOnce()
  }

  function setRunning(on: boolean) {
    if (disposed || reducedMotion) return
    if (on === running) return
    running = on
    last = 0
    renderer.setAnimationLoop(on ? frame : null)
    canvas.dataset.state = on ? 'running' : 'paused'
  }

  const io = new IntersectionObserver((entries) => {
    onScreen = entries[0]?.isIntersecting ?? true
    setRunning(onScreen && !document.hidden)
  })
  io.observe(canvas)
  function onVisibility() {
    setRunning(onScreen && !document.hidden)
  }
  document.addEventListener('visibilitychange', onVisibility)

  function onLost(e: Event) {
    e.preventDefault()
    setRunning(false)
    opts.onError?.()
  }
  canvas.addEventListener('webglcontextlost', onLost)

  resize()
  if (reducedMotion) {
    // A still frame: the finished shield, no particles, no threats.
    nextSpawn = Infinity
    update(12, 0)
    tilt.set(0, 0)
    shield.rotation.set(0.04, -0.18, 0)
    renderOnce()
    canvas.dataset.state = 'still'
  } else {
    setRunning(true)
  }

  return {
    dispose() {
      disposed = true
      renderer.setAnimationLoop(null)
      io.disconnect()
      ro.disconnect()
      window.removeEventListener('pointermove', onPointer)
      document.removeEventListener('visibilitychange', onVisibility)
      canvas.removeEventListener('webglcontextlost', onLost)
      for (const d of disposables) d.dispose()
      bloom.dispose()
      composer.dispose()
      renderer.dispose()
    },
  }
}
