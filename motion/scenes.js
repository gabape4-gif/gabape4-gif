/* Every scene is one paused GSAP timeline on window.__tl. render.mjs seeks it frame by frame.
   Open index.html?s=hero (hero, wiser, minutta, maleta, e3, systems, method) to watch it live. */
const NS = "http://www.w3.org/2000/svg";
const stage = document.getElementById("stage");
const scene = new URLSearchParams(location.search).get("s") || "hero";
const add = (html, parent = stage) => { parent.insertAdjacentHTML("beforeend", html); return parent.lastElementChild; };
const size = (w, h) => { stage.style.width = w + "px"; stage.style.height = h + "px"; };

/* Liquid glass: a displacement map shaped like the element bends the backdrop at the rim.
   Red moves x, blue moves y, 128 is still. Each colour channel bends by a different amount. */
function lensMap(w, h, r, rim) {
  const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
  const ctx = c.getContext("2d"), img = ctx.createImageData(w, h), hw = w / 2, hh = h / 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const px = x + .5 - hw, py = y + .5 - hh;
    const qx = Math.abs(px) - hw + r, qy = Math.abs(py) - hh + r;
    const ox = Math.max(qx, 0), oy = Math.max(qy, 0), len = Math.hypot(ox, oy);
    const d = -(len + Math.min(Math.max(qx, qy), 0) - r);
    let nx = 0, ny = 0;
    if (len > 0) { nx = ox / len * Math.sign(px); ny = oy / len * Math.sign(py); }
    else if (qx > qy) nx = Math.sign(px); else ny = Math.sign(py);
    const t = Math.max(0, 1 - Math.max(d, 0) / rim), k = t * t;
    const i = (y * w + x) * 4;
    img.data[i] = 128 - nx * k * 127; img.data[i + 1] = 0; img.data[i + 2] = 128 - ny * k * 127; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL();
}
let count = 0;
function glass(el, { r = 40, rim = 34, bend = 70, blur = .4, tint = "" } = {}) {
  const w = el.offsetWidth, h = el.offsetHeight, id = "lens" + ++count;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("style", "position:absolute;width:0;height:0");
  const ch = (n, s, m) => `<feDisplacementMap in="src" in2="map" scale="${s}" xChannelSelector="R" yChannelSelector="B" result="d${n}"/><feColorMatrix in="d${n}" values="${m}" result="c${n}"/>`;
  svg.innerHTML = `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
    <feImage href="${lensMap(w, h, r, rim)}" x="0" y="0" width="${w}" height="${h}" result="map"/>
    <feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="src"/>
    ${ch(1, bend, "1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0")}${ch(2, bend * .965, "0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0")}${ch(3, bend * .93, "0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0")}
    <feBlend in="c1" in2="c2" mode="screen" result="rg"/><feBlend in="rg" in2="c3" mode="screen"/></filter>`;
  document.body.append(svg);
  el.style.setProperty("--r", r + "px");
  el.style.backdropFilter = `url(#${id})`;
  if (tint) el.style.backgroundColor = tint;
}

/* Soft light with no readable edge. Integer cycles keep the loop seamless. */
function fog(tl, D, list) {
  list.forEach(([x, y, s, color, dx, dy, phase]) => {
    const f = document.createElement("div");
    f.className = "fog"; stage.prepend(f);
    f.style.cssText = `left:${x - s / 2}px;top:${y - s / 2}px;width:${s}px;height:${s}px;background:radial-gradient(closest-side,${color},transparent)`;
    const o = { a: 0 };
    tl.to(o, { a: Math.PI * 2, duration: D, ease: "none", onUpdate: () => gsap.set(f, { x: Math.sin(o.a + phase) * dx, y: Math.cos(o.a + phase) * dy, opacity: .85 + .15 * Math.sin(o.a + phase) }) }, 0);
  });
}
/* Moves a lens like a drop: it stretches on the way and settles with a little overshoot. */
function hop(tl, el, x, y, at, d = .95) {
  tl.to(el, { x, y, duration: d, ease: "back.inOut(1.15)" }, at)
    .to(el, { scaleX: 1.09, scaleY: .92, duration: d * .5, ease: "sine.in" }, at)
    .to(el, { scaleX: 1, scaleY: 1, duration: d * .95, ease: "elastic.out(1,.55)" }, at + d * .5);
}

const WORK = {
  wiser: ["Wiser Law", "Ads, AI creatives, video and CRM in one place for lawyers", "wiser.jpg"],
  minutta: ["Minutta", "Legal CRM with an AI agent that replies day and night", "minuttaia.jpg"],
  maleta: ["A Maleta do Advogado", "Sales page led by a briefcase in 3D that follows the scroll", "maleta.jpg", 62],
  e3: ["E3 Company", "The agency site, rebuilt with GSAP and diffuse light", "e3.jpg"],
};
const FRUIT = [["Caju", "#FFC233", "#FF4D2E"], ["Acerola", "#FF6B6B", "#C40024"], ["Graviola", "#A5D66B", "#2E7D32"], ["Pitanga", "#FF5A4E", "#B5121B"], ["Seriguela", "#FF7A59", "#A3175A"], ["Manga", "#FFD24D", "#FF7A00"], ["Cajá", "#FFE27A", "#F29A00"], ["Catolé", "#5BB0E0", "#1F5F8B"], ["Umbu", "#B5D96A", "#4E8F2E"], ["Jabuticaba", "#9B4DA8", "#2B0F33"]];
const STEPS = [["Discover", "Interviews and<br>heuristic audits"], ["Diagnose", "Friction map of the<br>whole decision"], ["Design", "Choice architecture,<br>interface and copy"], ["Validate", "Real usage, funnel<br>data and tests"]];

const scenes = {
  hero(tl) {
    size(1280, 620); const D = 8;
    fog(tl, D, [[1120, 560, 1150, "rgba(255,98,0,.62)", 70, 40, 0], [360, 720, 1000, "rgba(255,150,60,.26)", 60, 30, 2], [860, -80, 900, "rgba(190,40,10,.34)", 50, 40, 4]]);
    add(`<div class="top"><span>Gabriel</span><span>Creative and Tech Lead, E3 Company</span></div>`);
    const h = add(`<h1><span>I</span> <span class="w">design</span> <span>how</span><br><span class="w">people</span> <span class="w">decide.</span></h1>`);
    add(`<div class="foot">Behavioral science, interface and code, all the way to production.</div>`);
    const words = [...h.querySelectorAll(".w")], s = stage.getBoundingClientRect();
    const el = add(`<div class="lens" style="width:544px;height:212px"></div>`);
    glass(el, { r: 104, rim: 36, bend: 58 });
    const at = words.map((w) => { const b = w.getBoundingClientRect(); return [b.left - s.left + b.width / 2 - 272, b.top - s.top + b.height / 2 - 98]; });
    gsap.set(el, { x: at[2][0], y: at[2][1] }); gsap.set(words[2], { color: "#fff" });
    [[0, 1.5, 2], [1, 3.6, 0], [2, 5.7, 1]].forEach(([i, t, prev]) => {
      hop(tl, el, at[i][0], at[i][1], t);
      tl.to(words[prev], { color: "#b5aaa3", duration: .5 }, t + .1).to(words[i], { color: "#fff", duration: .5 }, t + .45);
    });
    return D;
  },
  systems(tl) {
    size(1280, 356); const D = 9;
    fog(tl, D, [[200, 380, 760, "rgba(255,120,20,.42)", 60, 24, 0], [700, 420, 760, "rgba(190,30,70,.34)", 60, 24, 2], [1160, 360, 700, "rgba(120,60,190,.34)", 50, 24, 4]]);
    add(`<div class="h">Ten tools, all named after fruit</div>`);
    const dock = add(`<div class="dock"></div>`);
    const apps = FRUIT.map(([n, a, b], i) => add(`<div class="app" style="left:${i * 117 + 13}px"><i style="background:linear-gradient(160deg,${a},${b})">${n[0]}</i><span>${n}</span></div>`, dock));
    const el = add(`<div class="lens" style="width:148px;height:162px"></div>`), X = (i) => 40 + i * 117 + 13 - 14;
    glass(el, { r: 46, rim: 30, bend: 54 });
    gsap.set(el, { x: X(0), y: 142 }); gsap.set(apps[0].firstChild, { scale: 1.1 });
    for (let i = 1; i <= 10; i++) {
      const k = i % 10, t = .3 + (i - 1) * .78, d = k ? .6 : 1.1;
      hop(tl, el, X(k), 142, t, d);
      tl.to(apps[i - 1].firstChild, { scale: 1, duration: .35 }, t + .1).to(apps[k].firstChild, { scale: 1.1, duration: .5, ease: "back.out(2.5)" }, t + d * .6);
    }
    return D;
  },
  method(tl) {
    size(1280, 252); const D = 8;
    fog(tl, D, [[300, 300, 900, "rgba(255,98,0,.4)", 80, 20, 0], [1080, 0, 800, "rgba(255,150,60,.24)", 60, 20, 3]]);
    const st = STEPS.map(([a, b], i) => add(`<div class="step" style="left:${28 + i * 306}px;top:22px"><b>${a}</b><p>${b}</p></div>`));
    const el = add(`<div class="lens" style="width:302px;height:204px"></div>`), X = (i) => 30 + i * 306;
    glass(el, { r: 48, rim: 26, bend: 50 });
    gsap.set(el, { x: X(0), y: 24 }); gsap.set(st.slice(1), { opacity: .72 });
    for (let i = 1; i <= 4; i++) {
      const k = i % 4, t = 1.1 + (i - 1) * 1.75;
      hop(tl, el, X(k), 24, t, k ? .9 : 1.15);
      tl.to(st[i - 1], { opacity: .72, duration: .4 }, t + .1).to(st[k], { opacity: 1, duration: .4 }, t + .5);
    }
    return D;
  },
};
function work(tl, [name, line, src, up = 0]) {
  size(800, 590); const D = 5;
  const css = "position:absolute;left:0;width:800px;height:500px;";
  add(`<img src="shots/${src}" style="${css}top:${470 - up}px;transform:scale(1.1,-1);filter:blur(14px)">`);
  const img = add(`<img src="shots/${src}" style="${css}top:${-up}px;transform-origin:50% 45%;mask-image:linear-gradient(#000 84%,transparent)">`);
  const card = add(`<div class="lens card"><b>${name}</b><p>${line}</p></div>`);
  glass(card, { r: 44, rim: 36, bend: 70, blur: 6, tint: "rgba(14,9,7,.62)" });
  const o = { a: 0 };
  tl.to(o, { a: Math.PI * 2, duration: D, ease: "none", onUpdate: () => { gsap.set(img, { scale: 1.035 - .035 * Math.cos(o.a) }); gsap.set(card, { y: Math.sin(o.a) * 7 }); } }, 0);
  return D;
}

(async () => {
  await document.fonts.load("600 40px Geist"); await document.fonts.ready;
  const tl = gsap.timeline({ paused: true });
  const D = scenes[scene] ? scenes[scene](tl) : work(tl, WORK[scene]);
  await Promise.all([...document.images].map((i) => i.decode()));
  tl.progress(1).progress(0);
  window.__seek = (t) => tl.time(Math.max(t, 1e-4));
  window.__D = D;
  if (!navigator.webdriver) tl.repeat(-1).play();
})();
