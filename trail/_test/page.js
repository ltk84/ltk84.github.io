// Page flows in jsdom: node _test/page.js <path to jsdom>
const{JSDOM}=require(process.argv[2]||'jsdom'),fs=require('fs'),path=require('path'),A=require('assert'),D=path.join(__dirname,'..');
const{T,R,C,runner}=require('./sim.js');
function open(at,store,geo,url,x){
  const dom=new JSDOM(fs.readFileSync(D+'/index.html','utf8').replace(/<script src.*?<\/script>/g,''),{url:url||'https://x.test/trail/',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
  if(store)w.localStorage.setItem('trail.v1',store);if(x&&x.trial)w.localStorage.setItem('trail-thu.v1',x.trial);if(x&&'home' in x)Object.defineProperty(w.navigator,'standalone',{value:x.home});
  let t=at;const RD=w.Date;w.eval('window.__t=0;(function(){var O=Date;function N(a){return arguments.length?new O(a):new O(window.__t)}N.now=function(){return window.__t};N.UTC=O.UTC;N.parse=O.parse;N.prototype=O.prototype;window.Date=N;})()');w.__t=at*1000;
  w.scrollTo=()=>{};const g={pos:null,err:null};Object.defineProperty(w.navigator,'geolocation',{value:{watchPosition(ok,bad){setTimeout(()=>g.err?bad({code:g.err}):g.pos&&ok({coords:{latitude:g.pos[0],longitude:g.pos[1],accuracy:g.acc||10}}),0);return 1},clearWatch(){}}});
  for(const f of['race.js','route.js','core.js','info.js','art.js','app.js'])w.eval(fs.readFileSync(D+'/'+f,'utf8'));
  const p={w,g,set:s=>{w.__t=s*1000},text:()=>w.document.body.textContent.replace(/\s+/g,' '),hero:()=>w.document.querySelector('.hero').textContent,store:()=>w.localStorage.getItem('trail.v1'),
    tap:(a,v)=>{const b=[...w.document.querySelectorAll('[data-a="'+a+'"]')].find(x=>v===undefined||x.getAttribute('data-v')===String(v));A.ok(b,'no button '+a+' '+v);b.click()},
    fix:async(xy,acc)=>{g.pos=xy;g.acc=acc;g.err=null;p.tap('fix');await new Promise(r=>setTimeout(r,15))},
    file:async(id,name,text)=>{const i=w.document.getElementById(id);A.ok(i,id);Object.defineProperty(i,'files',{value:[new w.File([text],name)]});i.dispatchEvent(new w.Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,60))}};
  return p;
}
const gpx=(raw,time)=>'<?xml version="1.0"?><gpx xmlns="http://www.topografix.com/GPX/1/1"><trk><trkseg>'+raw.map((p,i)=>`<trkpt lat="${p[0]}" lon="${p[1]}"><ele>${p[2]}</ele>${time?`<time>${new Date((1.79e9+time(i))*1000).toISOString()}</time>`:''}</trkpt>`).join('')+'</trkseg></trk></gpx>';
const dense=[];R.pts.forEach((p,i)=>{const q=R.pts[i+1]||p,n=Math.max(1,Math.round((q[2]-p[2])/25));for(let j=0;j<n;j++){const w=j/n;dense.push([p[0]+(q[0]-p[0])*w,p[1]+(q[1]-p[1])*w,T.at(R.ele,p[2]+(q[2]-p[2])*w)])}});
const near=(a,b)=>A.ok(Math.abs(a-b)<1.5,a+' vs '+b);
(async()=>{
  const st=C.waves.A;let p=open(st-13*86400);console.log('before:',p.hero());A.match(p.hero(),/Còn 13 ngày/);A.match(p.text(),/Gan Reo/);
  await p.fix([10.78,106.7]);A.match(p.text(),/cách route \d+ km/);A.equal(JSON.parse(p.store()).obs.race.length,0);
  const q=runner(11,{k:.8,tire:.1,quiet:true});p.set(st+60);p.tap('clear');A.match(p.hero(),/Chưa có vị trí/);
  for(const m of[60,130,200,270,330]){p.set(st+m*60);const x=q.s(st+m*60);await p.fix(q.fix(x,8),12);if(p.w.document.querySelector('[data-a=choose]'))throw new Error('asked at '+x);console.log(m+' min at km',(x/1000).toFixed(1),'|',p.hero())}
  // closing and reopening keeps everything
  let b=open(st+335*60,p.store());{const n=x=>x.w.document.querySelector('.hero .n').textContent;A.equal(n(b),n(p));}
  // no GPS: refused, then by hand
  b.g.err=1;b.g.pos=null;b.tap('fix');await new Promise(r=>setTimeout(r,15));A.match(b.text(),/chưa được phép/);b.set(st+400*60);b.tap('pick');b.w.document.getElementById('km').value='29,8';b.tap('useKm');console.log('hand:',b.hero());A.match(b.hero(),/Elephant Hill/);
  b.tap('tab','map');b.tap('undo');b.tap('tab','main');A.doesNotMatch(b.hero(),/Elephant Hill/);
  // off the route
  await b.fix([11.84,108.39],10);A.match(b.text(),/đang cách route/);
  // Maple Leaf on the way back after a long silence
  let m=open(st+900*60,JSON.stringify({obs:{race:[{t:st+720*60,s:43300,src:'hand'}],practice:[]}}));await m.fix([C.gates[6].lat,C.gates[6].lon],20);console.log('back at Maple:',m.hero());A.match(m.hero(),/về đích/i);
  let y=open(st+500*60);await y.fix([C.gates[1].lat,C.gates[1].lon],20);console.log('first fix ever at Maple:',y.w.document.querySelector('.box')?y.w.document.querySelector('.box').textContent:y.hero());
  // GPX of the race, a wrong one, junk
  let r=open(st-86400);r.tap('setup');await r.file('gpxRace','50k.gpx',gpx(dense));console.log(r.w.document.querySelector('.box').textContent);A.match(r.text(),/Đang dùng file GPX đã nạp/);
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
  // the four tabs, before and during the race
  const every=q=>{for(const v of['food','gear','info','main','stn','map'].filter(v=>q.w.document.querySelector('[data-a=tab][data-v='+v+']'))){q.tap('tab',v);const s=q.text();A.ok(s.length>300,v);A.ok(!/NaN|undefined|Infinity|—/.test(s),v+s);A.ok(!/Lâm(?! Viên| Đồng)|Tân/.test(s),v+' names a person: '+(s.match(/.{20}(Lâm(?! Viên| Đồng)|Tân).{10}/)||[])[0])}};
  const olds=JSON.stringify({wave:'B',late:true,k:.9,obs:{race:[{t:st+60*60,s:6000,src:'gps'}],practice:[]}});
  let g=open(st-5*86400,olds);every(g);A.match(g.text(),/0\/17/);
  g.tap('tab','gear');for(const k of['g.phone','g.lamp','g.tights'])g.tap('tick',k);A.match(g.hero(),/2\/17/);g.tap('seg','todo');g.tap('tick','t.bib');A.match(g.hero(),/1\/13/);
  g.tap('tab','food');g.tap('addFood');g.tap('saveFood');A.match(g.text(),/Cần tên món/);
  const put=(n,c,na,q)=>{if(!g.w.document.getElementById('fn'))g.tap('addFood');[['fn',n],['fc',c],['fs',na],['fq',q]].forEach(([i,v])=>g.w.document.getElementById(i).value=v);g.tap('saveFood')};
  put('Gel <b>A</b>','25','50','8');put('Bánh gạo','40,5','','4');A.equal(g.w.document.querySelectorAll('.cnt b b').length,0);g.tap('share');A.match(g.text(),/đã xếp 8(?!\d)/);
  let q1=JSON.parse(g.store()),sum=id=>Object.values(q1.plan).reduce((a,l)=>a+(l[id]||0),0);A.equal(q1.food[1].c,40.5);for(const f of q1.food)A.equal(sum(f.id),f.q);A.equal(q1.obs.race.length,1);A.equal(q1.wave,'B');A.equal(q1.late,true);
  g.tap('put','5:'+q1.food[0].id+':1');q1=JSON.parse(g.store());A.equal(q1.food[0].q,9);g.tap('qty',q1.food[0].id+':-1');q1=JSON.parse(g.store());A.equal(sum(q1.food[0].id),8);
  let g2=open(st+300*60,g.store());every(g2);g2.tap('tab','main');A.match(g2.text(),/Ăn uống tới/);A.match(g2.text(),/Khoảng nửa lít mỗi giờ/);g2.tap('tab','info');g2.tap('tab','gear:bring');A.match(g2.hero(),/2\/17/);
  every(open(st+20*3600,g.store()));every(open(st+3*86400,g.store()));
  // taking over what was saved in the trial, once
  {const tr=JSON.stringify({wave:'A',theme:'night',done:{'g.phone':1,'t.bib':1},food:[{id:'f1',n:'Gel',c:25,na:50,q:4}],plan:{0:{f1:2}},obs:{race:[],practice:[]}});
    const y=open(st-86400,olds,0,0,{trial:tr}),q=JSON.parse(y.store());A.equal(q.wave,'B');A.equal(q.late,true);A.equal(q.k,.9);A.equal(q.obs.race.length,1);A.equal(q.theme,'night');A.equal(q.food[0].q,4);A.equal(q.plan[0].f1,2);
    y.tap('tab','gear');A.match(y.hero(),/1\/17/);y.tap('tick','g.phone');A.match(y.hero(),/0\/17/);
    const y2=open(st-86400,y.store(),0,0,{trial:tr});y2.tap('tab','gear');A.match(y2.hero(),/0\/17/);
    const y3=open(st-86400,null,0,0,{trial:tr});y3.tap('tab','gear');A.match(y3.hero(),/1\/17/);
    A.match(open(st-86400,null,0,'https://x.test/trail-thu/',{trial:tr}).text(),/Mở bản chính/);
    const lv=JSON.stringify({food:[{id:'z',n:'Gel',c:25,na:0,q:3}],plan:{0:{z:3}},done:{'g.lamp':1}}),y4=open(st+3600,lv,0,'https://x.test/trail-thu/',{trial:JSON.stringify({wave:'B',food:[],plan:{}})});y4.tap('tab','food');A.match(y4.text(),/đã xếp 3/);A.equal(y4.store(),lv)}
  // hint only in Safari on iPhone, only before the race
  {const re=/Thêm Cairn vào màn hình chính/,a=open(st-86400,null,0,0,{home:false});A.match(a.text(),re);for(const v of['food','gear']){a.tap('tab',v);A.match(a.text(),re)}
    A.doesNotMatch(open(st-86400,null,0,0,{home:true}).text(),re);A.doesNotMatch(open(st-86400).text(),re);A.doesNotMatch(open(st+3600,null,0,0,{home:false}).text(),re);
    A.match(a.hero(),/./);const c=open(st-86400);A.match(c.hero(),/Cairn 50K Elephant/);c.tap('setup');A.match(c.text(),/không cần đăng nhập/)}
  // bib pickup counts down to Friday; Thursday stays in the list
  {const y=open(st-5*86400);A.match(y.text(),/Nhận BIB và race kit ?Thứ Sáu 8\/1, 08:00 đến 20:00/);y.tap('tab','info');A.match(y.hero(),/Còn 4 ngày.*Thứ Sáu 8\/1/);A.match(y.text(),/Thứ Năm 7\/1/)}
  // one look while running: next climb, both paces, next station, food; the switch and a refused permission
  {const y=open(st+3600,JSON.stringify({obs:{race:[{t:st+3000,s:5600,src:'gps'},{t:st+3590,s:6700,src:'gps'}],practice:[]},food:[{id:'a',n:'Gel',c:25,na:20,q:2}],plan:{0:{a:2}}}));const s=y.text();
    A.match(s,/Đang lên dốccòn 0,7 km/);A.match(s,/Xuống dốc, cách 0,9 km65 m/);A.match(s,/Cần tối thiểu/);A.match(s,/Hiện tại, \d+ phút qua/);A.match(s,/1Goat TrailMón kèm/);A.match(s,/Gel \(25 g\)/);A.match(s,/Ở Goat Trail: ăn trái cây/);
    y.tap('tab','stn:st0');A.ok(y.w.document.getElementById('st0').open);y.tap('tab','map');A.match(y.text(),/Đoạn vừa qua/);A.match(y.text(),/Chạm vào hình/);
    y.tap('tab','main');y.g.err=1;y.g.pos=null;y.tap('live');A.match(y.text(),/Đang theo liên tục/);await new Promise(r=>setTimeout(r,15));A.match(y.text(),/tìm mục Safari/);A.equal(y.w.document.querySelector('.sw').getAttribute('aria-checked'),'false');
    const n=open(st+600);A.match(n.text(),/Chưa có vị trí/);A.match(n.text(),/Bấm một lần, bấm Cho phép/);n.tap('pick');n.w.document.getElementById('km').value='2';n.tap('useKm');n.tap('pick');n.tap('undo');A.match(n.hero(),/Chưa có vị trí/);
    const w0=open(st-86400);A.match(w0.text(),/đã có sẵn GPX của giải/);await w0.file('gpxRace','50k.gpx',gpx(dense));A.match(w0.text(),/Đã nạp GPX của giải/);w0.tap('mode','practice');A.ok(w0.w.document.getElementById('gpxPractice'));w0.tap('mode','race');A.match(w0.hero(),/Còn/)}
  // the race file, loaded by hand before it was built in, gives way to the built-in one; everything else stays; another file stays too
  {const mine={wave:'B',k:.9,kFrom:'hand',done:{'g.phone':1,'t.gpx':1},food:[{id:'f1',n:'Gel',c:25,na:50,q:4}],plan:{0:{f1:2}},obs:{race:[],practice:[]}},g=q=>({pts:q.pts,ele:q.ele.map(()=>1400),raw:q.raw});
    let y=open(st-86400,JSON.stringify({...mine,gpx:g(R)}));A.match(y.text(),/đã có sẵn GPX của giải/);y.tap('tab','gear');A.match(y.hero(),/1\/17/);y.tap('tick','g.lamp');let q=JSON.parse(y.store());
    A.equal(q.gpx,null);A.equal(q.wave,'B');A.equal(q.k,.9);A.deepEqual(q.food,mine.food);A.deepEqual(q.plan,mine.plan);A.ok(q.done['t.gpx']);
    y=open(st-86400,JSON.stringify({...mine,gpx:g({...R,raw:R.raw+200})}));A.match(y.text(),/file GPX bạn đã nạp/)}
  // the map: two fingers zoom, one finger moves it only when zoomed, buttons, and pinches elsewhere are turned down
  {const y=open(st+3600,JSON.stringify({obs:{race:[{t:st+3000,s:5600,src:'gps'}],practice:[]}}));y.tap('tab','map');const D=y.w.document,box=()=>D.querySelector('.mapbox'),tick=()=>new Promise(r=>setTimeout(r,40)),
      dot=()=>{const c=[...D.querySelectorAll('.map circle')].pop();return[+c.getAttribute('cx'),+c.getAttribute('cy')]},
      ev=(n,...p)=>{const e=new y.w.Event(n,{bubbles:true,cancelable:true});e.touches=p.map(q=>({clientX:q[0],clientY:q[1]}));box().dispatchEvent(e);return e.defaultPrevented};
    const d0=dot();A.equal(ev('touchstart',[100,100]),false);A.equal(ev('touchmove',[100,160]),false);ev('touchend');await tick();A.deepEqual(dot(),d0);A.ok(!/ z/.test(box().className));
    A.equal(ev('touchstart',[100,100],[200,100]),true);A.equal(ev('touchmove',[50,100],[250,100]),true);await tick();A.ok(/ z/.test(box().className));
    let d1=dot();near(d1[0],(d0[0]-150)*2+150);near(d1[1],(d0[1]-100)*2+100);
    ev('touchend',[250,100]);A.equal(ev('touchmove',[230,90]),true);await tick();let d2=dot();near(d2[0],d1[0]-20);near(d2[1],d1[1]-10);ev('touchend');
    ev('touchstart',[50,100],[250,100]);ev('touchmove',[140,100],[160,100]);await tick();A.ok(!/ z/.test(box().className));near(dot()[0],d0[0]);ev('touchend');
    y.tap('mzoom','2');A.ok(/ z/.test(box().className));near(dot()[0],179);y.tap('mzoom','2');y.tap('mzoom','2');A.ok(D.querySelector('[data-a=mzoom]').disabled);y.tap('tab','info');y.tap('mzoom','2');A.ok(/dk/.test(box().className));y.tap('tab','map');A.ok(!/ z/.test(box().className));
    const g=new y.w.Event('gesturestart',{bubbles:true,cancelable:true});D.querySelector('.hero').dispatchEvent(g);A.ok(g.defaultPrevented);A.ok(!/NaN/.test(box().innerHTML))}
  // both cut-off tables
  let z=open(st-86400);A.match(z.text(),/bảng giờ trên web ghi 13:00, sổ tay giải ghi 14:00/);z.tap('setup');z.tap('late','1');z.tap('home');A.match(z.text(),/cut-off 14:00/);
  // finger on the picture
  {const v=z.w.document.querySelector('.scene');v.getBoundingClientRect=()=>({left:0,width:390});const e=new z.w.MouseEvent('mousedown',{bubbles:true,clientX:195});v.dispatchEvent(e);console.log(z.w.document.getElementById('peek').textContent);A.match(z.text(),/Km 28,3, cao/)}
  // the trial page keeps its own data and starts from the live page's
  {const y=open(st-86400,olds,0,'https://x.test/trail-thu/');y.tap('tab','gear');y.tap('tick','g.phone');A.equal(y.store(),olds);A.equal(JSON.parse(y.w.localStorage.getItem('trail-thu.v1')).wave,'B')}
  for(const x of [p,b,m,r])A.ok(!/NaN|undefined|Infinity|—/.test(x.text()),x.text());
  console.log('all page flows ok');process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
