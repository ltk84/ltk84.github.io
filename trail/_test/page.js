// Page flows in jsdom: node _test/page.js <path to jsdom>
const{JSDOM}=require(process.argv[2]||'jsdom'),fs=require('fs'),path=require('path'),A=require('assert'),D=path.join(__dirname,'..');
const{T,R,C,runner}=require('./sim.js');
function open(at,store,geo){
  const dom=new JSDOM(fs.readFileSync(D+'/index.html','utf8').replace(/<script src.*?<\/script>/g,''),{url:'https://x.test/trail/',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
  if(store)w.localStorage.setItem('trail.v1',store);
  let t=at;const RD=w.Date;w.eval('window.__t=0;(function(){var O=Date;function N(a){return arguments.length?new O(a):new O(window.__t)}N.now=function(){return window.__t};N.UTC=O.UTC;N.parse=O.parse;N.prototype=O.prototype;window.Date=N;})()');w.__t=at*1000;
  w.scrollTo=()=>{};const g={pos:null,err:null};Object.defineProperty(w.navigator,'geolocation',{value:{watchPosition(ok,bad){setTimeout(()=>g.err?bad({code:g.err}):g.pos&&ok({coords:{latitude:g.pos[0],longitude:g.pos[1],accuracy:g.acc||10}}),0);return 1},clearWatch(){}}});
  for(const f of['race.js','route.js','core.js','app.js'])w.eval(fs.readFileSync(D+'/'+f,'utf8'));
  const p={w,g,set:s=>{w.__t=s*1000},text:()=>w.document.body.textContent.replace(/\s+/g,' '),hero:()=>w.document.querySelector('.hero').textContent,store:()=>w.localStorage.getItem('trail.v1'),
    tap:(a,v)=>{const b=[...w.document.querySelectorAll('[data-a="'+a+'"]')].find(x=>v===undefined||x.getAttribute('data-v')===String(v));A.ok(b,'no button '+a+' '+v);b.click()},
    fix:async(xy,acc)=>{g.pos=xy;g.acc=acc;g.err=null;p.tap('fix');await new Promise(r=>setTimeout(r,15))},
    file:async(id,name,text)=>{const i=w.document.getElementById(id);A.ok(i,id);Object.defineProperty(i,'files',{value:[new w.File([text],name)]});i.dispatchEvent(new w.Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,60))}};
  return p;
}
const gpx=(raw,time)=>'<?xml version="1.0"?><gpx xmlns="http://www.topografix.com/GPX/1/1"><trk><trkseg>'+raw.map((p,i)=>`<trkpt lat="${p[0]}" lon="${p[1]}"><ele>${p[2]}</ele>${time?`<time>${new Date((1.79e9+time(i))*1000).toISOString()}</time>`:''}</trkpt>`).join('')+'</trkseg></trk></gpx>';
const dense=[];R.pts.forEach((p,i)=>{const q=R.pts[i+1]||p,n=Math.max(1,Math.round((q[2]-p[2])/25));for(let j=0;j<n;j++){const w=j/n;dense.push([p[0]+(q[0]-p[0])*w,p[1]+(q[1]-p[1])*w,T.at(R.ele,p[2]+(q[2]-p[2])*w)])}});
(async()=>{
  const st=C.waves.A;let p=open(st-13*86400);console.log('before:',p.hero());A.match(p.hero(),/Còn 13 ngày/);A.match(p.text(),/Gan Reo/);
  await p.fix([10.78,106.7]);A.match(p.text(),/cách route \d+ km/);A.equal(JSON.parse(p.store()).obs.race.length,0);
  const q=runner(11,{k:.8,tire:.1,quiet:true});p.set(st+60);p.tap('clear');A.match(p.hero(),/Chưa có vị trí/);
  for(const m of[60,130,200,270,330]){p.set(st+m*60);const x=q.s(st+m*60);await p.fix(q.fix(x,8),12);if(p.w.document.querySelector('[data-a=choose]'))throw new Error('asked at '+x);console.log(m+' min at km',(x/1000).toFixed(1),'|',p.hero())}
  // closing and reopening keeps everything
  let b=open(st+335*60,p.store());A.equal(b.hero().replace(/ Tính từ.*/,''),p.hero().replace(/ Tính từ.*/,''));
  // no GPS: refused, then by hand
  b.g.err=1;b.g.pos=null;b.tap('fix');await new Promise(r=>setTimeout(r,15));A.match(b.text(),/chưa được phép/);b.set(st+400*60);b.tap('pick');b.w.document.getElementById('km').value='29,8';b.tap('useKm');console.log('hand:',b.hero());A.match(b.hero(),/Elephant Hill/);
  b.tap('undo');A.doesNotMatch(b.hero(),/Elephant Hill/);
  // off the route
  await b.fix([11.84,108.39],10);A.match(b.text(),/đang cách route/);
  // Maple Leaf on the way back after a long silence
  let m=open(st+900*60,JSON.stringify({obs:{race:[{t:st+720*60,s:43300,src:'hand'}],practice:[]}}));await m.fix([C.gates[6].lat,C.gates[6].lon],20);console.log('back at Maple:',m.hero());A.match(m.hero(),/về đích/);
  let y=open(st+500*60);await y.fix([C.gates[1].lat,C.gates[1].lon],20);console.log('first fix ever at Maple:',y.w.document.querySelector('.box')?y.w.document.querySelector('.box').textContent:y.hero());
  // GPX of the race, a wrong one, junk
  let r=open(st-86400);r.tap('setup');await r.file('gpxRace','50k.gpx',gpx(dense));console.log(r.w.document.querySelector('.box').textContent);A.match(r.text(),/Đang dùng file GPX Lâm đã nạp/);
  await r.file('gpxRace','x.gpx','hello');A.match(r.text(),/không phải GPX/);
  const loop=[...Array(240)].map((_,i)=>[10.80+.008*Math.sin(i/240*2*Math.PI),106.70+.008*Math.cos(i/240*2*Math.PI),5+3*Math.sin(i/20)]);
  await r.file('gpxRace','loop.gpx',gpx(loop));A.match(r.text(),/không đi qua đủ các trạm/);A.ok(JSON.parse(r.store()).gpx);
  // practice on a loop near home
  r.tap('mode','practice');await r.file('gpxPractice','Vong ho.gpx',gpx(loop));r.tap('target',-300);r.tap('home');console.log('practice:',r.hero());r.tap('go');
  const t0=st-86400;for(const[i,mi]of[[60,11],[130,24],[200,37]]){r.set(t0+mi*60);await r.fix([loop[i][0],loop[i][1]],10);console.log(' ',mi,'min',r.hero())}
  r.set(t0+44*60);await r.fix([loop[239][0],loop[239][1]],10);console.log('  end',r.hero());A.match(r.hero(),/cuối route/);r.tap('setup');r.tap('learn');A.match(r.text(),/Tính từ buổi chạy thử/);
  await r.file('gpxOld','Old.gpx',gpx(loop,i=>i*12));A.match(r.text(),/Buổi Old/);
  // demos
  for(let i=0;i<4;i++){const d=open(st-86400);d.tap('setup');d.tap('demo',i);console.log('demo',i,d.hero());const s=d.w.document.getElementById('demoMin');for(const v of[0,5,300,600,+s.max]){s.value=v;s.dispatchEvent(new d.w.Event('input',{bubbles:true}));await new Promise(r=>setTimeout(r,25));A.ok(!/NaN|undefined|Infinity/.test(d.text()),'bad text '+i+' '+v+d.text())}A.equal(JSON.parse(d.store()||'{"obs":{"race":[]}}').obs.race.length,0)}
  for(const x of[p,b,m,r])A.ok(!/NaN|undefined|Infinity|—/.test(x.text()),x.text());
  console.log('all page flows ok');process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
