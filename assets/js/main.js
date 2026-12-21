/* ==========================================================================
   Maëlle Bilzic — portfolio
   Le contenu vient de content/site.json et content/projects.json.
   ========================================================================== */
(() => {
  "use strict";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const root = document.documentElement;
  const body = document.body;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const isNarrow = () => innerWidth <= 760;

  const REALITIES = [
    { id: "studio", label: "Studio", font: "Inter Tight" },
    { id: "plan", label: "Plan", font: "Bitter" },
    { id: "cyber", label: "Cyber", font: "Bruno Ace SC" },
    { id: "nuit", label: "Salle obscure", font: "Anton" },
  ];

  const state = { site: {}, projects: [], photos: [], photo: 0, current: -1, lastFocus: null };

  /* ---------- utilitaires ---------- */
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const media = (p) => {
    if (!p) return "";
    p = String(p).trim();
    if (/^(https?:)?\/\//i.test(p) || p.startsWith("data:")) return p;
    return p.replace(/^\/+/, "");
  };
  const get = (o, path) => path.split(".").reduce((a, k) => (a && a[k] !== undefined ? a[k] : undefined), o);
  const slugify = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const pad = (n) => String(n).padStart(2, "0");
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const frame = () => new Promise(requestAnimationFrame);
  const loadJSON = (url) => fetch(url, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(url); return r.json(); });
  const play = (v) => { if (!v) return; if (!v.getAttribute("src") && v.dataset.src) v.src = v.dataset.src; const p = v.play(); p && p.catch && p.catch(() => {}); };

  /* ---------- texte brouillé (changement d'univers) ---------- */
  const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#+*<>-_";
  function scramble(el, dur = 700) {
    if (!el || el.children.length) return;
    const final = el.dataset.orig ?? el.textContent;
    el.dataset.orig = final;
    if (reduced) { el.textContent = final; return; }
    const t0 = performance.now();
    cancelAnimationFrame(el._raf);
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const shown = Math.floor(p * final.length);
      let out = final.slice(0, shown);
      for (let i = shown; i < final.length; i++) out += final[i] === " " ? " " : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      el.textContent = out;
      if (p < 1) el._raf = requestAnimationFrame(step);
      else el.textContent = final;
    };
    el._raf = requestAnimationFrame(step);
  }
  const setText = (el, txt) => { if (!el) return; el.textContent = txt; el.dataset.orig = txt; };

  /* ---------- univers ---------- */
  const realityBtn = $("#realityBtn");
  const realityName = $("#realityName");
  function currentReality() { return REALITIES.findIndex((r) => r.id === root.dataset.reality); }
  async function setReality(i, animate) {
    const r = REALITIES[(i + REALITIES.length) % REALITIES.length];
    root.dataset.reality = r.id;
    try { localStorage.setItem("mb-reality", r.id); } catch (e) {}
    setText(realityName, `${pad(REALITIES.indexOf(r) + 1)}/${pad(REALITIES.length)} ${r.label}`);
    if (animate) {
      const sw = $("#sweep");
      sw.classList.remove("is-on"); void sw.offsetWidth; sw.classList.add("is-on");
      const reel = $("#reel");
      reel.classList.remove("is-glitch"); void reel.offsetWidth; reel.classList.add("is-glitch");
      $$("[data-scr]").forEach((el) => scramble(el, 550 + Math.random() * 450));
    }
    document.dispatchEvent(new CustomEvent("realitychange", { detail: { id: r.id, animate: !!animate } }));
    try { await document.fonts.load(`40px "${r.font}"`); } catch (e) {}
    guardLayout(); drawLeaders();
    if (animate) setTimeout(() => { guardLayout(); drawLeaders(); }, 1150);
  }
  const shift = $("#shift");
  let shifting = false;
  function buildShift() {
    const cols = innerWidth < 760 ? 6 : 12, rows = Math.ceil(cols * innerHeight / innerWidth);
    shift.style.setProperty("--cols", cols);
    let html = "";
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) html += `<i style="--d:${((i + j) * 0.022).toFixed(3)}s"></i>`;
    shift.innerHTML = html;
    return (cols + rows) * 22 + 320;
  }
  realityBtn.addEventListener("click", async () => {
    if (shifting) return;
    const next = currentReality() + 1;
    if (reduced) { setReality(next, true); return; }
    shifting = true;
    const total = buildShift();
    await frame();
    shift.classList.add("is-in");
    await wait(total);
    setReality(next, true);
    await frame();
    shift.classList.remove("is-in");
    await wait(total);
    shift.innerHTML = "";
    shifting = false;
  });

  /* ---------- textes du site ---------- */
  function applySite(site) {
    $$("[data-site]").forEach((el) => {
      const v = get(site, el.dataset.site);
      if (typeof v === "string" && v.trim()) setText(el, v);
    });
    const city = site.city || "Paris";
    $$("[data-site-city]").forEach((el) => setText(el, city.slice(0, 3).toUpperCase()));
    if (site.headline) setText($("#headline"), site.headline);
    if (!fine) { const gi = $('[data-site="galleryIntro"]'); if (gi && /survol/i.test(gi.textContent)) setText(gi, "Touchez un projet pour le regarder"); }
    if (site.seo?.title) document.title = site.seo.title;
    if (site.seo?.description) $('meta[name="description"]')?.setAttribute("content", site.seo.description);

    const callouts = site.callouts || [];
    $$(".callout").forEach((el) => setText(el, callouts[+el.dataset.callout] || ""));
    setText($("#cardRoles"), (site.roles || "").split("·").map((s) => s.trim()).filter(Boolean).join(" + "));
    setText($("#cardWhere"), "→ " + (callouts[3] || `Basée à ${city}`));
    $("#cardYear").textContent = "/" + String(new Date().getFullYear()).slice(2);

    const email = site.contact?.email;
    [$("#footMail"), $("#contactMail")].forEach((a) => { if (email) { a.href = "mailto:" + email; a.textContent = email; } else a.hidden = true; });
    const phone = site.contact?.phone, ph = $("#contactPhone");
    if (phone) { ph.hidden = false; ph.textContent = phone; ph.href = "tel:" + phone.replace(/[^\d+]/g, ""); }
    const socials = (site.socials || []).filter((s) => s && s.label && s.url);
    const html = socials.map((s) => `<li><a class="pill mono" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a></li>`).join("");
    $$(".pills").forEach((ul) => (ul.innerHTML = html));
    $("#year").textContent = new Date().getFullYear();

    const reel = $("#reelVideo");
    if (site.showreel) { reel.src = media(site.showreel); play(reel); }
    else $("#reel").hidden = true;
    $("#rectVideo").dataset.full = site.showreelFull ? media(site.showreelFull) : "";
  }

  /* ---------- « ce que je fais » : liste modifiable + compteur ---------- */
  function buildDomains(services, projects) {
    const counts = new Map();
    projects.forEach((p) => p.category && counts.set(p.category.toLowerCase(), (counts.get(p.category.toLowerCase()) || 0) + 1));
    const list = (services && services.length ? services : [...new Set(projects.map((p) => p.category).filter(Boolean))]).slice(0, 6);
    const BARS = [12, 8, 7, 9, 6, 10];
    $("#domains").innerHTML = list.map((cat, i) => {
      const n = counts.get(String(cat).toLowerCase());
      return `<li><b>${pad(i + 1)}.</b><span class="hatch">${"/".repeat(n ? Math.min(16, n * 4) : BARS[i % BARS.length])}</span><br>${esc(cat)}</li>`;
    }).join("");
    const cells = $("#meterCells");
    cells.innerHTML = "<i></i>".repeat(90);
    const flick = () => $$("i", cells).forEach((c) => c.classList.toggle("on", Math.random() < 0.12));
    flick();
    if (!reduced) setInterval(flick, 900);
  }

  /* ---------- annotations reliées au showreel ---------- */
  // lignes de rappel : chaque annotation est reliée à un point de l'objet, qui suit sa rotation
  let leaderSet = [];
  function drawLeaders() {
    const svg = $("#leaders");
    if (!svg) return;
    if (isNarrow()) { svg.innerHTML = ""; leaderSet = []; return; }
    const round = root.dataset.reality === "cyber";
    let out = "";
    const items = $$("[data-node]").filter((el) => el.offsetParent !== null && !el.classList.contains("is-crowded"));
    items.forEach(() => {
      out += round
        ? `<path/><circle class="node" r="7"/><circle class="node-in" r="2.6"/>`
        : `<path/><rect class="node" width="12" height="12"/><rect class="node-in" width="5" height="5"/>`;
    });
    svg.innerHTML = out;
    const paths = $$("path", svg), nodes = $$(".node", svg), ins = $$(".node-in", svg);
    leaderSet = items.map((el, i) => ({ el, side: el.dataset.node, isCard: el.classList.contains("card"), path: paths[i], node: nodes[i], inn: ins[i], round, drawn: false }));
    updateLeaders(true);
  }
  function updateLeaders(force) {
    if (!leaderSet.length) return;
    const hero = $(".hero").getBoundingClientRect();
    const r = $("#reel").getBoundingClientRect();
    const A = $("#reel").mbAnchors;
    const fallback = {
      top: [r.left + r.width * 0.56, r.top], left: [r.left, r.top + r.height * 0.42],
      bottom: [r.left + r.width * 0.5, r.bottom], right: [r.right, r.top + r.height * 0.5],
    };
    for (const L of leaderSet) {
      const p = (A && A[L.side]) || fallback[L.side];
      const nx = p[0] - hero.left, ny = p[1] - hero.top;
      if (!force && L.lx !== undefined && Math.abs(L.lx - nx) < 0.3 && Math.abs(L.ly - ny) < 0.3) continue;
      L.lx = nx; L.ly = ny;
      const b = L.el.getBoundingClientRect();
      const box = { l: b.left - hero.left, t: b.top - hero.top, r: b.right - hero.left, b: b.bottom - hero.top };
      const uy = L.isCard ? box.b - 8 : box.b + 7;
      const nearLeft = Math.abs(box.l - nx) < Math.abs(box.r - nx);
      const ex = L.isCard ? box.l : nearLeft ? box.l : box.r;
      const farX = L.isCard ? box.l : nearLeft ? box.r + 20 : box.l - 20;
      const dir = ex > nx ? 1 : -1;
      const diag = Math.min(Math.abs(uy - ny) * 0.7, Math.abs(ex - nx) * 0.6);
      L.path.setAttribute("d", `M${nx.toFixed(1)} ${ny.toFixed(1)} H${(ex - dir * diag).toFixed(1)} L${ex.toFixed(1)} ${uy.toFixed(1)} H${farX.toFixed(1)}`);
      if (!L.drawn) { L.path.style.setProperty("--len", 4000); L.drawn = true; }
      if (L.round) { L.node.setAttribute("cx", nx); L.node.setAttribute("cy", ny); L.inn.setAttribute("cx", nx); L.inn.setAttribute("cy", ny); }
      else { L.node.setAttribute("x", nx - 6); L.node.setAttribute("y", ny - 6); L.inn.setAttribute("x", nx - 2.5); L.inn.setAttribute("y", ny - 2.5); }
    }
  }

  // garde-fou : un panneau secondaire qui chevauche un élément important est masqué
  function guardLayout() {
    $$(".is-crowded").forEach((el) => el.classList.remove("is-crowded"));
    if (isNarrow()) return;
    const vis = (el) => el && el.offsetParent !== null && getComputedStyle(el).display !== "none";
    const box = (el) => el.getBoundingClientRect();
    const hit = (a, b, m = 10) => a.left < b.right + m && a.right > b.left - m && a.top < b.bottom + m && a.bottom > b.top - m;
    const keep = [".top", "#headline", ".domains", ".about", ".card", ".panel--inter", ".panel--instr", ".reel__cap"].map((q) => $(q)).filter(vis);
    // la grande figure du plan ne doit pas mordre sur « Ce que je fais »
    const optional = [".panel--global", ".plan-fig", ".ticket", ".hud", ".n-meter", ".n-exp", ...$$(".callout").map((c) => c)];
    optional.forEach((q) => {
      const el = typeof q === "string" ? $(q) : q;
      if (!vis(el)) return;
      const b = box(el);
      const others = keep.filter((k) => k !== el);
      if (others.some((k) => hit(b, box(k))) || b.right > innerWidth - 4 || b.left < 4) { el.classList.add("is-crowded"); return; }
      keep.push(el);
    });
  }

  /* ---------- bande d'index : galerie photo ---------- */
  function buildStrip(photos) {
    const track = $("#strip");
    if (!photos.length) { $(".strip").hidden = true; return; }
    const list = photos.length < 12 ? [...photos, ...photos] : photos;
    $("#stripCount").textContent = `(${pad(photos.length)})`;
    track.innerHTML = list.map((ph, k) => {
      const i = k % photos.length;
      return `<button class="slice" type="button" data-index="${i}" aria-label="Voir la photo ${i + 1}${ph.alt ? " : " + esc(ph.alt) : ""}" ${k >= photos.length ? 'tabindex="-1"' : ""}>
        <div class="tint"><img src="${esc(media(ph.image))}" alt="" loading="lazy"></div>
      </button>`;
    }).join("");
    $$(".slice", track).forEach((sl) => sl.addEventListener("click", () => openLightbox(+sl.dataset.index)));
  }

  /* ---------- photo en grand ---------- */
  const lb = $("#lightbox"), lbImg = $("#lbImg");
  function showPhoto(i, swap) {
    const n = state.photos.length;
    state.photo = (i + n) % n;
    const ph = state.photos[state.photo];
    const apply = () => { lbImg.src = media(ph.image); lbImg.alt = ph.alt || `Photo ${state.photo + 1}`; $("#lbCount").textContent = `${pad(state.photo + 1)}/${pad(n)}`; };
    if (!swap || reduced) { apply(); return; }
    lbImg.classList.add("is-swap");
    setTimeout(() => { apply(); lbImg.onload = () => lbImg.classList.remove("is-swap"); if (lbImg.complete) lbImg.classList.remove("is-swap"); }, 220);
  }
  async function openLightbox(i) {
    if (!state.photos.length) return;
    showPhoto(i, false);
    await openShell(lb);
    $(".lightbox__x", lb).focus({ preventScroll: true });
  }
  const closeLightbox = () => closeShell(lb);
  $$("[data-lb-close]", lb).forEach((b) => b.addEventListener("click", closeLightbox));
  $("#lbPrev").addEventListener("click", () => showPhoto(state.photo - 1, true));
  $("#lbNext").addEventListener("click", () => showPhoto(state.photo + 1, true));
  let touchX = null;
  lb.addEventListener("touchstart", (e) => (touchX = e.touches[0].clientX), { passive: true });
  lb.addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX; touchX = null;
    if (Math.abs(dx) > 50) showPhoto(state.photo + (dx < 0 ? 1 : -1), true);
  });

  /* ---------- projets : carrés dispersés ---------- */
  const SLOT_Y = [4, 1, 0, 20, 30, 31, 52, 58, 32, 62];
  const SLOT_END = [34, 54, 79, 16, 46, 71, 31, 57, 89, 82];
  const FORMATS = { paysage: "paysage", "carré": "carre", carre: "carre", portrait: "portrait" };

  function buildField(projects) {
    const field = $("#field");
    const blocks = Math.max(1, Math.ceil(projects.length / 10));
    field.style.setProperty("--blocks", blocks);
    field.innerHTML = projects.map((p, i) => {
      const slot = i % 10, block = Math.floor(i / 10);
      const top = ((SLOT_Y[slot] + block * 100) / blocks).toFixed(2);
      const fmt = FORMATS[(p.format || "").toLowerCase()] || "";
      const info = [p.category, p.year].filter(Boolean).join(", ");
      return `<article class="p-item${p.preview ? " has-preview" : ""}" data-slot="${slot}" data-index="${i}" data-side="${SLOT_END[slot] > 85 ? "l" : "r"}" ${fmt ? `data-format="${fmt}"` : ""} style="top:${top}%">
        <button class="p-item__hit" type="button" aria-label="Ouvrir ${esc(p.title)}${info ? ", " + esc(info) : ""}">
          <div class="p-frame"><div class="tint">
            ${p.thumbnail ? `<img src="${esc(media(p.thumbnail))}" alt="" loading="lazy">` : ""}
            ${p.preview ? `<video data-src="${esc(media(p.preview))}" muted loop playsinline preload="none"></video>` : ""}
          </div></div>
          <span class="p-num mono">${pad(i + 1)}.</span>
          <span class="p-cap mono"><span>${esc(p.title)}</span><span class="dim">${esc(info)}</span></span>
        </button>
      </article>`;
    }).join("");

    $("#index").innerHTML = projects.map((p, i) =>
      `<li><button type="button" data-index="${i}">${pad(i + 1)}.${esc(p.title)} - ${esc(p.category || "")}</button></li>`).join("");
    $$("#index button").forEach((b) => b.addEventListener("click", () => openModal(+b.dataset.index)));

    const items = $$(".p-item", field);
    const on = (it) => { it.classList.add("is-on"); play($("video", it)); };
    const off = (it) => { it.classList.remove("is-on"); const v = $("video", it); v && setTimeout(() => v.pause(), 400); };
    items.forEach((it) => {
      const hit = $(".p-item__hit", it);
      if (fine) { it.addEventListener("pointerenter", () => on(it)); it.addEventListener("pointerleave", () => off(it)); }
      hit.addEventListener("focus", () => on(it));
      hit.addEventListener("blur", () => off(it));
      hit.addEventListener("click", () => openModal(+it.dataset.index));
    });
    if (fine) {
      const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1500));
      idle(() => $$("video[data-src]").forEach((v, i) => setTimeout(() => { v.preload = "auto"; v.src = v.dataset.src; }, 300 + i * 120)));
    } else if ("IntersectionObserver" in window) {
      // au toucher : le carré le plus visible lance son extrait
      const ratios = new Map();
      const io = new IntersectionObserver((es) => {
        es.forEach((e) => ratios.set(e.target, e.intersectionRatio));
        let best = null, br = 0.55;
        ratios.forEach((r, el) => { if (r >= br) { best = el; br = r; } });
        items.forEach((it) => (it === best ? !it.classList.contains("is-on") && on(it) : it.classList.contains("is-on") && off(it)));
      }, { threshold: [0, 0.3, 0.55, 0.8, 1] });
      items.forEach((it) => io.observe(it));
    }
  }

  /* ---------- panneau projet ---------- */
  const modal = $("#modal");
  const mMedia = $("#mMedia");

  function parseEmbed(url) {
    if (!url) return null;
    let m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
    if (m) return `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0&playsinline=1`;
    m = url.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([\da-f]+))?/i);
    if (m) {
      const h = m[2] || (url.match(/[?&]h=([\da-f]+)/i) || [])[1];
      return `https://player.vimeo.com/video/${m[1]}?autoplay=1&title=0&byline=0&portrait=0&dnt=1${h ? "&h=" + h : ""}`;
    }
    // vidéos hébergées sur Adobe Portfolio / Behance
    m = url.match(/adobe\.io\/v1\/player\/ccv\/([\w-]+)/);
    if (m) return `https://www-ccv.adobe.io/v1/player/ccv/${m[1]}/embed?bgcolor=%23191919&api_key=BehancePro2View`;
    return null;
  }

  function fillModal(i) {
    const p = state.projects[i];
    const photos = (p.photos || []).filter(Boolean);
    const isPhotos = !p.video && !p.videoUrl && photos.length > 0;
    $("#mNum").textContent = pad(i + 1) + ".";
    setText($("#mTitle"), p.title || "");
    scramble($("#mTitle"), 600);
    $("#mLead").textContent = p.description || "";
    $("#mMeta").innerHTML = [
      [p.category, "Cat."],
      [p.year, "An."],
      [isPhotos ? `Série de ${photos.length} photos` : "Film", isPhotos ? "Photo" : "Vidéo"],
    ].filter((r) => r[0]).map(([v, k]) => `<li><span>${esc(v)}</span><span>${esc(k)}</span></li>`).join("");
    $("#mTitle2").textContent = p.title || "";
    $("#mDesc").textContent = p.description || "";
    $("#mFoot").textContent = [p.year, p.category].filter(Boolean).join(" | ");
    mMedia.classList.toggle("is-photos", isPhotos);
    mMedia.innerHTML = "";
    history.replaceState(null, "", "#" + slugify(p.title));
    return { p, photos, isPhotos };
  }

  function mountMedia({ p, photos, isPhotos }) {
    if (isPhotos) {
      mMedia.innerHTML = `<div class="photos" tabindex="0" aria-label="Série photo, faites défiler">${photos.map((s, n) => `<img src="${esc(media(s))}" alt="${esc(p.title)}, photo ${n + 1}">`).join("")}</div>`;
      return;
    }
    const embed = parseEmbed(p.videoUrl);
    if (embed) { mMedia.innerHTML = `<iframe src="${esc(embed)}" title="${esc(p.title)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`; return; }
    const src = media(p.video || p.videoUrl || p.preview);
    if (!src) { if (p.thumbnail) mMedia.innerHTML = `<img src="${esc(media(p.thumbnail))}" alt="${esc(p.title)}" style="width:100%;height:100%;object-fit:cover">`; return; }
    const v = document.createElement("video");
    v.src = src; v.controls = true; v.playsInline = true; v.preload = "auto";
    if (p.thumbnail) v.poster = media(p.thumbnail);
    mMedia.appendChild(v);
    v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
  }

  async function openShell(el) {
    state.lastFocus = document.activeElement;
    el.hidden = false;
    body.classList.add("is-locked");
    await frame(); await frame();
    el.classList.add("is-open");
  }
  async function closeShell(el) {
    if (el.hidden) return;
    el.classList.remove("is-open");
    await wait(reduced ? 0 : 850);
    el.hidden = true;
    if ($$(".modal, .lightbox").every((m) => m.hidden)) body.classList.remove("is-locked");
    state.lastFocus?.focus?.({ preventScroll: true });
  }

  async function openModal(i) {
    if (!state.projects[i]) return;
    state.current = i;
    const ctx = fillModal(i);
    mountMedia(ctx);
    await openShell(modal);
    $(".xbox", modal).focus({ preventScroll: true });
  }
  async function closeModal() {
    const v = $("video", mMedia); v && v.pause();
    await closeShell(modal);
    mMedia.innerHTML = "";
    history.replaceState(null, "", location.pathname + location.search);
    state.current = -1;
  }
  function stepModal(dir) {
    const n = state.projects.length;
    state.current = (state.current + dir + n) % n;
    mountMedia(fillModal(state.current));
  }
  $$("[data-close]", modal).forEach((b) => b.addEventListener("click", closeModal));
  $("#prevBtn").addEventListener("click", () => stepModal(-1));
  $("#nextBtn").addEventListener("click", () => stepModal(1));

  /* ---------- contact ---------- */
  const contact = $("#contact");
  $$("[data-open-contact]").forEach((b) => b.addEventListener("click", async () => {
    await openShell(contact);
    setTimeout(() => $("#f-name").focus({ preventScroll: true }), reduced ? 0 : 600);
  }));
  $$("[data-close]", contact).forEach((b) => b.addEventListener("click", () => closeShell(contact)));

  const form = $("#contactForm"), status = $("#formStatus");
  const sendBtn = $(".send", form), sendLabel = $(".send__label", form);
  function sendState(cls, label) {
    sendBtn.classList.remove("is-sending", "is-sent", "is-shake");
    void sendBtn.offsetWidth;
    if (cls) sendBtn.classList.add(cls);
    if (label) sendLabel.textContent = label;
    clearTimeout(sendBtn._t);
    if (cls === "is-sent" || cls === "is-shake") sendBtn._t = setTimeout(() => { sendBtn.classList.remove(cls); sendLabel.textContent = "Envoyer"; }, 3200);
  }
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    status.className = "form__status";
    const data = Object.fromEntries(new FormData(form));
    let bad = null;
    ["name", "email", "subject", "message"].forEach((k) => {
      const row = form.elements[k].closest(".field-row");
      const wrong = !String(data[k] || "").trim() || (k === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data[k]));
      row.classList.toggle("is-bad", wrong);
      if (wrong && !bad) bad = form.elements[k];
    });
    if (bad) { sendState("is-shake", "Envoyer"); status.textContent = "Remplissez les champs signalés, avec une adresse e-mail valide."; status.classList.add("is-error"); bad.focus(); return; }
    if (data.botcheck) return;
    const c = state.site.contact || {}, key = (c.web3formsKey || "").trim();
    sendBtn.disabled = true;
    sendState("is-sending", "Envoi…");
    const minWait = wait(reduced ? 0 : 750);
    if (!key) {
      // pas encore de clé : la messagerie du visiteur s'ouvre avec le message prérempli
      await minWait;
      sendBtn.disabled = false;
      sendState("is-sent", "Prêt ✓");
      status.textContent = "Votre messagerie s'ouvre avec le message prêt à partir.";
      location.href = `mailto:${c.email || ""}?subject=${encodeURIComponent(data.subject)}&body=${encodeURIComponent(`${data.message}\n\n${data.name}\n${data.email}`)}`;
      return;
    }
    status.textContent = "Envoi en cours…";
    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ access_key: key, subject: `Portfolio : ${data.subject}`, from_name: "Portfolio " + (state.site.name || ""), name: data.name, email: data.email, objet: data.subject, message: data.message }),
      });
      const json = await res.json().catch(() => ({}));
      await minWait;
      if (!res.ok || json.success === false) throw new Error();
      form.reset();
      sendState("is-sent", "Envoyé ✓");
      status.textContent = c.successMessage || "Message envoyé.";
    } catch (err) {
      sendState("is-shake", "Envoyer");
      status.innerHTML = `Le message n'est pas parti. Réessayez, ou écrivez à <a href="mailto:${esc(c.email)}">${esc(c.email)}</a>.`;
      status.classList.add("is-error");
    } finally { sendBtn.disabled = false; }
  });
  form.addEventListener("input", (e) => e.target.closest(".field-row")?.classList.remove("is-bad"));

  /* ---------- panneau « à propos » réductible ---------- */
  $("#aboutToggle").addEventListener("click", () => {
    const min = $("#about").classList.toggle("is-min");
    $("#aboutToggle").textContent = min ? "+" : "×";
    $("#aboutToggle").setAttribute("aria-label", min ? "Déplier" : "Réduire");
  });

  /* ---------- clavier ---------- */
  function trap(e, rootEl) {
    const f = $$('a[href], button:not([disabled]), input, textarea, iframe, [tabindex="0"]', rootEl).filter((el) => !el.hidden && el.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  document.addEventListener("keydown", (e) => {
    if (!lb.hidden) {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowRight") showPhoto(state.photo + 1, true);
      if (e.key === "ArrowLeft") showPhoto(state.photo - 1, true);
      if (e.key === "Tab") trap(e, lb);
      return;
    }
    const cOpen = !contact.hidden, mOpen = !modal.hidden;
    if (e.key === "Escape") { if (cOpen) closeShell(contact); else if (mOpen) closeModal(); else if (reelEl.classList.contains("is-rect")) exitRect(); }
    if (e.key === "Tab") { if (cOpen) trap(e, contact); else if (mOpen) trap(e, modal); }
    if (mOpen && !cOpen && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) {
      if (e.key === "ArrowRight") stepModal(1);
      if (e.key === "ArrowLeft") stepModal(-1);
    }
  });

  /* ---------- heure locale ---------- */
  const clock = $("#clock");
  const fmt = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", hour12: true });
  const tick = () => (clock.textContent = fmt.format(new Date()).toUpperCase());
  tick(); setInterval(tick, 15000);

  /* ---------- boucle : carré qui suit la souris, bande, code temporel ---------- */
  const lens = $("#lens"), lensLabel = $("#lensLabel");
  const m = { x: -200, y: -200 }, lp = { x: -200, y: -200 };
  if (fine) {
    body.classList.add("has-lens");
    addEventListener("pointermove", (e) => {
      m.x = e.clientX; m.y = e.clientY; lens.classList.add("is-live");
      if (root.dataset.reality === "plan" && !lens.classList.contains("is-big")) lensLabel.textContent = `X ${String(Math.round(e.clientX)).padStart(4, "0")} — Y ${String(Math.round(e.clientY + scrollY)).padStart(4, "0")}`;
    }, { passive: true });
    document.addEventListener("pointerleave", () => lens.classList.remove("is-live"));
    document.addEventListener("pointerover", (e) => {
      const card = e.target.closest(".p-item__hit, .slice");
      const link = e.target.closest("a, button");
      const hide = e.target.closest("input, textarea, .m-media, iframe");
      lens.classList.toggle("is-big", !!card);
      lens.classList.toggle("is-small", !card && !!link);
      lens.style.opacity = hide ? 0 : "";
      lensLabel.textContent = card ? "Voir" : "";
      lens.classList.toggle("is-stage", !!e.target.closest("#reel") && !reelEl.classList.contains("is-rect"));
    });
  }
  const strip = $(".strip"), track = $("#strip"), reelTc = $("#reelTc"), t0 = performance.now();
  let stageVisible = true;
  new IntersectionObserver((es) => { stageVisible = es[0].isIntersecting; }).observe($("#reel"));
  function loop(now) {
    if (fine) {
      lp.x += (m.x - lp.x) * 0.22; lp.y += (m.y - lp.y) * 0.22;
      lens.style.transform = `translate3d(${lp.x.toFixed(1)}px, ${lp.y.toFixed(1)}px, 0)`;
    }
    if (stageVisible) { drawSquares(now); updateLeaders(); nuitTick(now); }
    planTick(now);
    const el = (now - t0) / 1000, s = Math.floor(el);
    reelTc.textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(Math.floor((el % 1) * 25))}`;
    if (!isNarrow() && !reduced) {
      const r = strip.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) {
        const p = (innerHeight - r.top) / (innerHeight + r.height);
        const max = Math.max(0, track.scrollWidth - innerWidth * 0.7);
        track.style.transform = `translate3d(${(-p * max).toFixed(1)}px, 0, 0)`;
      }
    } else track.style.transform = "";
    requestAnimationFrame(loop);
  }


  /* ---------- scène de l'accueil : carrés de showreel et rectangle ---------- */
  const reelEl = $("#reel"), reelVideo = $("#reelVideo"), rectVideo = $("#rectVideo"), rectEl = $("#rect");
  const sqCanvas = $("#squares"), sq = sqCanvas.getContext("2d");
  const squares = [];
  let sqLast = null, sqLastSpawn = 0, sqW = 0, sqH = 0, dpr = 1, overObj = false, ptr = null;
  // l'aspect des carrés change avec l'univers (verre dépoli clair, bleu technique, olive, ambre)
  const LOOK = {
    studio: { filter: "none", veil: "rgba(255,255,255,0.10)", edge: "rgba(255,255,255,0.75)", line: "rgba(0,0,0,0.18)" },
    plan: { filter: "grayscale(1) contrast(1.15) brightness(1.05)", tint: "#344dbb", op: "color", veil: "rgba(255,255,255,0.12)", edge: "rgba(52,77,187,0.9)", line: "rgba(52,77,187,0.25)" },
    cyber: { filter: "grayscale(1) contrast(1.2) brightness(0.95)", tint: "#b9c97f", op: "multiply", veil: "rgba(185,201,127,0.08)", edge: "rgba(185,201,127,0.9)", line: "rgba(0,0,0,0.3)" },
    nuit: { filter: "saturate(0.6) contrast(1.05)", veil: "rgba(255,226,180,0.06)", edge: "rgba(204,153,51,0.85)", line: "rgba(0,0,0,0.4)" },
  };
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  function sizeSquares() {
    const r = reelEl.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    sqW = r.width; sqH = r.height;
    sqCanvas.width = Math.round(sqW * dpr); sqCanvas.height = Math.round(sqH * dpr);
  }
  new ResizeObserver(sizeSquares).observe(reelEl);
  // un carré : il apparaît près du pointeur, se cale sur une grille, s'éclaire puis s'efface lentement
  function spawn(x, y) {
    const G = 12, base = Math.round(Math.min(112, Math.max(64, sqW * 0.11)) / G) * G;
    const s = Math.random() < 0.25 ? base + G * 2 : base;
    // décalé du pointeur, pour ne jamais masquer la croix du curseur
    const ang = Math.random() * Math.PI * 2, off = s * (0.55 + Math.random() * 0.35);
    let qx = Math.round((x + Math.cos(ang) * off - s / 2) / G) * G, qy = Math.round((y + Math.sin(ang) * off - s / 2) / G) * G;
    qx = Math.max(0, Math.min(sqW - s, qx)); qy = Math.max(0, Math.min(sqH - s, qy));
    // pas deux carrés l'un sur l'autre
    if (squares.some((q) => !q.out && Math.abs(q.x - qx) < s * 0.8 && Math.abs(q.y - qy) < s * 0.8)) return;
    squares.push({ x: qx, y: qy, s, t: performance.now(), out: 0 });
    while (squares.filter((q) => !q.out).length > 3) squares.find((q) => !q.out).out = performance.now();
    sqLastSpawn = performance.now(); sqLast = { x, y };
  }
  reelEl.addEventListener("pointermove", (e) => {
    if (reelEl.classList.contains("is-rect")) return;
    const r = reelEl.getBoundingClientRect();
    ptr = { cx: e.clientX, cy: e.clientY, x: e.clientX - r.left, y: e.clientY - r.top };
  }, { passive: true });
  reelEl.addEventListener("pointerleave", () => { ptr = null; overObj = false; setStageCursor(false); });

  function setStageCursor(on) {
    if (on === overObj) return;
    overObj = on;
    lens.classList.toggle("is-obj", on);
    reelEl.classList.toggle("is-over", on);
  }
  function drawSquares(now) {
    if (!sqW) return;
    sq.setTransform(dpr, 0, 0, dpr, 0, 0);
    sq.clearRect(0, 0, sqW, sqH);
    if (reelEl.classList.contains("is-rect")) { squares.length = 0; return; }
    // les carrés n'apparaissent que si le pointeur est sur l'objet lui-même
    if (ptr) {
      const hit = reelEl.mbHit ? reelEl.mbHit(ptr.cx, ptr.cy) : true;
      setStageCursor(hit);
      if (hit && (!sqLast || Math.hypot(ptr.x - sqLast.x, ptr.y - sqLast.y) > 70) && now - sqLastSpawn > 240) spawn(ptr.x, ptr.y);
      if (!hit) squares.forEach((q) => { if (!q.out) q.out = now; });
    }
    const vw = reelVideo.videoWidth, vh = reelVideo.videoHeight;
    const ready = reelVideo.readyState >= 2 && vw;
    const look = LOOK[root.dataset.reality] || LOOK.studio;
    const k = ready ? Math.max(sqW / vw, sqH / vh) : 1, ox = ready ? (sqW - vw * k) / 2 : 0, oy = ready ? (sqH - vh * k) / 2 : 0;
    const IN = 520, HOLD = 1100, OUT = 700;
    for (let i = squares.length - 1; i >= 0; i--) {
      const q = squares[i], age = now - q.t;
      // le plus récent reste tant que le pointeur ne bouge pas
      if (!q.out && age > IN + HOLD && (!overObj || q !== squares[squares.length - 1])) q.out = now;
      const outT = q.out ? (now - q.out) / OUT : 0;
      if (outT >= 1) { squares.splice(i, 1); continue; }
      const inT = ease(Math.min(1, age / IN));
      const a = inT * (1 - ease(outT));
      const grow = 0.9 + 0.1 * inT, s = q.s * grow, x = q.x + (q.s - s) / 2, y = q.y + (q.s - s) / 2;
      // l'image glisse doucement à l'intérieur du carré pendant qu'il apparaît
      const zoom = 1.14 - 0.14 * inT;
      sq.globalAlpha = a;
      if (ready) {
        const cs = s / zoom, cx0 = x + (s - cs) / 2, cy0 = y + (s - cs) / 2;
        let sx = (cx0 - ox) / k, sy = (cy0 - oy) / k, sw = cs / k, sh = cs / k;
        sx = Math.max(0, Math.min(vw - sw, sx)); sy = Math.max(0, Math.min(vh - sh, sy));
        sq.filter = look.filter;
        sq.drawImage(reelVideo, sx, sy, sw, sh, x, y, s, s);
        sq.filter = "none";
        if (look.tint) { sq.globalCompositeOperation = look.op; sq.fillStyle = look.tint; sq.fillRect(x, y, s, s); sq.globalCompositeOperation = "source-over"; }
      }
      // verre : voile léger, liseré lumineux en haut, filet fin tout autour
      sq.fillStyle = look.veil; sq.fillRect(x, y, s, s);
      const gr = sq.createLinearGradient(x, y, x, y + s * 0.5);
      gr.addColorStop(0, "rgba(255,255,255,0.22)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      sq.fillStyle = gr; sq.fillRect(x, y, s, s * 0.5);
      sq.strokeStyle = look.line; sq.lineWidth = 1; sq.strokeRect(x - 0.5, y - 0.5, s + 1, s + 1);
      sq.strokeStyle = look.edge; sq.lineWidth = 1; sq.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
    }
    sq.globalAlpha = 1;
  }

  /* ---------- salle obscure : posemètre réglé sur la lumière du showreel ---------- */
  const meter = $$("#nMeter li"), nS = $("#nS"), nF = $("#nF");
  const probe = document.createElement("canvas"); probe.width = probe.height = 8;
  const pctx = probe.getContext("2d", { willReadFrequently: true });
  let lastProbe = 0, ev = 0.5;
  const F = ["1.8", "2.8", "4", "5.6", "8", "11", "16"];
  function nuitTick(now) {
    if (root.dataset.reality !== "nuit" || isNarrow()) return;
    // posemètre : luminosité moyenne de l'image du showreel, 4 fois par seconde
    if (now - lastProbe > 250 && reelVideo.readyState >= 2) {
      lastProbe = now;
      try {
        pctx.drawImage(reelVideo, 0, 0, 8, 8);
        const d = pctx.getImageData(0, 0, 8, 8).data; let sum = 0;
        for (let i = 0; i < d.length; i += 4) sum += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
        ev += (sum / 64 / 255 - ev) * 0.5;
      } catch (e) {}
      const idx = Math.max(0, Math.min(meter.length - 1, Math.round((1 - Math.min(1, ev * 1.6)) * (meter.length - 1))));
      meter.forEach((li, i) => li.classList.toggle("is-on", i === idx));
      if (nS && meter[idx]) nS.textContent = meter[idx].dataset.s;
      if (nF) nF.textContent = F[Math.max(0, Math.min(F.length - 1, Math.floor((m.x / innerWidth) * F.length)))];
    }
  }

  // clic : le carré s'ouvre jusqu'au rectangle du showreel
  function enterRect(px, py) {
    if (reelEl.classList.contains("is-rect")) return;
    const r = reelEl.getBoundingClientRect();
    const x = px ?? r.width / 2, y = py ?? r.height / 2, h = 32;
    rectEl.style.setProperty("--ct", `${Math.max(0, y - h)}px`); rectEl.style.setProperty("--cb", `${Math.max(0, r.height - y - h)}px`);
    rectEl.style.setProperty("--cl", `${Math.max(0, x - h)}px`); rectEl.style.setProperty("--cr", `${Math.max(0, r.width - x - h)}px`);
    const full = rectVideo.dataset.full;
    if (!rectVideo.getAttribute("src")) {
      rectVideo.preload = "auto"; rectVideo.src = full || reelVideo.currentSrc || reelVideo.src;
      // showreel complet : lecteur avec barre de lecture et son, depuis le début ; sinon la boucle reprend où elle en est
      if (full) { rectVideo.controls = true; rectVideo.loop = false; rectVideo.classList.add("is-full"); setMuted(false); }
    }
    if (!full) {
      const sync = () => { try { rectVideo.currentTime = reelVideo.currentTime || 0; } catch (e) {} };
      if (rectVideo.readyState >= 1) sync(); else rectVideo.addEventListener("loadedmetadata", sync, { once: true });
    }
    play(rectVideo);
    void rectEl.offsetWidth;
    reelEl.classList.add("is-rect");
    lens.classList.remove("is-stage");
    document.dispatchEvent(new CustomEvent("stagemode", { detail: { mode: "rect" } }));
    setTimeout(drawLeaders, 50);
    $("#backBtn").focus({ preventScroll: true });
  }
  function exitRect() {
    reelEl.classList.remove("is-rect");
    document.dispatchEvent(new CustomEvent("stagemode", { detail: { mode: "object" } }));
    // une fois refermé, le rectangle est remis à zéro : sinon un carré restait visible (et grandissait au redimensionnement)
    setTimeout(() => {
      if (reelEl.classList.contains("is-rect")) return;
      rectVideo.pause();
      ["--ct", "--cr", "--cb", "--cl"].forEach((v) => rectEl.style.removeProperty(v));
    }, 850);
  }
  reelEl.addEventListener("click", (e) => {
    if (e.target.closest(".rect-ui") || reelEl.classList.contains("is-rect")) return;
    if (reelEl.dataset.dragged) { delete reelEl.dataset.dragged; return; }
    const r = reelEl.getBoundingClientRect();
    enterRect(e.clientX - r.left, e.clientY - r.top);
  });
  $("#reelOpen").addEventListener("click", (e) => { e.stopPropagation(); enterRect(); });
  $("#backBtn").addEventListener("click", (e) => { e.stopPropagation(); exitRect(); });
  $("#soundBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    setMuted(!rectVideo.muted);
  });
  function setMuted(m) {
    rectVideo.muted = m;
    $("#soundBtn").textContent = m ? "Son : coupé" : "Son : activé";
    $("#soundBtn").setAttribute("aria-pressed", String(!m));
  }
  rectVideo.addEventListener("volumechange", () => setMuted(rectVideo.muted));
  rectVideo.muted = true;
  if (!fine) $("#reelHint").textContent = "· touchez pour voir";

  /* ---------- univers Plan : panneaux vivants ---------- */
  const segs = $("#segs"), vbars = $("#vbars"), wave = $("#wave"), lvl = $("#lvl"), dur = $("#dur"), mini = $("#miniVideo");
  segs.innerHTML = "<i></i>".repeat(20);
  vbars.insertAdjacentHTML("beforeend", [3, 18, 15].map((n) => `<span><b style="height:${n * 4}%"></b><em>${n}</em></span>`).join(""));
  function planTick(now) {
    if (root.dataset.reality !== "plan") return;
    const t = now / 1000;
    $$("i", segs).forEach((c, i) => c.classList.toggle("on", (i % 10) < 5 + Math.round(Math.sin(t * 1.3 + (i < 10 ? 0 : 2)) * 4)));
    let d = "M0 40";
    for (let x = 0; x <= 100; x += 4) d += ` L${x} ${(20 - Math.sin(x / 9 + t * 1.6) * 9 - Math.sin(x / 4 + t) * 3).toFixed(1)}`;
    wave.setAttribute("d", d + " L100 40 Z");
    const el = (now - t0) / 1000, s = Math.floor(el);
    dur.textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(Math.floor((el % 1) * 25))}`;
  }
  setInterval(() => {
    if (root.dataset.reality !== "plan") return;
    $$("span", vbars).forEach((b) => { const n = 2 + ((Math.random() * 22) | 0); $("b", b).style.height = n * 4 + "%"; $("em", b).textContent = n; });
    lvl.textContent = 20 + ((Math.random() * 9) | 0);
  }, 1400);
  document.addEventListener("realitychange", (e) => {
    if (e.detail.id === "plan") { if (!mini.getAttribute("src") && reelVideo.src) mini.src = reelVideo.src; play(mini); }
    else mini.pause();
    setTimeout(sizeSquares, 60);
  });

  /* ---------- logo personnalisé (sinon le monogramme fourni) ---------- */
  async function applyLogo(src) {
    if (!src) return;
    const slot = $("#logoSlot");
    src = media(src);
    if (/\.svg($|\?)/i.test(src)) {
      try {
        const txt = await fetch(src).then((r) => r.text());
        const doc = new DOMParser().parseFromString(txt, "image/svg+xml");
        const svg = doc.querySelector("svg");
        if (!svg) return;
        svg.querySelectorAll("script, foreignObject").forEach((n) => n.remove());
        svg.querySelectorAll("*").forEach((n) => [...n.attributes].forEach((a) => /^on/i.test(a.name) && n.removeAttribute(a.name)));
        svg.removeAttribute("width"); svg.removeAttribute("height"); svg.setAttribute("aria-hidden", "true");
        slot.replaceChildren(document.importNode(svg, true));
      } catch (e) {}
    } else {
      const img = new Image(); img.alt = ""; img.src = src; slot.replaceChildren(img);
    }
  }

  /* ---------- démarrage ---------- */
  let rz;
  addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { guardLayout(); drawLeaders(); }, 120); });

  async function init() {
    if (!root.dataset.reality || currentReality() < 0) root.dataset.reality = "studio";
    setReality(currentReality(), false);
    try {
      const [site, projects, photos] = await Promise.all([loadJSON("content/site.json"), loadJSON("content/projects.json"), loadJSON("content/photos.json").catch(() => [])]);
      state.photos = (Array.isArray(photos) ? photos : photos.photos || []).filter((ph) => ph && ph.image);
      state.site = site || {};
      state.projects = (Array.isArray(projects) ? projects : projects.projects || []).filter((p) => p && p.title && !p.hidden);
      applySite(state.site);
      applyLogo(state.site.logo);
      if (root.dataset.reality === "plan" && reelVideo.src) { mini.src = reelVideo.src; play(mini); }
      buildDomains(state.site.services, state.projects);
      buildStrip(state.photos);
      buildField(state.projects);
    } catch (err) {
      console.error(err);
      $("#field").innerHTML = `<p class="mono">Les projets n'ont pas pu être chargés. Rechargez la page.</p>`;
    }
    await Promise.race([document.fonts.ready, wait(1500)]);
    guardLayout(); drawLeaders();
    await frame();
    body.classList.add("is-loaded");
    $$("[data-scr]").forEach((el, i) => setTimeout(() => scramble(el, 800), 300 + i * 40));
    requestAnimationFrame(loop);

    const hash = decodeURIComponent(location.hash.slice(1));
    if (hash && !["projets", "top"].includes(hash)) {
      const i = state.projects.findIndex((p) => slugify(p.title) === hash);
      if (i > -1) setTimeout(() => openModal(i), 700);
    }
  }
  init();
})();
