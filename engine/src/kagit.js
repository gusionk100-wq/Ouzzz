// kagit.js — a character drawn by the user (cut out of a sheet with tools/kes.py) shown as a camera-facing paper card.
// One card per character; its poses are PNGs of the same sheet scale, swapped with pose(). Like toon.js it lives on
// layer 1 (no world ink: the drawing has its own) and has an invisible caster card so it throws its real silhouette.
//   const k = new Kagit(scene, { on: 'url.png', yan: 'url.png' }, { height: 1.75, ref: 'on' });  await k.load();
//   each frame: k.pose('yan'); k.place(x, y, z, cam, { flip, scale, tint, lean, hop }); k.castFrom(sunDirection, true);
import * as THREE from 'three';
import { Smoke, glow } from './fx.js';

const loader = new THREE.TextureLoader();
function blob() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(40,28,24,1)'); gr.addColorStop(.6, 'rgba(40,28,24,.8)'); gr.addColorStop(1, 'rgba(40,28,24,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}
const BLOB = blob();
const V3 = new THREE.Vector3();

export class Kagit {
  // poses: name -> url. opts.height = metres from sole to the top of the `ref` pose; every pose uses that pose's px scale,
  // so a crouch or a wide swing keeps the same size. opts.heights: name -> metres, for a pose cut from another sheet scale.
  // opts.aura: a presence around the drawing, for the forms that should read less human than they are drawn
  //   { bulk: x-stretch (1.1 = 10 % broader), smoke: dark wisps at the feet and shoulders (0..1), embers: rising red sparks (0..1),
  //     halo: a red glow behind the chest (0..1), color: of halo and embers }
  constructor(scene, poses, { height = 1.75, ref, heights = {}, foot = 0, aura = null } = {}) {
    this.scene = scene; this.urls = poses; this.height = height; this.ref = ref || Object.keys(poses)[0];
    this.heights = heights; this.foot = foot; this.tex = {}; this.geo = {};
    this.mat = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: .04, depthWrite: true, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat); this.mesh.layers.set(1);
    this.caster = new THREE.Mesh(this.mesh.geometry, new THREE.MeshBasicMaterial({ alphaTest: .5, colorWrite: false, depthWrite: false, side: THREE.DoubleSide }));
    this.caster.castShadow = true; this.caster.userData.shadowOnly = true;
    (scene.userData.shadowOnly ||= []).push(this.caster);
    const sg = new THREE.PlaneGeometry(1, 1); sg.rotateX(-Math.PI / 2);
    this.shadow = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: BLOB, transparent: true, opacity: .32, depthWrite: false }));
    this.shadow.layers.set(1); this.shadow.renderOrder = -1;
    scene.add(this.mesh, this.caster, this.shadow);
    this.cur = null; this.aura = aura; this.t = 0;
    if (aura) {
      const col = aura.color || '#ff4a36', self = this, hash = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
      const P = () => self.mesh.position, H = () => self.size.h * self.mesh.scale.y, Wd = () => self.size.w * Math.abs(self.mesh.scale.x);
      if (aura.smoke) {
        this.smoke = new Smoke(scene, { color: '#3a3238', maxPoints: 400, H: 1080, near: .5 });
        for (let k = 0; k < 10; k++) this.smoke.wisps.push({ n: 10, size: .3, alpha: .09 * aura.smoke, speed: .12 + hash(k, 1) * .08, seed: k, on: () => self.mesh.visible,
          path: (u, t) => { const p = P(), side = k % 2 ? 1 : -1, a = hash(k, 2), lo = k < 6;                       // thin wisps rising off the legs and shoulders
            return [p.x + side * Wd() * (.2 + a * .25) + Math.sin(u * 4 + t + k) * .1, p.y + (lo ? H() * (.08 + u * .45) : H() * (.62 + u * .3)), p.z - .08 - a * .15]; } });
      }
      if (aura.embers) {
        this.embers = new Smoke(scene, { color: col, maxPoints: 300, H: 1080, additive: true, near: .5 });
        for (let k = 0; k < 16; k++) this.embers.wisps.push({ n: 3, size: .05, alpha: aura.embers, speed: .35 + hash(k, 3) * .3, seed: k, on: () => self.mesh.visible,
          path: (u, t) => { const p = P(), x0 = (hash(k, 4) - .5) * Wd() * .9; return [p.x + x0 + Math.sin(u * 7 + k) * .08, p.y + H() * (.15 + u * 1.0), p.z + .02]; } });
      }
      if (aura.halo) this.halo = glow(scene, [0, 0, 0], col, 1, aura.halo);
    }
  }
  async load() {
    await Promise.all(Object.entries(this.urls).map(async ([k, u]) => {
      const t = await loader.loadAsync(u); t.colorSpace = THREE.NoColorSpace;   // the frame has no sRGB encode (post.js): no decode either, so the drawing shows as painted
      t.anisotropy = 8; t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter; this.tex[k] = t;
    }));
    const r = this.tex[this.ref].image, mpp = this.height / r.height;        // metres per sheet pixel
    for (const [k, t] of Object.entries(this.tex)) {
      const im = t.image, s = this.heights[k] ? this.heights[k] / im.height : mpp;
      const g = new THREE.PlaneGeometry(im.width * s, im.height * s); g.translate(0, im.height * s / 2 - this.foot, 0);
      this.geo[k] = { g, w: im.width * s, h: im.height * s };
    }
    this.pose(this.ref);
    return this;
  }
  pose(name) {
    if (name === this.cur) return; this.cur = name;
    const p = this.geo[name]; if (!p) throw new Error('pose yok: ' + name);
    this.mesh.geometry = this.caster.geometry = p.g;
    this.mat.map = this.caster.material.map = this.tex[name]; this.mat.needsUpdate = this.caster.material.needsUpdate = true;
  }
  get size() { return this.geo[this.cur]; }
  // flip: mirror (a side pose facing the other way) · lean: degrees, from the soles · hop: metres up (a jump, a knock-back)
  // squash: >1 wider/shorter for a landing · tint: [r,g,b] light on the drawing (keep it near 1: the drawing has its own shading)
  place(x, y, z, cam, { flip = false, scale = 1, tint = [1, 1, 1], lean = 0, hop = 0, squash = 1, t = 0 } = {}) {
    const m = this.mesh, bulk = this.aura?.bulk || 1; this.t = t;
    m.position.set(x, y + hop, z); m.rotation.order = 'YXZ';
    m.rotation.y = Math.atan2(cam.position.x - x, cam.position.z - z); m.rotation.x = 0; m.rotation.z = -lean * Math.PI / 180;
    m.scale.set(scale * (flip ? -1 : 1) * squash * bulk, scale / squash, 1);
    if (this.halo) {                                    // behind the chest, a slow breathing pulse
      const h = this.size.h * scale, d = V3.set(cam.position.x - x, 0, cam.position.z - z).normalize();
      this.halo.position.set(x - d.x * .15, y + hop + h * .55, z - d.z * .15); this.halo.scale.setScalar(this.size.w * scale * bulk * 1.6);
      this.halo.material.opacity = this.aura.halo * (.8 + .2 * Math.sin(t * 2.4));
    }
    this.smoke?.update(t); this.embers?.update(t);
    this.mat.color.setRGB(...tint);
    this.caster.position.copy(m.position); this.caster.scale.copy(m.scale); this.caster.rotation.copy(m.rotation);
    const w = this.size.w * scale;
    this.shadow.position.set(x, y + .012, z); this.shadow.scale.set(w * .9, 1, w * .45 * (1 - Math.min(.6, hop)));
    this.shadow.material.opacity = .32 * (1 - Math.min(.8, hop));
  }
  castFrom(light, isDir = false) {
    const m = this.mesh.position, dx = isDir ? -light.x : light.x - m.x, dz = isDir ? -light.z : light.z - m.z;
    this.caster.rotation.set(0, Math.atan2(dx, dz), this.mesh.rotation.z);
  }
  hide() { this.mesh.visible = this.caster.visible = this.shadow.visible = false; if (this.halo) this.halo.visible = false; this.smoke?.update(this.t); this.embers?.update(this.t); }
  show() { this.mesh.visible = this.caster.visible = this.shadow.visible = true; if (this.halo) this.halo.visible = true; }
}
