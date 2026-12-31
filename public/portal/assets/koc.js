/*
 * KOC portal kit: behaviour. Plain JavaScript, no library, no network call.
 * Load it in <head>, after data.js and icons.js. It starts by itself.
 *
 * In HTML:
 *   <div data-koc-sidebar data-current="planning-v6-3"></div>   full sidebar
 *   <i data-koc-icon="search"></i>                              icon
 *   <figure data-koc-chart='{ ...JSON... }'></figure>           chart
 *   <div data-koc-heat='{ ...JSON... }'></div>                  heat map
 *   <select class="koc-select">                                 drop-down menu in the KOC style
 *   <span data-koc-tip="Title|Name: value|Text">                card that follows the mouse
 *   <table class="koc-table" data-koc-table>                    sortable table
 *   <input data-koc-filter="table-id">                          table filter
 *   <div class="koc-tabs" role="tablist" data-koc-tabs>         tabs
 *   <button data-koc-theme>                                      light and dark
 *   <button data-koc-find>                                      opens Find (Ctrl+K)
 *   <button data-koc-dialog="dialog-id">                        opens a <dialog>
 *
 * In JavaScript: KOC.icon, KOC.chart, KOC.heat, KOC.tip, KOC.toast, KOC.kpiCard, KOC.sparkline, KOC.openFind
 * Ctrl+K opens Find. Ctrl+B opens and closes the sidebar.
 */
(function () {
  "use strict";
  const DATA = window.KOC_DATA || { portal: {}, kpis: { groups: [] }, categories: [] };
  const ICONS = window.KOC_ICONS || {};
  const root = document.documentElement;
  const SVG = "http://www.w3.org/2000/svg";

  /* ── Small helpers ─────────────────────────────────────────── */

  /** el("a", { class: "x", href: "#" }, "text", childNode). Text is always safe text, never HTML. */
  function el(tag, attrs, ...children) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    }
    n.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
    return n;
  }
  function svg(tag, attrs, text) {
    const n = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, v);
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function icon(name, className) {
    const n = svg("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", class: "koc-icon" + (className ? " " + className : "") });
    n.innerHTML = ICONS[name] || "";
    return n;
  }
  function emblem() {
    const t = document.createElement("template");
    t.innerHTML = window.KOC_EMBLEM || "";
    return t.content.firstElementChild || el("span");
  }
  const sr = (text) => el("span", { class: "koc-sr" }, text);
  const number = (v, decimals) => Number(v).toLocaleString("en-GB", { minimumFractionDigits: decimals || 0, maximumFractionDigits: decimals || 0 });

  /* Storage can be blocked on some computers. The page must work without it. */
  const store = {
    get(key, fallback) { try { const v = localStorage.getItem("koc-portal:" + key); return v === null ? fallback : JSON.parse(v); } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem("koc-portal:" + key, JSON.stringify(value)); } catch { /* not saved */ } },
  };

  /* ── Theme (applied before the page is drawn) ──────────────── */

  const setTheme = (dark) => root.classList.toggle("dark", dark);
  setTheme(store.get("dark", false));
  if (DATA.portal.heroMotion === false) root.dataset.motion = "off";
  /* "open" is the full sidebar, "closed" is the rail. The browser of each user keeps the choice. */
  root.dataset.sidebar = store.get("sidebar", DATA.portal.sidebar) === "open" ? "open" : "closed";
  /* Where the links are: "side" is the sidebar at the left, "bar" is the floating bar at the bottom. Each user can change it. */
  const readLinks = () => { root.dataset.links = store.get("links", DATA.portal.homeLinks) === "bar" ? "bar" : "side"; };
  readLinks();
  /* This page is in the middle of the shell. The shell has the top bar and the sidebar, so this page does not show its own. */
  const framed = window.self !== window.top && window.name === "koc-shell";
  if (framed) root.dataset.framed = "";

  const TINT = { background: "#FFF5F8", foreground: "#3B1826", "card": "#FFFFFF", popover: "#FFFFFF", muted: "#FCE6EE", "muted-foreground": "#7A4A5C", accent: "#FBDCE7", "accent-foreground": "#3B1826", border: "#F6CFDD", input: "#B5768E", ring: "#C2306E", primary: "#C2306E", "primary-hover": "#A3245A", sidebar: "#FDEBF1", "sidebar-foreground": "#5A2E40", "sidebar-accent": "#F8D3E0", "sidebar-accent-foreground": "#3B1826", "sidebar-border": "#F3C6D6", "chart-1": "#D6447F" };
  let count = 0, last = 0;
  function tint(on) {
    for (const [k, v] of Object.entries(TINT)) if (on) root.style.setProperty("--" + k, v); else root.style.removeProperty("--" + k);
    document.querySelectorAll("[data-koc-hero] img").forEach((i) => { i.style.filter = on ? "hue-rotate(125deg)" : ""; });
    setTheme(!on && store.get("dark", false));
    root.classList.toggle("tint", on);
  }
  function displayButtons(scope) {
    scope.querySelectorAll("[data-koc-theme]").forEach((b) => {
      const draw = () => {
        const dark = root.classList.contains("dark");
        b.replaceChildren(icon(dark ? "moon" : "sun"), sr("Dark theme"));
        b.setAttribute("aria-pressed", String(dark));
        b.title = dark ? "Use the light theme" : "Use the dark theme";
      };
      b.addEventListener("click", () => {
        if (root.classList.contains("tint")) { count = 0; tint(false); }
        else {
          const d = !root.classList.contains("dark"), t = Date.now();
          setTheme(d); store.set("dark", d);
          count = landing() && t - last < 3000 ? count + 1 : 1; last = t;
          if (count === 10) tint(true);
        }
        document.dispatchEvent(new Event("koc:display"));
      });
      document.addEventListener("koc:display", draw);
      draw();
    });
  }

  /* ── Hover card: one card for all charts. It follows the pointer ── */

  /** The small colour mark next to a name, in a legend or in the hover card. */
  function key(color, line) {
    const k = el("span", { class: "koc-chart__key" + (line ? " koc-chart__key--line" : "") });
    k.style.background = color;
    return k;
  }
  /** The card is not inside the chart, so a token that only the chart knows is read from there. */
  const solid = (color, from) => color.replace(/var\((--[\w-]+)\)/g, (all, name) => getComputedStyle(from).getPropertyValue(name).trim() || all);
  const hover = (() => {
    const box = el("div", { class: "koc-hover", "aria-hidden": "true", hidden: true });
    let owner = null, leave = null;
    function hide(by) {
      if (!owner || (by && by !== owner)) return;
      const f = leave;
      box.hidden = true; owner = leave = null;
      if (f) f();
    }
    /** data: { title, rows: [{ color, line, name, value, on }], note }. null keeps the content and only moves the card. */
    function show(by, data, x, y, onLeave) {
      if (owner !== by) hide();
      owner = by; leave = onLeave;
      if (data) box.replaceChildren(el("p", { class: "koc-hover__title" }, data.title),
        ...(data.rows || []).filter(Boolean).map((r) => el("div", { class: "koc-hover__row" + (r.on ? " is-on" : "") }, r.color ? key(solid(r.color, by), r.line) : null, r.name && el("span", {}, r.name), el("b", {}, r.value))),
        ...(data.note ? [el("p", { class: "koc-hover__note" }, data.note)] : []));
      /* A dialog is above the page, so its card must be in the dialog. */
      const home = by.closest("dialog") || document.body;
      if (box.parentNode !== home) home.append(box);
      box.hidden = false;
      const w = box.offsetWidth, h = box.offsetHeight, gap = 14, edge = 4;
      const left = x + gap + w > root.clientWidth - edge ? x - gap - w : x + gap, top = y + gap + h > innerHeight - edge ? y - gap - h : y + gap;
      box.style.transform = `translate(${Math.round(Math.max(edge, left))}px, ${Math.round(Math.max(edge, top))}px)`;
    }
    document.addEventListener("pointerdown", () => hide(), true);
    document.addEventListener("scroll", () => hide(), true);
    window.addEventListener("beforeprint", () => hide()); // a chart in focus must not print faded
    root.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") hide(); });
    return { show, hide };
  })();

  /**
   * A card for any element. In HTML: data-koc-tip="Title|Name: value|Text".
   * KOC.tip(element, data, leave): data is { title, rows: [{ color, name, value }], note }, or a function of the
   * pointer event that gives it (null hides the card). leave() runs when the card goes away.
   */
  const tips = new WeakMap();
  function tip(node, data, leave) { tips.set(node, { data, leave }); if (!node.hasAttribute("data-koc-tip")) node.setAttribute("data-koc-tip", ""); }
  function readTip(text) {
    const [title, ...lines] = text.split("|");
    return { title, rows: lines.map((l) => { const i = l.indexOf(": "); return i > 0 ? { name: l.slice(0, i), value: l.slice(i + 2) } : { value: l }; }) };
  }
  let tipOn = null;
  function track(e) {
    const n = e.target.closest ? e.target.closest("[data-koc-tip]") : null;
    if (n !== tipOn) { if (tipOn) hover.hide(tipOn); tipOn = n; }
    if (!n) return;
    const t = tips.get(n), data = !t ? readTip(n.dataset.kocTip) : typeof t.data === "function" ? t.data(e) : t.data;
    if (data) hover.show(n, data, e.clientX, e.clientY, t && t.leave); else hover.hide(n);
  }
  document.addEventListener("pointermove", track);
  document.addEventListener("pointerdown", track);

  /* ── Hints: the title of a control, in the style of the site and not of the browser ── */

  const hint = el("div", { class: "koc-hint", "aria-hidden": "true", hidden: true });
  let hintTimer = 0, hintOn = null;
  function takeTitle(n) {
    const t = n.getAttribute("title");
    if (!t || n.matches("iframe") || n.namespaceURI !== root.namespaceURI) return;
    n.dataset.kocHint = t;
    n.removeAttribute("title");
    if (!n.textContent.trim() && !n.hasAttribute("aria-label") && !n.hasAttribute("aria-labelledby")) n.setAttribute("aria-label", t);
    if (n === hintOn && !hint.hidden) hint.textContent = t;
  }
  const isCut = (n) => [n, ...n.querySelectorAll("*")].some((c) => !c.closest(".koc-sr, svg") && c.clientWidth && (c.scrollWidth > c.clientWidth + 1 || c.scrollHeight > c.clientHeight + 4));
  function showHint(n) {
    const t = n.dataset.kocHint;
    /* When the name is on the control and nothing is cut, a hint only repeats it. */
    if (!n.isConnected || !n.getClientRects().length || (n.textContent.includes(t) && !n.matches(".koc-icon-button") && !isCut(n))) return;
    hint.textContent = t;
    (n.closest("dialog") || document.body).append(hint);
    hint.hidden = false;
    const r = n.getBoundingClientRect(), w = hint.offsetWidth, h = hint.offsetHeight, side = n.closest(".koc-sidebar__body");
    const x = side ? r.right + 8 : r.left + r.width / 2 - w / 2, y = side ? r.top + r.height / 2 - h / 2 : r.bottom + 6 + h > innerHeight ? r.top - h - 6 : r.bottom + 6;
    hint.style.transform = `translate(${Math.round(Math.max(4, Math.min(root.clientWidth - w - 4, x)))}px, ${Math.round(Math.max(4, y))}px)`;
  }
  function hintFor(n, wait) {
    if (n === hintOn) return;
    clearTimeout(hintTimer);
    hint.hidden = true; hintOn = n;
    if (n) hintTimer = setTimeout(() => showHint(n), wait);
  }
  document.addEventListener("pointerover", (e) => { if (e.pointerType === "mouse") hintFor(e.target.closest("[data-koc-hint]"), 400); });
  document.addEventListener("focusin", (e) => hintFor(e.target.matches(":focus-visible") ? e.target.closest("[data-koc-hint]") : null, 0));
  document.addEventListener("focusout", () => hintFor(null));
  document.addEventListener("pointerdown", () => { clearTimeout(hintTimer); hint.hidden = true; }, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { clearTimeout(hintTimer); hint.hidden = true; } });
  document.addEventListener("scroll", () => { hint.hidden = true; }, true);

  /* ── Drop-down menu ────────────────────────────────────────── */

  /*
   * Each <select> gets a button and a list in the KOC style. The <select> stays in the page and keeps the value:
   * select.value, "input" and "change" events, forms and labels all work as usual. A list with more than
   * 12 options also has a search box. To keep the menu of the browser, write <select data-native>.
   */
  let selects = 0;
  function select(native) {
    if (native.dataset.native !== undefined || native.multiple || native.size > 1 || native.classList.contains("is-native")) return;
    const id = "koc-select-" + ++selects, text = el("span", {});
    native.classList.add("koc-select");
    const labels = [...(native.labels || [])];
    labels.forEach((l, i) => { if (!l.id) l.id = `${id}-label-${i}`; });
    const naming = labels.length ? { "aria-labelledby": labels.map((l) => l.id).join(" ") } : { "aria-label": native.getAttribute("aria-label") || native.name || "Select" };
    const button = el("button", { type: "button", class: native.className, role: "combobox", "aria-haspopup": "listbox", "aria-expanded": "false", "aria-controls": id, "aria-describedby": native.getAttribute("aria-describedby"), ...naming }, text, icon("chevron-down"));
    button.style.cssText = native.style.cssText;
    native.classList.add("is-native"); native.tabIndex = -1; native.setAttribute("aria-hidden", "true");
    native.after(button);

    const name = (o) => o.label || o.textContent.trim();
    const draw = () => {
      const o = native.selectedOptions[0];
      text.textContent = o ? name(o) : "";
      button.classList.toggle("is-placeholder", !o || (o.disabled && !o.value));
      button.disabled = native.matches(":disabled"); button.hidden = native.hidden;
      if (native.getAttribute("aria-invalid")) button.setAttribute("aria-invalid", native.getAttribute("aria-invalid")); else button.removeAttribute("aria-invalid");
    };

    let pop = null, list, search, items = [], active = -1, typed = "", typing = 0;
    const field = () => search || button;
    function mark(i, scroll) {
      active = i;
      items.forEach((it, j) => it.node.classList.toggle("is-active", j === i));
      const it = items[i];
      if (it) { field().setAttribute("aria-activedescendant", it.node.id); if (scroll) it.node.scrollIntoView({ block: "nearest" }); } else field().removeAttribute("aria-activedescendant");
    }
    /** The next option that the user can select, from i in the direction of step. */
    function next(i, step) { while (items[i] && items[i].option.disabled) i += step; return items[i] ? i : active; }
    function fill() {
      const words = search ? search.value.toLowerCase().split(/\s+/).filter(Boolean) : [];
      items = [];
      const row = (o) => {
        if (o.hidden || !words.every((w) => name(o).toLowerCase().includes(w))) return null;
        const node = el("div", { class: "koc-option", role: "option", id: `${id}-${o.index}`, "aria-selected": String(o.selected), "aria-disabled": o.disabled ? "true" : null }, el("span", {}, name(o)), o.selected && icon("check"));
        const i = items.push({ option: o, node }) - 1;
        node.addEventListener("pointermove", (e) => { if ((e.movementX || e.movementY) && i !== active && !o.disabled) mark(i); });
        node.addEventListener("click", () => { if (!o.disabled) choose(o); });
        return node;
      };
      list.replaceChildren(...[...native.children].flatMap((c, g) => {
        if (c.tagName !== "OPTGROUP") return row(c) || [];
        const rows = [...c.children].map(row).filter(Boolean);
        return rows.length ? el("div", { role: "group", "aria-labelledby": `${id}-group-${g}` }, el("div", { class: "koc-options__label", id: `${id}-group-${g}` }, c.label), rows) : [];
      }));
      if (!items.length) list.append(el("div", { class: "koc-options__none" }, "No result"));
      const at = items.findIndex((it) => it.option.selected);
      mark(next(at < 0 ? 0 : at, 1), true);
    }
    function place() {
      if (!pop) return;
      const r = button.getBoundingClientRect(), below = innerHeight - r.bottom - 8, above = r.top - 8;
      if (r.bottom < 0 || r.top > innerHeight) return close();
      pop.style.minWidth = r.width + "px";
      pop.style.maxHeight = "";
      const h = pop.offsetHeight, up = h > below && above > below;
      pop.style.maxHeight = Math.min(h, up ? above : below, 352) + "px";
      pop.dataset.side = up ? "top" : "bottom";
      pop.style.left = Math.round(Math.max(4, Math.min(r.left, root.clientWidth - pop.offsetWidth - 4))) + "px";
      pop.style.top = Math.round(up ? r.top - pop.offsetHeight - 4 : r.bottom + 4) + "px";
    }
    const outside = (e) => { if (!pop.contains(e.target) && !button.contains(e.target)) close(); };
    const moved = (e) => { if (!pop.contains(e.target)) place(); };
    function open() {
      if (pop || button.disabled) return;
      list = el("div", { class: "koc-options", role: "listbox", id, ...naming });
      const many = [...native.options].filter((o) => !o.hidden).length > 12;
      search = many ? el("input", { type: "text", role: "combobox", "aria-expanded": "true", "aria-controls": id, "aria-label": "Search in the list", placeholder: "Search", autocomplete: "off", spellcheck: "false", oninput: () => { fill(); place(); }, onkeydown: keys }) : null;
      pop = el("div", { class: "koc-popup" }, search && el("div", { class: "koc-popup__find" }, icon("search"), search), list);
      /* The focus stays on the button or in the search box. */
      pop.addEventListener("pointerdown", (e) => { if (e.target !== search) e.preventDefault(); });
      pop.addEventListener("mousedown", (e) => { if (e.target !== search) e.preventDefault(); });
      (button.closest("dialog, main") || document.body).append(pop);
      button.setAttribute("aria-expanded", "true");
      fill(); place(); fill();
      if (search) { search.focus({ preventScroll: true }); search.addEventListener("blur", () => close()); }
      document.addEventListener("pointerdown", outside, true);
      document.addEventListener("scroll", moved, true);
      addEventListener("resize", place);
    }
    function close(back) {
      if (!pop) return;
      const p = pop;
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("scroll", moved, true);
      removeEventListener("resize", place);
      pop = null; active = -1;
      button.setAttribute("aria-expanded", "false"); button.removeAttribute("aria-activedescendant");
      if (back) button.focus({ preventScroll: true });
      search = null;
      p.remove();
    }
    function choose(o) {
      const change = !o.selected;
      close(true);
      if (!change) return;
      native.selectedIndex = o.index;
      native.dispatchEvent(new Event("input", { bubbles: true }));
      native.dispatchEvent(new Event("change", { bubbles: true }));
    }
    function keys(e) {
      if (e.ctrlKey || e.metaKey || (e.altKey && !e.key.startsWith("Arrow"))) return;
      const letter = e.key.length === 1 && e.key !== " ";
      if (!pop) {
        if (!["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key) && !letter) return;
        e.preventDefault(); open();
        if (!letter || !pop) return;
        if (search) { search.value = e.key; fill(); place(); return; }
      }
      const last = items.length - 1;
      const to = { ArrowDown: () => mark(next(Math.min(last, active + 1), 1), true), ArrowUp: () => mark(next(Math.max(0, active - 1), -1), true), PageDown: () => mark(next(Math.min(last, active + 8), -1), true), PageUp: () => mark(next(Math.max(0, active - 8), 1), true),
        Home: !search && (() => mark(next(0, 1), true)), End: !search && (() => mark(next(last, -1), true)),
        Enter: () => { if (items[active]) choose(items[active].option); }, " ": !search && (() => { if (items[active]) choose(items[active].option); }),
        Escape: () => { e.stopPropagation(); close(true); } }[e.key];
      if (to) { e.preventDefault(); to(); }
      else if (e.key === "Tab") close(true);
      else if (letter && !search) {
        /* Type the first letters of an option to go to it. The same letter again goes to the next one. */
        e.preventDefault(); clearTimeout(typing); typing = setTimeout(() => { typed = ""; }, 700);
        typed += e.key.toLowerCase();
        const same = [...typed].every((l) => l === typed[0]), word = same ? typed[0] : typed, from = same ? active + 1 : Math.max(0, active);
        const order = items.map((_, i) => (i + from) % items.length), hit = order.find((i) => !items[i].option.disabled && name(items[i].option).toLowerCase().startsWith(word));
        if (hit !== undefined) mark(hit, true);
      }
    }
    button.addEventListener("click", () => (pop ? close(true) : open()));
    button.addEventListener("keydown", keys);
    button.addEventListener("blur", () => { if (pop && !search) close(); });

    /* A click on the label, or a change by a script, must also change the button. */
    native.addEventListener("focus", () => button.focus());
    native.addEventListener("change", draw);
    if (native.form) native.form.addEventListener("reset", () => setTimeout(draw));
    for (const p of ["value", "selectedIndex"]) {
      const d = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, p);
      Object.defineProperty(native, p, { configurable: true, get() { return d.get.call(this); }, set(v) { d.set.call(this, v); draw(); } });
    }
    new MutationObserver(draw).observe(native, { childList: true, subtree: true, characterData: true, attributes: true });
    draw();
  }

  /** Give the KOC style to the controls of the page, and to each control that a script adds later. */
  function upgrade() {
    const all = (n) => { if (n.matches("select")) select(n); if (n.matches("[title]")) takeTitle(n); n.querySelectorAll("select").forEach(select); n.querySelectorAll("[title]").forEach(takeTitle); };
    all(document.body);
    new MutationObserver((list) => list.forEach((m) => { if (m.type === "attributes") takeTitle(m.target); else m.addedNodes.forEach((n) => { if (n.nodeType === 1 && n.isConnected) all(n); }); }))
      .observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["title"] });
  }

  /* ── Links, pins and recent ────────────────────────────────── */

  const PLATFORM = {
    "power-bi": { icon: "chart-column-big", name: "Power BI", open: "shell" },
    html: { icon: "layout-dashboard", name: "Dashboard", open: "shell" },
    app: { icon: "layout-dashboard", name: "Application", open: "page" },
    sharepoint: { icon: "file-stack", name: "SharePoint", open: "tab" },
    "web-app": { icon: "app-window", name: "Web app", open: "tab" },
  };
  const platform = (link) => PLATFORM[link.platform] || PLATFORM["web-app"];
  /** Where a link opens: "shell" (the middle of the portal), "page" (it has the shell already) or "tab". */
  function place(link) {
    const all = DATA.portal.openIn;
    /* No address: the middle shows a message. */
    if (!link.href) return "shell";
    if (link.open) return link.open;
    if (link.platform === "app") return "page";
    /* The older setting was one word for all the links. */
    if (typeof all === "string") return all === "tab" || link.platform === "web-app" ? "tab" : "shell";
    return (all && all[link.platform]) || platform(link).open;
  }
  const LINKS = new Map();
  DATA.categories.forEach((c) => c.links.forEach((l) => {
    /* One application with many screens: the category has the address of the application, each link has its screen. */
    if ("base" in c) l.href = c.base ? c.base + l.href : "";
    if (c.open && !l.open) l.open = c.open;
    LINKS.set(l.id, { link: l, category: c });
  }));
  const known = (ids) => (Array.isArray(ids) ? ids.filter((id) => LINKS.has(id)) : []);
  const pinned = () => known(store.get("pinned", DATA.portal.defaultPins || [])).slice(0, 6);
  const recent = () => known(store.get("recent", [])).filter((id) => !pinned().includes(id));
  const changed = () => document.dispatchEvent(new Event("koc:links"));
  /* Six is one row on the home page. More than that is a second menu. */
  const MAX_PINS = 6;
  function setPins(ids) { store.set("pinned", ids); changed(); }
  function togglePin(id) {
    const p = pinned();
    if (p.includes(id)) setPins(p.filter((x) => x !== id));
    else if (p.length >= MAX_PINS) toast(`You can pin ${MAX_PINS} dashboards. Remove one first.`);
    else setPins([...p, id]);
  }
  function opened(id) {
    store.set("recent", [id, ...known(store.get("recent", [])).filter((x) => x !== id)].slice(0, 5));
    changed();
  }
  window.addEventListener("storage", (e) => {
    if (!e.key || !e.key.startsWith("koc-portal:")) return;
    /* A dashboard in the shell, and the other open tabs, use the same theme. */
    if (e.key === "koc-portal:links") { readLinks(); drawRail(); }
    else if (e.key === "koc-portal:dark") { setTheme(store.get("dark", false)); document.dispatchEvent(new Event("koc:display")); } else changed();
  });

  /** A web address, or a page of this site such as "my-dashboard.html". All other addresses, such as javascript:, become "#". */
  function safeUrl(href) {
    try { return href && ["http:", "https:", location.protocol].includes(new URL(href, location.href).protocol) ? href : "#"; } catch { return "#"; }
  }
  /* The home page is also the shell: index.html?open=ID shows a dashboard in its middle.
     go is set on that page only. It changes the middle, and the page does not load again. */
  let go = null, current = "";
  const homeUrl = () => (go ? location.href.split(/[?#]/)[0] : DATA.portal.homePage || "index.html");
  const plain = (e) => !e.button && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey;

  /** A link to a dashboard. */
  function dashboardLink(link, className, ...children) {
    const p = platform(link), at = place(link), tab = at === "tab";
    return el("a", {
      class: className,
      href: at === "shell" ? homeUrl() + "?open=" + encodeURIComponent(link.id) : safeUrl(link.href),
      target: tab ? "_blank" : framed ? "_top" : null,
      rel: tab ? "noopener noreferrer" : null,
      title: link.label,
      onclick: (e) => { if (at === "shell" && go && plain(e)) { e.preventDefault(); go(link.id); } else opened(link.id); },
      onauxclick: (e) => { if (e.button === 1) opened(link.id); },
    }, children.length ? children : [icon(p.icon), el("span", {}, link.label)], sr(` (${p.name}${tab ? ", opens in a new tab" : ""})`));
  }
  function linkRow(link) {
    const on = pinned().includes(link.id);
    const a = dashboardLink(link, "koc-sidebar__link");
    a.dataset.link = link.id;
    if (link.id === current) a.setAttribute("aria-current", "page");
    return el("li", { class: "koc-link-row" }, a,
      el("button", { type: "button", class: "koc-pin", "data-pin": link.id, "aria-pressed": String(on), "aria-label": (on ? "Unpin " : "Pin ") + link.label, title: on ? "Unpin" : "Pin", onclick: () => togglePin(link.id) }, icon("pin")));
  }
  /* Keep each pin button correct, without a redraw that would move the focus. */
  document.addEventListener("koc:links", () => {
    const p = pinned();
    document.querySelectorAll("[data-pin]").forEach((b) => {
      const on = p.includes(b.dataset.pin);
      b.setAttribute("aria-pressed", String(on));
      b.title = on ? "Unpin" : "Pin";
      b.setAttribute("aria-label", (on ? "Unpin " : "Pin ") + LINKS.get(b.dataset.pin).link.label);
    });
  });

  /* ── Sidebar ───────────────────────────────────────────────── */

  /** foldable: the user can close it to a rail. The rail on the home page is always closed. */
  function sidebar() {
    const parts = DATA.categories.map((c) => {
      const id = "koc-nav-" + c.id;
      const sub = el("ul", { id, class: "koc-sidebar__sub", hidden: true }, c.links.map((l) => linkRow(l)));
      const button = el("button", {
        type: "button", class: "koc-sidebar__row", "aria-expanded": "false", "aria-controls": id, title: c.name, "aria-label": c.name, onclick: () => unfold(sub.hidden ? c : null),
      }, icon(c.icon), el("span", {}, c.name), icon("chevron-right", "koc-sidebar__chevron"));
      return { c, sub, button };
    });
    const rows = parts.map((p) => el("li", {}, p.button, p.sub));
    /* One category open at a time, so the list stays short. */
    function unfold(c) { parts.forEach((p) => { p.sub.hidden = p.c !== c; p.button.setAttribute("aria-expanded", String(p.c === c)); }); }
    /* The sidebar shows where the user is. */
    function mark() {
      const hit = LINKS.get(current);
      parts.forEach((p) => p.button.toggleAttribute("data-here", !!hit && hit.category === p.c));
      bar.querySelectorAll("[data-link]").forEach((a) => { if (a.dataset.link === current) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
      unfold(hit ? hit.category : null);
    }
    const more = el("div", { class: "koc-sidebar__more-wrap" });
    const drawMore = () => {
      const focusId = more.contains(document.activeElement) && document.activeElement.dataset.pin;
      const block = (title, ids, extra) => ids.length > 0 && el("section", { "aria-label": title },
        el("h2", { class: "koc-sidebar__title koc-sidebar__more" }, title, extra),
        el("ul", { class: "koc-sidebar__more" }, ids.map((id) => linkRow(LINKS.get(id).link))));
      more.replaceChildren(...[block("Pinned", pinned()), block("Recent", recent(), el("button", { type: "button", onclick: () => { store.set("recent", []); changed(); } }, "Clear", sr(" recent dashboards")))].filter(Boolean));
      if (focusId) { const b = more.querySelector(`[data-pin="${CSS.escape(focusId)}"]`) || bar.querySelector(".koc-sidebar__row"); if (b) b.focus(); }
    };
    const toggle = el("button", { type: "button", class: "koc-icon-button koc-sidebar__toggle", onclick: () => foldSidebar() }, icon("pin"), sr("Pin the sidebar"));
    const bar = el("aside", { class: "koc-sidebar", id: "koc-sidebar", "aria-label": "Dashboards and tools" },
      el("div", { class: "koc-sidebar__top" },
        el("a", { class: "koc-sidebar__brand", "aria-label": `${DATA.portal.name || "Portal"} ${DATA.portal.company || ""}, home page`, href: homeUrl(), onclick: goHome }, emblem(),
          el("span", {}, el("b", {}, DATA.portal.name || ""), " ", el("small", {}, DATA.portal.company || ""))), toggle),
      el("div", { class: "koc-sidebar__body" },
        el("button", { type: "button", class: "koc-sidebar__row koc-sidebar__find", title: "Find a dashboard", "aria-label": "Find a dashboard Ctrl K", onclick: () => openFind() }, icon("search"), el("span", {}, "Find a dashboard"), " ", el("kbd", { "aria-hidden": "true" }, "Ctrl K")),
        el("nav", { "aria-label": "Dashboards and tools" }, el("ul", {}, rows)), more));
    document.addEventListener("koc:links", drawMore);
    drawMore();
    const draw = () => { const closed = railed(); toggle.title = (closed ? "Pin the sidebar" : "Unpin the sidebar") + " (Ctrl+B)"; toggle.setAttribute("aria-pressed", String(!closed)); };
    document.addEventListener("koc:sidebar", draw);
    document.addEventListener("koc:go", () => { bar.classList.remove("is-open"); mark(); });
    draw(); mark();
    hoverOpen(bar, () => railed() && wide.matches);
    return bar;
  }
  /** The name of the portal is a link to the home page. In the shell, only the middle changes. */
  function goHome(e) { if (go && plain(e)) { e.preventDefault(); go(""); } }

  /* The sidebar is open, or closed to a rail. The rail opens over the page on hover. The landing page always has the rail. */
  const wide = matchMedia("(min-width: 60.01rem)");
  const landing = () => !!go && !current;
  const railed = () => "rail" in root.dataset;
  const barred = () => root.dataset.links === "bar";
  function drawRail() { root.toggleAttribute("data-rail", !barred() && (landing() || root.dataset.sidebar === "closed")); document.dispatchEvent(new Event("koc:sidebar")); }
  root.toggleAttribute("data-rail", !barred() && root.dataset.sidebar === "closed");
  function foldSidebar() {
    if (landing() || barred()) return;
    const bar = document.querySelector(".koc-sidebar"), inside = bar.contains(document.activeElement);
    root.dataset.sidebar = railed() ? "open" : "closed";
    store.set("sidebar", root.dataset.sidebar);
    drawRail();
    /* The buttons in a closed sidebar do not show, so the focus goes to the page. */
    if (inside && railed()) focusPage();
    bar.classList.remove("is-open");
  }
  /** The button in the top bar that moves the links between the sidebar and the bar at the bottom. */
  function linksButton() {
    const b = el("button", { type: "button", class: "koc-icon-button", "data-koc-links": true, onclick: () => {
      store.set("links", barred() ? "rail" : "bar");
      const draw = () => { readLinks(); drawRail(); };
      if (!document.startViewTransition || document.hidden) return draw();
      const t = document.startViewTransition(draw);
      [t.ready, t.finished, t.updateCallbackDone].forEach((x) => x.catch(() => {}));
    } });
    const draw = () => {
      b.replaceChildren(icon(barred() ? "panel-left" : "panel-bottom"), sr(barred() ? "Show the links in the sidebar" : "Show the links in a bar at the bottom"));
      b.title = barred() ? "Show the links in the sidebar" : "Show the links in a bar at the bottom";
    };
    document.addEventListener("koc:sidebar", draw);
    draw();
    return b;
  }
  function focusPage() { const m = document.querySelector("main"); if (m) { if (!m.hasAttribute("tabindex")) m.tabIndex = -1; m.focus({ preventScroll: true }); } }

  /** The rail: open on hover, on keyboard focus and on touch. Close on leave and on Escape. */
  function hoverOpen(bar, active) {
    let timer = 0;
    const set = (open, wait) => { clearTimeout(timer); timer = 0; if (!open || active()) timer = setTimeout(() => bar.classList.toggle("is-open", open && active()), wait); };
    document.addEventListener("koc:sidebar", () => clearTimeout(timer));
    bar.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") set(true, 60); });
    bar.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse" || !active()) return;
      if (bar.contains(document.activeElement)) document.activeElement.blur();
      set(false, 220);
    });
    bar.addEventListener("focusin", () => set(true, 0));
    bar.addEventListener("focusout", (e) => { if (active() && !bar.contains(e.relatedTarget) && !bar.matches(":hover")) set(false, 0); });
    bar.addEventListener("keydown", (e) => { if (e.key === "Escape" && active()) { document.activeElement.blur(); set(false, 0); } });
    document.addEventListener("pointerdown", (e) => { if (active() && e.pointerType !== "mouse" && !bar.contains(e.target)) set(false, 0); });
    /* The first touch on the closed rail opens it. It must not also open a category. */
    bar.addEventListener("click", (e) => { if (active() && !bar.classList.contains("is-open")) { e.preventDefault(); e.stopPropagation(); set(true, 0); } }, true);
  }

  function drawer(scope) {
    scope.querySelectorAll("[data-koc-menu]").forEach((b) => {
      b.classList.add("koc-menu-button");
      b.replaceChildren(icon("panel-left"), sr("Sidebar"));
      b.setAttribute("aria-expanded", "false");
      b.setAttribute("aria-controls", "koc-sidebar");
      b.title = "Open the sidebar";
      const scrim = el("button", { type: "button", class: "koc-scrim", "aria-label": "Close the menu", onclick: () => set(false) });
      function set(open) {
        document.body.classList.toggle("koc-drawer-open", open);
        b.setAttribute("aria-expanded", String(open));
        const bar = document.querySelector(".koc-sidebar");
        if (open && bar) { bar.classList.add("is-open"); bar.querySelector("a, button").focus(); } else b.focus();
      }
      /* Next to the sidebar, so that the sidebar is in front of it. */
      (document.querySelector(".koc-sidebar") || document.body.lastElementChild).after(scrim);
      const press = () => { if (wide.matches) foldSidebar(); else if (!barred()) set(!document.body.classList.contains("koc-drawer-open")); };
      b.addEventListener("click", press);
      /* e.code also works when the Arabic keyboard is active. */
      document.addEventListener("keydown", (e) => {
        if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.code === "KeyB" && !e.target.isContentEditable) { e.preventDefault(); press(); }
      });
      document.addEventListener("koc:go", () => { document.body.classList.remove("koc-drawer-open"); b.setAttribute("aria-expanded", "false"); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && document.body.classList.contains("koc-drawer-open")) set(false); });
    });
  }

  /* ── Find window (Ctrl+K) ──────────────────────────────────── */

  let find;
  /** With onPick, the window adds a dashboard to "My dashboards" in place of opening it. */
  function openFind(onPick) {
    const pick = typeof onPick === "function" ? onPick : null;
    if (!find) {
      let active = 0;
      const list = el("div", { class: "koc-find__list", role: "listbox", id: "koc-find-list", "aria-label": "Results" });
      const input = el("input", { type: "text", role: "combobox", "aria-expanded": "true", "aria-controls": "koc-find-list", "aria-label": "Find a dashboard", placeholder: "Find a dashboard", autocomplete: "off", spellcheck: "false" });
      const count = el("p", { class: "koc-sr", "aria-live": "polite" });
      const items = () => [...list.querySelectorAll(".koc-find__item")];
      const mark = (scroll) => {
        const all = items();
        all.forEach((a, i) => a.setAttribute("aria-selected", String(i === active)));
        if (!all[active]) { input.removeAttribute("aria-activedescendant"); return; }
        input.setAttribute("aria-activedescendant", all[active].id);
        if (scroll) { if (active === 0) list.scrollTop = 0; else all[active].scrollIntoView({ block: "nearest" }); }
      };
      const row = (id) => {
        const { link } = LINKS.get(id), face = [icon(platform(link).icon), el("span", {}, link.label)];
        const a = find.pick ? el("button", { type: "button", class: "koc-find__item" }, face) : dashboardLink(link, "koc-find__item", face);
        a.setAttribute("role", "option"); a.tabIndex = -1;
        a.addEventListener("click", () => { const done = find.pick; find.close(); if (done) done(id); });
        /* The pointer and the arrow keys move the same highlight. */
        a.addEventListener("pointermove", (e) => { if (!e.movementX && !e.movementY) return; const n = items().indexOf(a); if (n !== active) { active = n; mark(); } });
        return a;
      };
      const draw = () => {
        const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
        const match = ({ link, category }) => { const t = (link.label + " " + category.name + " " + (PLATFORM[link.platform] || {}).name).toLowerCase(); return words.every((w) => t.includes(w)); };
        /* One group for each category. Before the user types, the pinned and the recent links are first. */
        const groups = DATA.categories.map((c) => ({ name: c.name, ids: c.links.filter((link) => match({ link, category: c }) && !(find.pick && pinned().includes(link.id))).map((l) => l.id) }));
        const total = groups.reduce((n, g) => n + g.ids.length, 0);
        if (!words.length && !find.pick) groups.unshift({ name: "My dashboards", ids: pinned() }, { name: "Recent", ids: recent() });
        active = 0;
        list.replaceChildren(...groups.filter((g) => g.ids.length).map((g, i) => el("div", { class: "koc-find__group", role: "group", "aria-labelledby": "koc-find-group-" + i },
          el("div", { class: "koc-find__label", id: "koc-find-group-" + i }, g.name), g.ids.map(row))));
        items().forEach((a, i) => { a.id = "koc-find-" + i; });
        if (!total) list.append(el("div", { class: "koc-empty" }, el("strong", {}, "No dashboard found"), "Try a different word."));
        count.textContent = total + (total === 1 ? " dashboard" : " dashboards");
        mark(true);
      };
      input.addEventListener("input", draw);
      input.addEventListener("keydown", (e) => {
        const all = items();
        if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (all.length) active = (active + (e.key === "ArrowDown" ? 1 : -1) + all.length) % all.length; mark(true); }
        else if (e.key === "Enter" && all[active]) { e.preventDefault(); all[active].click(); }
      });
      find = el("dialog", { class: "koc-find", "aria-label": "Find a dashboard", onclick: (e) => { if (e.target === find) find.close(); } },
        el("div", { class: "koc-find__box" }, icon("search"), input, el("button", { type: "button", class: "koc-icon-button", onclick: () => find.close() }, icon("x"), sr("Close"))), list, count);
      find.reset = () => {
        const name = find.pick ? "Add a dashboard" : "Find a dashboard";
        find.setAttribute("aria-label", name); input.setAttribute("aria-label", name); input.placeholder = name;
        input.value = ""; draw(); input.focus();
      };
      document.body.append(find);
    }
    /* When the search box of the home page is in view, the list opens from that box. If not, it opens in the centre. */
    const box = document.querySelector(".koc-topbar__find"), at = box && box.getBoundingClientRect();
    const attach = !pick && at && at.top >= 0 && at.bottom <= innerHeight && innerWidth > 960;
    find.classList.toggle("is-attached", !!attach);
    find.style.top = attach ? at.top + "px" : "";
    find.style.right = attach ? document.documentElement.clientWidth - at.right + "px" : "";
    find.pick = pick;
    if (!find.open) find.showModal();
    find.reset();
  }
  /* e.code also works when the Arabic keyboard is active. */
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.code === "KeyK" || e.key.toLowerCase() === "k")) { e.preventDefault(); openFind(); }
  });

  /* ── KPI cards ─────────────────────────────────────────────── */

  const STATUS = { good: ["circle-check", "On target"], watch: ["triangle-alert", "Close to target"], poor: ["octagon-x", "Off target"] };

  function sparkline(values, className) {
    const min = Math.min(...values), span = Math.max(...values) - min || 1;
    const pts = values.map((v, i) => `${((i / (values.length - 1)) * 100).toFixed(1)},${(26 - ((v - min) / span) * 24).toFixed(1)}`).join(" ");
    const s = svg("svg", { viewBox: "0 0 100 28", preserveAspectRatio: "none", "aria-hidden": "true", class: className || "koc-kpi__trend" });
    s.append(svg("polyline", { points: pts, fill: "none", stroke: "currentColor", "stroke-width": 1.5, "stroke-linejoin": "round", "stroke-linecap": "round", "vector-effect": "non-scaling-stroke" }));
    /* A point on the line. A line of no length with round ends stays a circle when the picture is stretched. */
    const dot = svg("path", { stroke: "currentColor", "stroke-width": 7, "stroke-linecap": "round", "vector-effect": "non-scaling-stroke", visibility: "hidden" });
    s.append(dot);
    s.mark = (i) => { dot.setAttribute("visibility", i < 0 ? "hidden" : "visible"); if (i >= 0) dot.setAttribute("d", `M${pts.split(" ")[i].replace(",", " ")}h0`); };
    return s;
  }
  /** Hover on the small line of a figure: the card shows the value at that point. trendLabels gives a name to each point. */
  function trendTip(node, line, k) {
    const n = k.trend.length, text = (v) => number(v, k.decimals) + (k.unit ? (k.unit === "%" ? "%" : " " + k.unit) : "");
    tip(node, (e) => {
      const r = line.getBoundingClientRect(), near = 10;
      if (e.clientX < r.left - near || e.clientX > r.right + near || e.clientY < r.top - near || e.clientY > r.bottom + near) { line.mark(-1); return null; }
      const i = Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width) * (n - 1))));
      line.mark(i);
      const name = (j) => (k.trendLabels ? k.trendLabels[j] : j === n - 1 ? "Latest value" : `Value ${j + 1} of ${n}`);
      return { title: k.label, rows: [{ color: "var(--primary)", name: name(i), value: text(k.trend[i]) }, i < n - 1 && { name: name(n - 1), value: text(k.trend[n - 1]) }] };
    }, () => line.mark(-1));
    return node;
  }
  /** The change from the period before. good: true, false, or null when a change is not good or bad. */
  function change(c) {
    const tone = c.good === true ? " koc-change--good" : c.good === false ? " koc-change--poor" : "";
    return el("p", { class: "koc-change" + tone }, icon(c.value > 0 ? "trending-up" : "trending-down"),
      el("b", {}, (c.value > 0 ? "+" : "−") + Math.abs(c.value) + (c.unit || "")), " ", el("span", {}, c.text));
  }
  /** KOC.kpiCard({ label, value, decimals, unit, status, trend, note, change, detail }) */
  function kpiCard(k) {
    const s = STATUS[k.status], line = k.trend && k.trend.length > 1 && sparkline(k.trend);
    const card = el("li", { class: "koc-kpi" },
      el("p", { class: "koc-kpi__label" }, k.detail ? el("a", { href: "#koc-detail-" + k.detail }, k.label, sr(", see the detail")) : k.label),
      el("p", { class: "koc-kpi__value" }, number(k.value, k.decimals), k.unit && el("span", { class: "koc-kpi__unit" }, k.unit)),
      line || el("span"),
      k.change ? change(k.change) : el("p", { class: "koc-kpi__status" + (s ? " koc-kpi__status--" + k.status : "") }, s ? [icon(s[0]), s[1]] : k.note || ""));
    return line ? trendTip(card, line, k) : card;
  }

  /* ── Charts ────────────────────────────────────────────────── */

  const COLORS = [1, 2, 3, 4, 5].map((i) => `var(--chart-${i})`);
  function ticks(max, min) {
    const raw = (max - min) / 4 || 1, pow = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw);
    const out = [];
    for (let v = Math.floor(min / step) * step; ; v += step) { out.push(+v.toFixed(6)); if (v >= max) break; }
    return out;
  }

  /**
   * KOC.chart(element, {
   *   type: "line" | "bar" | "stacked" | "hbar",
   *   title: "Drilling NPT by month",       read by a screen reader
   *   labels: ["Apr", "May"],
   *   series: [{ name: "New wells", values: [10, 12] }],   five series maximum
   *   unit: "%", decimals: 1,
   *   target: { value: 15, name: "Target" }                optional, not for "hbar"
   *   min: 0, max: 100      limits of the axis
   *   signed: true          write + and − (for a change against a standard)
   *   values: true          write the value on each bar ("bar" with one series)
   *   toDate: 11            from this index the line is dashed: the period is not complete
   *   tops: { name, unit, values }            a number above each column ("stacked")
   *   line: { name, values, toDate }          a line on the same axis ("stacked")
   *   In one series, color: "step-1" to "step-6" is one blue from light to dark, for
   *   periods in order. "none" is grey. negative: "3" (red) is the colour of a value below zero.
   * })
   */
  function chart(host, c) {
    const series = c.series.slice(0, 6), n = c.labels.length;
    const paint = (j) => (series[j].color ? `var(--chart-${series[j].color})` : COLORS[j] || "var(--chart-none)");
    const plain = (v, d) => (c.signed ? (v > 0 ? "+" : v < 0 ? "−" : "") + number(Math.abs(v), d) : number(v, d));
    const fmt = (v) => (v === null || v === undefined ? "No data" : plain(v, c.decimals) + (c.unit ? (c.unit === "%" ? "%" : " " + c.unit) : ""));
    /* The numbers that go with the series: a total above a column, a line, a target. */
    const extra = [];
    if (c.tops) extra.push({ name: c.tops.name, text: (i) => number(c.tops.values[i]) + (c.tops.unit || "") });
    if (c.line) extra.push({ name: c.line.name, text: (i) => fmt(c.line.values[i]) });
    if (c.target) extra.push({ name: c.target.name, text: () => fmt(c.target.value) });
    host.classList.add("koc-chart");
    const plot = el("div", { class: "koc-chart__plot" });
    if (c.height) plot.style.height = c.height + "px";
    const live = el("p", { class: "koc-sr", "aria-live": "polite" });
    const parts = [];
    if (series.length > 1) parts.push(el("ul", { class: "koc-chart__legend" }, series.map((s, i) => el("li", {}, key(paint(i), c.type === "line"), s.name)), c.line && el("li", {}, key("var(--foreground)", true), c.line.name)));
    parts.push(plot, live);
    parts.push(el("details", { class: "koc-chart__data" }, el("summary", {}, "Show the numbers"), el("div", { class: "koc-table-wrap" }, el("table", { class: "koc-table" },
      el("thead", {}, el("tr", {}, el("th", { scope: "col" }, sr("Item")), series.map((s) => el("th", { scope: "col", class: "koc-num" }, s.name)), extra.map((x) => el("th", { scope: "col", class: "koc-num" }, x.name)))),
      el("tbody", {}, c.labels.map((l, i) => el("tr", {}, el("th", { scope: "row" }, l), series.map((s) => el("td", { class: "koc-num" }, fmt(s.values[i]))), extra.map((x) => el("td", { class: "koc-num" }, x.text(i))))))))));
    host.replaceChildren(...parts);

    let active = -1, place = () => {};
    const off = () => { active = -1; place(-1); };
    /** Show the values at i. The card goes to the point x, y of the window. */
    function show(i, x, y) {
      const data = i === active ? null : { title: c.labels[i], rows: [...series.map((q, j) => ({ color: paint(j), line: c.type === "line", name: q.name, value: fmt(q.values[i]) })), ...extra.map((q) => ({ name: q.name, value: q.text(i) }))] };
      if (data) { active = i; place(i); }
      hover.show(host, data, x, y, off);
    }

    function draw() {
      const W = plot.clientWidth, H = plot.clientHeight;
      if (!W || !H) return;
      const horizontal = c.type === "hbar", stacked = c.type === "stacked";
      const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", tabindex: "0", "aria-label": `${c.title || "Chart"}. Use the arrow keys to read the values.` });
      const totals = c.labels.map((_, i) => series.reduce((t, x) => t + (x.values[i] || 0), 0));
      const all = (stacked ? totals : series.flatMap((x) => x.values.filter((v) => v !== null && v !== undefined))).concat(c.target && !horizontal ? [c.target.value] : []);
      const bars = c.type !== "line";
      let lo = Math.min(...all), hi = Math.max(...all);
      if (bars || lo >= 0 && lo < (hi - lo) * 2) lo = Math.min(0, lo);
      if (bars && hi < 0) hi = 0;
      if (c.min !== undefined) lo = c.min;
      if (c.max !== undefined) hi = c.max;
      const tk = ticks(hi, lo), t0 = tk[0], t1 = tk[tk.length - 1];
      const text = (x, y, str, attrs) => { const t = svg("text", { x, y, ...attrs }, str); s.append(t); return t; };
      const boxes = [];

      if (horizontal) {
        /* Measure the names first, so that a long name is never cut. */
        plot.replaceChildren(s);
        const names = c.labels.map((l) => text(0, 0, l, {}));
        const left = Math.min(W * 0.55, Math.max(...names.map((t) => t.getBBox().width)) + 12);
        names.forEach((t, i) => { let k = c.labels[i].length; while (t.getBBox().width > left - 10 && k > 3) t.textContent = c.labels[i].slice(0, --k).trim() + "…"; });
        const right = 60, band = H / n, bh = Math.min(20, (band * 0.7) / series.length);
        const x = (v) => left + ((v - t0) / (t1 - t0)) * (W - left - right);
        s.append(svg("line", { class: "is-grid", x1: x(0), x2: x(0), y1: 0, y2: H }));
        c.labels.forEach((l, i) => {
          const top = band * i + (band - bh * series.length) / 2;
          names[i].setAttribute("x", left - 10); names[i].setAttribute("y", band * (i + 0.5) + 4); names[i].setAttribute("text-anchor", "end");
          const g = svg("g", {});
          series.forEach((q, j) => {
            const v = q.values[i]; if (v === null || v === undefined) return;
            g.append(svg("path", { d: barPath(x(0), top + bh * j + 1, x(v) - x(0), bh - 2, true), fill: paint(j) }));
            text(x(Math.max(0, v)) + 6, top + bh * j + bh / 2 + 4, fmt(v), { class: "is-value" });
          });
          s.append(g); boxes.push({ g, x: x(Math.max(0, ...series.map((q) => q.values[i] || 0))) + 52, y: top });
        });
      } else {
        const pad = { l: 40, r: c.type === "line" ? 50 : 8, t: c.tops ? 24 : 16, b: 24 };
        const y = (v) => H - pad.b - ((v - t0) / (t1 - t0)) * (H - pad.t - pad.b);
        const band = (W - pad.l - pad.r) / (bars ? n : Math.max(1, n - 1));
        const x = (i) => pad.l + band * (bars ? i + 0.5 : i);
        const dec = tk.some((v) => v % 1) ? 1 : 0;
        tk.forEach((v) => { s.append(svg("line", { class: v === 0 && t0 < 0 ? "is-zero" : "is-grid", x1: pad.l, x2: W - pad.r, y1: y(v), y2: y(v) })); text(pad.l - 8, y(v) + 4, plain(v, dec) + (c.unit === "%" ? "%" : ""), { "text-anchor": "end" }); });
        const every = Math.ceil((n * Math.max(40, Math.max(...c.labels.map((l) => l.length)) * 5.6 + 8)) / (W - pad.l - pad.r));
        c.labels.forEach((l, i) => { if ((n - 1 - i) % every === 0) text(x(i), H - 6, l, { "text-anchor": "middle" }); });
        /* One line. From the index toDate it is dashed. */
        const trace = (values, stroke, toDate, width) => {
          const cut = toDate === undefined ? n : toDate, d = ["", ""];
          let pen = false;
          values.forEach((v, i) => {
            if (v === null || v === undefined) { pen = false; return; }
            const p = `${x(i)} ${y(v)}`;
            if (i < cut) d[0] += (pen ? "L" : "M") + p;
            else { if (!d[1] && pen) d[1] = `M${x(i - 1)} ${y(values[i - 1])}`; d[1] += (pen ? "L" : "M") + p; }
            pen = true;
          });
          d.forEach((path, k) => path && s.append(svg("path", { d: path, fill: "none", stroke, "stroke-width": width || 2, "stroke-linejoin": "round", "stroke-linecap": "round", ...(k ? { "stroke-dasharray": "5 5" } : {}) })));
        };
        const cross = svg("line", { class: "is-cross", y1: pad.t, y2: H - pad.b, visibility: "hidden" }), dots = svg("g", {});
        if (bars) {
          const count = stacked ? 1 : series.length, bw = Math.min(24, (band * 0.72) / count);
          c.labels.forEach((l, i) => {
            const g = svg("g", {}); let base = 0;
            const last = series.reduce((m, q, j) => (q.values[i] ? j : m), 0);
            series.forEach((q, j) => {
              const v = q.values[i]; if (!v) return;
              const left = x(i) - (bw * count) / 2 + (stacked ? 0 : bw * j);
              const from = y(base), to = y(base + v);
              g.append(svg("path", { d: barPath(left + 1, from - (stacked && base ? 2 : 0), Math.max(1, bw - 2), to - from + (stacked && base ? 2 : 0), false, stacked && j !== last), fill: v < 0 && q.negative ? `var(--chart-${q.negative})` : paint(j) }));
              if (stacked) base += v;
              if (c.values && series.length === 1) text(x(i), v < 0 ? to + 13 : to - 6, fmt(v), { class: "is-value", "text-anchor": "middle" });
            });
            if (c.tops && (band > 27 || (n - 1 - i) % 2 === 0)) text(x(i), pad.t - 9, number(c.tops.values[i]) + (c.tops.unit || ""), { class: "is-value", "text-anchor": "middle" });
            s.append(g); boxes.push({ g, x: x(i), y: y(stacked ? totals[i] : Math.max(0, ...series.map((q) => q.values[i] || 0))) });
          });
          if (c.line) { trace(c.line.values, "var(--card)", undefined, 5); trace(c.line.values, "var(--foreground)", c.line.toDate); }
        } else s.append(cross);
        if (c.target) {
          s.append(svg("line", { class: "is-target", x1: pad.l, x2: W - pad.r, y1: y(c.target.value), y2: y(c.target.value) }));
          text(pad.l + 4, y(c.target.value) - 6, `${c.target.name} ${fmt(c.target.value)}`, {});
        }
        if (!bars) {
          const ends = [];
          series.forEach((q, j) => {
            trace(q.values, paint(j), c.toDate, /chart-4\)/.test(paint(j)) ? 2.75 : 2); /* yellow is pale on white, so its line is thicker */
            let e = q.values.length - 1; while (e >= 0 && (q.values[e] === null || q.values[e] === undefined)) e--;
            if (e < 0) return;
            s.append(svg("circle", { cx: x(e), cy: y(q.values[e]), r: 4, fill: paint(j), stroke: "var(--card)", "stroke-width": 2 }));
            if (ends.every((p) => Math.abs(p - y(q.values[e])) > 14)) { ends.push(y(q.values[e])); text(x(e) + 9, y(q.values[e]) + 4, fmt(q.values[e]), { class: "is-value" }); }
          });
          c.labels.forEach((_, i) => boxes.push({ x: x(i), y: pad.t }));
          boxes.cross = cross;
          s.append(dots);
          boxes.dots = (i) => dots.replaceChildren(...series.flatMap((q, j) => { const v = q.values[i]; return v === null || v === undefined ? [] : [svg("circle", { cx: x(i), cy: y(v), r: 4.5, fill: paint(j), stroke: "var(--card)", "stroke-width": 2 })]; }));
        }
      }
      plot.replaceChildren(s);
      const near = (e) => {
        const r = s.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
        if (horizontal) return Math.max(0, Math.min(n - 1, Math.floor((py / H) * n)));
        return boxes.reduce((b, p, i) => (Math.abs(p.x - px) < Math.abs(boxes[b].x - px) ? i : b), 0);
      };
      const point = (e) => show(near(e), e.clientX, e.clientY);
      s.addEventListener("pointermove", point);
      s.addEventListener("pointerdown", point);
      s.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") hover.hide(host); });
      s.addEventListener("blur", () => hover.hide(host));
      s.addEventListener("keydown", (e) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (e.key === "Escape") return hover.hide(host);
        if (!step) return;
        e.preventDefault();
        const i = active < 0 ? (step > 0 ? 0 : n - 1) : (active + step + n) % n, r = s.getBoundingClientRect();
        show(i, r.left + boxes[i].x, r.top + boxes[i].y);
        live.textContent = `${c.labels[active]}: ${series.map((q) => `${series.length > 1 ? q.name + " " : ""}${fmt(q.values[active])}`).concat(extra.map((x) => `${x.name} ${x.text(active)}`)).join(", ")}`;
      });
      place = (i) => {
        boxes.forEach((b, j) => { if (b.g) b.g.style.opacity = i < 0 || i === j ? 1 : 0.45; });
        if (boxes.cross) { boxes.cross.setAttribute("visibility", i < 0 ? "hidden" : "visible"); if (i >= 0) { boxes.cross.setAttribute("x1", boxes[i].x); boxes.cross.setAttribute("x2", boxes[i].x); } }
        if (boxes.dots) boxes.dots(i);
      };
      if (active >= 0) place(active);
    }
    new ResizeObserver(draw).observe(plot);
    draw();
  }
  /** A bar with a round data end and a square base. */
  function barPath(x, y, w, h, horizontal, square) {
    if (horizontal) { const r = Math.min(4, Math.abs(w), h / 2), d = w < 0 ? -1 : 1; return `M${x} ${y}h${w - d * r}q${d * r} 0 ${d * r} ${r}v${h - 2 * r}q0 ${r} ${-d * r} ${r}h${-(w - d * r)}z`; }
    if (square) return `M${x} ${y}v${h}h${w}v${-h}z`;
    const r = Math.min(4, Math.abs(h), w / 2), d = h < 0 ? -1 : 1;
    return `M${x} ${y}v${h - d * r}q0 ${d * r} ${r} ${d * r}h${w - 2 * r}q${r} 0 ${r} ${-d * r}v${-(h - d * r)}z`;
  }

  /**
   * KOC.heat(element, {
   *   title: "NPT by group and area",
   *   name: "NPT", corner: "Group",          the name of the value and the title of the first column
   *   columns: ["NK", "SEK"],
   *   rows: [{ name: "DG NWK", values: [11, 0.6], total: 14.9 }],     null is "no data"
   *   totals: { name: "KOC", values: [13.2, 7.7], total: 12.3 },      optional, with a total for each row
   *   unit: "%", decimals: 1
   * })
   * A strong colour and a long bar are a high value. The totals have no colour, because they are not in the scale.
   */
  function heat(host, c) {
    const all = c.rows.flatMap((r) => r.values).filter((v) => v !== null && v !== undefined), top = Math.max(...all, 0) || 1, low = Math.min(...all, top);
    const unit = c.unit ? (c.unit === "%" ? "%" : " " + c.unit) : "", text = (v) => (v === null || v === undefined ? "–" : number(v, c.decimals) + unit);
    const T = c.totals, ends = c.rows.some((r) => r.total !== undefined), heads = [], sides = [];
    const light = (i, j) => { sides.forEach((n, k) => n.classList.toggle("is-on", k === i)); heads.forEach((n, k) => n.classList.toggle("is-on", k === j)); };
    const cell = (r, i, v, j) => {
      const none = v === null || v === undefined;
      const n = el("td", none ? { class: "is-none" } : {}, none ? [sr("No data"), el("span", { "aria-hidden": "true" }, "–")] : text(v), !none && el("i", { "aria-hidden": "true" }));
      if (!none) { n.style.setProperty("--heat", (4 + (Math.max(0, v) / top) * 44).toFixed(1) + "%"); n.style.setProperty("--bar", Math.max(0, v / top).toFixed(4)); }
      tip(n, (() => {
        const data = { title: `${r.name}, ${c.columns[j]}`, rows: [{ color: none ? null : "var(--chart-1)", name: c.name || c.title, value: none ? "No data" : text(v), on: true },
          r.total !== undefined && { name: `${r.name}, total`, value: text(r.total) }, T && { name: `${T.name}, ${c.columns[j]}`, value: text(T.values[j]) }, T && T.total !== undefined && { name: `${T.name}, total`, value: text(T.total) }] };
        return () => { light(i, j); return data; };
      })(), () => light(-1, -1));
      return n;
    };
    host.classList.add("koc-heat");
    host.replaceChildren(
      el("table", { "aria-label": c.title },
        el("thead", {}, el("tr", {}, el("th", { scope: "col" }, c.corner || ""), c.columns.map((h) => { const n = el("th", { scope: "col" }, h); heads.push(n); return n; }), ends && el("th", { scope: "col", class: "is-total" }, "Total"))),
        el("tbody", {}, c.rows.map((r, i) => { const h = el("th", { scope: "row" }, r.name); sides.push(h); return el("tr", {}, h, r.values.map((v, j) => cell(r, i, v, j)), ends && el("td", { class: "is-total" }, text(r.total))); })),
        T && el("tfoot", {}, el("tr", {}, el("th", { scope: "row" }, T.name), T.values.map((v) => el("td", {}, text(v))), ends && el("td", { class: "is-total" }, text(T.total))))),
      el("div", { class: "koc-heat__scale", "aria-hidden": "true" }, text(low), el("span", {}), text(top)));
  }

  /* ── Tables, tabs, dialogs, messages ───────────────────────── */

  function tables(scope) {
    scope.querySelectorAll("table[data-koc-table]").forEach((table) => {
      const body = table.tBodies[0];
      table.querySelectorAll("th[data-sort]").forEach((th) => {
        const b = el("button", { type: "button", class: "koc-table__sort" }, ...th.childNodes, icon("chevron-down"));
        th.append(b);
        b.addEventListener("click", () => {
          const up = th.getAttribute("aria-sort") !== "ascending", col = th.cellIndex;
          table.querySelectorAll("[aria-sort]").forEach((o) => o.removeAttribute("aria-sort"));
          th.setAttribute("aria-sort", up ? "ascending" : "descending");
          const read = (r) => { const cell = r.cells[col], t = cell.dataset.value || cell.textContent.trim(); return th.dataset.sort === "number" ? parseFloat(t.replace(/[^\d.-]/g, "")) || 0 : t; };
          [...body.rows].sort((p, q) => { const a = read(p), z = read(q); return (typeof a === "number" ? a - z : a.localeCompare(z, "en", { numeric: true })) * (up ? 1 : -1); }).forEach((r) => body.append(r));
        });
      });
    });
    const inputs = [...scope.querySelectorAll("[data-koc-filter]")];
    new Set(inputs.map((i) => i.dataset.kocFilter)).forEach((id) => {
      const table = document.getElementById(id), mine = inputs.filter((i) => i.dataset.kocFilter === id);
      if (!table) return;
      const none = el("div", { class: "koc-empty", hidden: true, role: "status" }, icon("inbox"), el("strong", {}, "No results"), "Change or clear the filters.");
      table.after(none);
      const run = () => {
        let shown = 0;
        [...table.tBodies[0].rows].forEach((r) => {
          const ok = mine.every((i) => { const q = i.value.trim().toLowerCase(); if (!q) return true; const col = i.dataset.column; const t = (col ? r.cells[+col] : r).textContent.trim().toLowerCase(); return i.tagName === "SELECT" ? t === q : t.includes(q); });
          r.hidden = !ok; if (ok) shown++;
        });
        none.hidden = shown > 0;
      };
      mine.forEach((i) => i.addEventListener("input", run));
    });
  }
  function tabs(scope) {
    scope.querySelectorAll("[data-koc-tabs]").forEach((list) => {
      const all = [...list.querySelectorAll('[role="tab"]')];
      const select = (t) => all.forEach((o) => { const on = o === t; o.setAttribute("aria-selected", String(on)); o.tabIndex = on ? 0 : -1; const p = document.getElementById(o.getAttribute("aria-controls")); if (p) p.hidden = !on; });
      all.forEach((t, i) => {
        t.addEventListener("click", () => select(t));
        t.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const next = all[(i + d + all.length) % all.length]; select(next); next.focus(); });
      });
      select(all.find((t) => t.getAttribute("aria-selected") === "true") || all[0]);
    });
  }
  function dialogs(scope) {
    scope.querySelectorAll("[data-koc-dialog]").forEach((b) => b.addEventListener("click", () => document.getElementById(b.dataset.kocDialog).showModal()));
  }
  let toasts;
  function toast(message) {
    if (!toasts) document.body.append((toasts = el("div", { class: "koc-toasts", role: "status" })));
    const t = el("div", { class: "koc-toast" }, message);
    toasts.append(t);
    setTimeout(() => t.remove(), 5000);
  }

  /* ── Home page ─────────────────────────────────────────────── */

  /** Fiscal year: 1 April to 31 March. */
  function fiscal(d) {
    const m = d.getMonth(), start = m >= 3 ? d.getFullYear() : d.getFullYear() - 1, q = Math.floor(((m + 9) % 12) / 3);
    return { quarter: `Q${q + 1} (${["April to June", "July to September", "October to December", "January to March"][q]})`, year: `Fiscal year ${start}–${start + 1}` };
  }

  /* ── My dashboards: the pinned links on the home page ──────── */

  const linkIcon = (l) => icon(l.icon || platform(l).icon);

  /* One row of tiles on the same columns as the KPI cards. "Edit" changes the row in its place:
     drag a tile to sort, select x to remove, select Add to add. There is no separate window. */
  function shortcuts() {
    let editing = false;
    const list = el("ul", { class: "koc-mine__list" });
    const hint = el("p", { class: "koc-mine__hint", id: "koc-mine-hint" });
    const button = el("button", { type: "button", class: "koc-mine__edit", onclick: () => edit(!editing) });
    const live = el("p", { class: "koc-sr", "aria-live": "assertive" });
    const box = el("section", { class: "koc-mine", "aria-labelledby": "koc-mine-title" },
      el("div", { class: "koc-mine__head" }, el("h2", { class: "koc-eyebrow", id: "koc-mine-title" }, "My dashboards"), hint, button), list, live);
    const label = (id) => LINKS.get(id).link.label;
    const tile = (id) => list.querySelector(`[data-id="${id}"] .koc-mine__item`);

    function edit(on) {
      editing = on;
      draw();
      if (on && tile(pinned()[0])) tile(pinned()[0]).focus({ preventScroll: true });
    }
    function draw() {
      const p = pinned();
      if (!p.length) editing = false;
      box.classList.toggle("is-editing", editing);
      hint.textContent = !editing ? "" : p.length < MAX_PINS ? "Drag to move" : "Drag to move. Remove one to add a different one.";
      button.hidden = !p.length;
      button.replaceChildren(icon(editing ? "check" : "pencil"), editing ? "Done" : "Edit", sr(editing ? ", stop the edit of my dashboards" : " my dashboards"));
      const tiles = p.map((id) => {
        const l = LINKS.get(id).link, c = LINKS.get(id).category, face = [el("span", { class: "koc-mine__icon" }, linkIcon(l)), el("span", { class: "koc-mine__name" }, l.label), el("span", { class: "koc-mine__group" }, c.short || c.name)];
        if (!editing) return el("li", { "data-id": id }, dashboardLink(l, "koc-mine__item", face));
        return el("li", { "data-id": id, onpointerdown: drag },
          el("button", { type: "button", class: "koc-mine__item", "aria-describedby": "koc-mine-hint", onkeydown: keys }, icon("grip-vertical", "koc-mine__grip"), face, sr(". Use the arrow keys to move it.")),
          el("button", { type: "button", class: "koc-mine__remove", "aria-label": "Remove " + l.label, title: "Remove", onclick: () => remove(id) }, icon("x")));
      });
      if (!p.length) tiles.push(el("li", { class: "koc-mine__empty" }, el("p", {}, "The dashboards that you use each day show here."), el("button", { type: "button", class: "koc-button koc-mine__add", onclick: () => openFind(add) }, icon("plus"), "Add a dashboard")));
      else if (p.length < MAX_PINS) tiles.push(el("li", {}, el("button", { type: "button", class: "koc-mine__slot koc-mine__add", onclick: () => openFind(add) }, icon("plus"), "Add", sr(" a dashboard"))));
      list.replaceChildren(...tiles);
    }
    function add(id) {
      togglePin(id);
      const next = list.querySelector(".koc-mine__add") || button;
      next.focus({ preventScroll: true });
      live.textContent = label(id) + " is added";
    }
    function remove(id) {
      const i = pinned().indexOf(id);
      togglePin(id);
      const p = pinned(), next = p.length ? tile(p[Math.min(i, p.length - 1)]) : list.querySelector(".koc-mine__add");
      next.focus({ preventScroll: true });
      live.textContent = label(id) + " is removed";
    }
    function move(id, to) {
      const p = pinned().filter((x) => x !== id);
      p.splice(to, 0, id);
      setPins(p);
      tile(id).focus({ preventScroll: true });
      live.textContent = `${label(id)}, position ${to + 1} of ${p.length}`;
    }
    function keys(e) {
      const id = e.currentTarget.parentElement.dataset.id, i = pinned().indexOf(id);
      const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
      if (step) { e.preventDefault(); const to = i + step; if (to >= 0 && to < pinned().length) move(id, to); }
      else if (e.key === "Delete") { e.preventDefault(); remove(id); }
    }
    /* The tile follows the pointer. The other tiles make room for it. */
    function drag(e) {
      if (e.button || e.target.closest(".koc-mine__remove")) return;
      const item = e.currentTarget, items = [...list.querySelectorAll("li[data-id]")], from = items.indexOf(item);
      const places = items.map((n) => ({ x: n.offsetLeft, y: n.offsetTop }));
      let to = from, moved = false;
      item.setPointerCapture(e.pointerId);
      const go = (m) => {
        const dx = m.clientX - e.clientX, dy = m.clientY - e.clientY;
        if (!moved && Math.hypot(dx, dy) < 4) return;
        moved = true;
        item.classList.add("is-dragged");
        item.style.transform = `translate(${dx}px, ${dy}px)`;
        const at = { x: places[from].x + dx, y: places[from].y + dy };
        to = places.reduce((b, q, i) => (Math.hypot(q.x - at.x, q.y - at.y) < Math.hypot(places[b].x - at.x, places[b].y - at.y) ? i : b), 0);
        items.forEach((n, i) => {
          if (n === item) return;
          const k = i > from && i <= to ? i - 1 : i < from && i >= to ? i + 1 : i;
          n.style.transform = k === i ? "" : `translate(${places[k].x - places[i].x}px, ${places[k].y - places[i].y}px)`;
        });
      };
      const stop = (cancel) => {
        item.removeEventListener("pointermove", go);
        item.removeEventListener("pointerup", up);
        item.removeEventListener("pointercancel", off);
        document.removeEventListener("keydown", escape, true);
        if (moved && !cancel) move(item.dataset.id, to); else if (moved) draw();
      };
      const up = () => stop(false), off = () => stop(true);
      const escape = (k) => { if (k.key === "Escape") { k.stopPropagation(); stop(true); } };
      item.addEventListener("pointermove", go);
      item.addEventListener("pointerup", up);
      item.addEventListener("pointercancel", off);
      document.addEventListener("keydown", escape, true);
    }
    box.addEventListener("keydown", (e) => { if (editing && e.key === "Escape") { edit(false); button.focus({ preventScroll: true }); } });
    document.addEventListener("koc:links", draw);
    draw();
    return box;
  }

  function figures() {
    const k = DATA.kpis;
    return el("section", { class: "koc-figures", "aria-labelledby": "koc-figures-title" },
      el("div", { class: "koc-figures__head" }, el("h2", { class: "koc-eyebrow", id: "koc-figures-title" }, "Data at a glance"),
        el("div", {}, DATA.details && el("a", { class: "koc-figures__more", href: "#koc-detail-" + DATA.details.sections[0].id }, "See more below", icon("arrow-down")), k.updated, k.sample && el("span", { class: "koc-badge koc-badge--warning" }, "Sample data"))),
      k.groups.map((g) => el("div", { class: "koc-figures__group" }, el("h3", {}, g.name), el("ul", { class: "koc-kpis" }, g.items.map(kpiCard)))));
  }
  /* ── The detail below the KPI cards ────────────────────────── */

  function detailCard(c, id) {
    const card = el("section", { class: "koc-card", "aria-labelledby": id }, el("div", { class: "koc-card__head" }, el("div", {}, el("h3", { class: "koc-card__title", id }, c.title), c.note && el("p", { class: "koc-card__note" }, c.note))));
    if (c.table) card.append(el("div", { class: "koc-table-wrap" }, el("table", { class: "koc-table", "aria-labelledby": id },
      el("thead", {}, el("tr", {}, c.table.columns.map((t, i) => el("th", { scope: "col", class: i ? "koc-num" : null }, t)))),
      el("tbody", {}, c.table.rows.map((r) => el("tr", {}, r.map((t, i) => el(i ? "td" : "th", i ? { class: "koc-num" } : { scope: "row" }, t))))))));
    if (c.share) {
      const shade = (p, i) => (p.color ? `var(--chart-${p.color})` : COLORS[i]);
      const s = c.share, bar = el("div", { class: "koc-share", "aria-hidden": "true" });
      const all = s.parts.reduce((t, p) => t + p.value, 0);
      const about = (p, i) => ({ title: c.title, rows: [{ color: shade(p, i), name: p.name, value: number(p.value) }, { name: "Share", value: number((p.value / all) * 100, 1) + "%" }] });
      s.parts.forEach((p, i) => { const b = el("span", {}); b.style.flexGrow = p.value; b.style.background = shade(p, i); tip(b, about(p, i)); bar.append(b); });
      card.append(el("p", { class: "koc-figure" }, number(s.value, s.decimals), el("span", {}, s.unit), el("small", {}, s.text)), bar,
        el("ul", { class: "koc-share__parts" }, s.parts.map((p, i) => { const li = el("li", {}, el("span", {}, key(shade(p, i)), p.name), el("b", {}, number(p.value))); tip(li, about(p, i)); return li; })));
    }
    if (c.chart) { const f = el("figure", {}); card.append(f); chart(f, { title: c.title, ...c.chart }); }
    return card;
  }
  function details() {
    const d = DATA.details;
    if (!d) return null;
    return d.sections.map((s) => {
      const id = "koc-detail-" + s.id;
      return el("section", { class: "koc-detail", id, tabindex: "-1", "aria-labelledby": id + "-title" },
        el("div", { class: "koc-detail__head" },
          el("div", {}, el("h2", { id: id + "-title" }, s.title, d.sample && el("span", { class: "koc-badge koc-badge--warning" }, "Sample data")), s.note && el("p", {}, s.note)),
          s.links && el("ul", {}, s.links.filter((l) => LINKS.has(l)).map((l) => el("li", {}, dashboardLink(LINKS.get(l).link, "koc-detail__link", LINKS.get(l).link.label, icon(place(LINKS.get(l).link) === "tab" ? "arrow-up-right" : "chevron-right")))))),
        s.figures && el("ul", { class: "koc-figures-large" }, s.figures.map((k) => { const line = k.trend && sparkline(k.trend), li = el("li", {}, el("p", { class: "koc-small" }, k.label),
          el("p", { class: "koc-figure" }, number(k.value, k.decimals), k.unit && el("small", {}, k.unit)), k.change && change(k.change), line); return line ? trendTip(li, line, k) : li; })),
        s.cards && el("ul", { class: "koc-kpis", style: `--cols: repeat(${s.cards.length}, minmax(0, 1fr))` }, s.cards.map(kpiCard)),
        (s.rows || []).map((r, i) => { const row = el("div", { class: "koc-detail__row" }, r.map((c, j) => detailCard(c, `${id}-${i}-${j}`))); row.style.setProperty("--cols", r.map((c) => `minmax(0, ${c.grow || 1}fr)`).join(" ")); if (r.length > 3) row.dataset.small = ""; return row; }));
    });
  }

  /** The link bar. It floats at the bottom and stays there as the page scrolls. Each category opens its links above the bar. */
  function linkBar() {
    /* now: the button with open links. kept: a click opened them, so they stay when the mouse leaves. */
    let now = null, kept = false, timer = 0;
    const nav = el("nav", { class: "koc-bar", "aria-label": "Dashboards and tools" });
    function show(tile) {
      clearTimeout(timer);
      if (now === tile) return;
      if (now) { now.setAttribute("aria-expanded", "false"); now.nextElementSibling.hidden = true; }
      now = tile;
      if (!tile) { kept = false; return; }
      const panel = tile.nextElementSibling;
      tile.setAttribute("aria-expanded", "true");
      panel.hidden = false;
      /* Above the middle of its button, and always inside the window. */
      const at = tile.getBoundingClientRect(), width = panel.offsetWidth, edge = 8;
      const left = Math.max(edge, Math.min(at.left + (at.width - width) / 2, document.documentElement.clientWidth - width - edge));
      panel.style.left = left - nav.getBoundingClientRect().left - nav.clientLeft + "px";
    }
    const later = (tile, wait) => { clearTimeout(timer); timer = setTimeout(() => { if (tile || !kept) show(tile); }, wait); };
    const items = DATA.categories.map((c) => {
      const id = "koc-bar-" + c.id;
      const tile = el("button", { type: "button", class: "koc-bar__tile", "aria-expanded": "false", "aria-controls": id, "aria-label": c.name,
        onclick: () => { if (now === tile && kept) show(null); else { show(tile); kept = true; } },
      }, icon(c.icon), el("span", {}, c.short || c.name));
      return el("li", {
        onpointerenter: (e) => { if (e.pointerType === "mouse") later(tile, now ? 60 : 120); },
        onpointerleave: (e) => { if (e.pointerType === "mouse") later(null, 220); },
      }, tile, el("div", { class: "koc-bar__panel", id, hidden: true }, el("div", {},
        el("p", { id: id + "-name" }, c.name), el("ul", { "aria-labelledby": id + "-name", onclick: (e) => { if (e.target.closest("a")) { show(null); tile.focus({ preventScroll: true }); } } }, c.links.map((l) => linkRow(l))))));
    });
    nav.append(el("button", { type: "button", class: "koc-bar__tile", title: "Find a dashboard (Ctrl+K)", onclick: () => { show(null); openFind(); } }, icon("search"), sr("Find a dashboard")), el("ul", {}, items));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && now) { const tile = now; show(null); if (nav.contains(document.activeElement)) tile.focus({ preventScroll: true }); } });
    nav.addEventListener("focusout", (e) => { if (e.relatedTarget && !nav.contains(e.relatedTarget)) show(null); });
    document.addEventListener("pointerdown", (e) => { if (!nav.contains(e.target)) show(null); });
    window.addEventListener("resize", () => show(null));
    /* The mouse can go into a dashboard. The page gets no message from there, only this. */
    window.addEventListener("blur", () => show(null));
    document.addEventListener("koc:sidebar", () => show(null));
    /* The bar shows where the user is. */
    const mark = () => {
      const hit = LINKS.get(current);
      items.forEach((li, i) => li.firstChild.toggleAttribute("data-here", !!hit && hit.category === DATA.categories[i]));
      nav.querySelectorAll("[data-link]").forEach((a) => { if (a.dataset.link === current) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    };
    document.addEventListener("koc:go", () => { show(null); mark(); });
    mark();
    return nav;
  }

  /* ── The shell: the top bar and the sidebar, with a page or a dashboard in the middle ── */

  /** The top bar is the same on the landing page, in the shell and in each application. */
  function topbar() {
    const p = DATA.portal, now = new Date(), f = fiscal(now);
    return el("header", { class: "koc-topbar" },
      el("button", { type: "button", class: "koc-icon-button", "data-koc-menu": true }),
      el("a", { class: "koc-topbar__brand", href: homeUrl(), onclick: goHome }, emblem(), el("span", {}, el("b", {}, p.name), " ", el("small", {}, `${p.company}, ${p.directorate}`))),
      el("p", { class: "koc-topbar__date" }, el("b", {}, now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })), el("br"), `${f.quarter}, ${f.year}`),
      el("button", { type: "button", class: "koc-topbar__find", onclick: () => openFind() }, icon("search"), "Find a dashboard", el("kbd", { "aria-hidden": "true" }, "Ctrl K")),
      linksButton(), el("button", { type: "button", class: "koc-icon-button", "data-koc-theme": true }));
  }

  /* An application in the shell can follow the theme of the portal: it listens for this message. */
  function sendTheme() {
    const frame = document.querySelector(".koc-shell__panel iframe");
    if (!frame || !frame.contentWindow) return;
    const { origin } = new URL(frame.src);
    frame.contentWindow.postMessage({ type: "koc:theme", dark: root.classList.contains("dark") }, origin === "null" ? "*" : origin);
  }
  document.addEventListener("koc:display", sendTheme);

  /** A dashboard in the middle of the shell. It fills the space below the top bar. */
  function dashboard(id) {
    const hit = LINKS.get(id);
    if (!hit) return el("div", { class: "koc-shell" }, el("div", { class: "koc-shell__panel" }, el("div", { class: "koc-shell__note koc-empty" }, icon("inbox"), el("h1", {}, "This dashboard is not in the list"), "Select a dashboard from the sidebar.")));
    const { link, category } = hit, address = safeUrl(link.href);
    if (!link.href) return el("div", { class: "koc-shell" }, el("div", { class: "koc-shell__panel" }, el("div", { class: "koc-shell__note koc-empty" }, icon("inbox"), el("h1", {}, link.label), "This dashboard is on the KOC network. This public page does not have its address.")));
    /* Power BI Report Server shows only the report with this option. */
    const src = /\/powerbi\//i.test(address) ? address + (address.includes("?") ? "&" : "?") + "rs:embed=true" : address;
    const url = new URL(src, location.href), here = url.origin === location.origin;
    const tab = (text) => el("a", { class: "koc-button", href: address, target: "_blank", rel: "noopener noreferrer", title: "Use this if the dashboard does not show here" }, icon("arrow-up-right"), text);
    const panel = el("div", { class: "koc-shell__panel" });
    function load(check) {
      const frame = el("iframe", { name: "koc-shell", title: link.label, allow: "fullscreen; clipboard-write", src });
      frame.addEventListener("load", () => { delete panel.dataset.state; sendTheme(); });
      panel.dataset.state = "loading";
      panel.replaceChildren(frame);
      /* When the server does not answer, show a clear message in place of the error page of the browser. */
      if (!check || !/^https?:$/.test(url.protocol)) return;
      const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 15000);
      fetch(src, { method: "HEAD", mode: here ? "same-origin" : "no-cors", credentials: here ? "same-origin" : "omit", cache: "no-store", signal: stop.signal })
        .then((r) => { if (here && r.status === 404) fail("This page is not in the folder", "Check its address in assets/data.js."); })
        .catch(() => fail("This dashboard cannot be reached", "This computer is not on the KOC network, or the server is off."))
        .finally(() => clearTimeout(timer));
      function fail(title, text) {
        if (!frame.isConnected) return;
        delete panel.dataset.state;
        panel.replaceChildren(el("div", { class: "koc-shell__note koc-empty", role: "status" }, icon("triangle-alert"), el("strong", {}, title), text,
          el("div", { class: "koc-shell__actions" }, el("button", { type: "button", class: "koc-button", onclick: () => load(false) }, "Try again"), tab("Open in a new tab"))));
      }
    }
    load(true);
    const on = pinned().includes(id);
    const pin = el("button", { type: "button", class: "koc-icon-button", "data-pin": id, "aria-pressed": String(on), "aria-label": (on ? "Unpin " : "Pin ") + link.label, title: on ? "Unpin" : "Pin", onclick: () => togglePin(id) }, icon("pin"));
    return el("div", { class: "koc-shell" },
      el("div", { class: "koc-shell__head" }, el("div", {}, el("p", {}, category.name), el("h1", {}, link.label)), el("div", { class: "koc-shell__actions" }, pin, tab("Open in a new tab"))), panel);
  }

  /** The landing page. It is also the shell: ?open=ID in the address shows that dashboard in the middle. */
  function home(host) {
    const p = DATA.portal, page = host.querySelector("[data-koc-home-page]");
    const scene = host.querySelector("[data-koc-hero]"), quiet = (p.hero || {}).opacity;
    const wanted = () => new URLSearchParams(location.search).get("open") || "";
    let top = 0;
    go = (id) => {
      if (id === current) { if (!id) window.scrollTo(0, 0); else show(id); return; }
      if (!current) top = window.scrollY;
      try { history.pushState(null, "", homeUrl() + (id ? "?open=" + encodeURIComponent(id) : "")); }
      catch { location.href = homeUrl() + (id ? "?open=" + encodeURIComponent(id) : ""); return; }
      change(id);
    };
    /* The top bar and the sidebar stay in place. The middle fades from one page to the next. */
    function change(id) {
      const draw = () => { show(id); focusPage(); window.scrollTo({ top: id ? 0 : top, behavior: "instant" }); };
      if (!document.startViewTransition || document.hidden) return draw();
      const t = document.startViewTransition(draw);
      [t.ready, t.finished, t.updateCallbackDone].forEach((x) => x.catch(() => {}));
    }
    window.addEventListener("popstate", () => { if (wanted() !== current) { if (!current) top = window.scrollY; change(wanted()); } });

    current = wanted();
    host.classList.add("koc-home");
    if (scene && typeof quiet === "number") scene.style.opacity = quiet / 100;
    const land = el("div", { class: "koc-landing" }, el("div", { class: "koc-first" },
      el("div", { class: "koc-hero-row" }, el("div", { class: "koc-hero" }, el("h1", {}, p.title.map((t, i) => [el("span", {}, t), i < p.title.length - 1 ? " " : null]))),
        shortcuts()), figures()), details());
    const foot = el("footer", { class: "koc-home__foot" }, `${p.company}. For internal use only.`);
    const main = el("main", { id: "koc-content", tabindex: "-1" }, land);
    page.append(topbar(), main, foot);
    host.prepend(sidebar());
    host.prepend(linkBar());
    const side = () => { host.classList.toggle("koc-home--rail", !barred()); host.classList.toggle("koc-app", !!current || !barred()); };
    document.addEventListener("koc:sidebar", side);

    function show(id) {
      current = id;
      host.dataset.view = id ? "shell" : "landing";
      land.hidden = foot.hidden = !!id;
      if (scene) scene.hidden = !!id;
      main.querySelectorAll(".koc-shell").forEach((n) => n.remove());
      if (id) { main.append(dashboard(id)); if (LINKS.has(id)) opened(id); }
      const hit = LINKS.get(id);
      document.title = hit ? `${hit.link.label}, ${p.name}` : `${p.name}, ${p.directorate}`;
      drawRail();
      document.dispatchEvent(new Event("koc:go"));
    }
    show(current);
  }

  /** An application made from app-template.html. It gets the same top bar and the same sidebar. */
  function application(host) {
    current = host.dataset.current || "";
    /* The top bar has these two buttons. An older page can have its own. */
    document.querySelectorAll("[data-koc-menu], [data-koc-theme]").forEach((b) => b.remove());
    if (framed) { host.remove(); return; }
    host.replaceWith(linkBar(), sidebar(), topbar());
  }

  /* ── Start ─────────────────────────────────────────────────── */

  function start() {
    document.querySelectorAll("[data-koc-home]").forEach(home);
    document.querySelectorAll("[data-koc-sidebar]").forEach(application);
    document.querySelectorAll("i[data-koc-icon]").forEach((i) => { i.setAttribute("aria-hidden", "true"); i.replaceChildren(icon(i.dataset.kocIcon)); });
    document.querySelectorAll("[data-koc-kpis]").forEach((h) => h.append(...JSON.parse(h.dataset.kocKpis).map(kpiCard)));
    document.querySelectorAll("[data-koc-chart]").forEach((h) => chart(h, JSON.parse(h.dataset.kocChart)));
    document.querySelectorAll("[data-koc-heat]").forEach((h) => heat(h, JSON.parse(h.dataset.kocHeat)));
    document.querySelectorAll("[data-koc-name]").forEach((n) => { n.textContent = DATA.portal.name; if (framed && n.href) n.target = "_top"; });
    document.querySelectorAll("[data-koc-find]").forEach((b) => b.addEventListener("click", () => openFind()));
    displayButtons(document); drawer(document); tables(document); tabs(document); dialogs(document); upgrade();
  }
  window.KOC = { icon, chart, heat, tip, toast, kpiCard, sparkline, openFind };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
