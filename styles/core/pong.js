/* ==========================================================
   CORE · ping pong with the robot. He stands at the far end, the guest's bat follows the pointer on a glass in front of the camera.
   ========================================================== */
import * as T from "../../assets/vendor/three.min.js";
const V = (...a) => new T.Vector3(...a), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), GLASS = 5.6, GIVE_UP = 15;

export function makeGame(kit, E, on) {
  const G = { state: "idle", n: 0, best: 0, live: false, hand: null, reach: V(-1.75, 0.95, 1.35), swing: 0 }, A = V(), B = V(), p = V(), me = V(), h = V(); let t = 0, dur = 1.15, wait = 0, arc = 0.55, pulse = 0, slot = 0;
  const { ball, mine, aim, trail } = kit, spot = (v) => v.set(-1.15 - Math.random() * 1.0, 0.45 + Math.random() * 1.35, 1.30 + Math.random() * 0.2);
  const box = () => { const [x0, x1, y0, y1] = E.court, w = x1 - x0, k = y1 - y0; return E.ray(x0 + w * (0.20 + Math.random() * 0.60), y0 + k * (0.24 + Math.random() * 0.50), GLASS); };
  G.serve = () => { if (G.state !== "idle") return; if (!G.live) { G.want = true; return; } G.want = false; // pressed while the arm is still on its way: he serves as soon as it is there
    G.state = "out"; t = 0; dur = 1.35; A.copy(ball.position); B.copy(box()); G.swing = 1; on("hit", 0); };
  G.stop = () => { G.want = false; G.state = "idle"; G.n = 0; t = 0; };
  G.point = (x, y) => { G.hand = x == null ? null : [x, y]; };
  const missed = (who) => { if (who === "guest") { on("miss", G.n); G.n = 0; } else { on("win", G.n); G.n = 0; } G.state = "gone"; wait = 0; };
  G.tick = (dt, k, toWorld) => {
    kit.g.visible = k > 0.01; if (!kit.g.visible) { G.live = false; return; } G.live = k > 0.9; if (G.want && G.live && t > 0.35) G.serve(); pulse *= Math.exp(-dt * 7); G.swing *= Math.exp(-dt * 6);
    if (G.hand) { h.copy(E.ray(G.hand[0], G.hand[1], GLASS)); me.lerp(h, 1 - Math.exp(-dt * 26)); } else me.lerp(h.copy(E.ray((E.court[0] + E.court[1]) / 2, E.court[2] + (E.court[3] - E.court[2]) * 0.6, GLASS)), 1 - Math.exp(-dt * 4));
    const size = E.phone ? 0.44 : 0.50, play = G.state === "out" || G.state === "back"; mine.position.copy(me); mine.scale.setScalar(size * (1 + pulse * 0.25)); mine.material.uniforms.uA.value += ((play ? 0.95 : G.hand ? 0.45 : 0) * k - mine.material.uniforms.uA.value) * (1 - Math.exp(-dt * 8));
    let a = 0;
    if (G.state === "idle") { t += dt; toWorld(p); p.y += Math.abs(Math.sin(t * 4.2)) * 0.42 + 0.13; p.z += 0.02; ball.position.lerp(p, 1 - Math.exp(-dt * 30)); G.reach.lerp(V(-1.60, 0.62, 1.42), 1 - Math.exp(-dt * 4)); G.flat = true; }
    else {
      G.flat = false; t += dt / dur; const u = t; p.lerpVectors(A, B, u); p.y += 4 * arc * u * (1 - u); ball.position.copy(p);
      if (G.state === "out") { a = clamp(u * 2) * (1 - clamp((u - 1) * 6)); aim.position.copy(B); aim.scale.setScalar(size * (1 + 1.9 * (1 - clamp(u)))); if (u >= 1) { if (Math.hypot(me.x - B.x, me.y - B.y) < size * 1.22) { G.n++; G.best = Math.max(G.best, G.n); pulse = 1; on("hit", G.n); A.copy(B); spot(B); if (G.n >= GIVE_UP) B.x -= 1.4; G.robotAt = B.clone(); E.local(G.robotAt); if (G.n < GIVE_UP) G.reach.copy(G.robotAt); G.state = "back"; t = 0; dur = Math.max(0.60, 1.10 - G.n * 0.035); } else missed("guest"); } }
      else if (G.state === "back") { if (u >= 1) { if (G.n >= GIVE_UP) missed("robot"); else { A.copy(B); B.copy(box()); G.state = "out"; t = 0; dur = Math.max(0.68, 1.22 - G.n * 0.036); G.swing = 1; on("his", G.n); } } }
      else { wait += dt; if (wait > 0.75) { G.state = "idle"; t = 0; toWorld(ball.position); } }
    }
    aim.material.uniforms.uA.value = a * 0.9 * k; ball.material.opacity = 1; ball.visible = k > 0.3; const fade = G.state === "gone" ? 1 - clamp(wait / 0.6) : 1; ball.scale.setScalar(Math.max(0.001, fade));
    slot += dt; if (slot > 0.022) { slot = 0; for (let i = trail.length - 1; i > 0; i--) trail[i].userData.p.copy(trail[i - 1].userData.p); trail[0].userData.p.copy(ball.position); } trail.forEach((s, i) => { s.position.copy(s.userData.p); s.scale.setScalar(0.42 * (1 - i / trail.length) + 0.08); s.material.opacity = G.state === "idle" ? 0 : 0.42 * (1 - i / trail.length) * k * fade; });
  };
  return G;
}
