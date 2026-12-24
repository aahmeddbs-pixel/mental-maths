/* Qur'an recitation comparison (browser and Node).
   A recitation becomes a sequence of sound frames (MFCC, 20 ms apart, normalised per recording so a child's voice
   and a sheikh's voice can be compared). The student's frames are lined up with the sheikh's by dynamic time warping;
   from that alignment come three tajweed lines:
     sound  – makharij and letter sounds: how close each aligned frame sounds to the sheikh's
     timing – madd and pacing: whether long vowels and ghunnah are held for the same share of time as the sheikh's
     flow   – fluency: stops, restarts and long pauses the sheikh does not make
   Each line becomes a percentage using anchors measured for that ayah: "good" = how far a second expert qari is from
   the reference qari, "bad" = how far an out-of-order version is. A vocal-tract warp search lets a child's higher voice
   match an adult's. This is an automatic estimate to guide practice; a teacher is the real judge. */
(function (root) {
"use strict";
const SR = 16000, WIN = 400, HOP = 320, NFFT = 512, NMEL = 26, NC = 10;
const hamm = new Float32Array(WIN).map((_, i) => 0.54 - 0.46 * Math.cos(2 * Math.PI * i / (WIN - 1)));
function fft(re, im) { // in place, radix 2
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) { const ur = re[i + k], ui = im[i + k], vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } } }
const mel = f => 2595 * Math.log10(1 + f / 700), imel = m => 700 * (Math.pow(10, m / 2595) - 1);
const FB = {};
function bank(warp) { const key = warp.toFixed(3); if (FB[key]) return FB[key];
  const lo = mel(80), hi = mel(7600), pts = []; for (let i = 0; i < NMEL + 2; i++) pts.push(imel(lo + (hi - lo) * i / (NMEL + 1)) * warp);
  const bins = pts.map(f => Math.min(NFFT / 2, Math.floor((NFFT + 1) * f / SR))), F = [];
  for (let m = 1; m <= NMEL; m++) { const w = new Float32Array(NFFT / 2 + 1);
    for (let k = bins[m - 1]; k < bins[m]; k++) w[k] = (k - bins[m - 1]) / Math.max(1, bins[m] - bins[m - 1]);
    for (let k = bins[m]; k <= bins[m + 1]; k++) w[k] = (bins[m + 1] - k) / Math.max(1, bins[m + 1] - bins[m]); F.push(w); }
  return (FB[key] = F); }
const DCT = []; for (let c = 1; c <= NC; c++) { const r = new Float32Array(NMEL); for (let m = 0; m < NMEL; m++) r[m] = Math.cos(Math.PI * c * (m + 0.5) / NMEL); DCT.push(r); }
/* frames, energy, silence trimming */
function frameEnergy(x) { const n = Math.max(0, Math.floor((x.length - WIN) / HOP) + 1), e = new Float32Array(n);
  for (let f = 0; f < n; f++) { let s = 0; for (let i = 0; i < WIN; i++) { const v = x[f * HOP + i]; s += v * v; } e[f] = 10 * Math.log10(s / WIN + 1e-12); } return e; }
function trim(x) { const e = frameEnergy(x); if (!e.length) return x; let mx = -200; for (const v of e) mx = Math.max(mx, v);
  const th = Math.max(-55, mx - 35); let a = 0, b = e.length - 1; while (a < b && e[a] < th) a++; while (b > a && e[b] < th) b--;
  const s = Math.max(0, (a - 5) * HOP), t = Math.min(x.length, (b + 6) * HOP + WIN); return x.subarray(s, t); }
function features(pcm, warp) {
  warp = warp || 1; const x0 = trim(pcm), x = new Float32Array(x0.length); x[0] = x0[0] || 0; for (let i = 1; i < x0.length; i++) x[i] = x0[i] - 0.97 * x0[i - 1];
  const n = Math.max(0, Math.floor((x.length - WIN) / HOP) + 1), F = bank(warp), mf = new Float32Array(n * NC), en = new Float32Array(n);
  const re = new Float32Array(NFFT), im = new Float32Array(NFFT), lm = new Float32Array(NMEL);
  for (let f = 0; f < n; f++) { re.fill(0); im.fill(0); let s = 0;
    for (let i = 0; i < WIN; i++) { const v = x[f * HOP + i]; re[i] = v * hamm[i]; s += x0[f * HOP + i] * x0[f * HOP + i]; } en[f] = 10 * Math.log10(s / WIN + 1e-12);
    fft(re, im); const P = new Float32Array(NFFT / 2 + 1); for (let k = 0; k <= NFFT / 2; k++) P[k] = re[k] * re[k] + im[k] * im[k];
    for (let m = 0; m < NMEL; m++) { let a = 0; const w = F[m]; for (let k = 0; k <= NFFT / 2; k++) if (w[k]) a += w[k] * P[k]; lm[m] = Math.log(a + 1e-10); }
    for (let c = 0; c < NC; c++) { let a = 0; for (let m = 0; m < NMEL; m++) a += DCT[c][m] * lm[m]; mf[f * NC + c] = a; } }
  for (let c = 0; c < NC; c++) { let mu = 0, sd = 0; for (let f = 0; f < n; f++) mu += mf[f * NC + c]; mu /= n || 1;   // per-recording normalisation
    for (let f = 0; f < n; f++) sd += (mf[f * NC + c] - mu) ** 2; sd = Math.sqrt(sd / (n || 1)) || 1;
    for (let f = 0; f < n; f++) mf[f * NC + c] = (mf[f * NC + c] - mu) / sd; }
  let mx = -200; for (const v of en) mx = Math.max(mx, v); const sil = new Uint8Array(n); for (let f = 0; f < n; f++) sil[f] = en[f] < mx - 30 ? 1 : 0;
  return { n, mf, sil, dur: n * HOP / SR };
}
/* compact form for the reference files */
function pack(F) { const q = new Int8Array(F.n * NC); for (let i = 0; i < q.length; i++) q[i] = Math.max(-127, Math.min(127, Math.round(F.mf[i] * 25)));
  const b64 = typeof Buffer !== "undefined" ? Buffer.from(q.buffer).toString("base64") : btoa(String.fromCharCode.apply(null, new Uint8Array(q.buffer)));
  let s = ""; for (const v of F.sil) s += v; return { n: F.n, mf: b64, sil: s.replace(/(.)\1*/g, m => m[0] + m.length + ",") }; }
function unpack(P) { let bin; if (typeof Buffer !== "undefined") bin = new Uint8Array(Buffer.from(P.mf, "base64")); else { const s = atob(P.mf); bin = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) bin[i] = s.charCodeAt(i); }
  const q = new Int8Array(bin.buffer), mf = new Float32Array(q.length); for (let i = 0; i < q.length; i++) mf[i] = q[i] / 25;
  const sil = new Uint8Array(P.n); let k = 0; P.sil.split(",").filter(Boolean).forEach(r => { const v = +r[0], c = +r.slice(1); for (let i = 0; i < c && k < P.n; i++) sil[k++] = v; });
  return { n: P.n, mf, sil, dur: P.n * HOP / SR }; }
/* dynamic time warping with a band; returns mean frame distance and the path */
function dtw(A, B) {
  const n = A.n, m = B.n; if (!n || !m) return { cost: 9, path: [] };
  const band = Math.max(40, Math.round(0.3 * Math.max(n, m))), INF = 1e18, D = new Float64Array((n + 1) * (m + 1)).fill(INF), S = new Uint32Array((n + 1) * (m + 1)), M = m + 1;
  D[0] = 0; const d = (i, j) => { let s = 0; for (let c = 0; c < NC; c++) { const v = A.mf[i * NC + c] - B.mf[j * NC + c]; s += v * v; } return Math.sqrt(s / NC); };
  for (let i = 1; i <= n; i++) { const jc = Math.round(i * m / n), j0 = Math.max(1, jc - band), j1 = Math.min(m, jc + band);
    for (let j = j0; j <= j1; j++) { const c = d(i - 1, j - 1), a = D[(i - 1) * M + j - 1], b = D[(i - 1) * M + j], e = D[i * M + j - 1];
      let best = a, st = S[(i - 1) * M + j - 1]; if (b < best) { best = b; st = S[(i - 1) * M + j]; } if (e < best) { best = e; st = S[i * M + j - 1]; }
      D[i * M + j] = best + c; S[i * M + j] = st + 1; } }
  const tot = D[n * M + m]; if (tot >= INF) return { cost: 9, path: [] };
  const path = []; let i = n, j = m; while (i > 0 && j > 0) { path.push([i - 1, j - 1]); const a = D[(i - 1) * M + j - 1], b = D[(i - 1) * M + j], e = D[i * M + j - 1];
    if (a <= b && a <= e) { i--; j--; } else if (b <= e) i--; else j--; }
  path.reverse(); return { cost: tot / S[n * M + m], path };
}
/* the three line costs for reference R and student X */
function costs(R, X) {
  const w = dtw(R, X), p = w.path; if (!p.length) return { sound: 9, timing: 9, flow: 1, ratio: 0 };
  const ratio = X.n / R.n; let dev = 0, k = 0;   // timing: local speed compared with the overall speed, over half-second stretches
  for (let s = 0; s + 25 <= R.n; s += 12) { const a = p.find(q => q[0] >= s), b = p.find(q => q[0] >= s + 25) || p[p.length - 1]; if (!a || !b) continue;
    if (R.sil.slice(s, s + 25).reduce((x, y) => x + y, 0) > 20) continue; const r = Math.max(1, b[1] - a[1]) / 25; dev += Math.abs(Math.log(r / ratio)); k++; }
  const timing = (k ? dev / k : 0) + 0.6 * Math.max(0, Math.abs(Math.log(ratio)) - Math.log(1.35));
  let stall = 0, run = 0, last = -1;   // flow: the student holding one place (stops, restarts) or pausing where the sheikh does not
  for (const [i, j] of p) { if (i === last) { run++; if (run > 15 && X.sil[j] && !R.sil[i]) stall++; } else run = 0; last = i; }
  return { sound: w.cost, timing, flow: stall / X.n, ratio };
}
function pct(c, g, b) { if (!(b > g)) return c <= g ? 95 : 0; return Math.max(0, Math.min(100, Math.round(95 * (b - c) / (b - g)))); }
/* student recording against one or more references; tries a few vocal-tract warps for a child's voice */
function score(pcm, refs, anchors, opt) {
  opt = opt || {}; let best = null;
  for (const warp of opt.warps || [1, 0.94, 0.88, 0.82]) { const X = features(pcm, warp); if (X.n < 10) continue;
    for (const R of refs) { const c = costs(R, X); if (!best || c.sound < best.c.sound) best = { c, warp }; } }
  if (!best) return null;
  const a = anchors, c = best.c, L = { sound: pct(c.sound, a.sound[0], a.sound[1] * (opt.lenient || 1)), timing: pct(c.timing, a.timing[0], a.timing[1]), flow: pct(c.flow, a.flow[0], a.flow[1]) };
  return { lines: L, costs: c, warp: best.warp, tooShort: c.ratio < 0.45, tooLong: c.ratio > 2.2 };
}
const API = { SR, features, pack, unpack, dtw, costs, pct, score, trim };
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.QFEAT = API;
})(typeof window !== "undefined" ? window : globalThis);
