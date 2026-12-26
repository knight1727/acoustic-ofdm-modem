// Screenshot for the report (needs npm start).
import { shoot } from './shot.js';
await shoot([{ file: 'report/figures/tool.png', url: 'http://127.0.0.1:4360/', width: 1080, height: 790, scale: 3, grey: true, prepare: 'new Promise(r=>setTimeout(r,1200))' }]);
