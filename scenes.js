// Scenes for the minimal home page: words that light up, headings that rise, a pinned showcase,
// numbers that count, phones that fan out, rules that light one by one. Runs after site.js.
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const { gsap, ScrollTrigger } = window;
const hasGsap = !!(gsap && ScrollTrigger);
if (reduce) document.documentElement.classList.add("reduce");

/* ---------- statement: split into words; they light up with scroll ---------- */
const words = [];
document.querySelectorAll("[data-words]").forEach(p => {
  const walk = (node, grad) => {
    for (const n of [...node.childNodes]) {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(t => {
          if (!t) return;
          if (/^\s+$/.test(t)) { frag.append(t); return; }
          const s = document.createElement("span"); s.className = "w" + (grad ? " g" : ""); s.textContent = t;
          frag.append(s); words.push(s);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) {
        const g = grad || n.classList.contains("g");
        walk(n, g);
        if (n.classList.contains("g")) n.replaceWith(...n.childNodes);
      }
    }
  };
  walk(p, false);
});

if (!hasGsap || reduce) {
  words.forEach(w => (w.style.opacity = 1));
  document.querySelectorAll(".rules-big li").forEach(li => li.classList.add("is-lit"));
} else {
  const mm = gsap.matchMedia();

  // statement: each word lights as the paragraph moves through the middle of the screen
  if (words.length) ScrollTrigger.create({
    trigger: ".statement", start: "top 75%", end: "bottom 60%", scrub: true,
    onUpdate: s => {
      const lit = s.progress * (words.length + 2);
      words.forEach((w, i) => { w.style.opacity = Math.min(1, Math.max(.14, lit - i)); });
    },
  });

  // headings: each line rises out of its mask, the line under it follows
  gsap.utils.toArray(".shead").forEach(h => {
    const lines = h.querySelectorAll(".rise > span");
    const rest = h.querySelectorAll(":scope > p, :scope > .eyebrow");
    const tl = gsap.timeline({ scrollTrigger: { trigger: h, start: "top 82%", once: true } });
    if (lines.length) tl.from(lines, { yPercent: 115, duration: 1.1, ease: "expo.out", stagger: .12 });
    else tl.from(h.querySelector("h2"), { y: 50, opacity: 0, duration: 1, ease: "expo.out" });
    if (rest.length) tl.from(rest, { y: 24, opacity: 0, duration: .9, ease: "expo.out" }, "-=.75");
  });

  // pull requests: one pinned stage, four screens
  mm.add("(min-width: 901px)", () => {
    const show = document.querySelector(".show");
    if (!show) return;
    const steps = [...show.querySelectorAll(".show__step")], dots = [...show.querySelectorAll(".show__dots i")];
    let cur = -1;
    const set = i => {
      if (i === cur) return; cur = i;
      show.dataset.on = i;
      steps.forEach((s, k) => { s.classList.toggle("is-on", k === i); s.classList.toggle("is-past", k < i); });
      dots.forEach((d, k) => d.classList.toggle("is-on", k === i));
    };
    set(0);
    ScrollTrigger.create({ trigger: show, start: "top top", end: "bottom bottom",
      onUpdate: s => set(Math.min(steps.length - 1, Math.floor(s.progress * steps.length * .999))) });
    // the stage itself zooms in from far as the section arrives
    gsap.fromTo(".show__pin", { scale: .86, opacity: .2, borderRadius: 40 }, { scale: 1, opacity: 1, borderRadius: 0, ease: "none",
      scrollTrigger: { trigger: show, start: "top 90%", end: "top top", scrub: true } });
    return () => steps.forEach(s => s.classList.remove("is-on", "is-past"));
  });

  // numbers: count up (or down to zero, from a big number) once in view
  gsap.utils.toArray("[data-count]").forEach((el, i) => {
    const to = +el.dataset.count, suffix = el.dataset.suffix || "";
    const from = to === 0 ? (suffix ? 100 : 99) : 0;
    const o = { v: from };
    el.textContent = from + suffix;
    gsap.to(o, { v: to, duration: to === 0 ? 2.2 : 1.4, delay: i * .12, ease: "expo.out",
      onUpdate: () => { el.textContent = Math.round(o.v) + suffix; },
      scrollTrigger: { trigger: ".stats__grid", start: "top 80%", once: true } });
  });
  gsap.from(".stat", { y: 60, opacity: 0, duration: 1.1, ease: "expo.out", stagger: .1,
    scrollTrigger: { trigger: ".stats__grid", start: "top 85%", once: true } });

  // autopilot: the switches flip on by themselves the first time you see them
  ScrollTrigger.create({ trigger: ".autopilot--min .switches", start: "top 75%", once: true, onEnter: () => {
    // the two switches turn on one after the other
    const sw = [...document.querySelectorAll(".autopilot--min .switches .sw")];
    sw.forEach((b, i) => setTimeout(() => { if (!b.classList.contains("on")) b.click(); }, 500 + i * 900));
  } });

  // phones: three come out of one as you scroll
  const pl = document.querySelector(".phone--min .pframe--l"), pr = document.querySelector(".phone--min .pframe--r"), pc = document.querySelector(".phone--min .pframe--c");
  if (pc) {
    const tl = gsap.timeline({ scrollTrigger: { trigger: ".phone--min .phones", start: "top 95%", end: "center 50%", scrub: 1 } });
    const spread = () => Math.min(innerWidth * .05, 60);
    tl.fromTo(pc, { y: 160, scale: .82, rotateX: 22 }, { y: 0, scale: 1, rotateX: 0, ease: "none" }, 0)
      .fromTo(pl, { xPercent: 100, y: 160, rotate: 0, scale: .7, opacity: 0 }, { xPercent: 0, x: () => spread(), y: 40, rotate: -8, scale: .9, opacity: 1, ease: "none" }, 0)
      .fromTo(pr, { xPercent: -100, y: 160, rotate: 0, scale: .7, opacity: 0 }, { xPercent: 0, x: () => -spread(), y: 40, rotate: 8, scale: .9, opacity: 1, ease: "none" }, 0);
    gsap.from(".phone--min .platforms span, .phone--min .chips span", { y: 20, opacity: 0, duration: .8, ease: "expo.out", stagger: .06,
      scrollTrigger: { trigger: ".phone--min .platforms", start: "top 90%", once: true } });
  }

  // rules: each line lights when it reaches the middle of the screen
  gsap.utils.toArray(".rules-big li").forEach(li => ScrollTrigger.create({
    trigger: li, start: "top 62%", onEnter: () => li.classList.add("is-lit"), onLeaveBack: () => li.classList.remove("is-lit") }));

  addEventListener("load", () => ScrollTrigger.refresh());
}
