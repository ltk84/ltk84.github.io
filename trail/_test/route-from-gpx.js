// Writes route.js from the organisers' GPX: node _test/route-from-gpx.js <file.gpx> "<where the file is from>"
// Same steps as loading a file in the page (take() in app.js), so both give the same route.
const fs=require('fs'),path=require('path'),T=require('../core.js'),C=require('../race.js'),D=path.join(__dirname,'..');
const raw=[...fs.readFileSync(process.argv[2],'utf8').matchAll(/<trkpt([^>]*)>([\s\S]*?)<\/trkpt>/g)].map(m=>[+/lat="([^"]+)/.exec(m[1])[1],+/lon="([^"]+)/.exec(m[1])[1],+(/<ele>([^<]+)/.exec(m[2])||[])[1],NaN]);
const g=T.fromPoints(raw),f=T.fitGates(g,C.gates,C.total);if(!f||!g.hasEle)throw new Error('not the 50K, or no heights');
const o=T.toOfficial(g,f,C.gates,C.total),r=(v,n)=>Math.round(v*n)/n;
const out={raw:r(g.total,10),pts:o.pts.map(p=>[r(p[0],1e5),r(p[1],1e5),Math.round(p[2])]),ele:o.ele.map(v=>r(v,10))};
fs.writeFileSync(D+'/route.js','// '+process.argv[3]+'\n// Made by _test/route-from-gpx.js. raw: metres in the file, before the km are fitted to the time chart.\nvar TRAIL_ROUTE='+JSON.stringify(out)+';\nif(typeof module!=="undefined")module.exports=TRAIL_ROUTE;\n');
console.log(raw.length,'points in,',out.pts.length,'out,',out.raw,'m');
