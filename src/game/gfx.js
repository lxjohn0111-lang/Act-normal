// Renderer, lights, camera and post-processing (bloom + colour grade).
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { isTouchDevice } from '../core/util.js';

const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uVig: { value: 1.15 }, uSat: { value: 1.12 }, uTint: { value: new THREE.Vector3(1.03, 1.0, 0.95) }, uRed: { value: 0 }, uTime: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uVig; uniform float uSat; uniform vec3 uTint; uniform float uRed; uniform float uTime; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 col = c.rgb;
      float l = dot(col, vec3(0.299,0.587,0.114));
      col = mix(vec3(l), col, uSat) * uTint;
      vec2 d = vUv - 0.5;
      float v = 1.0 - dot(d, d) * uVig;
      col *= clamp(v, 0.0, 1.0);
      float edge = smoothstep(0.2, 0.75, length(d * vec2(1.2, 1.0)));
      col = mix(col, col * vec3(1.25, 0.45, 0.45) + vec3(0.12, 0.0, 0.0), uRed * edge);
      col += (hash(vUv * 731.0 + uTime) - 0.5) * 0.012;
      gl_FragColor = vec4(col, c.a);
    }`,
};

export class Gfx {
  constructor(canvas) {
    this.canvas = canvas;
    this.mobile = isTouchDevice();
    this.quality = this.mobile ? 'low' : 'high';
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
    const r = this.renderer;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.0;
    r.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(48, 1, 0.1, 250);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x404040, 1);
    this.sun = new THREE.DirectionalLight(0xffffff, 1.5);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -22; sc.right = 22; sc.top = 22; sc.bottom = -22; sc.near = 1; sc.far = 80;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.sunOffset = new THREE.Vector3(8, 20, 6);
    this.scene.add(this.hemi, this.sun, this.sun.target);
    // soft studio reflections so metal, gold and glossy plastic read nicely
    try {
      const pm = new THREE.PMREMGenerator(r);
      this.envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
      this.scene.environment = this.envTex;
      this.scene.environmentIntensity = 0.45;
      pm.dispose();
    } catch (e) { /* no env */ }
    this.setupComposer();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.fpsAcc = 0; this.fpsN = 0; this.lowFpsT = 0;
  }

  setupComposer() {
    const size = new THREE.Vector2(); this.renderer.getSize(size);
    const rt = new THREE.WebGLRenderTarget(Math.max(1, size.x), Math.max(1, size.y), { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.renderer, rt);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.55, 0.82);
    this.grade = new ShaderPass(GradeShader);
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloom);
    this.composer.addPass(this.grade);
    this.composer.addPass(new OutputPass());
  }

  setQuality(q) {
    this.quality = q;
    this.sun.shadow.mapSize.set(q === 'high' ? 2048 : 1024, q === 'high' ? 2048 : 1024);
    if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    this.resize();
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    // window.__prCap lets the video recorder (dev/video.cjs) render at full output resolution
    const pr = Math.min(window.devicePixelRatio || 1, window.__prCap || (this.quality === 'high' ? 1.5 : 1.0));
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 1 ? 62 : 48;
    this.camera.updateProjectionMatrix();
    if (this.composer) {
      this.composer.setPixelRatio(pr);
      this.composer.setSize(w, h);
      this.bloom.resolution.set(w / 2, h / 2);
    }
  }

  applyLevel(L) {
    const s = L.sun;
    this.sun.color.set(s.color);
    this.sun.intensity = s.intensity;
    this.sunOffset.set(...s.pos);
    this.hemi.color.set(s.hemi[0]);
    this.hemi.groundColor.set(s.hemi[1]);
    this.hemi.intensity = s.hemi[2];
    this.scene.background = new THREE.Color(s.bg);
    this.scene.fog = s.fog ? new THREE.Fog(s.fog[0], s.fog[1], s.fog[2]) : null;
    this.renderer.toneMappingExposure = s.exposure || 1;
    this.scene.environmentIntensity = s.env ?? 0.45;
    this.bloom.strength = s.bloom ?? 0.32;
    this.bloom.threshold = s.bloomThreshold ?? 0.82;
    if (s.grade) { this.grade.uniforms.uTint.value.set(...s.grade); }
    else this.grade.uniforms.uTint.value.set(1.03, 1.0, 0.95);
  }

  followShadow(x, z) {
    // snap to texel grid to avoid shimmering
    const step = 44 / this.sun.shadow.mapSize.x;
    x = Math.round(x / step) * step; z = Math.round(z / step) * step;
    this.sun.target.position.set(x, 0, z);
    this.sun.position.set(x + this.sunOffset.x, this.sunOffset.y, z + this.sunOffset.z);
  }

  render(dt, scene = this.scene, camera = this.camera) {
    this.grade.uniforms.uTime.value += dt;
    // auto quality: fall back if we're struggling
    if (dt > 0) {
      this.fpsAcc += dt; this.fpsN++;
      if (this.fpsAcc > 2) {
        const fps = this.fpsN / this.fpsAcc;
        if (fps < 34 && this.quality === 'high') { this.lowFpsT++; if (this.lowFpsT >= 2) this.setQuality('low'); } else this.lowFpsT = 0;
        this.fpsAcc = 0; this.fpsN = 0;
      }
    }
    if (this.quality === 'high') {
      this.renderPass.scene = scene;
      this.renderPass.camera = camera;
      this.composer.render(dt);
    } else {
      this.renderer.render(scene, camera);
    }
  }
}
