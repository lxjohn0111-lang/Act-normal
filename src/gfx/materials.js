import * as THREE from 'three';

// Adds a soft fresnel rim light so characters and props pop out of dark scenes
// (that warm "indie diorama" look).
export function addRim(mat, color = 0xffe2c0, strength = 0.22, power = 2.6) {
  mat.userData.rim = { value: new THREE.Color(color).multiplyScalar(strength) };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRim = mat.userData.rim;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uRim;')
      .replace(
        '#include <opaque_fragment>',
        `{ float rimF = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), ${power.toFixed(2)});
           outgoingLight += uRim * rimF * (0.35 + 0.65 * diffuseColor.rgb); }
         #include <opaque_fragment>`
      );
  };
  mat.customProgramCacheKey = () => 'rim' + power;
  return mat;
}

// Shared uniforms for the "see-through" effect: anything between the camera and
// the player gets dithered away so the thief is never hidden behind scenery.
export const SEE = {
  cam: { value: new THREE.Vector3(0, 100, 0) },
  tgt: { value: new THREE.Vector3(0, 0, 0) },
  r: { value: 0 },
};

export function addSeeThrough(mat) {
  const prev = mat.onBeforeCompile;
  const prevKey = mat.customProgramCacheKey;
  mat.onBeforeCompile = (shader, renderer) => {
    if (prev) prev(shader, renderer);
    shader.uniforms.uSeeCam = SEE.cam;
    shader.uniforms.uSeeTgt = SEE.tgt;
    shader.uniforms.uSeeR = SEE.r;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSeeW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvSeeW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uSeeCam; uniform vec3 uSeeTgt; uniform float uSeeR; varying vec3 vSeeW;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (uSeeR > 0.0) {
          vec3 sab = uSeeTgt - uSeeCam;
          float sl = length(sab);
          float st = clamp(dot(vSeeW - uSeeCam, sab) / (sl * sl), 0.0, 1.0);
          float sd = length(vSeeW - (uSeeCam + sab * st));
          float sr = uSeeR * clamp((1.0 - st) * sl / 1.4, 0.0, 1.0);
          if (sd < sr && vSeeW.y > 0.12) {
            float k = sd / sr;
            vec2 fc = floor(gl_FragCoord.xy);
            float dth = mod(fc.x + fc.y * 2.0, 4.0) / 4.0 + mod(fc.y, 2.0) * 0.125;
            if (k < 0.55 || dth > (k - 0.55) * 2.2) discard;
          }
        }`);
  };
  mat.customProgramCacheKey = () => (prevKey ? prevKey.call(mat) : '') + '|see';
  return mat;
}

export function makeMats() {
  const std = addRim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.0 }), 0xffe8d0, 0.12);
  const flat = addRim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0.0, flatShading: true }), 0xffe8d0, 0.1);
  const gloss = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.05 });
  const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.75 });
  const gold = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.9, emissive: 0x3a2400, emissiveIntensity: 0.4 });
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  glow.userData.noShadow = true;
  const softglow = new THREE.MeshBasicMaterial({ vertexColors: true });
  softglow.userData.noShadow = true;
  const glass = new THREE.MeshStandardMaterial({
    vertexColors: true, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.2, depthWrite: false,
  });
  glass.userData.noShadow = true;
  glass.userData.noReceive = true;
  const add = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0.6 });
  add.userData.noShadow = true;
  add.userData.noReceive = true;
  const leaf = addRim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true, side: THREE.DoubleSide }), 0xc8ffb0, 0.08);
  for (const m of [std, flat, gloss, metal, gold, leaf, glow, softglow]) addSeeThrough(m);
  return { std, flat, gloss, metal, gold, glow, softglow, glass, add, leaf };
}

export function charMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.0 });
  return addRim(m, 0xfff0dd, 0.32, 2.2);
}
