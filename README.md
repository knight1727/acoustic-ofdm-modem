# Sound modem

Sends text from one computer to another with sound, using an ordinary loudspeaker and microphone.

**The results come from simulated rooms.** A test between two real computers is still to be done.

![Tool](report/figures/tool.png)

## Features

- OFDM with 97 carriers between 1.5 and 6 kHz
- Convolutional code with a soft Viterbi decoder, interleaver and CRC-16
- Pilots that follow the clock difference of two sound cards
- Browser tool: play, listen, or test in a simulated room

## Results

| Test | Result |
|---|---|
| Noise at 1 dB | 92 % of messages |
| Noise at 6 dB | 100 % of messages |
| 100 ppm clock difference, with tracking | 100 of 100 |
| 100 ppm clock difference, without tracking | 3 of 100 |

Method and limits: [report](report/report.pdf).

## Run it

Needs Node.js 22 or newer. There are no packages to install.

```
npm start              # http://127.0.0.1:4360
npm test
npm run experiments    # about 30 s
```

Messages are not encrypted.

Developed with AI assistance (Claude).
