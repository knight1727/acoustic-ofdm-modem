// Packet tests in simulated rooms. Writes report/results.json. Every method hears exactly the same sound.
import { writeFileSync } from 'node:fs'; import { cpus } from 'node:os'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { find, receive, send, symbols, RATE } from '../src/modem.js'; import { room } from '../src/room.js'; import { random } from '../src/dsp.js';
const SNRS = [-4, -3, -2, -1, 0, 1, 2, 3, 4, 6, 8, 10], PPM = [0, 25, 50, 100, 150, 200, 300], M = [['full', {}], ['noTrack', { track: false }], ['hard', { soft: false }]], RUNS = 200;
const message = (seed, n) => { const r = random(seed); return Array.from({ length: n }, () => String.fromCharCode(32 + Math.floor(r() * 95))).join(''); };
function test(job) { const r = random(job.seed), out = { ...job, count: 0, full: 0, noTrack: 0, hard: 0, wrong: 0, raw: 0 };
  for (let k = 0; k < job.runs; k++) { const t = message(job.seed * 1000 + k, 120), ppm = job.ppm === undefined ? (r() - 0.5) * 100 : (r() < 0.5 ? -1 : 1) * job.ppm, y = room(send(t), { snr: job.snr, echo: 0.1 + 0.4 * r(), ppm, seed: job.seed * 1000 + k, pad: 3000 }), found = find(y); out.count++;
    for (const [name, o] of M) { const g = receive(y, { ...o, found }); if (g.ok && g.text !== t) out.wrong++; out[name] += g.ok && g.text === t; if (name === 'full' && g.ok) out.raw += g.raw; } } return out; }
if (!isMainThread) { parentPort.postMessage(workerData.map(test)); }
else {
  const jobs = []; for (let part = 0; part < 4; part++) { SNRS.forEach((snr, i) => jobs.push({ kind: 'snr', snr, runs: RUNS / 4, seed: 7000 + i * 10 + part })); PPM.forEach((ppm, i) => jobs.push({ kind: 'ppm', snr: 10, ppm, runs: 25, seed: 8000 + i * 10 + part })); }
  const n = Math.max(1, Math.min(6, cpus().length - 2)), lots = Array.from({ length: n }, (_, k) => jobs.filter((_, i) => i % n === k));
  const all = (await Promise.all(lots.map((w) => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: w }).once('message', ok).once('error', no))))).flat();
  const sum = (kind, key, v) => all.filter((x) => x.kind === kind && x[key] === v).reduce((a, x) => { for (const k of ['count', 'full', 'noTrack', 'hard', 'wrong', 'raw']) a[k] = (a[k] ?? 0) + x[k]; return a; }, { [key]: v });
  const res = { snr: SNRS.map((v) => sum('snr', 'snr', v)), ppm: PPM.map((v) => sum('ppm', 'ppm', v)), seconds: send('x'.repeat(120)).length / RATE, symbols: symbols(120) };
  const pts = (snr) => { const g = receive(room(send(message(5, 120)), { snr, echo: 0.3, ppm: 40, seed: 5 })); return { ok: g.ok, raw: g.raw, points: g.points.slice(0, 600).map((p) => p.map((v) => +v.toFixed(2))) }; }; res.good = pts(20); res.poor = pts(4);
  writeFileSync('report/results.json', JSON.stringify(res)); console.table(res.snr); console.table(res.ppm); console.log(res.seconds, res.symbols, res.poor.raw);
}
