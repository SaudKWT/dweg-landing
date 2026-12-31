(() => {
  var __defProp = Object.defineProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // gl/math.ts
  var add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  var sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  var scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  var dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  var cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
  var len = (a) => Math.hypot(a[0], a[1], a[2]);
  var norm = (a) => {
    const l = len(a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
  var DEG = Math.PI / 180;
  function identity() {
    const m = new Float32Array(16);
    m[0] = m[5] = m[10] = m[15] = 1;
    return m;
  }
  function multiply(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 4; r++)
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  }
  function perspective(fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2);
    const m = new Float32Array(16);
    m[0] = f / aspect;
    m[5] = f;
    m[10] = (far + near) / (near - far);
    m[11] = -1;
    m[14] = 2 * far * near / (near - far);
    return m;
  }
  function lookAt(eye, target, up) {
    const z = norm(sub(eye, target));
    let x = cross(up, z);
    if (len(x) < 1e-6) x = cross([0, 0, 1], z);
    x = norm(x);
    const y = cross(z, x);
    const m = identity();
    m[0] = x[0];
    m[4] = x[1];
    m[8] = x[2];
    m[1] = y[0];
    m[5] = y[1];
    m[9] = y[2];
    m[2] = z[0];
    m[6] = z[1];
    m[10] = z[2];
    m[12] = -dot(x, eye);
    m[13] = -dot(y, eye);
    m[14] = -dot(z, eye);
    return m;
  }
  function basis(o, x, y, z) {
    const m = identity();
    m[0] = x[0];
    m[1] = x[1];
    m[2] = x[2];
    m[4] = y[0];
    m[5] = y[1];
    m[6] = y[2];
    m[8] = z[0];
    m[9] = z[1];
    m[10] = z[2];
    m[12] = o[0];
    m[13] = o[1];
    m[14] = o[2];
    return m;
  }

  // gl/geometry.ts
  var Geo = class {
    constructor() {
      __publicField(this, "pos", []);
      __publicField(this, "nrm", []);
      __publicField(this, "mat", []);
      __publicField(this, "idx", []);
    }
    get count() {
      return this.pos.length / 3;
    }
    vert(p, n, m) {
      this.pos.push(p[0], p[1], p[2]);
      this.nrm.push(n[0], n[1], n[2]);
      this.mat.push(m);
      return this.count - 1;
    }
    tri(a, b, c) {
      this.idx.push(a, b, c);
    }
    append(g) {
      const base = this.count;
      this.pos.push(...g.pos);
      this.nrm.push(...g.nrm);
      this.mat.push(...g.mat);
      for (const i of g.idx) this.idx.push(i + base);
      return this;
    }
    /**
     * Surface of revolution about local x. `profile` is [axial, radius, mat?,
     * smooth?] — a point marked smooth shares its normal with both neighbours
     * (curves); every other point is a machined corner and gets a hard edge.
     */
    lathe(profile, segs, phase = 0) {
      const segNormal = (i) => {
        const [a0, r0] = profile[i];
        const [a1, r1] = profile[i + 1];
        const l = Math.hypot(a1 - a0, r1 - r0) || 1;
        return [-(r1 - r0) / l, (a1 - a0) / l];
      };
      const last = profile.length - 2;
      for (let i = 0; i <= last; i++) {
        const [a0, r0, m0 = 0] = profile[i];
        const [a1, r1] = profile[i + 1];
        if (Math.hypot(a1 - a0, r1 - r0) < 1e-7) continue;
        const n = segNormal(i);
        const avg = (j, k) => {
          const p = segNormal(j);
          const q = segNormal(k);
          const l = Math.hypot(p[0] + q[0], p[1] + q[1]) || 1;
          return [(p[0] + q[0]) / l, (p[1] + q[1]) / l];
        };
        const nStart = i > 0 && profile[i][3] ? avg(i - 1, i) : n;
        const nEnd = i < last && profile[i + 1][3] ? avg(i, i + 1) : n;
        const ring = (a, r, nn) => {
          const start2 = this.count;
          for (let k = 0; k < segs; k++) {
            const t = phase + k / segs * Math.PI * 2;
            const c = Math.cos(t);
            const s = Math.sin(t);
            this.vert([a, r * c, r * s], [nn[0], nn[1] * c, nn[1] * s], m0);
          }
          return start2;
        };
        const s0 = ring(a0, r0, nStart);
        const s1 = ring(a1, r1, nEnd);
        for (let k = 0; k < segs; k++) {
          const k1 = (k + 1) % segs;
          this.tri(s0 + k, s1 + k, s1 + k1);
          this.tri(s0 + k, s1 + k1, s0 + k1);
        }
      }
      return this;
    }
    /**
     * Sweep a closed polygon through `sections` (each the same number of
     * points, in order). Every polygon edge becomes its own strip, smooth along
     * the sweep and hard across it — the look of a milled blade. Normals point
     * away from each section's centroid, so winding never matters.
     */
    sweep(sections, m, caps = true) {
      const K = sections.length;
      const M = sections[0].length;
      const centroid = sections.map((sec) => scale(sec.reduce((acc, p) => add(acc, p), [0, 0, 0]), 1 / M));
      for (let e = 0; e < M; e++) {
        const e1 = (e + 1) % M;
        const faceN = [];
        for (let j = 0; j < K - 1; j++) {
          const p00 = sections[j][e];
          const p01 = sections[j][e1];
          const p10 = sections[j + 1][e];
          let n = norm(cross(sub(p10, p00), sub(p01, p00)));
          const mid = scale(add(add(p00, p01), add(p10, sections[j + 1][e1])), 0.25);
          if (dot(n, sub(mid, scale(add(centroid[j], centroid[j + 1]), 0.5))) < 0) n = scale(n, -1);
          faceN.push(n);
        }
        const start2 = this.count;
        for (let j = 0; j < K; j++) {
          const n = norm(add(faceN[Math.max(0, j - 1)], faceN[Math.min(K - 2, j)]));
          this.vert(sections[j][e], n, m);
          this.vert(sections[j][e1], n, m);
        }
        for (let j = 0; j < K - 1; j++) {
          const a = start2 + j * 2;
          this.tri(a, a + 2, a + 3);
          this.tri(a, a + 3, a + 1);
        }
      }
      if (caps) {
        for (const j of [0, K - 1]) {
          const sec = sections[j];
          const other = centroid[j === 0 ? Math.min(1, K - 1) : Math.max(0, K - 2)];
          let n = norm(cross(sub(sec[1], sec[0]), sub(sec[2], sec[0])));
          if (dot(n, sub(centroid[j], other)) < 0) n = scale(n, -1);
          const c = this.vert(centroid[j], n, m);
          const s = this.count;
          for (const p of sec) this.vert(p, n, m);
          for (let e = 0; e < M; e++) this.tri(c, s + e, s + (e + 1) % M);
        }
      }
      return this;
    }
    /** A capped cylinder from `base` along unit `axis`. */
    cylinder(base, axis, radius, length, segs, m, chamfer = 0) {
      const ax = norm(axis);
      const ref = Math.abs(ax[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      const u = norm(cross(ax, ref));
      const v = cross(ax, u);
      const at = (a, r, t) => add(add(base, scale(ax, a)), add(scale(u, r * Math.cos(t)), scale(v, r * Math.sin(t))));
      const side = this.count;
      for (let k = 0; k <= segs; k++) {
        const t = k / segs * Math.PI * 2;
        const n = add(scale(u, Math.cos(t)), scale(v, Math.sin(t)));
        this.vert(at(0, radius, t), n, m);
        this.vert(at(length - chamfer, radius, t), n, m);
      }
      for (let k = 0; k < segs; k++) {
        const a = side + k * 2;
        this.tri(a, a + 2, a + 3);
        this.tri(a, a + 3, a + 1);
      }
      if (chamfer > 0) {
        const s = this.count;
        for (let k = 0; k <= segs; k++) {
          const t = k / segs * Math.PI * 2;
          const n = norm(add(add(scale(u, Math.cos(t)), scale(v, Math.sin(t))), ax));
          this.vert(at(length - chamfer, radius, t), n, m);
          this.vert(at(length, radius - chamfer, t), n, m);
        }
        for (let k = 0; k < segs; k++) {
          const a = s + k * 2;
          this.tri(a, a + 2, a + 3);
          this.tri(a, a + 3, a + 1);
        }
      }
      for (const [a, r, sign] of [
        [0, radius, -1],
        [length, radius - chamfer, 1]
      ]) {
        const n = scale(ax, sign);
        const c = this.vert(at(a, 0, 0), n, m);
        const s = this.count;
        for (let k = 0; k < segs; k++) this.vert(at(a, r, k / segs * Math.PI * 2), n, m);
        for (let k = 0; k < segs; k++) this.tri(c, s + k, s + (k + 1) % segs);
      }
      return this;
    }
    /** An axis-aligned or oriented box: centre plus three half-extent vectors. */
    box(c, hx, hy, hz, m) {
      const faces = [
        [hx, hy, hz],
        [scale(hx, -1), hz, hy],
        [hy, hz, hx],
        [scale(hy, -1), hx, hz],
        [hz, hx, hy],
        [scale(hz, -1), hy, hx]
      ];
      for (const [n, a, b] of faces) {
        const nn = norm(n);
        const fc = add(c, n);
        const s = this.count;
        this.vert(add(fc, add(scale(a, -1), scale(b, -1))), nn, m);
        this.vert(add(fc, add(a, scale(b, -1))), nn, m);
        this.vert(add(fc, add(a, b)), nn, m);
        this.vert(add(fc, add(scale(a, -1), b)), nn, m);
        this.tri(s, s + 1, s + 2);
        this.tri(s, s + 2, s + 3);
      }
      return this;
    }
  };

  // gl/well.ts
  var RKB = 30;
  var PLAN = [
    { md0: 0, md1: 3e3, inc0: 0, inc1: 0 },
    //               vertical to KOP
    { md0: 3e3, md1: 4500, inc0: 0, inc1: 60 * DEG },
    //     build 1 — 4°/100 ft
    { md0: 4500, md1: 4650, inc0: 60 * DEG, inc1: 60 * DEG },
    // hold (tangent)
    { md0: 4650, md1: 5150, inc0: 60 * DEG, inc1: 90 * DEG },
    // build 2 — 6°/100 ft, lands
    { md0: 5150, md1: 8150, inc0: 90 * DEG, inc1: 90 * DEG }
    // 3,000 ft lateral
  ];
  var TD = 8150;
  var BHA_FROM_BIT = [
    { kind: "bit", label: "8\xBD\u2033 PDC bit", length: 1.05, od: 8.5 },
    { kind: "rss", label: "Rotary steerable", length: 13.5, od: 6.75 },
    { kind: "stab", label: "String stabiliser", length: 6, od: 8.375 },
    { kind: "lwd", label: "LWD", length: 22, od: 6.75 },
    { kind: "mwd", label: "MWD", length: 28, od: 6.75 },
    { kind: "nmdc", label: "Non-mag collar", length: 30, od: 6.75 },
    { kind: "stab", label: "String stabiliser", length: 6, od: 8.375 },
    { kind: "xo", label: "Float sub", length: 3, od: 6.5 },
    { kind: "jar", label: "Drilling jar", length: 32, od: 6.5 },
    ...Array.from({ length: 6 }, () => ({ kind: "hwdp", label: "5\u2033 HWDP", length: 31, od: 5 }))
  ];
  var BHA = (() => {
    let md = TD;
    return BHA_FROM_BIT.map((p) => {
      const part = { ...p, bottom: md, top: md - p.length };
      md -= p.length;
      return part;
    });
  })();
  var BHA_TOP = BHA[BHA.length - 1].top;
  var DP_JOINT = 31;

  // gl/downhole.ts
  var inch = (x) => x / 12;
  var RSS_R = inch(6.75 / 2);
  var PAD_W = inch(2.2);
  var PAD_ANGLES = [0, 1, 2].map((i) => i / 3 * Math.PI * 2);
  var PAD_MAX_PUSH = inch(0.55);
  var STRING_TOP_MD = BHA_TOP - DP_JOINT * Math.ceil((BHA_TOP + DP_JOINT * 1.4) / DP_JOINT);

  // gl/rig.ts
  var RIG_MATS = ["struct", "accent", "steel", "dark", "glass", "cable"];
  function buildRig() {
    const box = Object.fromEntries(RIG_MATS.map((m) => [m, []]));
    const cyl = Object.fromEntries(RIG_MATS.map((m) => [m, []]));
    const tubes = Object.fromEntries(RIG_MATS.map((m) => [m, new Geo()]));
    const push = (arr, m) => {
      for (let i = 0; i < 16; i++) arr.push(m[i]);
    };
    const block = (mat, x0, y0, z0, x1, y1, z1) => push(box[mat], basis([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, 0, 0], [0, (y1 - y0) / 2, 0], [0, 0, (z1 - z0) / 2]));
    const beam = (mat, p0, p1, w, h = w) => {
      const d = sub(p1, p0);
      const l = len(d);
      if (l < 1e-4) return;
      const x = norm(d);
      const ref = Math.abs(x[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
      const z = norm(cross(x, ref));
      const y = cross(z, x);
      push(box[mat], basis(scale(add(p0, p1), 0.5), scale(x, l / 2), scale(y, h / 2), scale(z, w / 2)));
    };
    const pipe = (mat, p0, p1, r) => {
      const d = sub(p1, p0);
      if (len(d) < 1e-4) return;
      const y = d;
      const ref = Math.abs(norm(d)[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
      const x = norm(cross(ref, y));
      const z = norm(cross(x, y));
      push(cyl[mat], basis(p0, scale(x, r), y, scale(z, r)));
    };
    const tube = (mat, pts, r, segs = 16) => {
      const g = tubes[mat];
      let prevN = null;
      const rings = [];
      for (let i = 0; i < pts.length; i++) {
        const t = norm(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)]));
        let n = prevN ? norm(sub(prevN, scale(t, prevN[0] * t[0] + prevN[1] * t[1] + prevN[2] * t[2]))) : norm(cross(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
        if (!isFinite(n[0])) n = [1, 0, 0];
        prevN = n;
        const b = cross(t, n);
        rings.push(g.count);
        for (let k = 0; k < segs; k++) {
          const a = k / segs * Math.PI * 2;
          const dir = add(scale(n, Math.cos(a)), scale(b, Math.sin(a)));
          g.vert(add(pts[i], scale(dir, r)), dir, 0);
        }
      }
      for (let i = 0; i < rings.length - 1; i++)
        for (let k = 0; k < segs; k++) {
          const k1 = (k + 1) % segs;
          g.tri(rings[i] + k, rings[i + 1] + k, rings[i + 1] + k1);
          g.tri(rings[i] + k, rings[i + 1] + k1, rings[i] + k1);
        }
    };
    const catenary = (a, b, sag, n = 32) => Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n;
      const p = add(a, scale(sub(b, a), t));
      return [p[0], p[1] - sag * 4 * t * (1 - t), p[2]];
    });
    const floor = RKB;
    const X0 = -22;
    const X1 = 26;
    for (const zs of [-1, 1]) {
      const zi = 12 * zs;
      const zo = 18 * zs;
      for (const z of [zi, zo]) {
        beam("struct", [X0, 0.6, z], [X1, 0.6, z], 1.1, 1.2);
        beam("struct", [X0, floor - 1.5, z], [X1, floor - 1.5, z], 1.1, 1.6);
        beam("struct", [X0, 12, z], [X1, 12, z], 0.8);
        for (let x = X0; x <= X1 + 0.01; x += 8) beam("struct", [x, 0, z], [x, floor - 1, z], 1.1);
        for (let x = X0; x < X1 - 0.01; x += 8) {
          beam("struct", [x, 0.8, z], [x + 8, 12, z], 0.55);
          beam("struct", [x + 8, 0.8, z], [x, 12, z], 0.55);
          beam("struct", [x, 12, z], [x + 8, floor - 2.2, z], 0.55);
          beam("struct", [x + 8, 12, z], [x, floor - 2.2, z], 0.55);
        }
      }
      for (let x = X0; x <= X1 + 0.01; x += 8) {
        beam("struct", [x, 0.6, zi], [x, 0.6, zo], 0.9);
        beam("struct", [x, floor - 1.5, zi], [x, floor - 1.5, zo], 0.9);
        beam("struct", [x, 12, zi], [x, 12, zo], 0.6);
      }
    }
    for (let x = X0; x <= X1 + 0.01; x += 4) beam("struct", [x, floor - 1.2, -18], [x, floor - 1.2, 18], 0.7, 1.2);
    block("struct", X0, floor - 0.6, -18, -3.2, floor, 18);
    block("struct", 3.2, floor - 0.6, -18, X1, floor, 18);
    block("struct", -3.2, floor - 0.6, -18, 3.2, floor, -3.2);
    block("struct", -3.2, floor - 0.6, 3.2, 3.2, floor, 18);
    pipe("steel", [0, floor - 0.4, 0], [0, floor + 0.9, 0], 2.6);
    pipe("dark", [0, floor + 0.9, 0], [0, floor + 1.1, 0], 1.2);
    for (const z of [-18, 18]) {
      for (let x = X0; x <= X1 + 0.01; x += 6) beam("struct", [x, floor, z], [x, floor + 3.5, z], 0.18);
      beam("struct", [X0, floor + 3.5, z], [X1, floor + 3.5, z], 0.18);
      beam("struct", [X0, floor + 1.8, z], [X1, floor + 1.8, z], 0.14);
    }
    const H = 142;
    const top = floor + H;
    const legBase = (zs) => [7, floor, 10.5 * zs];
    const legTop = (zs) => [2.5, top, 4.2 * zs];
    const panels = 20;
    for (const zs of [-1, 1]) {
      const b0 = legBase(zs);
      const b1 = legTop(zs);
      const corner = (t, cx, cz) => {
        const c = add(b0, scale(sub(b1, b0), t));
        const w = (4 - 1.8 * t) / 2;
        return [c[0] + cx * w, c[1], c[2] + cz * w];
      };
      const corners = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1]
      ];
      for (const [cx, cz] of corners) beam("struct", corner(0, cx, cz), corner(1, cx, cz), 0.55);
      for (let p = 0; p <= panels; p++) {
        const t = p / panels;
        for (let k = 0; k < 4; k++) {
          const [ax, az] = corners[k];
          const [bx, bz] = corners[(k + 1) % 4];
          beam("struct", corner(t, ax, az), corner(t, bx, bz), 0.3);
          if (p < panels) {
            const t1 = (p + 1) / panels;
            if ((p + k) % 2) beam("struct", corner(t, ax, az), corner(t1, bx, bz), 0.24);
            else beam("struct", corner(t, bx, bz), corner(t1, ax, az), 0.24);
          }
        }
      }
    }
    for (let p = 0; p <= 10; p++) {
      const t = p / 10;
      const a = add(legBase(-1), scale(sub(legTop(-1), legBase(-1)), t));
      const b = add(legBase(1), scale(sub(legTop(1), legBase(1)), t));
      const w = (4 - 1.8 * t) / 2;
      const pa = [a[0] + w, a[1], a[2] + w];
      const pb = [b[0] + w, b[1], b[2] - w];
      beam("struct", pa, pb, 0.45);
      if (p < 10) {
        const t1 = (p + 1) / 10;
        const a1 = add(legBase(-1), scale(sub(legTop(-1), legBase(-1)), t1));
        const b1 = add(legBase(1), scale(sub(legTop(1), legBase(1)), t1));
        const w1 = (4 - 1.8 * t1) / 2;
        beam("struct", pa, [b1[0] + w1, b1[1], b1[2] - w1], 0.3);
        beam("struct", pb, [a1[0] + w1, a1[1], a1[2] + w1], 0.3);
      }
    }
    block("struct", -1.5, top, -6, 6.5, top + 2.6, 6);
    for (let i = 0; i < 7; i++) {
      const z = -3.6 + i * 1.2;
      pipe("steel", [0.2, top + 3.4, z - 0.22], [0.2, top + 3.4, z + 0.22], 2.4);
    }
    pipe("steel", [0.2, top + 3.4, -4.4], [0.2, top + 3.4, 4.4], 0.35);
    for (const zs of [-1, 1]) beam("struct", [5, top + 2.6, 5 * zs], [1.5, top + 11, 0], 0.4);
    beam("struct", [1.5, top + 11, -0.6], [1.5, top + 11, 0.6], 0.5);
    const board = floor + 88;
    block("struct", -11, board - 0.5, -9, 1, board, 9);
    for (let z = -8; z <= 8.01; z += 1.45) beam("struct", [-11, board + 0.3, z], [-2.5, board + 0.3, z], 0.22);
    for (const z of [-9, 9]) beam("struct", [-11, board + 3.5, z], [1, board + 3.5, z], 0.18);
    beam("struct", [-11, board + 3.5, -9], [-11, board + 3.5, 9], 0.18);
    for (const zs of [-1, 1]) beam("struct", [-11, board, 9 * zs], [legBase(zs)[0] - 2, board - 14, legBase(zs)[2] * 0.62], 0.35);
    const stringTop = RKB - STRING_TOP_MD;
    for (const z of [-1.2, 1.2]) beam("steel", [4.6, floor + 4, z], [3.2, top - 6, z], 0.6);
    const tdBottom = stringTop + 0.3;
    pipe("steel", [0, stringTop - 0.2, 0], [0, tdBottom + 1.4, 0], 0.32);
    block("accent", -1.4, tdBottom + 1.4, -1.5, 1.8, tdBottom + 5.2, 1.5);
    block("accent", -1.2, tdBottom + 5.2, -1.3, 1.6, tdBottom + 12.5, 1.3);
    block("dark", 1.6, tdBottom + 6, -0.9, 2.1, tdBottom + 11.5, 0.9);
    pipe("accent", [0.2, tdBottom + 12.5, 0], [0.2, tdBottom + 13.6, 0], 1.1);
    beam("steel", [1.8, tdBottom + 3, -0.9], [3.4, tdBottom + 3, -1.2], 0.35);
    beam("steel", [1.8, tdBottom + 10, 0.9], [3.4, tdBottom + 10, 1.2], 0.35);
    block("steel", 3.1, tdBottom + 1.5, -1.6, 4.1, tdBottom + 12, 1.6);
    for (const z of [-0.9, 0.9]) beam("steel", [0.2, tdBottom + 13.6, z], [0.2, tdBottom + 18.5, z * 1.2], 0.3);
    const block0 = tdBottom + 19;
    pipe("accent", [0.2, block0, -2.1], [0.2, block0, 2.1], 2.3);
    block("accent", -0.9, block0 - 2.6, -2.5, 1.3, block0 + 2.8, -2.1);
    block("accent", -0.9, block0 - 2.6, 2.1, 1.3, block0 + 2.8, 2.5);
    pipe("dark", [0.2, block0 - 3.4, 0], [0.2, block0 - 2.2, 0], 0.9);
    for (let i = 0; i < 12; i++) {
      const zc = -3.5 + i * 7 / 11;
      const zb = -1.8 + i * 3.6 / 11;
      pipe("cable", [0.2 + (i % 2 ? 2.2 : -2.2), top + 3.4, zc], [0.2 + (i % 2 ? 2.1 : -2.1), block0, zb], 0.07);
    }
    pipe("cable", [2.6, top + 3.4, 3.6], [17, floor + 6.2, 2.5], 0.09);
    pipe("cable", [-2.2, top + 3.4, -3.6], [10, floor + 1, -8], 0.09);
    block("steel", 9, floor, -9, 11, floor + 2, -7);
    pipe("steel", [9.5, floor, -9], [9.5, floor + 64, -9], 0.3);
    tube("dark", catenary([9.5, floor + 64, -9], [1.2, tdBottom + 12.8, -1.4], 14), 0.28);
    tube("steel", [
      [9.5, floor + 62, -9],
      [9.5, floor + 64.8, -9],
      [9.5, floor + 65.4, -8.6],
      [9.5, floor + 65, -8]
    ], 0.32);
    block("accent", 12, floor, -7, 24, floor + 6.5, 7);
    pipe("dark", [17, floor + 6.3, -5.5], [17, floor + 6.3, 5.5], 2.2);
    for (const zs of [-1, 1]) pipe("accent", [20, floor + 3.2, 7 * zs], [20, floor + 3.2, 10.5 * zs], 2.4);
    block("dark", 22, floor + 6.5, -6, 25, floor + 8, 6);
    block("dark", -8, floor, -18, 2, floor + 9, -11);
    block("glass", -7.6, floor + 3.5, -11.1, 1.6, floor + 7.8, -10.9);
    block("struct", -8.4, floor + 9, -18.4, 2.4, floor + 9.5, -10.6);
    pipe("steel", [0, 0, 0], [0, 3, 0], 1.3);
    pipe("steel", [0, 3, 0], [0, 4, 0], 1.9);
    const ram = (y, h) => {
      block("accent", -1.7, y, -3.4, 1.7, y + h, 3.4);
      for (const zs of [-1, 1]) pipe("accent", [0, y + h / 2, 3.4 * zs], [0, y + h / 2, 5.8 * zs], h * 0.34);
      for (const zs of [-1, 1]) pipe("steel", [0, y + h / 2, 5.8 * zs], [0, y + h / 2, 6.8 * zs], 0.3);
    };
    ram(4, 4.6);
    pipe("steel", [0, 8.6, 0], [0, 9.2, 0], 1.9);
    ram(9.2, 2.6);
    pipe("steel", [0, 11.8, 0], [0, 12.4, 0], 1.9);
    pipe("accent", [0, 12.4, 0], [0, 16.4, 0], 2.5);
    pipe("accent", [0, 16.4, 0], [0, 17.6, 0], 1.9);
    pipe("steel", [0, 17.6, 0], [0, floor - 1.6, 0], 1.05);
    tube("steel", [
      [0, 24, -1],
      [0, 23.4, -6],
      [0, 16, -22],
      [0, 13, -26.5]
    ], 0.55);
    block("struct", -30, 0, 22, -20, 6, 28);
    for (let i = 0; i < 6; i++) pipe("steel", [-29 + i * 1.6, 6, 25], [-29 + i * 1.6, 9.5, 25], 0.55);
    const ramp0 = [X0, floor, 0];
    const ramp1 = [-58, 5.4, 0];
    for (const z of [-3, 3]) beam("struct", [ramp0[0], ramp0[1], z], [ramp1[0], ramp1[1], z], 0.7, 1.1);
    for (let t = 0; t <= 1.001; t += 0.125) {
      const p = add(ramp0, scale(sub(ramp1, ramp0), t));
      beam("struct", [p[0], p[1] - 0.2, -3], [p[0], p[1] - 0.2, 3], 0.4);
      if (t > 0.2) beam("struct", [p[0], 0, -2.6], [p[0], p[1] - 0.4, -2.6], 0.4);
      if (t > 0.2) beam("struct", [p[0], 0, 2.6], [p[0], p[1] - 0.4, 2.6], 0.4);
    }
    block("struct", -118, 0, -3, -58, 5, 3);
    for (const zs of [-1, 1]) {
      for (const x of [-112, -98, -84, -70]) block("struct", x - 0.4, 0, 6 * zs, x + 0.4, 3.4, 20 * zs);
      for (let layer = 0; layer < 3; layer++)
        for (let i = 0; i < 24; i++) {
          const z = zs * (6.8 + i * 0.56 + layer % 2 * 0.28);
          const y = 3.62 + layer * 0.46;
          pipe("steel", [-112, y, z], [-81, y, z], 0.22);
        }
    }
    for (const x of [-6, 2]) {
      block("struct", x, 4, -32, x + 6, 9.5, -25);
      beam("dark", [x + 0.4, 10.8, -31.6], [x + 5.6, 9.2, -31.6], 0.2);
    }
    const tanks = [
      [-34, -14],
      [-12, 8],
      [10, 30]
    ];
    for (const [x0, x1] of tanks) {
      block("struct", x0, 0, -48, x1, 8.5, -36);
      for (let x = x0 + 4; x < x1; x += 6) {
        pipe("accent", [x, 8.5, -42], [x, 10.6, -42], 0.9);
        pipe("dark", [x, 10.6, -42], [x, 11.1, -42], 0.6);
      }
      for (const z of [-48, -36]) beam("struct", [x0, 12, z], [x1, 12, z], 0.15);
    }
    for (const x of [-30, -6, 18]) {
      block("accent", x, 0, -76, x + 14, 6.8, -68);
      block("dark", x - 4, 0.5, -75, x, 6, -69);
      for (let i = 0; i < 3; i++) pipe("steel", [x - 4.6, 3.4, -73.8 + i * 2.2], [x - 3.8, 3.4, -73.8 + i * 2.2], 0.9);
    }
    for (const z0 of [-106, -94])
      for (const x0 of [-44, 2]) {
        block("dark", x0, 0, z0, x0 + 40, 9.5, z0 + 8);
        block("accent", x0, 9.5, z0 + 3, x0 + 40, 9.9, z0 + 5);
        for (let x = x0 + 6; x < x0 + 38; x += 10) pipe("steel", [x, 9.5, z0 + 6], [x, 13, z0 + 6], 0.45);
      }
    for (const [x0, x1] of [
      [-44, -14],
      [2, 32]
    ]) {
      pipe("struct", [x0, 5.4, -126], [x1, 5.4, -126], 5);
      for (const x of [x0 + 4, x1 - 4]) block("struct", x - 0.5, 0, -129, x + 0.5, 2, -123);
    }
    for (const zs of [-1, 1]) {
      const anchorTop = add(legTop(zs), [0, -30, 0]);
      pipe("cable", anchorTop, [-78, 0, 96 * zs], 0.06);
      pipe("cable", anchorTop, [92, 0, 96 * zs], 0.06);
    }
    return {
      box,
      cyl,
      tubes,
      anchors: {
        crown: [0, top + 6, 0],
        board: [-11, board + 2, 9],
        floor: [X0 + 4, floor + 2, 18],
        bop: [0, 10, 6.8],
        pumps: [-6, 7, -72],
        tanks: [-2, 9, -48]
      }
    };
  }

  // gl/field.ts
  var SLOT = { clay: 0, steel: 1, ink: 2, accent: 3 };
  var RIG_SLOT = {
    struct: SLOT.clay,
    accent: SLOT.accent,
    steel: SLOT.steel,
    dark: SLOT.ink,
    glass: SLOT.ink,
    cable: SLOT.steel
  };
  function bake(out, unit, m, slot) {
    const c0 = [m[0], m[1], m[2]], c1 = [m[4], m[5], m[6]], c2 = [m[8], m[9], m[10]];
    const s0 = c0[0] ** 2 + c0[1] ** 2 + c0[2] ** 2 || 1;
    const s1 = c1[0] ** 2 + c1[1] ** 2 + c1[2] ** 2 || 1;
    const s2 = c2[0] ** 2 + c2[1] ** 2 + c2[2] ** 2 || 1;
    const base = out.count;
    for (let i = 0; i < unit.count; i++) {
      const x = unit.pos[i * 3], y = unit.pos[i * 3 + 1], z = unit.pos[i * 3 + 2];
      const nx = unit.nrm[i * 3] / s0, ny = unit.nrm[i * 3 + 1] / s1, nz = unit.nrm[i * 3 + 2] / s2;
      const p = [c0[0] * x + c1[0] * y + c2[0] * z + m[12], c0[1] * x + c1[1] * y + c2[1] * z + m[13], c0[2] * x + c1[2] * y + c2[2] * z + m[14]];
      const n = [c0[0] * nx + c1[0] * ny + c2[0] * nz, c0[1] * nx + c1[1] * ny + c2[1] * nz, c0[2] * nx + c1[2] * ny + c2[2] * nz];
      const l = Math.hypot(n[0], n[1], n[2]) || 1;
      out.vert(p, [n[0] / l, n[1] / l, n[2] / l], slot);
    }
    for (const i of unit.idx) out.idx.push(i + base);
  }
  function rigMesh(far = false) {
    const rig = buildRig();
    const out = new Geo();
    const box = new Geo().box([0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], 0);
    const cyl = new Geo().cylinder([0, 0, 0], [0, 1, 0], 1, 1, 12, 0);
    const cyl6 = new Geo().cylinder([0, 0, 0], [0, 1, 0], 1, 1, 6, 0);
    for (const m of RIG_MATS) {
      const slot = RIG_SLOT[m];
      if (far && m === "cable") continue;
      for (let i = 0; i < rig.box[m].length; i += 16) bake(out, box, rig.box[m].slice(i, i + 16), slot);
      for (let i = 0; i < rig.cyl[m].length; i += 16) if (!far || Math.hypot(rig.cyl[m][i], rig.cyl[m][i + 1], rig.cyl[m][i + 2]) > 0.8) bake(out, far ? cyl6 : cyl, rig.cyl[m].slice(i, i + 16), slot);
      const t = rig.tubes[m];
      if (t.count && !far) bake(out, t, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], slot);
    }
    for (let i = 0; i < out.pos.length; i++) out.pos[i] *= 1.5;
    return out;
  }
  function treeMesh() {
    const g = new Geo();
    const k = 3.6;
    const up = [0, 1, 0];
    const at = (h) => [0, h * k, 0];
    const steel = SLOT.steel, blue = SLOT.accent;
    g.cylinder(at(0.5), up, 1.1 * k, 2.2 * k, 20, steel);
    g.cylinder(at(2.7), up, 0.7 * k, 1.4 * k, 16, steel);
    g.cylinder(at(4.1), up, 0.7 * k, 1.4 * k, 16, steel);
    g.cylinder(at(5.5), up, 0.85 * k, 1.3 * k, 16, steel);
    for (const d of [-1, 1]) {
      g.cylinder([0.85 * k * d, 6.15 * k, 0], [d, 0, 0], 0.45 * k, 2.6 * k, 12, steel);
      g.cylinder([2.45 * k * d, 6.15 * k, 0], up, 0.55 * k, 0.5 * k, 12, blue);
    }
    g.cylinder(at(6.8), up, 0.6 * k, 1.2 * k, 16, steel);
    g.cylinder(at(8), up, 0.8 * k, 0.4 * k, 16, blue);
    for (const h of [3.4, 4.8]) g.cylinder([0, h * k, 0.7 * k], [0, 0, 1], 0.6 * k, 0.3 * k, 12, blue);
    return g;
  }
  function stationMesh() {
    const g = new Geo();
    for (const dx of [-60, 0, 60]) g.cylinder([dx, 0, -40], [0, 1, 0], 22, 30, 40, SLOT.clay);
    for (const dz of [30, 46]) g.cylinder([-58, 6, dz], [1, 0, 0], 5, 36, 20, SLOT.accent);
    g.box([50, 7, 40], [16, 0, 0], [0, 7, 0], [0, 0, 10], SLOT.clay);
    g.box([0, 3, 75], [70, 0, 0], [0, 0.6, 0], [0, 0, 0.6], SLOT.steel);
    g.box([0, 0.3, 0], [110, 0, 0], [0, 0.3, 0], [0, 0, 110], SLOT.clay);
    return g;
  }
  var CELL = 560;
  function hash(i, j, salt) {
    let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(salt, 2246822519);
    h = Math.imul(h ^ h >>> 13, 1274126177);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  }
  function cellContent(i, j, n) {
    const out = [];
    const r = hash(i, j, 1);
    const at = {
      x: (i + 0.15 + 0.7 * hash(i, j, 2)) * CELL,
      z: (j + 0.15 + 0.7 * hash(i, j, 3)) * CELL,
      h: hash(i, j, 4) * Math.PI * 2
    };
    const more = (v) => Math.max(0, v - 1);
    if (r < 0.16) {
      if (r < 0.16 * n.rigs) out.push({ kind: "rig", ...at });
    } else if (r < 0.2) {
      if (r < 0.16 + 0.04 * n.stations) out.push({ kind: "station", ...at });
    } else if (r < 0.62) {
      if (r < 0.2 + 0.42 * n.wells) out.push({ kind: "tree", ...at });
    } else if (r > 1 - 0.16 * more(n.rigs)) out.push({ kind: "rig", ...at });
    else if (r < 0.62 + 0.04 * more(n.stations)) out.push({ kind: "station", ...at });
    const well = (chance, salt, edge) => {
      if (hash(i, j, salt) >= chance) return;
      const side = hash(i, j, salt + 3) < 0.5;
      const along = 0.05 + 0.9 * hash(i, j, salt + 5);
      out.push({ kind: "tree", x: (i + (side ? along : edge)) * CELL, z: (j + (side ? edge : along)) * CELL, h: at.h + salt - 4 });
    };
    for (const salt of [5, 6]) well(0.16 * n.wells, salt, 0.04);
    for (const salt of [21, 22]) well(0.21 * more(n.wells), salt, 0.96);
    return out;
  }

  // gl/flyover.ts
  var OBJ_VS = (
    /* glsl */
    `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNrm;
layout(location=2) in float aMat;
layout(location=3) in vec4 aInst; // x, z, heading, unused
uniform mat4 uVP;
out vec3 vWorld;
out vec3 vNormal;
out float vMat;
void main() {
  float c = cos(aInst.z), s = sin(aInst.z);
  vec3 p = vec3(c * aPos.x + s * aPos.z, aPos.y, -s * aPos.x + c * aPos.z) + vec3(aInst.x, 0.0, aInst.y);
  vNormal = vec3(c * aNrm.x + s * aNrm.z, aNrm.y, -s * aNrm.x + c * aNrm.z);
  vWorld = p;
  vMat = aMat;
  gl_Position = uVP * vec4(p, 1.0);
}`
  );
  var SHADOW_VS = (
    /* glsl */
    `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=3) in vec4 aInst;
uniform mat4 uVP;
uniform vec3 uKeyDir;
out vec3 vWorld;
void main() {
  float c = cos(aInst.z), s = sin(aInst.z);
  vec3 p = vec3(c * aPos.x + s * aPos.z, max(aPos.y, 0.0), -s * aPos.x + c * aPos.z) + vec3(aInst.x, 0.0, aInst.y);
  p -= uKeyDir * (p.y / uKeyDir.y);
  vWorld = p;
  gl_Position = uVP * vec4(p, 1.0);
}`
  );
  var COMMON = (
    /* glsl */
    `
uniform vec3 uCam, uKey, uZenith, uFloor, uPaper, uAccent;
uniform float uFogNear, uFogFar, uRim;
float fogAlpha(vec3 w) {
  float d = length(w - uCam);
  return 1.0 - smoothstep(uFogNear, uFogFar, d);
}
vec3 toSrgb(vec3 c) { return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); }
`
  );
  var OBJ_FS = (
    /* glsl */
    `#version 300 es
precision highp float;
in vec3 vWorld;
in vec3 vNormal;
in float vMat;
uniform vec3 uColor[4];
uniform vec3 uKeyDir;
${COMMON}
out vec4 frag;
void main() {
  vec3 V = normalize(uCam - vWorld);
  vec3 N = normalize(vNormal);
  if (dot(N, V) < 0.0) N = -N;
  vec3 base = uColor[int(vMat + 0.5)];
  // Exploded View's clay: a hemisphere, one wrapped key, a small highlight.
  float wrap = clamp((dot(N, uKeyDir) + 0.3) / 1.3, 0.0, 1.0);
  vec3 col = base * (mix(uFloor, uZenith, N.y * 0.5 + 0.5) + uKey * wrap);
  vec3 H = normalize(uKeyDir + V);
  col += uKey * 0.12 * pow(max(dot(N, H), 0.0), 40.0);
  col = mix(col, uPaper, pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.5) * uRim);
  float a = fogAlpha(vWorld);
  frag = vec4(toSrgb(col) * a, a);
}`
  );
  var GROUND_VS = (
    /* glsl */
    `#version 300 es
layout(location=0) in vec2 aXZ;
uniform mat4 uVP;
uniform vec3 uCam;
uniform float uExtent;
out vec3 vWorld;
void main() {
  vec3 p = vec3(uCam.x + aXZ.x * uExtent, 0.0, uCam.z + aXZ.y * uExtent);
  vWorld = p;
  gl_Position = uVP * vec4(p, 1.0);
}`
  );
  var GROUND_FS = (
    /* glsl */
    `#version 300 es
precision highp float;
in vec3 vWorld;
uniform vec3 uGround, uLine, uNear;
uniform float uLineA, uShade, uHills;
${COMMON}
out vec4 frag;
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), u.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), u.x), u.y);
}
/** The survey's height field \u2014 the same sheet as F\xB7E\xB7I's ground. */
float topo(vec2 p) {
  p *= 1.0 / 700.0;
  p += 0.6 * vec2(vnoise(p * 0.7 + 3.1), vnoise(p * 0.7 - 7.4));
  return 0.55 * vnoise(p) + 0.3 * vnoise(p * 2.1 + 11.0) + 0.15 * vnoise(p * 4.3 - 5.0);
}
float isoLine(float v) {
  float fw = max(fwidth(v), 1e-4);
  return (1.0 - clamp(abs(fract(v - 0.5) - 0.5) / fw, 0.0, 1.0)) * (1.0 - smoothstep(0.16, 0.5, fw));
}
void main() {
  float h = topo(vWorld.xz) * 22.0 * uHills;
  float g = max(isoLine(h) * 0.55, isoLine(h / 5.0)) * 0.75 * smoothstep(0.0, 0.2, uHills);
  // Nearer ground is deeper, so the field has a front and a back.
  float d = length(vWorld - uCam);
  vec3 col = mix(uGround, uNear, 0.12 * (1.0 - smoothstep(200.0, 3600.0, d)));
  col *= 1.0 + (0.12 * smoothstep(0.25, 0.75, topo(vWorld.xz)) - 0.06) * min(uHills, 1.0);
  col = mix(col, uLine, g * uLineA);
  col *= 1.0 - uShade * (1.0 - smoothstep(3000.0, 6000.0, d));
  float a = fogAlpha(vWorld);
  frag = vec4(toSrgb(col) * a, a);
}`
  );
  var toLinear = (c) => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  var mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  var lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  function readTokens(root, names) {
    const probe = document.createElement("span");
    probe.style.display = "none";
    probe.style.setProperty("transition-property", "none", "important");
    root.appendChild(probe);
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    const out = {};
    for (const n of names) {
      probe.style.color = `var(${n})`;
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = getComputedStyle(probe).color;
      ctx.fillRect(0, 0, 1, 1);
      const d = ctx.getImageData(0, 0, 1, 1).data;
      out[n] = [toLinear(d[0] / 255), toLinear(d[1] / 255), toLinear(d[2] / 255)];
    }
    probe.remove();
    return out;
  }
  function palette(root) {
    const t = readTokens(root, ["--foreground", "--background", "--primary", "--muted-foreground", "--card"]);
    const fg = t["--foreground"], bg = t["--background"], mf = t["--muted-foreground"], accent = t["--primary"], card = t["--card"];
    const dark = document.documentElement.classList.contains("dark") || lum(bg) < lum(fg);
    const black = [0, 0, 0];
    const ink = dark ? bg : fg;
    const clay = dark ? mix(card, mf, 0.55) : card;
    const white = dark ? fg : card;
    const inkTone = mix(mix(ink, accent, 0.35), clay, dark ? 0.35 : 0.12);
    const c = (k) => mix(clay, inkTone, k);
    return {
      colors: [clay, c(0.2), inkTone, accent],
      ground: dark ? mix(bg, mf, 0.05) : mix(bg, mf, 0.3),
      // The land is grey. Only the sky and parts of the rigs are blue.
      near: mf,
      line: mf,
      lineA: dark ? 0.55 : 0.7,
      shade: dark ? 0.6 : 0.5,
      key: mix(white, black, dark ? 0.3 : 0.3),
      zenith: mix(mix(white, accent, 0.18), black, dark ? 0.4 : 0.42),
      floor: dark ? mix(mix(mf, accent, 0.35), black, 0.6) : mix(mix(bg, accent, 0.45), black, 0.66),
      paper: bg,
      accent,
      rim: dark ? 0.35 : 0.1
    };
  }
  function compile(gl, vs, fs) {
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(`flyover shader: ${gl.getShaderInfoLog(s)}`);
      return s;
    };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`flyover link: ${gl.getProgramInfoLog(p)}`);
    const cache = /* @__PURE__ */ new Map();
    return {
      p,
      u: (n) => {
        if (!cache.has(n)) cache.set(n, gl.getUniformLocation(p, n));
        return cache.get(n);
      }
    };
  }
  var SPEED = 42;
  var ALT = 235;
  var FOG_NEAR = 3600;
  var FOG_FAR = 11e3;
  var REACH = Math.ceil(FOG_FAR / CELL) + 1;
  var KEY = norm([-0.8, 0.62, 0.42]);
  var START = [8238, -2587];
  var NEAR_CELLS = 7;
  var SHADOW_CELLS = 11;
  var Flyover = class {
    constructor(o) {
      this.o = o;
      __publicField(this, "gl");
      __publicField(this, "obj");
      __publicField(this, "ground");
      __publicField(this, "shadow");
      __publicField(this, "meshes", {});
      __publicField(this, "groundVao");
      __publicField(this, "groundBuf");
      __publicField(this, "geos");
      __publicField(this, "pal");
      __publicField(this, "raf", 0);
      __publicField(this, "visible", true);
      __publicField(this, "still");
      __publicField(this, "lost", false);
      __publicField(this, "disposed", false);
      __publicField(this, "clock", 0);
      __publicField(this, "lift", -1);
      __publicField(this, "last", 0);
      __publicField(this, "pos", [START[0], ALT, START[1]]);
      __publicField(this, "cellKey", "");
      __publicField(this, "shadows", { rig: 0, rigFar: 0, tree: 0, station: 0 });
      __publicField(this, "dpr", Math.min(2, window.devicePixelRatio || 1));
      __publicField(this, "frames", []);
      __publicField(this, "pointer", { x: 0, y: 0, sx: 0, sy: 0 });
      __publicField(this, "cleanups", []);
      __publicField(this, "lowPower", false);
      const gl = o.canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance" });
      if (!gl) throw new Error("WebGL2 unavailable");
      const info = gl.getExtension("WEBGL_debug_renderer_info");
      const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
      if (!window.KOC_HERO_ALLOW_SOFTWARE && /swiftshader|llvmpipe|softpipe|basic render|software/i.test(name)) throw new Error(`Software renderer: ${name}`);
      this.gl = gl;
      this.still = o.still;
      this.geos = { rig: rigMesh(), rigFar: rigMesh(true), tree: treeMesh(), station: stationMesh() };
      this.pal = palette(o.tokenRoot);
      this.init();
      this.bind();
      this.kick();
    }
    setStill(still) {
      this.still = still || this.lowPower;
      this.kick();
    }
    setField(field2) {
      this.o.field = field2;
      this.cellKey = "";
      this.kick();
    }
    dispose() {
      this.disposed = true;
      cancelAnimationFrame(this.raf);
      for (const c of this.cleanups) c();
      const gl = this.gl;
      if (gl.isContextLost()) return;
      for (const m of Object.values(this.meshes)) {
        gl.deleteVertexArray(m.vao);
        for (const b of m.buffers) gl.deleteBuffer(b);
      }
      gl.deleteVertexArray(this.groundVao);
      gl.deleteBuffer(this.groundBuf);
      gl.deleteProgram(this.obj.p);
      gl.deleteProgram(this.ground.p);
      gl.deleteProgram(this.shadow.p);
    }
    init() {
      const gl = this.gl;
      this.obj = compile(gl, OBJ_VS, OBJ_FS);
      this.ground = compile(gl, GROUND_VS, GROUND_FS);
      this.shadow = compile(gl, SHADOW_VS, GROUND_FS);
      for (const k of Object.keys(this.geos)) this.meshes[k] = this.upload(this.geos[k]);
      this.groundVao = gl.createVertexArray();
      gl.bindVertexArray(this.groundVao);
      this.groundBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.groundBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
      this.cellKey = "";
    }
    upload(g) {
      const gl = this.gl;
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const buffers = [];
      const attr = (loc, data, size) => {
        const b = gl.createBuffer();
        buffers.push(b);
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      };
      attr(0, g.pos, 3);
      attr(1, g.nrm, 3);
      attr(2, g.mat, 1);
      const ib = gl.createBuffer();
      buffers.push(ib);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(g.idx), gl.STATIC_DRAW);
      const inst = gl.createBuffer();
      buffers.push(inst);
      gl.bindBuffer(gl.ARRAY_BUFFER, inst);
      gl.enableVertexAttribArray(3);
      gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 0, 0);
      gl.vertexAttribDivisor(3, 1);
      gl.bindVertexArray(null);
      return { vao, inst, count: g.idx.length, instances: 0, buffers };
    }
    /** Re-place the field around the camera when it enters a new cell. */
    refreshField() {
      const ci = Math.floor(this.pos[0] / CELL), cj = Math.floor(this.pos[2] / CELL);
      const key = `${ci},${cj}`;
      if (key === this.cellKey) return;
      this.cellKey = key;
      const cells = [];
      for (let j = cj - REACH; j <= cj + REACH; j++)
        for (let i = ci - REACH; i <= ci + REACH; i++) {
          const d = Math.hypot(i - ci, j - cj);
          if (d <= REACH) cells.push([d, i, j]);
        }
      cells.sort((a, b) => a[0] - b[0]);
      const lists = { rig: [], rigFar: [], tree: [], station: [] };
      this.shadows = { rig: 0, rigFar: 0, tree: 0, station: 0 };
      for (const [d, i, j] of cells)
        for (const c of cellContent(i, j, this.o.field)) {
          const k = c.kind === "rig" && d > NEAR_CELLS ? "rigFar" : c.kind;
          lists[k].push(c.x, c.z, c.h, 0);
          if (d <= SHADOW_CELLS) this.shadows[k]++;
        }
      const gl = this.gl;
      for (const k of Object.keys(lists)) {
        const m = this.meshes[k];
        gl.bindBuffer(gl.ARRAY_BUFFER, m.inst);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lists[k]), gl.DYNAMIC_DRAW);
        m.instances = lists[k].length / 4;
      }
    }
    bind() {
      const c = this.o.canvas;
      const ro = new ResizeObserver(() => {
        this.resize();
        this.kick();
      });
      ro.observe(c);
      const io = new IntersectionObserver(([e]) => {
        this.visible = e.isIntersecting;
        this.kick();
      });
      io.observe(c);
      const onVis = () => this.kick();
      document.addEventListener("visibilitychange", onVis);
      const theme = new MutationObserver(() => {
        this.pal = palette(this.o.tokenRoot);
        this.kick();
      });
      theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
      const move = (e) => {
        if (e.pointerType !== "mouse") return;
        this.pointer.x = e.clientX / window.innerWidth * 2 - 1;
        this.pointer.y = e.clientY / window.innerHeight * 2 - 1;
      };
      window.addEventListener("pointermove", move, { passive: true });
      const onLost = (e) => {
        e.preventDefault();
        this.lost = true;
        cancelAnimationFrame(this.raf);
        this.raf = 0;
      };
      const onRestored = () => {
        this.lost = false;
        this.init();
        this.kick();
      };
      c.addEventListener("webglcontextlost", onLost);
      c.addEventListener("webglcontextrestored", onRestored);
      this.cleanups.push(
        () => ro.disconnect(),
        () => io.disconnect(),
        () => document.removeEventListener("visibilitychange", onVis),
        () => theme.disconnect(),
        () => window.removeEventListener("pointermove", move),
        () => c.removeEventListener("webglcontextlost", onLost),
        () => c.removeEventListener("webglcontextrestored", onRestored)
      );
      this.resize();
    }
    resize() {
      const c = this.o.canvas;
      const r = c.getBoundingClientRect();
      const budget = Math.sqrt(32e5 / Math.max(1, r.width * r.height));
      const d = Math.min(this.dpr, budget);
      const w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
      }
    }
    running() {
      return !this.still && this.visible && !document.hidden && !this.lost && !this.disposed;
    }
    /** Ask for a frame. Still, that is one frame; otherwise the loop runs while visible. */
    kick() {
      if (this.raf || this.disposed || this.lost) return;
      this.raf = requestAnimationFrame((t) => this.tick(t));
    }
    /** Masts are higher than the camera, so the flight climbs over a rig that is in its way. */
    climb(x, z) {
      const ci = Math.floor(x / CELL), cj = Math.floor(z / CELL);
      let up = 0;
      for (let j = cj - 2; j <= cj + 2; j++)
        for (let i = ci - 2; i <= ci + 2; i++)
          for (const c of cellContent(i, j, this.o.field)) if (c.kind === "rig") up = Math.max(up, 1 - Math.hypot(c.x - x, c.z - z) / 700);
      return up * up * (3 - 2 * up) * 240;
    }
    /** The flight path: heading drifts slowly and never repeats (incommensurate periods). */
    heading(t) {
      return 0.35 * Math.sin(t * 0.0105) + 0.22 * Math.sin(t * 69e-4 + 1.7) - 0.6;
    }
    tick(now) {
      this.raf = 0;
      if (this.disposed || this.lost) return;
      const run2 = this.running();
      const dt = run2 && this.last ? Math.min(0.1, (now - this.last) / 1e3) : 0;
      this.last = run2 ? now : 0;
      this.clock += dt;
      if (run2 && dt) {
        this.frames.push(dt * 1e3);
        if (this.frames.length > 45) this.frames.shift();
        if (this.frames.length === 45) {
          const med = [...this.frames].sort((a, b) => a - b)[22];
          if (med > 24 && this.dpr > 1) {
            this.dpr = Math.max(1, this.dpr - 0.5);
            this.frames = [];
            this.resize();
          } else if (med > 50) {
            this.lowPower = true;
            this.still = true;
          }
          this.o.onStats?.(1e3 / med, this.dpr);
        }
      }
      const hd = this.heading(this.clock);
      const x = this.pos[0] + Math.sin(hd) * SPEED * dt, z = this.pos[2] - Math.cos(hd) * SPEED * dt;
      const climb = this.climb(x, z);
      this.lift += (climb - this.lift) * (this.lift < 0 ? 1 : Math.min(1, dt * 0.8));
      if (this.lift < 0) this.lift = climb;
      this.pos = [x, ALT + 20 * Math.sin(this.clock * 0.025) + this.lift, z];
      const p = this.pointer;
      p.sx += (p.x - p.sx) * Math.min(1, dt * 2);
      p.sy += (p.y - p.sy) * Math.min(1, dt * 2);
      const look = hd + p.sx * 0.06;
      const pitch = -0.15 - p.sy * 0.025;
      const fwd = [Math.sin(look) * Math.cos(pitch), Math.sin(pitch), -Math.cos(look) * Math.cos(pitch)];
      const eye = this.pos;
      const target = [eye[0] + fwd[0] * 100, eye[1] + fwd[1] * 100, eye[2] + fwd[2] * 100];
      this.refreshField();
      this.draw(eye, target);
      if (run2) this.kick();
    }
    draw(eye, target) {
      const gl = this.gl;
      const c = this.o.canvas;
      const P = this.pal;
      const aspect = c.width / c.height;
      const vp = multiply(perspective(42 * DEG, aspect, 4, FOG_FAR * 1.2), lookAt(eye, target, [0, 1, 0]));
      gl.viewport(0, 0, c.width, c.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      const common = (s) => {
        gl.uniformMatrix4fv(s.u("uVP"), false, vp);
        gl.uniform3fv(s.u("uCam"), eye);
        gl.uniform3fv(s.u("uKey"), P.key);
        gl.uniform3fv(s.u("uZenith"), P.zenith);
        gl.uniform3fv(s.u("uFloor"), P.floor);
        gl.uniform3fv(s.u("uPaper"), P.paper);
        gl.uniform3fv(s.u("uAccent"), P.accent);
        gl.uniform1f(s.u("uFogNear"), FOG_NEAR);
        gl.uniform1f(s.u("uFogFar"), FOG_FAR);
        gl.uniform1f(s.u("uRim"), P.rim);
      };
      const o = this.obj;
      gl.useProgram(o.p);
      common(o);
      gl.uniform3fv(o.u("uColor[0]"), P.colors.flat());
      gl.uniform3fv(o.u("uKeyDir"), KEY);
      for (const k of ["rig", "rigFar", "station", "tree"]) {
        const m = this.meshes[k];
        if (!m.instances) continue;
        gl.bindVertexArray(m.vao);
        gl.drawElementsInstanced(gl.TRIANGLES, m.count, gl.UNSIGNED_INT, 0, m.instances);
      }
      const paint = (s, shade) => {
        gl.useProgram(s.p);
        common(s);
        gl.uniform3fv(s.u("uGround"), P.ground);
        gl.uniform3fv(s.u("uLine"), P.line);
        gl.uniform3fv(s.u("uNear"), P.near);
        gl.uniform1f(s.u("uLineA"), P.lineA);
        gl.uniform1f(s.u("uShade"), shade);
        gl.uniform1f(s.u("uHills"), this.o.field.hills);
      };
      paint(this.shadow, P.shade);
      gl.uniform3fv(this.shadow.u("uKeyDir"), KEY);
      for (const k of ["rig", "rigFar", "station", "tree"]) {
        if (!this.shadows[k]) continue;
        gl.bindVertexArray(this.meshes[k].vao);
        gl.drawElementsInstanced(gl.TRIANGLES, this.meshes[k].count, gl.UNSIGNED_INT, 0, this.shadows[k]);
      }
      const g = this.ground;
      paint(g, 0);
      gl.uniform1f(g.u("uExtent"), FOG_FAR * 1.1);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE_MINUS_DST_ALPHA, gl.ONE);
      gl.depthMask(false);
      gl.bindVertexArray(this.groundVao);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
    }
  };

  // hero.ts
  function field() {
    const h = window.KOC_DATA?.portal?.hero || {};
    const part = (v) => Math.min(2, Math.max(0, (typeof v === "number" ? v : 100) / 100));
    return { rigs: part(h.rigs), wells: part(h.wells), stations: part(h.stations), hills: part(h.hills) };
  }
  function start(root) {
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    root.prepend(canvas);
    const still = () => document.documentElement.dataset.motion === "off";
    try {
      const fly = new Flyover({ canvas, tokenRoot: root, still: still(), field: field() });
      document.addEventListener("koc:hero", () => fly.setField(field()));
      new MutationObserver(() => fly.setStill(still())).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-motion"]
      });
      root.dataset.state = "live";
    } catch {
      canvas.remove();
      root.dataset.state = "still";
    }
  }
  var run = () => document.querySelectorAll("[data-koc-hero]").forEach(start);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
})();
