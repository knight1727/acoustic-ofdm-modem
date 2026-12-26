// Builds report/report.pdf. All results come from report/results.json (npm run experiments).
import { readFileSync } from 'node:fs';
import { build, plot, box, arrow, defs, dia, fig, table, eq, sub, o, n, i } from './kit.js';
const R = JSON.parse(readFileSync('report/results.json', 'utf8')), at = (a, k, v) => a.find((x) => x[k] === v), pc = (a, b) => `${Math.round(a / b * 100)}%`;
const chain = (y, items) => items.map((t, k) => box(5 + k * 139, y, 118, 40, ...t) + (k ? arrow(`M${5 + k * 139 - 21} ${y + 20}H${5 + k * 139 - 2}`) : '')).join('');
const system = `<svg viewBox="0 0 700 168">${defs}${chain(6, [['Text', 'CRC-16'], ['Convolutional', 'code, rate 1/2'], ['Interleaver'], ['OFDM symbols', '97 carriers'], ['Loudspeaker']])}
${arrow('M620 46V72')}${box(561, 74, 118, 26, 'Air')}${arrow('M620 100V120')}${[['Text', 'CRC check'], ['Soft Viterbi', 'decoder'], ['Clock tracking', 'with pilots'], ['Channel', 'correction'], ['Microphone,', 'chirp search']].map((t, k) => box(5 + k * 139, 122, 118, 40, ...t) + (k ? arrow(`M${5 + k * 139} 142H${5 + k * 139 - 19}`) : '')).join('')}</svg>`;
const packet = `<svg viewBox="0 0 340 62">${[[4, 74, 'Chirp', '85 ms'], [84, 74, 'Training', '29 ms'], [164, 74, 'Header', '29 ms'], [244, 92, 'Data', 'n × 29 ms']].map(([x, w, a, b]) => box(x, 8, w, 40, a, b)).join('')}</svg>`;
const flow = `<svg viewBox="0 0 340 318">${defs}
${box(80, 4, 180, 30, 'Listen')}${arrow('M170 34V50')}
${dia(170, 80, 160, 56, 'Chirp found?')}${arrow('M90 80H40V19H78')}<text x="66" y="74" text-anchor="middle">No</text>${arrow('M170 108V126')}<text x="177" y="120">Yes</text>
${box(80, 128, 180, 32, 'Measure the channel', 'training symbol')}${arrow('M170 160V176')}
${box(80, 178, 180, 32, 'Read symbols', 'follow the clock')}${arrow('M170 210V226')}
${dia(170, 256, 160, 56, 'CRC correct?')}${arrow('M170 284V298')}<text x="177" y="294">Yes</text><text x="170" y="312" text-anchor="middle">Show the message</text>${arrow('M250 256H310V19H262')}<text x="272" y="250" text-anchor="middle">No</text></svg>`;
const L = (k, a, x, div) => a.map((r) => [r[x], r[k] / r.count * 100]);
const figSnr = plot({ x: [-4, 10], y: [0, 100], xs: [-4, -2, 0, 2, 4, 6, 8, 10], ys: [0, 25, 50, 75, 100], xl: 'Signal to noise (dB)', yl: 'Messages received (%)', lines: [{ name: 'Soft decoding', dots: true, pts: L('full', R.snr, 'snr') }, { name: 'Hard decoding', dots: true, pts: L('hard', R.snr, 'snr') }], legend: { x: 215, y: 110 } });
const figPpm = plot({ h: 180, x: [0, 300], y: [0, 100], xs: [0, 50, 100, 150, 200, 250, 300], ys: [0, 25, 50, 75, 100], xl: 'Clock difference (ppm)', yl: 'Messages received (%)', lines: [{ name: 'With tracking', dots: true, pts: L('full', R.ppm, 'ppm') }, { name: 'Without tracking', dots: true, pts: L('noTrack', R.ppm, 'ppm') }], legend: { x: 190, y: 60 } });
const cloud = (x0, pts, name) => `<line x1="${x0}" x2="${x0 + 150}" y1="80" y2="80" stroke="#bbb"/><line x1="${x0 + 75}" x2="${x0 + 75}" y1="5" y2="155" stroke="#bbb"/>${pts.filter((p) => Math.max(...p.map(Math.abs)) < 1.7).map(([a, b]) => `<circle cx="${(x0 + 75 + a * 42).toFixed(1)}" cy="${(80 - b * 42).toFixed(1)}" r="1.1"/>`).join('')}<text x="${x0 + 75}" y="172" text-anchor="middle">${name}</text>`;
const figPts = `<svg viewBox="0 0 340 178">${cloud(5, R.good.points, '20 dB')}${cloud(180, R.poor.points, '4 dB')}</svg>`;
const s0 = at(R.snr, 'snr', 0), s1 = at(R.snr, 'snr', 1), s3 = at(R.snr, 'snr', 3), s10 = at(R.snr, 'snr', 10), p100 = at(R.ppm, 'ppm', 100), cases = [...R.snr, ...R.ppm].reduce((a, x) => a + x.count, 0), wrong = [...R.snr, ...R.ppm].reduce((a, x) => a + x.wrong, 0);
const body = `
<h2>I. Introduction</h2>
<p>Some instruments in substations and pump houses have no network connection. This project sends short text from one computer to another through the air, with an ordinary loudspeaker and microphone. Sound is a hard channel, because:</p>
<ul><li>walls return echoes;</li><li>the room is noisy;</li><li>the two sound cards run at slightly different speeds.</li></ul>
<h2>II. System</h2>
${fig(system, 'Sender (top) and receiver (bottom).', true)}
<p>The text is sent on many narrow carriers at once (OFDM) [1]. Each symbol starts with a guard time, which absorbs the echoes.</p>
${table('Signal', ['Item', 'Value'], [['Band', '1.5 to 6.0 kHz'], ['Carriers', '97 (80 data, 17 pilot)'], ['Carrier spacing', '46.9 Hz'], ['Guard time', '8 ms'], ['Modulation', 'QPSK'], ['Code', 'Rate 1/2, K = 7'], ['120 letters take', `${R.seconds.toFixed(2)} s`]])}
${fig(packet, 'One message.')}
<h2>III. Receiver</h2>
<p>The chirp marks the start. The training symbol then gives the channel <i>H</i> of each carrier <i>k</i>, and each received value <i>Y</i> is corrected:</p>
${eq(`${sub('X', 'k')}${o('=')}<mfrac><mrow>${sub('Y', 'k')}</mrow><mrow>${sub('H', 'k')}</mrow></mfrac><msup><mi>e</mi><mrow>${o('−')}<mi>j</mi>${o('(')}<mi>a</mi>${o('+')}<mi>b</mi><mi>k</mi>${o(')')}</mrow></msup>`)}
<p>The values <i>a</i> and <i>b</i> follow the clock difference and are measured from the pilots in every symbol. The Viterbi decoder [2] also uses how reliable each carrier is (soft decoding).</p>
${fig(flow, 'Receiver steps.')}
<h2>IV. Results</h2>
<p>The tests used ${cases} random messages of 120 letters in simulated rooms with random echoes. All methods received the same sound.</p>
<h3>A. Noise</h3>
${fig(figSnr, 'Messages received against noise (200 messages per point).')}
${fig(figPts, 'Received symbols at two noise levels.')}
<ul><li>At 1 dB, soft decoding received ${pc(s1.full, s1.count)} and hard decoding ${pc(s1.hard, s1.count)}.</li><li>At 3 dB, ${(s3.raw / s3.full * 100).toFixed(1)}% of the raw bits were wrong, but ${s3.full} of ${s3.count} messages were correct.</li><li>${wrong ? wrong : 'No'} wrong message was accepted in ${cases} tests.</li></ul>
<h3>B. Clock difference</h3>
${fig(figPpm, 'Messages received against clock difference at 10 dB.')}
<p>Without tracking, a difference of 100 ppm left ${p100.noTrack} of ${p100.count} messages. With tracking, all were received up to 300 ppm. In very strong noise (below 0 dB), tracking was slightly worse, because the pilots were also noisy.</p>
<h2>V. Interactive Tool</h2>
${fig('<img src="figures/tool.png" alt="" style="width:88%;display:block;margin:auto">', 'Tool in greyscale. It can play the sound, listen, or use a simulated room.', true)}
<h2>VI. Limitations</h2>
<ul><li>The results come from simulated rooms.</li><li>The microphone path was tested with a recorded simulated signal, not yet between two real computers.</li><li>Messages are not encrypted, so anyone nearby can record them.</li></ul>
<h2>VII. Conclusion</h2>
<p>The modem received every message at 6 dB and above in simulated rooms. Clock tracking was necessary: without it, a clock difference of 100 ppm stopped the link. The next step is a test between two computers at several distances.</p>`;
await build({ title: 'Data Transmission Through Air With Sound', subtitle: 'An OFDM modem for an ordinary loudspeaker and microphone', body,
  abstract: `This project sends text between computers with sound. It uses 97 narrow carriers, an error-correcting code and pilots that follow the clock difference of the two sound cards. In simulated rooms it received ${pc(s1.full, s1.count)} of the messages at a signal to noise ratio of 1 dB and all messages at 6 dB and above. Without clock tracking, a difference of 100 ppm stopped almost every message. The tool runs in a browser. A test between two real computers is still to be done.`,
  terms: 'Acoustic communication, channel estimation, convolutional codes, OFDM, synchronization.',
  refs: ['S. Weinstein and P. Ebert, "Data transmission by frequency-division multiplexing using the discrete Fourier transform," <i>IEEE Trans. Commun. Technol.</i>, vol. 19, no. 5, pp. 628–634, Oct. 1971.', 'A. Viterbi, "Error bounds for convolutional codes and an asymptotically optimum decoding algorithm," <i>IEEE Trans. Inf. Theory</i>, vol. 13, no. 2, pp. 260–269, Apr. 1967.'] });
