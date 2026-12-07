// Code Compass site: the 3D mark in the hero, smooth scroll, and the scroll scenes.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const small = matchMedia("(max-width: 820px)").matches;
const { gsap, ScrollTrigger } = window;
const hasGsap = !!(gsap && ScrollTrigger);
if (hasGsap) gsap.registerPlugin(ScrollTrigger);

/* ---------- smooth scroll (Lenis) feeding ScrollTrigger ---------- */
let lenis = null;
if (!reduce && window.Lenis && hasGsap) {
  lenis = new window.Lenis({ lerp: 0.1, wheelMultiplier: 1 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener("click", e => {
  const id = a.getAttribute("href");
  const el = id.length > 1 && document.querySelector(id);
  if (!el) return;
  e.preventDefault();
  lenis ? lenis.scrollTo(el, { offset: -60, duration: 1.4 }) : el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
}));

/* ---------- hero entrance ---------- */
requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add("ready")));

/* ---------- the hero scene ---------- */
const heroState = { p: 0, tone: 0 };
(function heroScene() {
  const canvas = document.querySelector(".hero__gl");
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); }
  catch { canvas.style.background = "radial-gradient(60% 60% at 50% 45%, #0F2A44, #05070D)"; return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75));
  renderer.setClearColor(0x05070d, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05070d, 0.028);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
  camera.position.set(0, 0, 12);

  const mark = new THREE.Group();
  scene.add(mark);

  // The C: an arc of radius 2.7 open to the upper right, as drawn in the app's BrandMark.
  const R = 2.7, TUBE = 0.6;
  class Arc extends THREE.Curve {
    getPoint(t, v = new THREE.Vector3()) {
      const a = THREE.MathUtils.degToRad(8 + 284 * t);
      return v.set(R * Math.cos(a), -R * Math.sin(a), 0);
    }
  }
  const arc = new Arc();
  const gradGLSL = `
    vec3 grad(float f){ f = fract(f);
      vec3 a = vec3(.176,.831,.749), b = vec3(.22,.741,.973), c = vec3(.506,.549,.973);
      if (f < 1./3.) return mix(a, b, f*3.);
      if (f < 2./3.) return mix(b, c, (f-1./3.)*3.);
      return mix(c, a, (f-2./3.)*3.); }`;
  const dim = { value: 1 };
  const ringMat = new THREE.ShaderMaterial({
    uniforms: { uDim: dim },
    vertexShader: `varying vec3 vN; varying vec3 vP; varying vec3 vV;
      void main(){ vP = position; vN = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position,1.); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vP; varying vec3 vV; uniform float uDim; ${gradGLSL}
      void main(){ vec3 base = grad(atan(vP.x, vP.y) / 6.28318);
        vec3 n = normalize(vN), v = normalize(vV), l = normalize(vec3(-.45,.65,.8));
        float diff = max(dot(n,l), 0.);
        float fres = pow(1. - max(dot(n,v), 0.), 2.4);
        float spec = pow(max(dot(reflect(-l,n), v), 0.), 28.);
        vec3 col = base * (.38 + .8*diff) + base * fres * 1.6 + vec3(spec) * .55;
        gl_FragColor = vec4(col * uDim, 1.); }`,
  });
  const tube = new THREE.TubeGeometry(arc, 260, TUBE, 40, false);
  const ring = new THREE.Mesh(tube, ringMat);
  mark.add(ring);
  // round caps
  const capGeo = new THREE.SphereGeometry(TUBE, 32, 24);
  const capA = new THREE.Mesh(capGeo, ringMat), capB = new THREE.Mesh(capGeo, ringMat);
  capA.position.copy(arc.getPoint(0)); capB.position.copy(arc.getPoint(1));
  mark.add(capA, capB);

  // soft halo around the C
  const haloMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
    vertexShader: `varying vec3 vN; varying vec3 vP; varying vec3 vV;
      void main(){ vP = position; vN = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position,1.); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vP; varying vec3 vV; uniform float uI; uniform float uDim; ${gradGLSL}
      void main(){ float d = abs(dot(normalize(vN), normalize(vV)));
        gl_FragColor = vec4(grad(atan(vP.x, vP.y)/6.28318) * pow(d, 2.2) * uI * uDim, 1.); }`,
    uniforms: { uI: { value: 0.55 }, uDim: dim },
  });
  const halo = new THREE.Mesh(new THREE.TubeGeometry(arc, 160, TUBE * 2.3, 24, false), haloMat);
  mark.add(halo);

  // commit nodes: dark core, white ring, on the face of the stroke
  const nodes = new THREE.Group();
  for (const deg of [180, 112]) {
    const a = THREE.MathUtils.degToRad(deg);
    const g = new THREE.Group();
    g.position.set(R * Math.cos(a), -R * Math.sin(a), TUBE * 0.92);
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.34, 32, 24), new THREE.MeshBasicMaterial({ color: 0x0b1530 })));
    g.add(new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.085, 20, 64), new THREE.MeshBasicMaterial({ color: 0xffffff })));
    nodes.add(g);
  }
  mark.add(nodes);

  // the star: amber → coral → pink, with its own glow
  const S = 0.1;
  const pt = (deg, len) => { const a = THREE.MathUtils.degToRad(deg); return new THREE.Vector2(len * Math.cos(a) * S, -len * Math.sin(a) * S); };
  const pts = [pt(-45, 23), pt(45, 11), pt(135, 15), pt(225, 11)];
  const shape = new THREE.Shape(); shape.moveTo(pts[0].x, pts[0].y);
  for (let i = 0; i < 4; i++) { const n = pts[(i + 1) % 4]; shape.quadraticCurveTo(0, 0, n.x, n.y); }
  const starGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 3, curveSegments: 24 });
  starGeo.translate(0, 0, -0.11);
  const starMat = new THREE.ShaderMaterial({
    uniforms: { uDim: dim },
    vertexShader: `varying vec3 vP; varying vec3 vN; void main(){ vP = position; vN = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 vP; varying vec3 vN; uniform float uDim;
      void main(){ float f = clamp(.5 - (vP.x + vP.y) / 3.2, 0., 1.);
        vec3 c = f < .5 ? mix(vec3(1.,.70,.28), vec3(1.,.42,.35), f*2.) : mix(vec3(1.,.42,.35), vec3(.96,.25,.56), (f-.5)*2.);
        float lit = .75 + .45 * max(dot(normalize(vN), normalize(vec3(-.3,.5,.9))), 0.);
        gl_FragColor = vec4(c * lit * 1.15 * uDim, 1.); }`,
  });
  const star = new THREE.Mesh(starGeo, starMat);
  const starHolder = new THREE.Group();
  starHolder.position.set(2.5, 1.7, 0.2);
  starHolder.add(star);
  mark.add(starHolder);

  const glowTex = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.25, "rgba(255,255,255,.45)"); r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const starGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff7a55, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .85 }));
  starGlow.scale.set(4.2, 4.2, 1);
  starHolder.add(starGlow);
  const coreGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x2dd4bf, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .22 }));
  coreGlow.scale.set(14, 14, 1); coreGlow.position.z = -2;
  mark.add(coreGlow);
  // each hero slide tints the light around the mark and turns it a little (agents · teams · auto review · bubbles · phone)
  const tones = [
    { core: 0x2dd4bf, star: 0xff7a55, turn: 0, fog: .028, away: 0 },
    { core: 0x38bdf8, star: 0x818cf8, turn: .55, fog: .13, away: 1 },
    { core: 0xffb347, star: 0xff6b5a, turn: -.5, fog: .13, away: 1 },
    { core: 0xf43f8e, star: 0xffb347, turn: .95, fog: .13, away: 1 },
    { core: 0x2dd4bf, star: 0x38bdf8, turn: -.85, fog: .13, away: 1 },
  ].map(t => ({ ...t, core: new THREE.Color(t.core), star: new THREE.Color(t.star) }));
  let turn = 0, away = 0;

  // git branches: streams of light flowing past, with commits on them
  const palette = [0x2dd4bf, 0x38bdf8, 0x818cf8, 0x2dd4bf, 0x38bdf8, 0xff6b5a];
  const LANES = small ? 7 : 12, PER = small ? 260 : 520, SAMPLES = 200;
  const lanes = [];
  for (let i = 0; i < LANES; i++) {
    const y0 = (Math.random() - .5) * 13, z = -2 - Math.random() * 16, ctl = [];
    for (let k = 0; k <= 6; k++) ctl.push(new THREE.Vector3(-22 + k * 7.3, y0 + Math.sin(k * 1.3 + i) * (1.2 + Math.random() * 2.2), z + Math.cos(k + i) * 1.5));
    const c = new THREE.CatmullRomCurve3(ctl);
    const table = new Float32Array((SAMPLES + 1) * 3);
    for (let s = 0; s <= SAMPLES; s++) { const p = c.getPointAt(s / SAMPLES); table.set([p.x, p.y, p.z], s * 3); }
    lanes.push({ table, color: new THREE.Color(palette[i % palette.length]), speed: .018 + Math.random() * .03 });
  }
  const N = LANES * PER;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N), off = new Float32Array(N), jit = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    const L = lanes[Math.floor(i / PER)];
    off[i] = Math.random(); jit[i * 2] = (Math.random() - .5) * .35; jit[i * 2 + 1] = (Math.random() - .5) * .35;
    const bright = .35 + Math.random() * .65;
    col.set([L.color.r * bright, L.color.g * bright, L.color.b * bright], i * 3);
    size[i] = Math.random() < .015 ? 7 + Math.random() * 5 : 1.4 + Math.random() * 2.2;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  pGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  pGeo.setAttribute("size", new THREE.BufferAttribute(size, 1));
  const pMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
    uniforms: { uScale: { value: 1 } },
    vertexShader: `attribute float size; varying vec3 vC; uniform float uScale;
      void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.);
        gl_PointSize = size * uScale * (14. / -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, 0., d);
        gl_FragColor = vec4(vC * a * 1.4, a); }`,
  });
  const streams = new THREE.Points(pGeo, pMat);
  scene.add(streams);

  // far dust
  const dust = new THREE.BufferGeometry(), DN = small ? 600 : 1400, dp = new Float32Array(DN * 3);
  for (let i = 0; i < DN; i++) dp.set([(Math.random() - .5) * 60, (Math.random() - .5) * 36, -10 - Math.random() * 40], i * 3);
  dust.setAttribute("position", new THREE.BufferAttribute(dp, 3));
  scene.add(new THREE.Points(dust, new THREE.PointsMaterial({ color: 0x9fb4d6, size: .06, transparent: true, opacity: .55, depthWrite: false })));

  const markBase = { x: 0, y: 0 };
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    // keep the mark a comfortable size on narrow screens
    const wide = w / h > 1.15;
    markBase.x = wide ? Math.min(5.4, 2.85 * (w / h)) : 0; markBase.y = wide ? -.1 : .6;
    mark.scale.setScalar(wide ? Math.min(1.05, Math.max(.7, w / h / 1.5)) : .7);
    pMat.uniforms.uScale.value = renderer.getPixelRatio();
  }
  resize(); addEventListener("resize", resize);

  // pointer: smoothed through a damped spring, never 1:1
  const target = { x: 0, y: 0 }, cur = { x: 0, y: 0 }, vel = { x: 0, y: 0 };
  addEventListener("pointermove", e => { target.x = e.clientX / innerWidth - .5; target.y = e.clientY / innerHeight - .5; }, { passive: true });

  // intro: the C draws itself, then the star turns in
  const total = tube.index.count;
  const intro = { draw: reduce ? 1 : 0, star: reduce ? 1 : 0 };
  if (!reduce && hasGsap) {
    gsap.to(intro, { draw: 1, duration: 1.8, ease: "power3.inOut", delay: .15 });
    gsap.to(intro, { star: 1, duration: 1.1, ease: "expo.out", delay: 1.3 });
  } else { intro.draw = 1; intro.star = 1; }

  const clock = new THREE.Clock();
  let visible = true, raf = 0;
  function frame() {
    const t = clock.getElapsedTime(), p = heroState.p;
    // spring the pointer
    vel.x = (vel.x + (target.x - cur.x) * .05) * .82; vel.y = (vel.y + (target.y - cur.y) * .05) * .82;
    cur.x += vel.x; cur.y += vel.y;

    ring.geometry.setDrawRange(0, Math.floor(total * intro.draw / 3) * 3);
    capA.visible = intro.draw > .01; capB.visible = intro.draw > .99;
    halo.material.uniforms.uI.value = .55 * intro.draw;
    starHolder.scale.setScalar(Math.max(.0001, intro.star) * (1 + Math.sin(t * 2.2) * .03));
    star.rotation.z = (1 - intro.star) * -1.6 + Math.sin(t * .6) * .08;
    starGlow.material.opacity = .65 + Math.sin(t * 2.2) * .15;
    const tone = tones[heroState.tone] || tones[0];
    const k = reduce ? 1 : .035; // with reduced motion a slide change snaps instead of drifting
    coreGlow.material.color.lerp(tone.core, k); starGlow.material.color.lerp(tone.star, k);
    coreGlow.material.opacity = .26;
    turn += (tone.turn - turn) * (reduce ? 1 : .03);
    away += (tone.away - away) * k;
    scene.fog.density += (tone.fog - scene.fog.density) * k;

    mark.rotation.y = cur.x * .55 + Math.sin(t * .35) * .12 + p * 1.1 + turn;
    mark.rotation.x = cur.y * .35 + Math.cos(t * .3) * .05;
    mark.rotation.z = p * .5;
    const glide = Math.min(1, p * 1.8), ease = glide * glide * (3 - 2 * glide);
    // on the other slides the mark sinks back, centred, into the fog behind their pictures
    mark.position.x = markBase.x * (1 - ease) * (1 - away); mark.position.y = markBase.y * (1 - ease) * (1 - away) + away * .4;
    mark.position.z = -10 * away;
    dim.value = 1 - .82 * away;
    nodes.visible = intro.draw > .5 && away < .5;
    starGlow.material.opacity *= 1 - .8 * away; coreGlow.material.opacity = .26 * (1 - .6 * away);

    // scroll: fly through the C
    camera.position.z = 12 - p * 13.5;
    camera.position.x = cur.x * -.6; camera.position.y = cur.y * .4;
    camera.lookAt(mark.position.x * .35, 0, -4);

    // streams move along their lanes, faster as you dive
    const speedUp = 1 + p * 6;
    for (let i = 0; i < N; i++) {
      const L = lanes[(i / PER) | 0];
      let u = (off[i] + t * L.speed * speedUp) % 1;
      const f = u * SAMPLES, s = f | 0, k = f - s, a = s * 3, b = Math.min(s + 1, SAMPLES) * 3, tb = L.table;
      pos[i * 3] = tb[a] + (tb[b] - tb[a]) * k;
      pos[i * 3 + 1] = tb[a + 1] + (tb[b + 1] - tb[a + 1]) * k + jit[i * 2];
      pos[i * 3 + 2] = tb[a + 2] + (tb[b + 2] - tb[a + 2]) * k + jit[i * 2 + 1];
    }
    pGeo.attributes.position.needsUpdate = true;

    renderer.render(scene, camera);
    if (visible && !reduce && !document.hidden) raf = requestAnimationFrame(frame);
  }
  frame();
  const go = () => { cancelAnimationFrame(raf); if (visible && !reduce && !document.hidden) raf = requestAnimationFrame(frame); };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; go(); }).observe(canvas);
  document.addEventListener("visibilitychange", go);
  if (reduce) { // one still frame, finished; redrawn once when the slide changes
    intro.draw = 1; intro.star = 1; frame();
    heroState.redraw = () => requestAnimationFrame(frame);
  }
})();

/* ---------- scroll scenes ---------- */
if (hasGsap && !reduce) {
  const mm = gsap.matchMedia();

  // hero: progress drives the camera; the words lift away
  ScrollTrigger.create({
    trigger: ".hero", start: "top top", end: "bottom bottom", scrub: true,
    onUpdate: s => { heroState.p = s.progress; },
  });
  gsap.to(".hero__copy", { yPercent: -18, opacity: 0, filter: "blur(10px)", ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "45% top", scrub: true } });
  gsap.to(".hero__gl", { opacity: .15, ease: "none", scrollTrigger: { trigger: ".hero", start: "55% top", end: "bottom top", scrub: true } });

  // the app lands: tilted back, it comes flat
  gsap.fromTo("[data-land]", { rotateX: 38, scale: .78, y: 80, opacity: .3 },
    { rotateX: 0, scale: 1, y: 0, opacity: 1, ease: "none",
      scrollTrigger: { trigger: ".landing", start: "top 95%", end: "top 15%", scrub: 1 } });
  gsap.fromTo(".glow", { opacity: 0 }, { opacity: .45, ease: "none", scrollTrigger: { trigger: ".landing", start: "top 80%", end: "top 20%", scrub: true } });

  mm.add("(min-width: 641px)", () => {
    // agents: one huge word at a time
    const words = gsap.utils.toArray(".agent-word");
    const agents = document.querySelector(".agents");
    const tl = gsap.timeline({ scrollTrigger: { trigger: ".agents", start: "top top", end: "bottom bottom", scrub: .6,
      onUpdate: s => agents.dataset.on = Math.min(words.length - 1, Math.floor(s.progress * words.length)) } });
    words.forEach((w, i) => {
      tl.fromTo(w, { opacity: 0, y: 90, scale: .92, filter: "blur(16px)" }, { opacity: 1, y: 0, scale: 1, filter: "blur(0px)", duration: 1, ease: "power3.out" }, i * 2);
      if (i < words.length - 1) tl.to(w, { opacity: 0, y: -90, scale: 1.04, filter: "blur(16px)", duration: 1, ease: "power3.in" }, i * 2 + 1.2);
    });
    tl.to({}, { duration: .6 });
  });

  mm.add("(min-width: 821px)", () => {
    // race: the ribbons draw from the ask to each agent, then each lane lands
    const paths = gsap.utils.toArray(".race__ribbons path");
    paths.forEach(p => { const L = p.getTotalLength(); gsap.set(p, { strokeDasharray: L, strokeDashoffset: L }); });
    const rt = gsap.timeline({ scrollTrigger: { trigger: ".race", start: "top top", end: "bottom bottom", scrub: .8 } });
    rt.from(".race__ask", { x: -60, opacity: 0, duration: .6, ease: "power3.out" })
      .to(paths, { strokeDashoffset: 0, duration: 2, ease: "none", stagger: .25 }, .4)
      .from(".race__lane--1", { x: 80, opacity: 0, duration: .5, ease: "power3.out" }, 1.9)
      .from(".race__lane--2", { x: 80, opacity: 0, duration: .5, ease: "power3.out" }, 2.15)
      .from(".race__lane--3", { x: 80, opacity: 0, duration: .5, ease: "power3.out" }, 2.4)
      .from(".race__facts p", { y: 30, opacity: 0, stagger: .15, duration: .5 }, 2.6)
      .to({}, { duration: .5 });

    // workspace: real windows slide past
    const section = document.querySelector(".workspace"), track = document.querySelector(".track");
    const dist = () => track.scrollWidth - innerWidth + Math.max(24, (innerWidth - 1280) / 2);
    const setH = () => { section.style.height = (dist() + innerHeight) + "px"; };
    setH();
    const hz = gsap.to(track, { x: () => -dist(), ease: "none", scrollTrigger: { trigger: section, start: "top top", end: () => "+=" + dist(), scrub: .6, invalidateOnRefresh: true, onRefreshInit: setH } });
    gsap.fromTo(".workspace__bar i", { scaleX: 0 }, { scaleX: 1, ease: "none", scrollTrigger: { trigger: section, start: "top top", end: () => "+=" + dist(), scrub: true } });
    gsap.utils.toArray(".slide").slice(1).forEach(s => {
      gsap.fromTo(s.querySelector(".window"), { rotateY: -18, scale: .9, opacity: .4, transformPerspective: 1600 }, { rotateY: 0, scale: 1, opacity: 1, ease: "none",
        scrollTrigger: { trigger: s, containerAnimation: hz, start: "left 100%", end: "left 45%", scrub: true } });
    });
    return () => { section.style.height = ""; };
  });


  // automations: the chain lights up step by step as it scrolls through
  const steps = gsap.utils.toArray(".flow__step");
  const line = document.querySelector(".flow__line path");
  if (line) gsap.fromTo(line, { strokeDasharray: 600, strokeDashoffset: 600 }, { strokeDashoffset: 0, ease: "none",
    scrollTrigger: { trigger: ".flow", start: "top 70%", end: "bottom 55%", scrub: .6 } });
  steps.forEach((st, i) => gsap.from(st, { opacity: .15, x: 40, filter: "blur(6px)", ease: "power3.out",
    scrollTrigger: { trigger: st, start: "top 82%", end: "top 58%", scrub: .5 } }));
  gsap.fromTo("[data-rise]", { rotateX: 26, scale: .9, y: 60 }, { rotateX: 0, scale: 1, y: 0, ease: "none",
    scrollTrigger: { trigger: ".auto__shot", start: "top 95%", end: "top 30%", scrub: 1 } });
  // feature cards: one quick rise per row the first time they are seen
  gsap.from(".feats__grid .card", { y: 40, opacity: 0, duration: .7, ease: "expo.out", stagger: { each: .05 },
    scrollTrigger: { trigger: ".feats__grid", start: "top 80%", once: true } });

  // phone security cards: one quick rise the first time they are seen
  gsap.from(".psec .card", { y: 30, opacity: 0, duration: .7, ease: "expo.out", stagger: { each: .05 },
    scrollTrigger: { trigger: ".psec__grid", start: "top 85%", once: true } });

  // reviews: the PR window comes flat, then the callouts land
  gsap.fromTo("[data-tilt]", { rotateX: 30, scale: .9, y: 60 }, { rotateX: 0, scale: 1, y: 0, ease: "none",
    scrollTrigger: { trigger: ".reviews__stage", start: "top 95%", end: "top 25%", scrub: 1 } });
  gsap.from("[data-callout]", { opacity: 0, y: 24, scale: .94, duration: .7, ease: "expo.out", stagger: .14,
    scrollTrigger: { trigger: ".reviews__stage", start: "top 35%", once: true } });

  // the review board comes flat as it scrolls in
  gsap.utils.toArray("[data-queue]").forEach(el => gsap.fromTo(el, { rotateX: 24, scale: .92, y: 60, transformPerspective: 1800 }, { rotateX: 0, scale: 1, y: 0, ease: "none",
    scrollTrigger: { trigger: el.closest(".queue"), start: "top 90%", end: "top 25%", scrub: 1 } }));
  // the two windows under the pull request page lift into place, one after the other
  gsap.from("[data-duo]", { y: 60, rotateX: 14, opacity: 0, duration: 1, ease: "expo.out", stagger: .15,
    scrollTrigger: { trigger: ".duo", start: "top 80%", once: true } });

  // headings rise out of a mask the first time they come into view
  gsap.utils.toArray(".reviews__head h2, .autopilot h2, .trust h2, .faq h2, .auto h2, .feats h2").forEach(h => {
    gsap.from(h, { y: 40, opacity: 0, duration: .9, ease: "expo.out", scrollTrigger: { trigger: h, start: "top 85%", once: true } });
  });
}

/* ---------- Autopilot levels ---------- */
(function levels() {
  const btns = [...document.querySelectorAll(".levels button")], plate = document.querySelector(".levels__plate");
  const rows = [...document.querySelectorAll(".sw")];
  function pick(level) {
    btns.forEach(b => b.setAttribute("aria-checked", String(b.dataset.level === String(level))));
    const b = btns[level]; plate.style.width = b.offsetWidth + "px"; plate.style.transform = `translateX(${b.offsetLeft}px)`;
    rows.forEach((r, i) => setTimeout(() => r.classList.toggle("on", r.dataset.on.split(",").includes(String(level))), reduce ? 0 : i * 70));
  }
  btns.forEach(b => b.addEventListener("click", () => pick(+b.dataset.level)));
  const init = () => pick(+btns.find(b => b.getAttribute("aria-checked") === "true").dataset.level);
  document.fonts ? document.fonts.ready.then(init) : init();
  addEventListener("resize", init);
})();

/* ---------- cards: a light that follows the pointer ---------- */
document.querySelectorAll("[data-spot]").forEach(c => c.addEventListener("pointermove", e => {
  const r = c.getBoundingClientRect();
  c.style.setProperty("--mx", e.clientX - r.left + "px"); c.style.setProperty("--my", e.clientY - r.top + "px");
}));

/* ---------- the mark draws itself at the end ---------- */
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { e.target.classList.add("on"); o.disconnect(); } }, { threshold: .4 })
  .observe(document.querySelector(".cta"));

addEventListener("load", () => hasGsap && ScrollTrigger.refresh());

/* ---------- GitHub stars: shown only from 300 stars on (asked for), rounded like "1.2k+" ---------- */
(async function stars() {
  const MIN = 300;
  const badge = document.querySelector("[data-stars]");
  if (!badge) return;
  try {
    const r = await fetch("https://api.github.com/repos/CodeCompassApp/code-compass", { headers: { Accept: "application/vnd.github+json" } });
    if (!r.ok) return;
    const n = (await r.json()).stargazers_count;
    if (!(n >= MIN)) return;
    const label = n >= 10000 ? Math.floor(n / 1000) + "k+" : n >= 1000 ? (Math.floor(n / 100) / 10).toString().replace(/\.0$/, "") + "k+" : String(n);
    badge.querySelector("[data-stars-n]").textContent = label;
    badge.hidden = false;
  } catch { /* offline or rate-limited: the badge stays hidden */ }
})();

/* ---------- hero slide visuals: the review lanes and the bubbles run only while their slide shows ---------- */
const heroVisuals = (function () {
  const lanes = { next: document.querySelector('[data-lane="next"]'), live: document.querySelector('[data-lane="live"]'), done: document.querySelector('[data-lane="done"]') };
  const pool = [
    ["Rate limiting for payments", "acme/api #412"], ["Fix the flaky checkout test", "acme/web #88"], ["Dark mode for settings", "globex/mobile #7"],
    ["Ledger migration PAY-123", "acme/api #405"], ["Bump the SDK to 7.12", "acme/web #91"], ["Retry settle jobs", "acme/api #398"],
    ["New region for EU traffic", "acme/infra #52"], ["Release notes 2.4", "globex/docs #19"],
  ];
  const results = ['<em class="find">2 findings · to post</em>', '<em class="ok">Clean</em>', '<em class="find">1 finding · to post</em>', '<em class="ok">Clean</em>'];
  let n = 0, r = 0, timer = 0, bubTimer = 0;
  const card = (state) => {
    const [t, sub] = pool[n++ % pool.length];
    const el = document.createElement("div"); el.className = "lc";
    el.innerHTML = `<b>${t}</b><small>${sub}</small>`;
    if (state === "live") live(el);
    if (state === "done") el.insertAdjacentHTML("beforeend", results[r++ % results.length]);
    return el;
  };
  const live = el => el.insertAdjacentHTML("beforeend", '<span class="bar"><i></i></span><span class="scan"></span>');
  function reset() {
    Object.values(lanes).forEach(l => l.innerHTML = "");
    for (let i = 0; i < 3; i++) lanes.next.append(card("next"));
    for (let i = 0; i < 2; i++) lanes.live.append(card("live"));
    for (let i = 0; i < 2; i++) lanes.done.append(card("done"));
  }
  // FLIP: remember where every card was, move it in the DOM, then animate from the old place to the new one
  function step() {
    const all = [...document.querySelectorAll(".lc")], first = new Map(all.map(e => [e, e.getBoundingClientRect()]));
    const finished = lanes.live.firstElementChild, started = lanes.next.firstElementChild;
    finished.querySelectorAll(".bar,.scan").forEach(x => x.remove());
    finished.insertAdjacentHTML("beforeend", results[r++ % results.length]);
    lanes.done.prepend(finished);
    while (lanes.done.children.length > 3) lanes.done.lastElementChild.remove();
    live(started); lanes.live.append(started);
    const fresh = card("next"); lanes.next.append(fresh);
    for (const el of document.querySelectorAll(".lc")) {
      const a = first.get(el), b = el.getBoundingClientRect();
      const from = a ? `translate(${a.left - b.left}px, ${a.top - b.top}px)` : "translateY(16px)";
      el.animate([{ transform: from, opacity: a ? 1 : 0 }, { transform: "none", opacity: 1 }], { duration: 700, easing: "cubic-bezier(.23,1,.32,1)" });
    }
  }
  // the phone: a notification slides in, then review cards are kept or skipped one by one
  const note = document.querySelector(".hp__note"), cards = [...document.querySelectorAll(".hpc")], kept = document.querySelector("[data-kept]");
  const notes = [
    ["Claude Code is available again", "Its usage limit reset. Your threads can go on."],
    ["Review ready · acme/api #412", "3 findings to keep or skip."],
    ["A thread needs you", "Codex asks: keep the old cache key?"],
  ];
  let nk = 0, swipes = 0, keptN = 0, phoneTimer = 0, noteTimer = 0;
  function setNote(i) { note.querySelector("[data-note-t]").textContent = notes[i][0]; note.querySelector("[data-note-s]").textContent = notes[i][1]; }
  function phoneReset() {
    nk = 0; swipes = 0; keptN = 0; kept.textContent = "Post 0 to GitHub"; setNote(0);
    cards.forEach((c, i) => { c.classList.remove("out", "out--l"); c.style.setProperty("--p", i); });
  }
  function swipe() {
    const top = cards.find(c => c.style.getPropertyValue("--p").trim() === "0");
    const keep = swipes++ % 3 !== 1;
    if (keep) kept.textContent = "Post " + ++keptN + " to GitHub";
    top.classList.add("out"); top.classList.toggle("out--l", !keep);
    cards.forEach(c => { if (c !== top) c.style.setProperty("--p", +c.style.getPropertyValue("--p") - 1); });
    setTimeout(() => { top.classList.add("reset"); top.classList.remove("out", "out--l"); top.style.setProperty("--p", 2); void top.offsetWidth; top.classList.remove("reset"); }, 620);
    if (swipes % 2 === 0) { // the next notification
      note.classList.remove("in");
      clearTimeout(noteTimer);
      noteTimer = setTimeout(() => { nk = (nk + 1) % notes.length; setNote(nk); note.classList.add("in"); }, 650);
    }
  }
  const bubs = [...document.querySelectorAll(".bub")]; let b = 0;
  function hop() { const el = bubs[b++ % bubs.length]; el.classList.remove("hop"); void el.offsetWidth; el.classList.add("hop"); }
  return {
    show(i) {
      clearInterval(timer); clearInterval(bubTimer); clearInterval(phoneTimer); clearTimeout(noteTimer);
      if (i !== 4) note.classList.remove("in");
      if (reduce) { if (i === 2) reset(); if (i === 4) { phoneReset(); note.classList.add("in"); } return; }
      if (i === 2) { reset(); timer = setInterval(step, 2000); }
      if (i === 3) { bubTimer = setInterval(hop, 1500); }
      if (i === 4) { phoneReset(); noteTimer = setTimeout(() => note.classList.add("in"), 900); phoneTimer = setInterval(swipe, 2200); }
    },
  };
})();

/* ---------- hero carousel: auto-advances, pauses on hover, on its button, off screen and with reduced motion ---------- */
(function heroCarousel() {
  const box = document.querySelector(".hcar"), nav = document.querySelector(".hcar__nav");
  if (!box || !nav) return;
  const slides = [...box.querySelectorAll(".hs")], tabs = [...nav.querySelectorAll('[role="tab"]')];
  const pauseBtn = nav.querySelector(".hcar__pause");
  const copy = document.querySelector(".hero__copy");
  let cur = 0, userPaused = reduce, hover = false, away = false;
  const setPaused = () => nav.classList.toggle("is-paused", userPaused || hover || away);
  function go(i) {
    if (i === cur) return;
    const old = slides[cur];
    old.classList.remove("is-on"); old.classList.add("is-out"); old.setAttribute("aria-hidden", "true");
    setTimeout(() => old.classList.remove("is-out"), 750);
    cur = (i + slides.length) % slides.length;
    slides[cur].classList.add("is-on"); slides[cur].removeAttribute("aria-hidden");
    tabs.forEach((t, k) => {
      t.classList.remove("is-on"); t.setAttribute("aria-selected", "false");
      t.classList.toggle("is-done", k < cur);
    });
    void tabs[cur].offsetWidth; // restart the progress bar
    tabs[cur].classList.add("is-on"); tabs[cur].setAttribute("aria-selected", "true");
    heroState.tone = +slides[cur].dataset.tone;
    if (heroState.redraw) heroState.redraw();
    document.querySelectorAll(".hv").forEach(v => v.classList.toggle("is-on", +v.dataset.v === cur));
    const right = slides[cur].dataset.pos === "right";
    if (right !== copy.classList.contains("is-right")) {
      copy.classList.add("is-swapping");
      setTimeout(() => { copy.classList.toggle("is-right", right); copy.classList.remove("is-swapping"); }, 320);
    }
    heroVisuals.show(cur);
  }
  tabs.forEach((t, k) => {
    t.addEventListener("click", () => go(k));
    t.querySelector("i").addEventListener("animationend", () => { if (t.classList.contains("is-on")) go(cur + 1); });
  });
  pauseBtn.addEventListener("click", () => {
    userPaused = !userPaused;
    pauseBtn.setAttribute("aria-pressed", String(userPaused));
    pauseBtn.setAttribute("aria-label", userPaused ? "Play the slides" : "Pause the slides");
    setPaused();
  });
  copy.addEventListener("pointerenter", () => { hover = true; setPaused(); });
  copy.addEventListener("pointerleave", () => { hover = false; setPaused(); });
  addEventListener("scroll", () => { const a = scrollY > innerHeight * .4; if (a !== away) { away = a; setPaused(); } }, { passive: true });
  if (reduce) { pauseBtn.setAttribute("aria-pressed", "true"); pauseBtn.setAttribute("aria-label", "Play the slides"); }
  setPaused();
})();
