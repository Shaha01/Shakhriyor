/* ==========================================================
   ARSENAL: gets an object ready for the page. Static parts are glued into one mesh with colour and matter in the vertices,
   moving groups stay separate. The same code runs in the workshop, which bakes the shade of every vertex.
   ========================================================== */
const TEX = { rubber: 1, wood: 2, brushed: 3, leather: 4, carbon: 5, fabric: 6, paper: 7 };

const poses = (item, fn) => { const nodes = []; item.group.traverse((o) => nodes.push(o)); const snap = () => nodes.map((o) => { o.updateMatrix(); return o.matrix.elements.map((v) => Math.round(v * 1e5)).join(); }); fn(0); const a = snap(), moved = new Set(); for (const s of [0.31, 1.27, 2.9]) { fn(s); snap().forEach((m, i) => { if (m !== a[i]) moved.add(nodes[i]); }); } fn(0); return moved; };
export const rest = (item) => { if (item.act) item.act(1); if (item.storm) item.storm(0); if (item.act2) item.act2(0); item.update(0); };

export function prepare(T, item) {
  const moved = poses(item, (t) => { if (item.act) item.act(t ? 0.4 : 1); if (item.storm) item.storm(t ? 1 : 0); if (item.act2) item.act2(t ? 1 : 0); item.update(t); }); rest(item); item.group.updateMatrixWorld(true);
  const buckets = new Map(), parts = [], keep = [];
  item.group.traverse((o) => {
    if (!o.isMesh) { if (o.isLine || o.isPoints) keep.push(o); return; } const m = o.material; if (!m.isMeshStandardMaterial) { keep.push(o); return; }
    let node = o; while (node !== item.group && !moved.has(node)) node = node.parent; const kind = o.userData.counter ? "counter" : o.userData.kind ? o.userData.kind : m.transparent ? "glass" : "solid", alone = o.isInstancedMesh || o.userData.live || (moved.has(o) && o === node);
    const key = (alone ? o.uuid : node.uuid) + kind; let b = buckets.get(key); if (!b) { b = { node: alone ? o.parent : node, kind, list: [], alone: alone ? o : null, opacity: m.opacity }; buckets.set(key, b); } b.list.push(o);
  });
  for (const b of buckets.values()) {
    let n = 0, ni = 0; for (const o of b.list) { n += o.geometry.attributes.position.count; ni += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count; }
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), V = new Float32Array(n * 2), C = new Uint8Array(n * 4), M = new Uint8Array(n * 4), E = new Uint8Array(n * 2).fill(255), I = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), inv = new T.Matrix4(), mx = new T.Matrix4(), nm = new T.Matrix3(), v = new T.Vector3(); let a = 0, k = 0;
    for (const o of b.list) {
      const g = o.geometry, p = g.attributes.position, q = g.attributes.normal, w = g.attributes.uv, m = o.material, d = m.userData || {}; if (b.alone) mx.identity(); else mx.copy(inv.copy(b.node.matrixWorld).invert()).multiply(o.matrixWorld); nm.getNormalMatrix(mx); const flip = mx.determinant() < 0;
      const c = m.color.clone(), e = m.emissive && m.emissiveIntensity > 0 && (m.emissive.r + m.emissive.g + m.emissive.b) > 0 ? clamp1(m.emissiveIntensity * 0.5) : 0; if (e && c.r + c.g + c.b < 0.02) c.copy(m.emissive); const s = (x) => Math.round(Math.sqrt(clamp1(x)) * 255), fin = o.userData.finish ? 255 : o.userData.inside ? 128 : 0, tex = (TEX[d.tex] || 0) * 20;
      for (let i = 0; i < p.count; i++) { const j = a + i; v.fromBufferAttribute(p, i).applyMatrix4(mx); P[j * 3] = v.x; P[j * 3 + 1] = v.y; P[j * 3 + 2] = v.z; v.fromBufferAttribute(q, i).applyMatrix3(nm).normalize(); N[j * 3] = v.x; N[j * 3 + 1] = v.y; N[j * 3 + 2] = v.z; if (w) { V[j * 2] = w.getX(i); V[j * 2 + 1] = w.getY(i); } C[j * 4] = s(c.r); C[j * 4 + 1] = s(c.g); C[j * 4 + 2] = s(c.b); C[j * 4 + 3] = Math.round(e * 255); M[j * 4] = Math.round(m.metalness * 255); M[j * 4 + 1] = Math.round(m.roughness * 255); M[j * 4 + 2] = Math.round((m.clearcoat || 0) * 255); M[j * 4 + 3] = fin; E[j * 2 + 1] = tex; }
      const x = g.index, cnt = x ? x.count : p.count; for (let i = 0; i < cnt; i += 3) { const A = x ? x.getX(i) : i, B = x ? x.getX(i + 1) : i + 1, D = x ? x.getX(i + 2) : i + 2; I[k++] = a + A; I[k++] = a + (flip ? D : B); I[k++] = a + (flip ? B : D); } a += p.count;
    }
    const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(P, 3)); geo.setAttribute("normal", new T.BufferAttribute(N, 3)); geo.setAttribute("uv", new T.BufferAttribute(V, 2)); geo.setAttribute("aCol", new T.BufferAttribute(C, 4, true)); geo.setAttribute("aMat", new T.BufferAttribute(M, 4, true)); geo.setAttribute("aExt", new T.BufferAttribute(E, 2, true)); geo.setIndex(new T.BufferAttribute(I, 1));
    parts.push({ node: b.node, kind: b.kind, geo, alone: b.alone, opacity: b.opacity, dash: b.list[0].userData.dash });
  }
  return { item, parts, keep };
}
const flat = (p) => p.kind !== "solid" && p.kind !== "glass";
const clamp1 = (x) => Math.min(1, Math.max(0, x));

// swaps the modelling materials for the ones of the page
export function dress(T, ready, mats) {
  const drop = []; ready.item.group.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial) drop.push(o); });
  for (const p of ready.parts) {
    const m = mats(p); if (p.alone) { const o = p.alone, live = o.userData.live; if (live) for (const a of ["aCol", "aMat", "aExt"]) o.geometry.setAttribute(a, p.geo.attributes[a]); else o.geometry = p.geo; o.material = m; p.mesh = o; continue; }
    p.mesh = new T.Mesh(p.geo, m); p.node.add(p.mesh);
  }
  for (const o of drop) if (o.material.isMeshStandardMaterial) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); }
  return ready;
}

// a lighter index over the same vertices, for the small copies in the open case: vertices of one cell with the same side, colour and matter become one, what looks down into the nest is left out
export function thin(T, mesh, cell) {
  const g = mesh.geometry, W = mesh.matrixWorld.elements, P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.aCol.array, M = g.attributes.aMat.array, I = g.index.array, n = P.length / 3, to = new Uint32Array(n), down = new Uint8Array(n), at = new Map(), out = [], had = new Set(), q = (v) => Math.round(v / cell) + 512, s = (v) => Math.round(v * 1.45) + 2;
  for (let i = 0; i < n; i++) { const a = i * 3, b = i * 4, key = (((q(P[a]) * 1024 + q(P[a + 1])) * 1024 + q(P[a + 2])) * 128 + s(N[a]) * 25 + s(N[a + 1]) * 5 + s(N[a + 2])) * 4096 + ((C[b] * 7 + C[b + 1] * 31 + C[b + 2] * 113 + M[b + 3] * 5) & 4095), r = at.get(key); if (r === undefined) { at.set(key, i); to[i] = i; } else to[i] = r; down[i] = W[2] * N[a] + W[6] * N[a + 1] + W[10] * N[a + 2] < -0.42 ? 1 : 0; }
  for (let i = 0; i < I.length; i += 3) { if (down[I[i]] && down[I[i + 1]] && down[I[i + 2]]) continue; const a = to[I[i]], b = to[I[i + 1]], c = to[I[i + 2]]; if (a === b || b === c || a === c) continue; const m = Math.min(a, b, c), k = m === a ? (a * 131072 + b) * 131072 + c : m === b ? (b * 131072 + c) * 131072 + a : (c * 131072 + a) * 131072 + b; if (had.has(k)) continue; had.add(k); out.push(a, b, c); }
  const t = new T.BufferGeometry(); for (const k in g.attributes) t.setAttribute(k, g.attributes[k]); t.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(out) : new Uint16Array(out), 1)); return t;
}

/* ---------- baked shade: one byte for every vertex, in the order of parts ---------- */
export function applyShade(ready, bytes, from) { let i = from; for (const p of ready.parts) { if (flat(p)) continue; const e = p.geo.attributes.aExt, n = e.count; for (let k = 0; k < n; k++) e.array[k * 2] = bytes[i++]; e.needsUpdate = true; } return i; }
export const shadeCount = (ready) => ready.parts.reduce((n, p) => n + (flat(p) ? 0 : p.geo.attributes.position.count), 0);
