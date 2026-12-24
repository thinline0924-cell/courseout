import { inspect, autoClose, buildTrack } from '../js/sim/track.js';
const tries = {
 oval:'SssLLCssLL'.replace('CssLL','CsLL'), 
 a1:'SsssLLsCsLL', a2:'SssJLLCssLL', a3:'SssLRLLCsL', a4:'SssWLsLCHL', a5:'SsUsLLCsDLL',
 a6:'SsKslLlsCGl', a7:'SoOLsLCHLsL', a8:'SssULsRDLLC', a9:'SsKLLRRLLCsJ', b1:'SsUsLsLsDsLCRR', b2:'SssLoslLsKsC',
 b3:'SssHLGLRWRLLCsss',
};
for (const [k, c] of Object.entries(tries)) { const T=performance.now(); const r = inspect(c).ok ? '' : autoClose(c); const full = r === null ? null : c + r; const i = full && inspect(full);
 console.log(k, full, i && i.ok, full && buildTrack(full).length.toFixed(1), inspect(c).clash, (performance.now()-T|0)+'ms'); }
