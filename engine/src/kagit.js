// kagit.js — a character drawn by the user (cut out of a sheet with tools/kes.py) shown as a camera-facing paper card.
// One card per character; its poses are PNGs of the same sheet scale, swapped with pose(). Like toon.js it lives on
// layer 1 (no world ink: the drawing has its own) and has an invisible caster card so it throws its real silhouette.
//   const k = new Kagit(scene, { on: 'url.png', yan: 'url.png' }, { height: 1.75, ref: 'on' });  await k.load();
//   each frame: k.pose('yan'); k.place(x, y, z, cam, { flip, scale, tint, lean, hop }); k.castFrom(sunDirection, true);
import * as THREE from 'three';

const loader = new THREE.TextureLoader();
function blob() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(40,28,24,1)'); gr.addColorStop(.6, 'rgba(40,28,24,.8)'); gr.addColorStop(1, 'rgba(40,28,24,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}
const BLOB = blob();

export class Kagit {
  // poses: name -> url. opts.height = metres from sole to the top of the `ref` pose; every pose uses that pose's px scale,
  // so a crouch or a wide swing keeps the same size. opts.heights: name -> metres, for a pose cut from another sheet scale.
  constructor(scene, poses, { height = 1.75, ref, heights = {}, foot = 0 } = {}) {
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
    this.cur = null;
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
  place(x, y, z, cam, { flip = false, scale = 1, tint = [1, 1, 1], lean = 0, hop = 0, squash = 1 } = {}) {
    const m = this.mesh;
    m.position.set(x, y + hop, z); m.rotation.order = 'YXZ';
    m.rotation.y = Math.atan2(cam.position.x - x, cam.position.z - z); m.rotation.x = 0; m.rotation.z = -lean * Math.PI / 180;
    m.scale.set(scale * (flip ? -1 : 1) * squash, scale / squash, 1);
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
  hide() { this.mesh.visible = this.caster.visible = this.shadow.visible = false; }
  show() { this.mesh.visible = this.caster.visible = this.shadow.visible = true; }
}
