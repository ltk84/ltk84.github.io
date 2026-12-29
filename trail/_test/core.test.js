const test=require('node:test'),A=require('node:assert');const{T,R,C,runner}=require('./sim.js');
const r=T.build(R.pts,R.ele,C.gates),near=(a,b,e)=>A.ok(Math.abs(a-b)<=e,`${a} vs ${b} ±${e}`),prior={k:.85,w:1,sd:.2};
test('Minetti walking cost matches the paper (J/kg/m)',()=>{near(T.minettiWalk(0),2.5,.01);near(T.minettiWalk(.45),17.3,1.2);A.ok(T.minettiWalk(-.1)<T.minettiWalk(0));A.ok(T.minettiWalk(-.45)>T.minettiWalk(-.1))});
test('steep down is slower than gentle down, up is slower than flat',()=>{A.ok(T.speed(-.05)>T.speed(0));A.ok(T.speed(-.3)<T.speed(-.1));A.ok(T.speed(.2)<T.speed(.05))});
test('route agrees with the official table: climb, descent and height at every gate',()=>{const down=[360,798,1219,1781,1798,2301,3029,3153],alt=[1497,1395,1309,1086,1266,1649,1394,1382];C.gates.forEach((g,i)=>{near(T.at(r.up,g.s),g.up,15);near(T.at(r.down,g.s),down[i],65);near(T.at(r.ele,g.s),alt[i],15)});near(r.total,54300,1)});
test('each gate is found where it stands, both Maple Leaf passes told apart',()=>{
  let last={t:C.waves.A,s:0};
  C.gates.forEach(g=>{const t=C.waves.A+.85*T.ref(r,0,g.s),L=T.locate(r,g.lat,g.lon,20,t,last,.85);A.equal(L.state,'on',g.name);near(L.s,g.s,120);last={t,s:L.s}});
});
test('Maple Leaf with nothing known before asks which pass',()=>{const g=C.gates[1],L=T.locate(r,g.lat,g.lon,20,C.waves.A+4*3600,null,.85);A.equal(L.state,'ask');near(L.options[0],16300,150);near(L.options[1],50800,150)});
test('far from the route is off, slightly noisy is on',()=>{A.equal(T.locate(r,10.8,106.7,20,0,null,1).state,'off');const g=C.gates[3];A.equal(T.locate(r,g.lat+.0006,g.lon,60,C.waves.A+7*3600,{t:C.waves.A,s:0},.85).state,'on');A.equal(T.locate(r,g.lat+.004,g.lon-.004,20,C.waves.A+7*3600,{t:C.waves.A,s:0},.85).state,'off')});
test('walking off route for a while does not move the runner backwards',()=>{const last={t:C.waves.A+3*3600,s:14000};const p=r.pts.find(q=>q[2]>16200),L=T.locate(r,p[0],p[1],20,last.t+45*60,last,.85);near(L.s,16250,300)});
function run(o,every=45,skip=()=>false){const q=runner(7,{tire:.1,quiet:true,...o}),obs=[{t:q.start,s:0}],out=[];for(let t=q.start+every*60;t<q.end;t+=every*60){if(skip(t-q.start))continue;const est0=T.estimate(q.r,obs,prior),f=q.fix(q.s(t),10),L=T.locate(q.r,f[0],f[1],20,t,obs[obs.length-1],est0.k);if(L.state!=='on')continue;obs.push({t,s:L.s});const est=T.estimate(q.r,obs,prior),g=C.gates.find(g=>g.cut&&g.s>L.s+50);out.push({t,s:L.s,g,est,f:T.forecast(q.r,obs[obs.length-1],g.s,est),truth:q.when(g.s)})}return{q,out}}
test('fast runner: every cut-off reads safe',()=>{const{out}=run({k:.6});out.slice(2).forEach(o=>A.equal(T.verdict(o.g.cut,o.f),'ok',o.g.name+' '+o.s))});
test('slow runner is warned about Gan Reo hours ahead',()=>{const{q,out}=run({k:1.05});A.ok(q.when(29800)>C.gates[3].cut);const o=out.filter(o=>o.g.name==='Gan Reo'&&o.t<C.gates[3].cut-3*3600);A.ok(o.length);A.ok(o.some(o=>['risk','short'].includes(T.verdict(o.g.cut,o.f))))});
test('runner right on the limit is never called safe',()=>{const{q,out}=run({k:.795});near(q.when(29800),C.gates[3].cut,15*60);out.filter(o=>o.g.name==='Gan Reo'&&o.s>12000).forEach(o=>A.notEqual(T.verdict(o.g.cut,o.f),'ok',String(o.s)))});
test('a 40 minute stop costs its time but does not make the legs look slow',()=>{
  const o={k:.7,break:{s:22800,min:40}},{q,out}=run(o,10),plain=run({k:.7},10);
  const a=out.filter(x=>x.s>24000&&x.s<27000)[0],b=plain.out.filter(x=>x.s>24000&&x.s<27000)[0];near(a.est.k,b.est.k,.05);A.ok(a.t-b.t>30*60);near(a.f.eta,a.truth,25*60)});
test('four hours without GPS, then right again',()=>{const{out}=run({k:.8},30,t=>t>3*3600&&t<7*3600);const o=out.find(o=>o.t-C.waves.A>=7*3600);near(o.f.eta,o.truth,(o.truth-o.t)*.2+300)});
test('needed pace: moving at it reaches the gate on time',()=>{const f=T.forecast(r,{t:0,s:9000},29800,{k:.9,sd:.1}),q=.8;const secs=[...Array(208)].reduce((s,_,i)=>s+T.pace(r,9000+i*100,9100+i*100,.9*q)*.1,0)/(1-T.A.stop);near(secs,f.secs*q,2)});
test('plan: Gan Reo is the gate that sets the pace',()=>{const p=T.plan(r,C.waves.B,900);A.equal(p.gate.name,'Gan Reo');C.gates.forEach(g=>g.cut&&A.ok(C.waves.B+p.k*T.ref(r,0,g.s)<=g.cut-899))});
test('a loaded GPX of the race is recognised and rescaled; another route is not',()=>{
  const raw=[];R.pts.forEach((p,i)=>{const q=R.pts[i+1]||p,n=Math.max(1,Math.round((q[2]-p[2])/20));for(let j=0;j<n;j++){const w=j/n;raw.push([p[0]+(q[0]-p[0])*w+.00005,p[1]+(q[1]-p[1])*w,T.at(R.ele,p[2]+(q[2]-p[2])*w),NaN])}})
  const tr=T.fromPoints(raw),f=T.fitGates(tr,C.gates,C.total);A.ok(f);const o=T.toOfficial(tr,f,C.gates,C.total),r2=T.build(o.pts,o.ele,C.gates);near(r2.total,54300,1);
  C.gates.forEach(g=>{const c=T.nearby(r2,g.lat,g.lon);A.ok(c.some(x=>Math.abs(x.s-g.s)<60),g.name)});near(T.ref(r2,0,29800),T.ref(r,0,29800),2600);
  const other=T.fromPoints([[10.8,106.7,5,0],[10.81,106.7,6,0],[10.82,106.71,5,0]]);A.equal(T.fitGates(other,C.gates,C.total),null)});
test('an old run with times gives the personal factor',()=>{const q=runner(3,{k:.8,tire:.1,quiet:true}),est=T.estimate(q.r,[{t:q.start,s:0},{t:q.end,s:q.r.total}],prior);near(est.k,(q.end-q.start)/T.ref(q.r,0,q.r.total),.03)});
test('bad files are refused',()=>{A.throws(()=>T.fromPoints([]));A.throws(()=>T.fromPoints([[1,1,0,0],[1,1.0001,0,0]]))});
test('the ground ahead: pieces cover the route, heights agree, the next real climb is found',()=>{
  const p=T.pieces(r);near(p[0].a,0,1);near(p[p.length-1].b,r.total,1);p.forEach((q,i)=>{A.ok(q.b>q.a);if(i)A.equal(q.a,p[i-1].b);near(q.h,Math.abs(T.at(r.ele,q.b)-T.at(r.ele,q.a)),.01);if(q.kind!=='flat')A.ok(Math.abs(q.g)>.05)});
  let x=T.terrain(r,1000);A.equal(x.now.kind,'flat');A.equal(x.next.kind,'up');
  x=T.terrain(r,9000);A.equal(x.now.kind,'up');near(x.now.b,10400,150);
  x=T.terrain(r,20000);A.equal(x.now.kind,'down');near(x.now.b,23250,150);near(x.next.h,200,15);
  for(let s=0;s<=r.total;s+=170){const q=T.terrain(r,s);A.ok(q.now.b>=q.now.a&&isFinite(q.now.g));if(q.next){A.ok(q.next.a>=q.now.b-51);A.ok(q.next.h>=30)}}
  const flat=T.build([[10,106,0],[10,106.02,2190]],Array(45).fill(3),[]);A.equal(T.terrain(flat,500).next,null)});

test('fewer points, same line: nothing moves by more than the tolerance',()=>{
  const p=[...Array(3000)].map((_,i)=>[11.9+i*2e-5,108.4+.003*Math.sin(i/90),i*3]),q=T.slim(p,3);A.ok(q.length<p.length/8);A.deepEqual(q[0],p[0]);A.deepEqual(q[q.length-1],p[p.length-1]);
  p.forEach(o=>A.ok(T.nearby({pts:q},o[0],o[1])[0].d<=3.05))});
test('index.html and sw.js carry the same version number',function(){
  var fs=require('fs'),d=require('path').join(__dirname,'..'),v=/V='(\d+)'/.exec(fs.readFileSync(d+'/sw.js','utf8'))[1],h=fs.readFileSync(d+'/index.html','utf8');
  var all=h.match(/\?v=\d+/g);if(all.length!==7||all.some(function(x){return x!=='?v='+v;}))throw new Error('version mismatch: '+all+' / '+v);
});
