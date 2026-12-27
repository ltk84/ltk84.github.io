(function(){
'use strict';
var T=window.Trail,RACE=window.TRAIL_RACE,DRAWN=window.TRAIL_ROUTE,INFO=window.TRAIL_INFO,ART=window.TRAIL_ART,LIVE='trail.v1',TRIAL='trail-thu.v1',KEY=/\/trail-thu\//.test(location.pathname)?TRIAL:LIVE;
var $view=document.getElementById('view'),$bar=document.getElementById('bar');
var S=load(),V={page:'main',ask:null,msg:null,busy:false,demo:null,zoom:false,live:false,offline:'checking',mz:{k:1,x:0,y:0},open:{},seg:'bring',add:false},R=null,liveId=null,lock=null;

/* ---------- state ---------- */
function load(){
  var d={mode:'race',wave:'A',late:false,theme:'auto',k:0.85,kw:1,sd:0.2,kFrom:'default',gpx:null,obs:{race:[],practice:[]},practice:null,gps:false,done:{},food:[],plan:{},took:0},s={},o=null;
  try{s=JSON.parse(localStorage.getItem(KEY)||localStorage.getItem(LIVE)||'{}')||{};if(KEY===TRIAL||!s.took)o=JSON.parse(localStorage.getItem(KEY===TRIAL?LIVE:TRIAL)||'null');}catch(e){}
  if(o){ // what the other page saved, wherever this page still has nothing of its own (live page: once)
    for(var m in d)if(o[m]!==undefined&&(s[m]===undefined||JSON.stringify(s[m])===JSON.stringify(d[m])))s[m]=o[m];
    s.took=1;if(KEY===LIVE)try{localStorage.setItem(LIVE,JSON.stringify(s));}catch(e){}
  }
  for(var n in d)if(s[n]!==undefined)d[n]=s[n];
  if(!d.obs||!d.obs.race||!d.obs.practice)d.obs={race:[],practice:[]};
  return d;
}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){V.msg={t:'Máy hết chỗ lưu nên trang không nhớ được sau khi đóng.'};}}
function now(){return V.demo?V.demo.start+V.demo.min*60:Date.now()/1000;}
function practice(){return S.mode==='practice'&&!V.demo;}
function route(){
  if(practice()){
    if(!S.practice)return null;
    var p=S.practice,r=T.build(p.pts,p.ele,[]),all=T.ref(r,0,r.total),n=r.total>6000?3:r.total>2500?2:1;
    r.gates=[];
    for(var i=1;i<=n;i++){var s=i===n?r.total:T.reach(r,0,all*i/n);r.gates.push({name:i===n?'Cuối route':'Mốc '+i,s:s,cut:p.start?p.start+p.target*T.ref(r,0,s)/all:0,off:p.target*T.ref(r,0,s)/all});}
    r.start=p.start;return r;
  }
  var src=S.gpx||DRAWN,ele=src.ele,gates=RACE.gates.map(function(g){var o={};for(var n in g)o[n]=g[n];if(S.late&&g.alt)o.cut=g.alt;return o;});
  var x=T.build(src.pts,ele,gates);x.start=RACE.waves[S.wave];return x;
}
function obs(){
  if(V.demo)return V.demo.obs;
  var a=practice()?S.obs.practice:S.obs.race;
  return R&&R.start?[{t:R.start,s:0}].concat(a):a.slice();
}
function prior(){return {k:S.k,w:S.kw,sd:S.sd};}
function addObs(o){
  var a=practice()?S.obs.practice:S.obs.race,l=a[a.length-1],q=a[a.length-2];
  while(a.length&&(a[a.length-1].t>o.t||a[a.length-1].s>o.s+300))a.pop();
  l=a[a.length-1];q=a[a.length-2];
  if(l&&q&&o.src==='gps'&&l.src==='gps'&&o.t-q.t<120)a.pop();
  a.push(o);save();
}

/* ---------- words ---------- */
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function km(m,d){return (m/1000).toFixed(d===undefined?1:d).replace('.',',');}
function clock(t){t=Math.round(t/60)*60;var d=new Date((practice()?t-new Date().getTimezoneOffset()*60:t+7*3600)*1000);return ('0'+d.getUTCHours()).slice(-2)+':'+('0'+d.getUTCMinutes()).slice(-2);}
function until(t,to){var d=Math.floor((to+25200)/86400)-Math.floor((t+25200)/86400);return d>1?d+' ngày':dur(to-t);} // days as on a calendar in Vietnam
function dur(sec){var m=Math.round(Math.abs(sec)/60),h=Math.floor(m/60);if(h>=48)return Math.floor(h/24)+' ngày';return h?h+' giờ'+(m%60?' '+m%60+' phút':''):m+' phút';}
function short(sec){var m=Math.round(Math.abs(sec)/60),h=Math.floor(m/60);return h?h+'g'+('0'+m%60).slice(-2):m+'p';}
function pace(p){if(!p||!isFinite(p))return '–';if(p>=5400)return 'hơn 90:00';var s=Math.round(p/5)*5;return Math.floor(s/60)+':'+('0'+s%60).slice(-2);}
function pct(g){return Math.abs(g*100).toFixed(0)+'%';}
function slopeText(a){var l=km(a.b-a.a)+' km';return a.kind==='up'?'lên dốc '+pct(a.g)+' trong '+l:a.kind==='down'?'xuống dốc '+pct(a.g)+' trong '+l:'thoai thoải trong '+l;}
var TONE={ok:'ok',tight:'tight',risk:'short',short:'short'};
function btn(act,label,sub,cls,arg){return '<button type="button" class="btn '+(cls||'')+'" data-a="'+act+'"'+(arg!==undefined?' data-v="'+esc(arg)+'"':'')+'>'+label+(sub?'<small>'+sub+'</small>':'')+'</button>';}
function seg(act,opts,cur){return '<div class="seg">'+opts.map(function(o){return '<button type="button" data-a="'+act+'" data-v="'+o[0]+'" aria-pressed="'+(o[0]===cur)+'">'+o[1]+'</button>';}).join('')+'</div>';}

/* ---------- numbers for the screen ---------- */
function facts(){
  var o=obs(),last=o[o.length-1],F={o:o,last:last,est:null};
  if(!R||!last)return F;
  F.est=T.estimate(R,o,prior());
  F.rows=R.gates.map(function(g){
    var passed=last.s>=g.s-60,row={g:g,passed:passed};
    if(passed){for(var i=1;i<o.length;i++)if(o[i].s>=g.s-60){var a=o[i-1],b=o[i],w=b.s>a.s?T.ref(R,a.s,Math.min(g.s,b.s))/T.ref(R,a.s,b.s):1;row.at=a.t+(b.t-a.t)*Math.max(0,Math.min(1,w));break;}}
    else{row.f=T.forecast(R,last,g.s,F.est);if(g.cut){row.v=T.verdict(g.cut,row.f);row.left=g.cut-row.f.eta;}}
    return row;
  });
  F.next=F.rows.filter(function(x){return !x.passed&&x.g.cut;})[0]||null;
  F.done=last.s>=R.total-100;F.near=F.rows.filter(function(x){return !x.passed;})[0]||null;
  if(F.next){
    F.q=Math.max(0,F.next.g.cut-last.t)/F.next.f.secs;
    F.land=T.terrain(R,last.s);F.way={a:last.s,b:Math.min(F.next.g.s,Math.max(last.s+100,F.land.now.b))};if(F.way.b-F.way.a<50)F.way.a=Math.max(0,F.way.b-50);F.kmax=Math.max(0,F.next.g.cut-last.t)/T.ref(R,last.s,F.next.g.s);
    F.mine=T.pace(R,F.way.a,F.way.b,F.est.k);F.need=F.mine*F.q;
    F.kinds=T.byKind(R,last.s,F.next.g.s,F.est.k*F.q);
    var rank={ok:0,tight:1,risk:2,short:3};
    F.worse=F.rows.filter(function(x){return x!==F.next&&x.v&&rank[x.v]>rank[F.next.v];}).sort(function(a,b){return rank[b.v]-rank[a.v]||a.left-b.left;})[0]||null;
  }
  return F;
}

/* ---------- pictures ---------- */
var I=ART.icon,DAY=['Chủ Nhật','thứ Hai','thứ Ba','thứ Tư','thứ Năm','thứ Sáu','thứ Bảy'];
function hour(t){var x=practice()?t-new Date().getTimezoneOffset()*60:t+7*3600;return (x%86400)/3600;}
function pre(t){return !R.start||t<R.start;}
function big(s){return s.replace(/\d+/g,'<b>$&</b>');}
function lit(v){return v.toFixed(1).replace('.',',');}
function r5(v){return Math.round(v/5)*5;}
function thou(v){return String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g,'.');}
function stage(F,t,H,top,close){
  var a=0,b=R.total,s=F.last?F.last.s:0,hi=null;
  if(close){var n=F.land.next;a=Math.max(0,s-400);b=Math.min(R.total,Math.max(s+2500,F.near?F.near.g.s+250:0,n?n.b+200:0));if(n)hi=[n.a,n.b];}
  else if(V.zoom&&F.next){a=Math.max(0,s-500);b=Math.min(R.total,F.next.g.s+300);}
  V.view=[a,b];
  return ART.scene({H:H,top:top,hi:hi,a:a,b:b,me:s,dot:!pre(t),hour:hour(t),ele:function(x){return T.at(R.ele,x);},label:'Độ cao cả route'+(pre(t)?'':', đang ở km '+km(s)),
    gates:R.gates.filter(function(g){return !close||g.s>s;}).map(function(g){var i=R.gates.indexOf(g);return {s:g.s,n:i+1,cut:!!(g.cut||g.off),next:F.next&&F.next.g===g};})});
}
/* the route map: V.mz = {k,x,y}, how far it is zoomed and moved, in units of its own drawing; lines and labels keep their size */
function map(F,dark){return '<div class="mapbox'+(V.mz.k>1?' z':'')+(dark?' dk':'')+'"><div class="mapv">'+mapSvg(F,dark)+'</div><div class="mz"><button type="button" data-a="mzoom" data-v="2" aria-label="Phóng to bản đồ"'+(V.mz.k>=MZ?' disabled':'')+'>+</button><button type="button" data-a="mzoom" data-v="0.5" aria-label="Thu nhỏ bản đồ"'+(V.mz.k<=1?' disabled':'')+'>−</button></div></div>';}
function mapSvg(F,dark){
  var p=R.pts,la0=90,la1=-90,lo0=180,lo1=-180;p.forEach(function(q){la0=Math.min(la0,q[0]);la1=Math.max(la1,q[0]);lo0=Math.min(lo0,q[1]);lo1=Math.max(lo1,q[1]);});
  var c=Math.cos((la0+la1)/2*Math.PI/180),w=(lo1-lo0)*c||1e-4,h=(la1-la0)||1e-4,W=358,k=Math.min((W-60)/w,(dark?300:380)/h),H=Math.max(140,h*k+44),ox=(W-w*k)/2;
  var z=V.mz,pd=Math.min(1,z.k-1)*130;V.mh=H;z.x=Math.max(-pd,Math.min(W*(z.k-1)+pd,z.x));z.y=Math.max(-pd,Math.min(H*(z.k-1)+pd,z.y));
  function P(q){return [(ox+(q[1]-lo0)*c*k)*z.k-z.x,(22+(la1-q[0])*k)*z.k-z.y];}
  function pos(s){for(var i=1;i<p.length-1&&p[i][2]<s;i++);var u=(s-p[i-1][2])/((p[i][2]-p[i-1][2])||1);return [p[i-1][0]+(p[i][0]-p[i-1][0])*u,p[i-1][1]+(p[i][1]-p[i-1][1])*u];}
  function line(list){return 'M'+list.map(function(q){q=P(q);return q[0].toFixed(1)+' '+q[1].toFixed(1);}).join('L');}
  var on=!pre(now()),s=on&&F.last?F.last.s:0,done=p.filter(function(q){return q[2]<s;});if(s>0)done.push(pos(s));
  var g='',seen=[],xy=p.map(P),ink=dark?'#fff':'var(--ink)';
  R.gates.forEach(function(q,i){var z=P(pos(q.s)),hit=function(d){return xy.filter(function(o){return Math.abs(o[1]-z[1])<9&&(o[0]-z[0])*d>5&&(o[0]-z[0])*d<22;}).length;},a=hit(1),b=hit(-1),side=a===b?(z[0]>W/2?1:-1):a<b?1:-1,y=z[1]+5;seen.forEach(function(o){if(o.side===side&&Math.abs(o.y-y)<15&&Math.abs(o.x-z[0])<30)y=o.y+16;});seen.push({side:side,y:y,x:z[0]});
    g+='<circle cx="'+z[0]+'" cy="'+z[1]+'" r="5.500" fill="'+(q.cut?'#ffd45e':'#fff')+'" stroke="#0b4a3a" stroke-width="2"/><text x="'+(z[0]+side*11)+'" y="'+y+'" text-anchor="'+(side>0?'start':'end')+'" style="fill:'+ink+'">'+(i+1)+'</text>';});
  var m=P(pos(s)),st=P(p[0]);V.mp=on?m:null;
  return '<svg viewBox="0 0 '+W+' '+Math.round(H)+'" role="img" aria-label="Bản đồ route" class="map"><path d="'+line(p)+'" fill="none" stroke="'+(dark?'#dfe9e4':'var(--trail)')+'" stroke-width="4" stroke-linejoin="round"/>'+
    (done.length>1?'<path d="'+line(done)+'" fill="none" stroke="var(--done)" stroke-width="6" stroke-linejoin="round"/>':'')+g+
    '<text x="'+(st[0]+12)+'" y="'+(st[1]+4)+'" style="fill:'+ink+'">Xuất phát</text>'+(on?'<circle cx="'+m[0]+'" cy="'+m[1]+'" r="8" fill="#b01818" stroke="#fff" stroke-width="3.500"/>':'<circle cx="'+st[0]+'" cy="'+st[1]+'" r="5.500" fill="#b01818" stroke="#fff" stroke-width="2.500"/>')+'</svg>';
}

/* ---------- run tab ---------- */
function top(title){return '<div class="top"><p class="t">'+title+'</p><div><button type="button" class="ib" data-a="theme" aria-label="'+(night()?'Đổi sang nền sáng':'Đổi sang nền tối')+'">'+I(night()?'day':'moon')+'</button><button type="button" class="ib" data-a="setup" aria-label="Cài đặt">'+I('cog')+'</button></div></div>';}
function demoBar(){return V.demo?'<div class="demo"><div class="row"><b>GIẢ LẬP: '+esc(V.demo.name)+'</b><button type="button" class="link" data-a="demoOff">Thoát</button></div><label class="row" for="demoMin"><span id="demoAt">'+demoAtText()+'</span></label><input type="range" id="demoMin" min="0" max="'+V.demo.max+'" step="5" value="'+V.demo.min+'"></div>':'';}
function demoAtText(){return 'Kéo để xem lúc '+clock(now());}
function running(){return !!R&&!!R.start&&!pre(now());}
function msgs(){return asks()+(V.msg?'<div class="box"><p>'+V.msg.t+'</p>'+(V.msg.pick?btn('pick','Chọn trạm hoặc nhập km'):'')+'<button type="button" class="link in" data-a="clear">Đóng</button></div>':'');}
function main(){
  if(!R)return '<div class="hero">'+top('<b>Chạy thử</b>')+'<p class="k">Chạy thử gần nhà</p><p class="n long">Cần một file GPX</p><p class="s">Lấy từ Garmin Connect hoặc Strava: một route, hoặc một buổi đã chạy.</p></div>'+msgs()+file('gpxPractice','Nạp GPX chạy thử')+btn('mode','Về lại Giải 50K','','','race');
  var F=facts(),t=now(),h;
  if(running())return F.done||t>R.start+86400?hero(F,t)+msgs()+stations(F,t)+later():glance(F,t);
  h=hero(F,t)+msgs();
  if(!practice())h+=keep()+ready(t)+gpsHelp();
  h+=stations(F,t)+'<h2>Bản đồ</h2>'+map(F)+later();
  return h;
}
function later(){return practice()?'':'<p class="small" style="margin-top:14px">Trang chỉ để tham khảo. Vạch dẫn đường, đồng hồ và quyết định của ban tổ chức mới là chính thức.</p>';}
/* one look while running: time in hand, where, the next climb, pace, next station, food until there */
function glance(F,t){
  var known=F.o.length>1;
  if(!known||!F.next)return hero(F,t)+locRow(F,t)+msgs()+howTo();
  var h=hero(F,t)+'<div class="stage">'+stage(F,t,124,50,true)+'</div>'+locRow(F,t)+msgs();
  if(F.worse)h+='<p class="note"><b>Cổng khó hơn ở phía sau: '+F.worse.g.name+'</b>, '+(F.worse.left>=0?'chỉ dư ':'đang thiếu ')+dur(F.worse.left)+'.</p>';
  return h+land(F)+paces(F)+nearRow(F)+eating(F,t);
}
function locRow(F,t){
  var known=F.o.length>1,old=t-F.last.t,on=V.live&&!V.demo;
  return '<div class="loc'+(known&&old>600?' old':'')+'"><p>'+I('pin')+'<span>'+(known?(F.last.src==='hand'?'Nhập tay':'Vị trí')+' lúc '+clock(F.last.t)+(old>90?', '+dur(old)+' trước':''):'Chưa có vị trí')+'</span></p><button type="button" class="sw" role="switch" aria-checked="'+on+'" data-a="live"'+(V.demo?' disabled':'')+'>Theo liên tục<i></i></button></div>';
}
function howTo(){
  return '<dl class="how"><dt>Lấy vị trí</dt><dd>Bấm một lần, bấm Cho phép khi iPhone hỏi. Sau đó mỗi lần mở lại, trang tự thử lấy vị trí mới.</dd><dt>Theo liên tục</dt><dd>Tự cập nhật khi màn hình còn mở. Khoá máy thì dừng. Tốn pin hơn.</dd><dt>Nhập tay</dt><dd>Khi GPS không lên: chọn trạm vừa qua, hoặc nhập số km trên đồng hồ.</dd></dl>';
}
function gpsHelp(){
  return '<h2>Route và GPS</h2><p class="small">'+(S.gpx?'Đã nạp GPX của giải.':'Chưa nạp GPX của giải, đang dùng route vẽ lại từ bản đồ. Quét mã QR ở trang 58 sổ tay giải để tải file, rồi nạp ở đây.')+'</p>'+file('gpxRace',S.gpx?'Nạp file GPX khác':'Nạp GPX của giải')+btn('fix',V.busy?'Đang tìm GPS…':'Thử GPS','Xem trang có thấy bạn đang ở đâu không')+btn('mode','Chạy thử gần nhà','Dùng một route khác, có đủ màn hình như lúc thi','','practice')+
    '<details class="nt" id="how"'+(V.open.how?' open':'')+'><summary>Lúc chạy thì bấm gì</summary>'+howTo()+'</details>';
}
var LAND={up:['Đang lên dốc','lên'],down:['Đang xuống dốc','xuống'],flat:['Đang thoai thoải','']};
function land(F){
  var a=F.land.now,n=F.land.next,left=a.b-a.a;
  function one(g,lab,val,sub,c){return '<div class="'+c+'">'+ART.wedge(g)+'<p class="lab">'+lab+'</p><p class="v3">'+val+'</p><p class="sub">'+sub+'</p></div>';}
  return '<div class="land">'+one(a.g,LAND[a.kind][0],'còn '+km(left)+' <small>km</small>',a.kind==='flat'?'gần như bằng':LAND[a.kind][1]+' '+r5(a.h)+' m, dốc '+pct(a.g),'')+
    (n?one(n.g,(n.kind==='up'?'Lên dốc':'Xuống dốc')+(n.a-a.a<100?', ngay đây':', cách '+km(n.a-a.a)+' km'),r5(n.h)+' <small>m</small>','dài '+km(n.b-n.a)+' km, dốc '+pct(n.g),'nxt'):one(0,'Sau đó','về đích','không còn dốc lớn','nxt'))+'</div>';
}
function lastBit(F){ // real pace over the last eight minutes or more, and how it compares with the least effort needed, slope counted
  var o=F.o,b=o[o.length-1],a=o[0];for(var i=o.length-2;i>=0;i--){a=o[i];if(b.t-a.t>=480)break;}
  var d=b.s-a.s,s=b.t-a.t;if(s<240)return null;
  return {d:d,s:s,still:d<80,pace:d<80?0:s/(d/1000),fast:d<80?0:F.kmax*T.ref(R,a.s,b.s)/s};
}
function paces(F){
  var c=lastBit(F),p=c&&!c.still?Math.round((c.fast-1)*100):0,out=F.q<=0;
  return '<div class="pace"><div><p class="lab">Cần tối thiểu</p><p class="val">'+(out?'hết giờ':pace(F.need)+' <small>/km</small>')+'</p><p class="sub">cho '+km(F.way.b-F.way.a)+' km '+({up:'lên dốc',down:'xuống dốc',flat:'thoai thoải'})[F.land.now.kind]+'</p></div>'+
    '<div class="'+(!c||out?'':c.fast>=1?'good':'bad')+'"><p class="lab">'+(c?'Hiện tại, '+dur(c.s)+' qua':'Hiện tại')+'</p><p class="val">'+(!c?'–':c.still?'đứng yên':pace(c.pace)+' <small>/km</small>')+'</p><p class="sub">'+(!c?'cần thêm vài phút':c.still?'đang tính vào giờ nghỉ':out?'':Math.abs(p)<3?'vừa đủ, đã tính dốc':p>=50?'nhanh hơn cần nhiều':(p>0?'nhanh':'chậm')+' hơn cần '+Math.abs(p)+'%')+'</p></div></div>';
}
var HAS={m:'món nóng, súp',s:'món kèm',f:'trái cây, bánh',d:'nước, điện giải',c:'kiểm tra đồ'};
function hasText(st){var w=['m','s','f','d','c'].filter(function(c){return st.has.indexOf(c)>=0;}).map(function(c){return HAS[c];}).join(', ');return w.charAt(0).toUpperCase()+w.slice(1);}
function nearRow(F){
  var x=F.near,i=R.gates.indexOf(x.g),st=practice()?null:INFO.stations[i],nm=split(x.g.name);
  return '<button type="button" class="nx" data-a="tab" data-v="stn:st'+i+'"><span class="dot">'+(i+1)+'</span><span class="mid"><strong>'+nm[0]+'</strong><small>'+(st?hasText(st):nm[1]||'Mốc trên route thử')+'</small></span><span class="when"><b>'+km(x.g.s-F.last.s)+' <small>km</small></b><span>tới '+clock(x.f.eta)+'</span></span></button>';
}
function meals(l,plan){ // when to eat what on this leg: each piece covers its share of the way; without a plan 25 g every 40 minutes
  var D=l.t1-l.t0,out=[],all=0,c=0,j;
  if(plan.length){
    plan.forEach(function(f){all+=f.c;});
    plan.forEach(function(f){var a=l.t0+D*c/all,b=l.t0+D*(c+f.c)/all;c+=f.c;out.push(f.c>=50?{t:a,end:b,n:f.n,c:f.c,slow:true}:{t:(a+b)/2,end:(a+b)/2,n:f.n,c:f.c});});
  }else for(j=l.t0+1800;j<l.t1-900;j+=2400)out.push({t:j,end:j,n:'',c:25});
  return out;
}
function eating(F,t){
  var L=legs(F),i=curLeg(L);if(i<0)return '';
  var pr=practice(),l=pr?{to:'cuối route',t0:R.start,t1:L[L.length-1].t1,rest:L.reduce(function(s,x){return s+x.rest;},0)}:L[i],plan=[],m,h,nx=L[i+1],st=pr?null:INFO.stations[i],far=l.rest>2.2;
  if(!pr)S.food.slice().sort(function(a,b){return b.c-a.c;}).forEach(function(f){for(var n=(S.plan[i]||{})[f.id]||0;n>0&&f.c>0;n--)plan.push(f);});
  m=meals(l,plan).filter(function(x){return x.end>t-600;});
  h='<div class="eat"><p class="eh"><b>Ăn uống tới '+l.to+'</b><span>còn '+dur(l.rest*3600)+'</span></p>';
  if(far)h+='<p class="far">'+(pr?'Còn lâu mới xong':'Trạm còn xa')+', ăn uống chia đều từ bây giờ.</p>';
  if(!plan.length)h+='<div class="er">'+I('eat')+'<p>'+(m.length?'<b>'+m.slice(0,4).map(function(x){return clock(x.t);}).join(', ')+(m.length>4?'…':'')+'</b><span>mỗi lần 25 g carb, một gel hoặc một trái chuối</span>':'<b>Đủ rồi, để dành bụng</b><span>'+(pr?'sắp xong':'sắp tới trạm')+'</span>')+'</p></div>';
  else{
    m.slice(0,3).forEach(function(x,j){h+='<div class="er meal'+(j?'':' on')+'">'+(j?'<i class="i"></i>':I('eat'))+'<p><b>'+(x.slow?(x.t<=t?'Từ giờ':clock(x.t))+' đến '+clock(x.end):clock(x.t))+'</b><span>'+esc(x.n)+(x.slow?', chia nhỏ':'')+' ('+Math.round(x.c)+' g)</span></p></div>';});
    if(!m.length)h+='<div class="er">'+I('eat')+'<p><b>Đã hết món của chặng này</b><span>đói thì dùng món của chặng sau, bù lại ở trạm</span></p></div>';
    else if(m.length>3)h+='<p class="sub pad">và '+(m.length-3)+' lần nữa</p>';
    if(l.c1-planned(i)>10)h+='<p class="sub pad">Món đã xếp thấp hơn mức cần khoảng '+r5(l.c1-planned(i))+' g carb, ăn bù ở trạm.</p>';
  }
  h+='<div class="er">'+I('d')+'<p><b>Khoảng nửa lít mỗi giờ</b><span>'+(pr?'tới cuối route':'tới trạm')+' cần '+lit(Math.max(.1,l.rest*.45))+' L, uống từng ngụm khi khát</span></p></div>';
  if(st){
    var hot=st.has.indexOf('m')>=0,lack=nx&&S.food.length?nx.c1-planned(nx.i):0;
    h+='<div class="er">'+I(hot?'m':'f')+'<p><b>'+(nx?'Ở '+l.to:'Về đích')+': '+(hot?'ăn món nóng, súp':'ăn trái cây, bánh')+'</b><span>'+(nx?'châm '+(nx.lo>1.02?'ít nhất '+lit(nx.lo)+' L nước':'đầy 1 L nước')+(lack>15?', lấy thêm '+r5(lack)+' g carb cho chặng sau':''):'rồi lấy túi đồ')+'</span></p></div>';
  }
  return h+'</div>';
}
/* stations and map: their own tabs while running */
function stn(){
  var F=facts(),t=now(),h='<div class="hero slim">'+top('<b>Các trạm</b>')+'</div>'+stations(F,t);
  if(F.next&&F.kinds&&F.q>0&&running()){
    var k=F.kinds,n=[['up','Lên dốc',.13],['flat','Thoai thoải',.03],['down','Xuống dốc',-.13]].filter(function(x){return k[x[0]];});
    h+='<h2>Pace tối thiểu tới '+F.next.g.name+'</h2><div class="tri">'+n.map(function(x){return '<div>'+ART.wedge(x[2])+'<p class="lab">'+x[1]+'<br>'+km(k[x[0]].m)+' km</p><p class="v3">'+pace(k[x[0]].pace)+'</p></div>';}).join('')+'</div><p class="small">Pace lúc đang di chuyển. Trang đã chừa sẵn khoảng 5% thời gian để dừng nghỉ.</p>';
  }
  return h;
}
function mapTab(){
  var F=facts(),t=now();
  return '<div class="hero slim">'+top('<b>Km '+km(F.last?F.last.s:0)+'</b> / '+km(R.total))+'</div><div class="stage">'+stage(F,t,196)+'</div>'+peekRow(F)+map(F)+(running()?recent(F):'')+(!V.demo&&F.o.length>1?'<button type="button" class="link in" data-a="undo">Xoá vị trí vừa lưu</button>':'')+later();
}
function peekRow(F){return '<div class="peek"><p id="peek">Chạm vào hình để xem từng km</p>'+(F.next&&F.last&&F.last.s>0?'<button type="button" class="link" data-a="zoom">'+(V.zoom?'Cả route':'Tới cổng kế')+'</button>':'')+'</div>';}
function hero(F,t){
  var title=F.last&&F.o.length>1?'<span class="kmn">Km <b>'+km(F.last.s)+'</b> / '+km(R.total)+'</span>':practice()?'<b>Chạy thử</b>':'<b>Cairn</b> <span class="of">'+RACE.name+'</span>';
  function box(c,k,n,s,g){return '<div class="hero '+c+'">'+top(title)+'<p class="k">'+k+'</p><p class="n'+(n.length>17?' long':'')+'">'+big(n)+'</p>'+(g||'')+(s?'<p class="s">'+s+'</p>':'')+'</div>'+(V.page==='main'&&running()&&!F.done?'':'<div class="stage">'+stage(F,t,196)+'</div>'+peekRow(F));}
  if(practice()&&!R.start)return box('','Route thử '+km(R.total)+' km, lên '+Math.round(R.up[R.up.length-1])+' m','Sẵn sàng','Mục tiêu xong trong '+dur(S.practice.target)+'. Bấm Bắt đầu khi xuất phát.');
  if(t<R.start)return '<div class="stage sky"><div class="over hero">'+top(title)+'<p class="n">'+big('Còn '+until(t,R.start))+'</p><p class="s">Xuất phát '+clock(R.start)+' thứ Bảy 9/1, wave '+(S.wave==='A'?1:2)+'</p></div>'+stage(F,t,330,176)+'</div>'+peekRow(F);
  if(F.done)return box('ok','Đã tới cuối route',dur(F.last.t-R.start),practice()?'Xong buổi thử.':'Chúc mừng, bạn đã về đích.');
  if(!F.next)return box('ok','Đã qua hết cut-off','Còn '+km(R.total-F.last.s)+' km','');
  var x=F.next,g=x.g,late=t>g.cut;
  if(late)return box('short',g.name+', cut-off '+clock(g.cut),'Quá '+dur(t-g.cut),F.o.length>1?'Theo vị trí lúc '+clock(F.last.t)+', bạn chưa tới trạm này. Hỏi nhân viên của giải.':'Chưa có vị trí nào. Bấm Lấy vị trí hoặc Nhập tay.');
  if(F.o.length<2)return box('',g.name+', cut-off '+clock(g.cut),'Chưa có vị trí','Bấm <b>Lấy vị trí</b> ở dưới.');
  var word=x.left>=0?(x.v==='tight'?'Sát, dư ':'Dư '):'Thiếu ';
  return box(TONE[x.v],(g.name.indexOf('về đích')>0?'Về đích, ':(practice()?'Tới ':'Cổng ')+g.name+', ')+'còn '+km(g.s-F.last.s)+' km',word+dur(x.left),'',ART.gauge(t,x.f,g.cut,clock));
}
function asks(){
  if(!V.ask)return '';
  var a=V.ask,h='<div class="box"><p><b>'+(a.jump?'Vị trí này không khớp với lần trước':'Route đi qua chỗ này hơn một lần')+'</b></p><p>Bạn đang ở đâu?</p>';
  a.options.forEach(function(s){var n=R.gates.filter(function(g){return g.s>=s-150;})[0];h+=btn('choose','Km '+km(s),n?(Math.abs(n.s-s)<=150?'Ở '+n.name:'Trước '+n.name):'','',s);});
  return h+'<button type="button" class="link in" data-a="clear">Không phải chỗ nào ở trên</button></div>';
}
function gearCount(){var n=0,a=0;INFO.gear.forEach(function(g){g.items.forEach(function(x){a++;if(S.done['g.'+x[0]])n++;});});return [n,a];}
function todoCount(){var n=0,a=0;INFO.todo.forEach(function(g){g.items.forEach(function(x){a++;if(S.done['t.'+x[0]])n++;});});return [n,a];}
function upcoming(t){ // x[4]: listed, but the countdown skips it for the last day
  var o=null;INFO.schedule.forEach(function(d){d.items.forEach(function(x){if(!o&&!x[4]&&(x[1]||x[0])>t)o={d:d.day,x:x};});});return o;}
function keep(){ // iPhone keeps Safari and the Home Screen page apart, and Safari may clear a page unused for 7 days
  if(KEY===TRIAL)return '<div class="box"><p><b>Đây là bản thử.</b> Bản chính đã có đủ những phần ở đây, dùng bản chính nhé.</p><a class="btn" href="../trail/">Mở bản chính</a></div>';
  if(navigator.standalone!==false||V.demo||!pre(Date.now()/1000))return '';
  return '<div class="box"><p><b>Thêm Cairn vào màn hình chính trước khi tick hay nhập món.</b></p><p class="small">Bấm nút Chia sẻ của Safari, chọn thêm vào màn hình chính, rồi mở từ đó một lần khi có mạng. Những gì lưu trong Safari không sang bên đó, và Safari có thể tự xoá nếu lâu không mở.</p></div>';
}
function ready(t){
  var g=gearCount(),d=todoCount(),e=upcoming(t);
  function bar(tab,seg,ic,name,c){return '<button type="button" class="go" data-a="tab" data-v="'+tab+(seg?':'+seg:'')+'">'+I(ic)+'<span><span class="gt">'+name+'<b>'+c[0]+'/'+c[1]+'</b></span><i class="sp"><i style="width:'+Math.round(100*c[0]/c[1])+'%"></i></i></span></button>';}
  return '<h2>Chuẩn bị tới đâu rồi</h2>'+bar('gear','bring','pack','Đồ bắt buộc',g)+bar('gear','todo','c','Việc cần làm',d)+(e?'<button type="button" class="go" data-a="tab" data-v="info">'+I('race')+'<span><span class="gt">'+e.x[2]+'</span><span class="small">'+e.d+', '+clock(e.x[0])+(e.x[1]?' đến '+clock(e.x[1]):'')+'</span></span></button>':'');
}
function svc(st){return '<span class="svc">'+st.has.split('').map(function(c){return I(c);}).join('')+'</span>';}
function split(name){var m=/^(.*?)(?: \((.+)\)|, (về đích))$/.exec(name);return m?[m[1],m[2]||m[3]]:[name,''];}
function stations(F,t){
  var p0=pre(t),p=p0&&R.start?T.plan(R,R.start,900):null,prev=0;
  var h=(V.page==='stn'?'':'<h2>Các trạm</h2>')+(p?'<p class="small">Giờ bên phải là giờ nên qua. Đi đều sức theo đó thì qua mọi cổng sớm ít nhất 15 phút và về đích sau '+dur(p.k*T.ref(R,0,R.total))+'.</p>':'')+'<div class="line">';
  (F.rows||R.gates.map(function(g){return {g:g};})).forEach(function(x,i){
    var g=x.g,nm=split(g.name),st=practice()?null:INFO.stations[i],r='',c=x.passed&&!p0?'past':x===F.next&&!p0?'next':'',id='st'+i;
    if(p0)r='<b>'+(p?clock(R.start+p.k*T.ref(R,0,g.s)):'–')+'</b>';
    else if(x.passed)r='<b>'+(x.at?clock(x.at):'–')+'</b><span>'+(x.at&&g.cut&&x.at>g.cut?'qua trễ':'đã qua')+'</span>';
    else r='<b>'+clock(x.f.eta)+'</b><span class="'+(x.v?TONE[x.v]:'')+'">'+(x.v?(x.left>=0?'dư ':'thiếu ')+short(x.left):'')+'</span>';
    var sub='<small>km '+km(g.s)+(nm[1]?', '+nm[1]:'')+(g.off&&!g.cut?', sau '+short(g.off):'')+'</small>'+(g.cut?'<em>cut-off '+clock(g.cut)+'</em>':'');
    var row='<span class="dot">'+(i+1)+'</span><span class="mid"><strong>'+nm[0]+'</strong>'+sub+(st?svc(st):'')+'</span><span class="when">'+r+'</span>';
    if(!st)h+='<div class="st '+c+'"><div class="sum">'+row+'</div></div>';
    else h+='<details class="st '+c+'" id="'+id+'"'+(V.open[id]?' open':'')+'><summary class="sum">'+row+'</summary><div class="more"><p>Từ trạm trước: '+km(g.s-prev)+' km, lên '+Math.round((T.at(R.up,g.s)-T.at(R.up,prev))/10)*10+' m, xuống '+Math.round((T.at(R.down,g.s)-T.at(R.down,prev))/10)*10+' m.</p><p>Có '+st.has.split('').map(function(q){return INFO.services[q];}).join(', ')+'. Không phát ly, tô.</p>'+(g.alt?'<p>Cut-off: bảng giờ trên web ghi '+clock(RACE.gates[i].cut)+', sổ tay giải ghi '+clock(g.alt)+'. Chờ ban tổ chức xác nhận, đổi trong Cài đặt.</p>':'')+(st.stop?'<p>Nếu dừng ở đây: '+st.stop+'</p>':'')+'</div></details>';
    prev=g.s;
  });
  return h+'</div>';
}
function recent(F){
  var o=F.o;if(!o||o.length<2)return '';
  var b=o[o.length-1],a=o[o.length-2];
  for(var i=o.length-2;i>=0&&b.t-a.t<900;i--)a=o[i];
  var d=b.s-a.s,s=b.t-a.t;if(d<150||s<60)return '<h2>Đoạn vừa qua</h2><p>Gần như đứng yên '+dur(s)+'.</p>';
  return '<h2>Đoạn vừa qua</h2><p>'+km(d)+' km trong '+dur(s)+', pace '+pace(s/(d/1000))+' /km, lên '+Math.round(T.at(R.up,b.s)-T.at(R.up,a.s))+' m, xuống '+Math.round(T.at(R.down,b.s)-T.at(R.down,a.s))+' m.</p><p class="small">Sức bỏ ra ngang với đi đường bằng '+pace(T.flatPace(R,a.s,b.s,s))+' /km.</p>';
}

/* ---------- food tab ---------- */
function legs(F){ // hours, grams of carb, litres: ISSN 2019, 30 to 50 g and 450 to 750 ml an hour
  var on=!pre(now()),k=on&&F.est?F.est.k:S.k,l=on?F.last:{t:R.start||0,s:0},a=0;
  return R.gates.map(function(g,i){
    var h=k*T.ref(R,a,g.s)/3600,rest=l.s>=g.s-60?0:k*T.ref(R,Math.max(a,l.s),g.s)/3600,o={i:i,g:g,a:a,h:h,rest:rest,c1:h*30,c2:h*50,lo:h*.45,hi:h*.75,
      t0:l.t+(a>=l.s?k*T.ref(R,l.s,a):0),t1:l.t+(g.s>=l.s?k*T.ref(R,l.s,g.s):0),from:i?split(R.gates[i-1].name)[0]:'Xuất phát',to:split(g.name)[0]};
    if(on&&F.rows){if(F.rows[i].at)o.t1=F.rows[i].at;if(i&&F.rows[i-1].at)o.t0=F.rows[i-1].at;else if(!i)o.t0=R.start;}
    o.past=on&&F.rows&&F.rows[i].passed;a=g.s;return o;
  });
}
function curLeg(L){if(pre(now()))return -1;for(var i=0;i<L.length;i++)if(!L[i].past)return i;return -1;}
function planned(i){var p=S.plan[i]||{},c=0;S.food.forEach(function(f){c+=(p[f.id]||0)*f.c;});return c;}
function asRace(f){return function(v){var m=S.mode,r0=R,o;S.mode='race';R=route();try{o=f(v);}finally{S.mode=m;R=r0;}return o;};} // these tabs are about the race, also while practising
function food(){
  var F=facts(),L=legs(F),c=curLeg(L),all=L.reduce(function(s,l){return s+l.h;},0),st=INFO.stations,h='';
  h+='<div class="hero">'+top('<b>Ăn uống</b>');
  if(c>=0)h+='<p class="k">Chặng '+(c+1)+', tới '+L[c].to+' lúc '+clock(L[c].t1)+'</p><p class="n">'+big(r5(L[c].rest*30)+' đến '+r5(L[c].rest*50)+' g')+'</p><p class="s">carb cho quãng còn lại, chia nhỏ mỗi 20 đến 30 phút.</p>';
  else h+='<p class="n">'+big('30 đến 50 g')+'</p><p class="s">carb mỗi giờ. Cả giải khoảng '+Math.round(all)+' giờ, tức '+r5(all*30)+' đến '+r5(all*50)+' g.</p>';
  var far=L.slice().sort(function(a,b){return b.lo-a.lo;})[0];
  h+='<p class="cap">Nước nên mang mỗi chặng</p>'+ART.bottles(L,c)+'</div>';
  if(far.lo>1.02)h+='<p class="note"><b>Rời '+far.from+' với ít nhất '+lit(far.lo)+' L.</b> Chặng '+(far.i+1)+' dài nhất, khoảng '+dur(far.h*3600)+', nên bình 1 L bắt buộc không đủ.</p>';
  h+='<p class="small" style="margin-top:12px">Phần đậm là mức thấp, phần nhạt là mức cao. 25 g carb là khoảng một gel hoặc một trái chuối vừa.</p>';
  h+=mine(L);
  h+='<h2>Từng chặng</h2>';
  L.forEach(function(l,i){
    var id='lg'+i,q=planned(i),open=V.open[id]===undefined?i===c||(c<0&&i===0):V.open[id];
    h+='<details class="leg'+(l.past?' past':'')+(i===c?' next':'')+'" id="'+id+'"'+(open?' open':'')+'><summary><span class="dot">'+(i+1)+'</span><span class="mid"><strong>'+l.from+' đến '+l.to+'</strong><small>'+clock(l.t0)+' đến '+clock(l.t1)+', '+km(l.g.s-l.a)+' km, lên '+Math.round((T.at(R.up,l.g.s)-T.at(R.up,l.a))/10)*10+' m</small></span></summary><div class="more"><div class="duo"><div>'+I('food')+'<p><b>'+r5(l.c1)+' đến '+r5(l.c2)+' g</b> carb</p></div><div>'+I('d')+'<p><b>'+lit(l.lo)+' đến '+lit(l.hi)+' L</b> nước</p></div></div>';
    if(S.food.length){
      h+='<div class="need"><i style="width:'+Math.min(100,Math.round(100*q/l.c2))+'%"></i><u style="left:60%"></u></div><p class="small">Đã xếp '+Math.round(q)+' g. '+(q<l.c1?'Còn thiếu khoảng '+r5(l.c1-q)+' g, lấy thêm ở trạm.':q>l.c2?'Nhiều hơn mức cao.':'Đủ cho chặng này.')+'</p>';
      S.food.forEach(function(f){var n=(S.plan[i]||{})[f.id]||0;h+='<div class="cnt"><span>'+esc(f.n)+'<small>'+f.c+' g carb</small></span><button type="button" data-a="put" data-v="'+i+':'+f.id+':-1" aria-label="Bớt">−</button><b>'+n+'</b><button type="button" data-a="put" data-v="'+i+':'+f.id+':1" aria-label="Thêm">+</button></div>';});
    }
    if(st[i]){var nx=L[i+1];h+='<p>'+st[i].tip+'</p><p class="at">'+svc(st[i])+'<b>Tới '+l.to+':</b> '+st[i].has.split('').filter(function(q){return 'cb'.indexOf(q)<0;}).map(function(q){return INFO.services[q];}).join(', ')+'.'+(nx?' Châm nước, rời trạm với '+(nx.lo>1.02?'ít nhất '+lit(nx.lo)+' L.':'bình 1 L đầy.'):'')+'</p>';}
    h+='</div></details>';
  });
  h+='<h2>Nguyên tắc chung</h2><dl class="rules">'+INFO.fuel.map(function(f){return '<dt>'+f[0]+'</dt><dd>'+f[1]+' <small>'+f[2]+'</small></dd>';}).join('')+'</dl>';
  h+='<p class="box plain"><b>Ngừng uống nước và tìm nhân viên y tế</b> nếu đầy bụng, lú lẫn hay nôn liên tục.</p>';
  h+='<p class="small">Giờ mỗi chặng là giờ trang dự đoán theo sức trong Cài đặt. Đây là hướng dẫn chung cho người chạy ultra, không phải lời khuyên y tế. Thử hết trong một buổi dài trước ngày thi.</p><p class="small">Nguồn: ISSN là International Society of Sports Nutrition, khuyến nghị cho ultra một chặng, 2019. WMS là Wilderness Medical Society, hướng dẫn hạ natri máu khi vận động, 2020. Đồ ăn ở trạm lấy từ sổ tay giải và trang giải, giải không ghi nhãn hiệu và không hứa trạm nào cũng đủ món.</p>';
  return h;
}
function mine(L){
  var h=keep()+'<h2>Đồ ăn mang theo</h2>',tot=0;
  S.food.forEach(function(f){tot+=f.c*f.q;});
  if(!S.food.length)h+='<p class="small">Nhập món đã mua để trang chia cho từng chặng. Số gam carb ghi trên bao bì. Chỉ lưu trên máy này.</p>';
  else{
    var need=L.reduce(function(s,l){return s+l.c1;},0);
    h+='<p class="small">Tổng '+Math.round(tot)+' g carb, cả giải cần ít nhất '+r5(need)+' g.'+(tot<need?' Phần thiếu lấy ở trạm.':'')+'</p>';
    S.food.forEach(function(f){var u=0;for(var i in S.plan)u+=S.plan[i][f.id]||0;h+='<div class="cnt"><span>'+esc(f.n)+'<small>'+f.c+' g carb'+(f.na?', '+f.na+' mg natri':'')+'<br>đã xếp '+u+'</small></span><button type="button" data-a="qty" data-v="'+f.id+':-1" aria-label="Bớt">−</button><b>'+f.q+'</b><button type="button" data-a="qty" data-v="'+f.id+':1" aria-label="Thêm">+</button></div>';});
    h+=btn('share','Chia tự động cho các chặng','Chia theo thời gian mỗi chặng, sửa được sau');
  }
  if(!V.add)return h+btn('addFood','Thêm một món');
  return h+'<div class="form"><label>Tên món<input id="fn" type="text" autocomplete="off" placeholder="Gel chanh"></label><div class="f3"><label>Carb (g)<input id="fc" type="text" inputmode="decimal" placeholder="25"></label><label>Natri (mg)<input id="fs" type="text" inputmode="decimal" placeholder="50"></label><label>Số lượng<input id="fq" type="text" inputmode="numeric" placeholder="6"></label></div>'+(V.bad?'<p class="err">'+V.bad+'</p>':'')+btn('saveFood','Lưu món này','','main')+'<button type="button" class="link in" data-a="noFood">Thôi</button></div>';
}

/* ---------- gear tab ---------- */
function tick(pre,x){var k=pre+x[0],on=!!S.done[k];return '<button type="button" class="tick" role="checkbox" aria-checked="'+on+'" data-a="tick" data-v="'+k+'">'+(pre==='g.'?I(x[0]):'')+'<span><strong>'+x[1]+'</strong>'+(x[2]?'<small>'+x[2]+'</small>':'')+'</span><i class="ck">'+(on?'<svg viewBox="0 0 24 24"><path d="M5 13l5 5 9-11"/></svg>':'')+'</i></button>';}
function gear(){
  var g=gearCount(),d=todoCount(),todo=V.seg==='todo',c=todo?d:g,h='<div class="hero">'+top('<b>Chuẩn bị</b>')+'<div class="packrow"><div><p class="n"><b>'+c[0]+'</b>/'+c[1]+'</p><p class="s">'+(todo?(d[0]===d[1]?'Xong hết việc.':'việc đã xong'):(g[0]===g[1]?'Đủ đồ bắt buộc.':'món bắt buộc đã sẵn sàng'))+'</p></div>'+ART.pack(c[0],c[1])+'</div></div>';
  h+=keep()+seg('seg',[['bring','Đồ mang theo'],['todo','Việc cần làm']],V.seg||'bring');
  if(todo){INFO.todo.forEach(function(s){h+='<h2>'+s.title+'</h2>'+s.items.map(function(x){return tick('t.',x);}).join('');});return h;}
  INFO.gear.forEach(function(s){h+='<h2 class="m'+s.miss+'">'+s.title+'</h2>'+s.items.map(function(x){return tick('g.',x);}).join('');});
  h+='<h2>Giải có thể bắt thêm tuỳ thời tiết</h2><p class="small">Mang sẵn lên Đà Lạt, chờ thông báo trước giờ thi.</p>'+INFO.weather.map(function(x){return tick('g.',x);}).join('');
  h+='<h2>Sổ tay giải khuyên mang</h2>'+INFO.extra.map(function(x){return tick('g.',x);}).join('');
  return h+'<p class="small" style="margin-top:16px">Theo sổ tay giải, trang 35 và 59 đến 61. Giải kiểm tra bất chợt ở trạm, không kiểm tra lúc nhận BIB.</p>';
}

/* ---------- race tab ---------- */
function info(){
  var t=now(),e=upcoming(t),h='<div class="hero">'+top('<b>'+RACE.name+'</b>');
  if(e)h+='<p class="k">'+e.x[2]+'</p><p class="n">'+big((t<e.x[0]?'Còn '+until(t,e.x[0]):'Đang diễn ra'))+'</p><p class="s">'+e.d+', '+clock(e.x[0])+(e.x[1]?' đến '+clock(e.x[1]):'')+'. '+e.x[3]+'</p>';
  else h+='<p class="n long">Giải đã kết thúc</p>';
  h+=map(facts(),true)+'<p class="cap">Lâm Viên đến Clay Tunnel (Đường hầm điêu khắc), 54,3 km, lên 3.049 m</p></div>';
  if(running())h+='<button type="button" class="go" data-a="tab" data-v="gear:bring">'+I('pack')+'<span><span class="gt">Đồ bắt buộc<b>'+gearCount().join('/')+'</b></span></span></button>';
  h+='<h2>Lịch</h2>';
  INFO.schedule.forEach(function(d){h+='<h3>'+d.day+'</h3><div class="sch">'+d.items.map(function(x){var end=x[1]||x[0];return '<div class="'+(end<t?'past':e&&e.x===x?'now':'')+'"><p class="hh">'+clock(x[0])+(x[1]?'<small>'+clock(x[1])+'</small>':'')+'</p><p><strong>'+x[2]+'</strong>'+(x[3]?'<small>'+x[3]+'</small>':'')+'</p></div>';}).join('')+'</div>';});
  INFO.notes.forEach(function(n){var id='nt'+n.id;h+='<details class="nt" id="'+id+'"'+(V.open[id]?' open':'')+'><summary>'+n.title+'</summary><ul>'+n.lines.map(function(l){return '<li>'+l+'</li>';}).join('')+'</ul><p class="small">'+n.src+'</p></details>';});
  return h+'<p class="small" style="margin-top:16px">Đọc từ trang của giải và sổ tay người chạy ngày 26/12/2026. Giải có thể đổi, nên xem lại thông báo trước ngày thi.</p>';
}

/* ---------- other pages ---------- */
function head(t){return '<div class="top"><p class="t"><b style="font-size:20px">'+t+'</b></p><button type="button" class="link" data-a="home">Xong</button></div>';}
function pick(){
  var h=head('Bạn đang ở đâu?')+'<p class="small">Chọn trạm vừa tới. Số này thay cho GPS.</p>';
  if(R)R.gates.forEach(function(g,i){h+=btn('at',(i+1)+'. '+g.name,'km '+km(g.s),'',g.s);});
  h+='<h2>Hoặc nhập km trên đồng hồ</h2><div class="field"><label for="km">Số km đã đi</label><input id="km" type="text" inputmode="decimal" placeholder="18,4" autocomplete="off"></div>';
  h+='<div class="field"><label for="ago">Cách đây mấy phút</label><input id="ago" type="text" inputmode="numeric" value="0" autocomplete="off"></div><p class="small" style="margin-top:6px">Số phút này áp dụng cho cả nút chọn trạm ở trên.</p>'+btn('useKm','Dùng số km này','','main');
  if(R&&running()&&!V.demo&&obs().length>1)h+='<button type="button" class="link in" data-a="undo">Xoá vị trí vừa lưu</button>';
  return h;
}
function setup(){
  var h=head('Cài đặt');
  if(V.msg)h+='<div class="box"><p>'+V.msg.t+'</p><button type="button" class="link in" data-a="clear">Đóng</button></div>';
  h+='<h2 style="margin-top:8px">Đang dùng cho</h2>'+seg('mode',[['race','Giải 50K'],['practice','Chạy thử']],S.mode);
  if(S.mode==='race'){
    h+='<h2>Giờ xuất phát</h2>'+seg('wave',[['A','Wave 1, 05:00'],['B','Wave 2, 05:10']],S.wave)+'<p class="small" style="margin-top:8px">Số wave in trên BIB.</p>';
    h+='<h2>Route của giải</h2><p class="small">'+(S.gpx?'Đang dùng file GPX đã nạp: '+km(S.gpx.raw)+' km. Km của các trạm đã chỉnh theo bảng của giải.':'Đang dùng route vẽ lại từ bản đồ trên trang của giải. Phần nhìn thấy được lệch khoảng 20 m, vài đoạn bị che có thể lệch nhiều hơn. Nạp GPX thật trước ngày chạy, mã QR ở trang 58 của sổ tay giải.')+'</p>'+file('gpxRace',S.gpx?'Nạp file GPX khác':'Nạp GPX của giải');
    if(S.gpx)h+=btn('dropGpx','Bỏ file này, dùng lại bản vẽ');
    h+='<h2>Cut-off ở Gan Reo và Elephant Hill</h2>'+seg('late',[['0','13:00 và 14:00'],['1','14:00 và 15:00']],S.late?'1':'0')+'<p class="small" style="margin-top:8px">Giải ghi hai nơi khác nhau: bảng giờ trên web (tải lên 15/12) ghi 13:00 và 14:00, sổ tay giải ghi 14:00 và 15:00. Trang tính theo giờ sớm hơn cho chắc. Khi ban tổ chức xác nhận thì đổi ở đây.</p>';
  }else{
    h+='<h2>Route chạy thử</h2>'+(S.practice?'<p class="small">'+esc(S.practice.name)+': '+km(S.practice.pts[S.practice.pts.length-1][2])+' km'+(S.practice.hasEle?'':', file không có độ cao nên coi như đường bằng')+'.</p>':'<p class="small">Một file GPX xuất từ Garmin Connect hoặc Strava, của route hay chạy.</p>')+file('gpxPractice',S.practice?'Nạp route khác':'Nạp GPX chạy thử');
    if(S.practice){
      h+='<h2>Phải xong trong</h2><div class="step"><button type="button" data-a="target" data-v="-300" aria-label="Bớt 5 phút">−</button><div>'+dur(S.practice.target)+'</div><button type="button" data-a="target" data-v="300" aria-label="Thêm 5 phút">+</button></div>';
      if(S.practice.start)h+=btn('restart','Chạy lại từ đầu','Xoá giờ xuất phát và các vị trí của buổi thử');
      if(S.obs.practice.length)h+=btn('learn','Lấy tốc độ buổi này cho ngày chạy');
    }
  }
  var rr=T.build((S.gpx||DRAWN).pts,(S.gpx||DRAWN).ele,[]),fin=S.k*T.ref(rr,0,rr.total);
  h+='<h2>Sức của bạn</h2><div class="step"><button type="button" data-a="k" data-v="-1" aria-label="Nhanh hơn 15 phút">−</button><div><small>Về đích sau</small>'+dur(fin)+'</div><button type="button" data-a="k" data-v="1" aria-label="Chậm hơn 15 phút">+</button></div><p class="small" style="margin-top:8px">'+({default:'Đây là mức tạm, vì chưa có buổi chạy nào.',file:'Tính từ buổi chạy cũ đã nạp.',practice:'Tính từ buổi chạy thử.',hand:'Bạn tự đặt.'})[S.kFrom]+' Vào giải, trang tự chỉnh theo thời gian thật.</p>'+file('gpxOld','Tính từ một buổi chạy cũ','GPX có giờ, càng dốc và càng dài càng tốt');
  h+='<h2>Xem trước như đang chạy</h2><p class="small">Vị trí giả, không ghi vào buổi chạy thật.</p>';
  DEMOS.forEach(function(d,i){h+=btn('demo',d.name,d.sub,'',i);});
  h+='<h2>Trước ngày chạy</h2><p class="small">'+OFFLINE[V.offline]+'</p><p class="small">Tối 8/1, bật chế độ máy bay rồi mở lại trang này một lần để chắc là nó vẫn chạy.</p><h2>Về Cairn</h2><p class="small">Cairn là đống đá người đi núi xếp để đánh dấu đường. Trang không cần đăng nhập. Vị trí, món đã tick và đồ ăn đã nhập chỉ nằm trên máy này, không gửi đi đâu.</p>';
  h+='<h2>Trang tính thế nào</h2><p class="small">Route được cắt thành đoạn 50 m. Mỗi đoạn tính thời gian theo năng lượng đi bộ của Minetti ở đúng độ dốc đó, có trần tốc độ trên đường bằng và khi xuống dốc, vì lúc đó chân chứ không phải sức giới hạn tốc độ.</p><p class="small">Càng về sau càng chậm: thời gian tăng theo sức bỏ ra mũ 1,10 như trong thesis. Dốc xuống chậm thêm tối đa 20% sau 2.500 m đổ dốc, vì đùi mỏi. Thời gian dừng lấy 5,3%, cũng từ thesis.</p><p class="small">Sau mỗi lần có vị trí, trang so thời gian thật với thời gian tính rồi chỉnh lại sức của bạn, giờ gần đây tính nặng hơn. Khoảng giờ được đặt để khoảng 8 trên 10 lần giờ thật nằm trong đó. Con số này mới thử trên người chạy giả lập.</p>';
  h+='<h2>Dữ liệu</h2><p class="small">Vị trí và file GPX chỉ nằm trên máy này, không gửi đi đâu.</p>'+btn('wipe',V.sure?'Bấm lần nữa để xoá':'Xoá các vị trí đã lưu');
  return h;
}
function file(id,label,sub){return '<label class="btn file">'+label+(sub?'<small>'+sub+'</small>':'')+'<input type="file" id="'+id+'"></label>';}
var OFFLINE={checking:'Đang lưu trang để dùng khi mất sóng.',ready:'Trang đã lưu trên máy, mở được khi mất sóng.',no:'Trình duyệt này chưa lưu được trang để dùng khi mất sóng. Thử mở bằng Safari rồi thêm vào màn hình chính.'};
var DEMOS=[{name:'Đi khoẻ',sub:'Qua mọi cổng khá sớm',k:.7},{name:'Sát giờ',sub:'Tới Gan Reo chỉ sớm vài phút',k:.885},{name:'Đuối dần',sub:'Trễ cut-off nếu không nhanh lên',k:.98},{name:'Nghỉ lâu ở Lam Ha',sub:'Dừng 40 phút ở km 22,8',k:.78,stop:2400,at:22800}];
function demoAt(d,sec){ // where the made-up runner is
  var r=d.r,b=d.stop?d.k*T.ref(r,0,d.at):Infinity;
  if(sec>b)sec=sec<b+d.stop?b:sec-d.stop;
  return T.reach(r,0,sec/d.k);
}
function demoSet(min){
  var d=V.demo,o=[{t:d.start,s:0}],m;d.min=min;
  for(m=30;m<min;m+=30)o.push({t:d.start+m*60,s:demoAt(d,m*60)});
  if(min>0)o.push({t:d.start+min*60,s:demoAt(d,min*60)});
  d.obs=o;
}

/* ---------- GPS ---------- */
function fix(){
  if(V.busy)return;
  if(!navigator.geolocation){V.msg={t:'Trình duyệt này không cho lấy vị trí.',pick:true};return draw();}
  V.busy=true;V.ask=null;V.msg=null;draw();
  var best=null,over=false,id=navigator.geolocation.watchPosition(function(p){if(!best||p.coords.accuracy<=best.coords.accuracy)best=p;if(best.coords.accuracy<=20)end();},function(e){if(e.code===1||!best)end(e);},{enableHighAccuracy:true,timeout:25000,maximumAge:4000});
  var tm=setTimeout(function(){if(best)end();},10000);
  function end(e){
    if(over)return;over=true;navigator.geolocation.clearWatch(id);clearTimeout(tm);V.busy=false;
    if(best){S.gps=true;place(best.coords.latitude,best.coords.longitude,best.coords.accuracy);}
    else V.msg={t:e&&e.code===1?denied():'Chưa bắt được GPS. Ra chỗ thoáng rồi thử lại, hoặc nhập tay.',pick:true};
    save();draw();
  }
}
function denied(){ // iPhone asks once; after a no it is in the phone's settings, under the browser that opened the page
  if(/CriOS/.test(navigator.userAgent))return 'Trang chưa được phép xem vị trí. Mở Cài đặt của iPhone, tìm Chrome, vào Vị trí, chọn Khi dùng ứng dụng.';
  return 'Trang chưa được phép xem vị trí. Mở Cài đặt của iPhone, vào Quyền riêng tư, Dịch vụ định vị, tìm mục Safari, chọn Khi dùng ứng dụng.'+(navigator.standalone?' Nếu thấy mục Cairn riêng thì bật cả mục đó.':'')+' Rồi đóng hẳn trang và mở lại.';
}
function place(la,lo,acc,quiet){
  if(!R)return;
  var t=now(),o=obs(),last=o[o.length-1]||null,k=last?T.estimate(R,o,prior()).k:S.k,L=T.locate(R,la,lo,acc,t,last,k);
  if(!R.start||t<R.start){if(!quiet)V.msg={t:L.state==='off'?'Bạn đang cách route '+far(L.d)+'. Khi xuất phát, trang mới bắt đầu ghi vị trí.':'GPS chạy tốt, bạn đang ở gần km '+km(L.state==='ask'?L.options[0]:L.s)+'. Khi xuất phát, trang mới bắt đầu ghi vị trí.'};return;}
  if(L.state==='off'){if(!quiet)V.msg={t:'<b>Bạn đang cách route '+far(L.d)+'.</b> Route nằm về phía '+compass(L.dx,L.dy)+'. Tìm vạch dẫn đường của giải trước. Nếu bạn vẫn đang trên đường có vạch, hãy nhập tay.',pick:true};return;}
  if(L.state==='ask'||L.jump){if(!quiet)V.ask={options:L.state==='ask'?L.options:[L.s],jump:L.state!=='ask',t:t};return;}
  addObs({t:t,s:Math.round(L.s),src:'gps'});
}
function far(d){return d<1000?Math.round(d/10)*10+' m':km(d,d<10000?1:0)+' km';}
function compass(x,y){return ['bắc','đông bắc','đông','đông nam','nam','tây nam','tây','tây bắc'][Math.round(Math.atan2(x,y)/(Math.PI/4)+8)%8];}
function live(on){
  V.live=on;
  if(liveId!==null){navigator.geolocation.clearWatch(liveId);liveId=null;}
  if(lock){try{lock.release();}catch(e){}lock=null;}
  if(on&&navigator.geolocation){
    var seen=0;
    liveId=navigator.geolocation.watchPosition(function(p){var t=Date.now();if(t-seen<15000||p.coords.accuracy>60)return;seen=t;S.gps=true;place(p.coords.latitude,p.coords.longitude,p.coords.accuracy,true);if(PAGES[V.page]===undefined||V.page==='stn'||V.page==='map'){if(!held())stay();}},function(e){if(e.code===1){live(false);V.msg={t:denied(),pick:true};draw();}}, {enableHighAccuracy:true,maximumAge:5000});
    if(navigator.wakeLock)navigator.wakeLock.request('screen').then(function(l){if(V.live)lock=l;else l.release();}).catch(function(){});
  }
}

/* ---------- drawing and taps ---------- */
function night(){if(S.theme!=='auto')return S.theme==='night';var h=new Date().getHours()+new Date().getMinutes()/60;if(V.demo){var d=new Date((now()+7*3600)*1000);h=d.getUTCHours()+d.getUTCMinutes()/60;}return h<6||h>=17.75;}
function draw(){
  R=route();
  document.documentElement.className=night()?'night':'';
  var c=document.querySelector('meta[name=theme-color]');if(c)c.setAttribute('content','#0b4a3a');
  if((V.page==='stn'||V.page==='map')&&!running())V.page='main';
  $view.className=V.page;$view.innerHTML=body()?demoBar()+'<div id="rest">'+body()()+'</div>':PAGES[V.page]();
  var b='',tab=!!body()||V.page==='food'||V.page==='gear'||V.page==='info',tabs=running()?RUNTABS:TABS;
  if(V.page==='main'){
    if(V.demo)b='<button type="button" class="main" data-a="demoOff">Thoát giả lập</button>';
    else if(practice()&&!S.practice)b='<button type="button" class="main" data-a="setup">Nạp GPX chạy thử</button>';
    else if(practice()&&!S.practice.start)b='<button type="button" class="main" data-a="go">Bắt đầu</button>';
    else if(!pre(now()))b='<button type="button" class="main" data-a="fix"'+(V.busy?' disabled':'')+'>'+(V.busy?'Đang tìm GPS…':'Lấy vị trí')+'</button><button type="button" data-a="pick">Nhập tay</button>';
  }else if(!tab)b='<button type="button" class="main" data-a="home">Xong</button>';
  document.body.className=(b?'act':'')+(tab?' tabs':'');
  $bar.innerHTML=(b?'<div class="in">'+b+'</div>':'')+(tab?'<nav'+(tabs.length>4?' class="five"':'')+'>'+tabs.map(function(x){return '<button type="button" data-a="tab" data-v="'+x[0]+'"'+(V.page===x[0]?' aria-current="page"':'')+'>'+I(x[1])+x[2]+'</button>';}).join('')+'</nav>':'');
}
var PAGES={pick:pick,setup:setup,food:asRace(food),gear:gear,info:asRace(info)},TABS=[['main','run','Chạy'],['food','eat','Ăn uống'],['gear','pack','Chuẩn bị'],['info','race','Giải']],RUNTABS=[TABS[0],['stn','flag','Trạm'],['map','map','Bản đồ'],TABS[1],TABS[3]],BODY={main:main,stn:stn,map:mapTab};
function body(){return BODY[V.page];}
function stay(){var y=window.pageYOffset;draw();window.scrollTo(0,y);}
function go(p){V.mz={k:1,x:0,y:0};V.page=p;V.sure=false;draw();window.scrollTo(0,0);}
function used(id){var u=0;for(var i in S.plan)u+=S.plan[i][id]||0;return u;}
function trim(){S.food.forEach(function(f){var x=used(f.id)-f.q;for(var i=9;i>=0&&x>0;i--)while(S.plan[i]&&S.plan[i][f.id]>0&&x>0){S.plan[i][f.id]--;x--;}});}
function num(id){var e=document.getElementById(id);return e?parseFloat(String(e.value).replace(',','.')):NaN;}
function manual(s){
  var t=now()-60*Math.max(0,num('ago')||0);
  if(!R.start||now()<R.start){V.msg={t:'Chưa tới giờ xuất phát nên trang chưa ghi vị trí.'};return go('main');}
  addObs({t:Math.max(R.start+1,t),s:Math.round(Math.max(0,Math.min(R.total,s))),src:'hand'});V.msg=null;V.ask=null;go('main');
}
var ACT={
  home:function(){V.msg=null;go('main');},
  tab:function(v){v=v.split(':');if(v[0]==='stn'){if(v[1])V.open[v[1]]=true;}else if(v[1])V.seg=v[1];V.msg=null;V.add=false;go(v[0]);if(v[0]==='stn'){var n=document.querySelector('.st.next');if(n&&n.getBoundingClientRect().top>300)window.scrollTo(0,n.getBoundingClientRect().top+window.pageYOffset-140);}},
  seg:function(v){V.seg=v;stay();},
  tick:function(v){if(S.done[v])delete S.done[v];else S.done[v]=1;save();stay();},
  addFood:function(){V.add=true;V.bad='';stay();var e=document.getElementById('fn');if(e)e.focus();},noFood:function(){V.add=false;stay();},
  saveFood:function(){
    var n=document.getElementById('fn').value.trim(),c=num('fc'),na=num('fs')||0,q=Math.round(num('fq'));
    if(!n||!(c>=0&&c<=200)||!(q>=1&&q<=99)){V.bad='Cần tên món, số gam carb (0 đến 200) và số lượng (1 đến 99).';var o=['fn','fc','fs','fq'].map(function(i){return document.getElementById(i).value;});stay();['fn','fc','fs','fq'].forEach(function(i,j){document.getElementById(i).value=o[j];});return;}
    S.food.push({id:'f'+Date.now().toString(36)+S.food.length,n:n.slice(0,40),c:c,na:Math.max(0,na),q:q});V.add=false;V.bad='';save();stay();
  },
  qty:function(v){v=v.split(':');S.food=S.food.filter(function(f){if(f.id===v[0])f.q=Math.min(99,f.q+(+v[1]));return f.q>0;});trim();save();stay();},
  put:function(v){v=v.split(':');var p=S.plan[v[0]]=S.plan[v[0]]||{},f=S.food.filter(function(x){return x.id===v[1];})[0],n=Math.max(0,(p[v[1]]||0)+(+v[2]));if(+v[2]>0&&used(v[1])>=f.q)f.q=n+used(v[1])-(p[v[1]]||0);p[v[1]]=n;V.open['lg'+v[0]]=true;save();stay();},
  share:function(){asRace(function(){ // each piece goes to the leg that is furthest from its middle need
    var L=legs(facts()),has=L.map(function(){return 0;});S.plan={};
    S.food.slice().sort(function(a,b){return b.c-a.c;}).forEach(function(f){for(var n=0;n<f.q;n++){var b=0,w=-1e9;L.forEach(function(l,i){var d=l.h*40-has[i];if(!l.past&&d>w){w=d;b=i;}});if(f.c>0&&w<=0)return;if(!f.c){b=n%L.length;}has[b]+=f.c;S.plan[b]=S.plan[b]||{};S.plan[b][f.id]=(S.plan[b][f.id]||0)+1;}});save();})();stay();},setup:function(){V.msg=null;go('setup');},pick:function(){V.msg=null;V.ask=null;go('pick');},
  theme:function(){S.theme=night()?'day':'night';save();draw();},
  fix:fix,clear:function(){V.msg=null;V.ask=null;draw();},zoom:function(){V.zoom=!V.zoom;draw();},
  mzoom:function(v){var m=V.mp,a=m&&m[0]>=0&&m[0]<=358&&m[1]>=0&&m[1]<=V.mh?m:[179,V.mh/2];mapZoom(V.mz.k*(+v),a[0],a[1],+v>1&&V.mz.k===1?[179,V.mh/2]:a);stay();},
  choose:function(v){addObs({t:V.ask.t,s:Math.round(+v),src:'gps'});V.ask=null;draw();},
  at:function(v){manual(+v);},useKm:function(){var k=num('km');if(!(k>=0)||k*1000>R.total+3000){document.getElementById('km').focus();return;}manual(k*1000);},
  undo:function(){(practice()?S.obs.practice:S.obs.race).pop();save();if(V.page==='pick')V.page='main';draw();},
  mode:function(v){live(false);S.mode=v;save();if(V.page==='setup')draw();else go('main');},wave:function(v){S.wave=v;save();draw();},late:function(v){S.late=v==='1';save();draw();},
  dropGpx:function(){S.gpx=null;save();draw();},
  target:function(v){S.practice.target=Math.max(600,S.practice.target+(+v));save();draw();},
  go:function(){V.msg=null;S.practice.start=Date.now()/1000;S.obs.practice=[];save();draw();},
  restart:function(){S.practice.start=0;S.obs.practice=[];save();draw();},
  learn:function(){R=route();var e=T.estimate(R,obs(),prior());S.k=e.k;S.sd=Math.max(.12,e.sd);S.kw=1.5;S.kFrom='practice';save();V.msg={t:'Đã lấy tốc độ của buổi thử.'};draw();window.scrollTo(0,0);},
  k:function(v){var s=(S.gpx||DRAWN),r=T.build(s.pts,s.ele,[]),h=T.ref(r,0,r.total),f=Math.round(S.k*h/900+(+v))*900;S.k=Math.max(8*3600,Math.min(24*3600,f))/h;S.kFrom='hand';S.sd=.2;S.kw=1;save();draw();},
  demo:function(i){live(false);var d=DEMOS[+i],m={};for(var n in d)m[n]=d[n];V.demo=m;m.start=RACE.waves[S.wave];m.r=route();R=m.r;m.max=Math.min(1120,Math.ceil((m.k*T.ref(R,0,R.total)+(m.stop||0))/300)*5);demoSet(Math.round((m.k*T.ref(R,0,m.stop?25000:21000)+(m.stop||0))/300)*5);V.msg=null;V.ask=null;go('main');},
  demoOff:function(){V.demo=null;V.page='setup';go('setup');},
  live:function(){live(!V.live);V.msg=V.live?{t:'Đang theo liên tục. Trang tự cập nhật khi màn hình còn mở, khoá máy thì dừng.'}:null;stay();},
  wipe:function(){if(!V.sure){V.sure=true;return draw();}V.sure=false;S.obs={race:[],practice:[]};save();V.msg={t:'Đã xoá các vị trí đã lưu.'};draw();window.scrollTo(0,0);}
};
document.addEventListener('click',function(e){var b=e.target;while(b&&b!==document&&!(b.getAttribute&&b.getAttribute('data-a')))b=b.parentNode;if(!b||b===document||b.disabled)return;var f=ACT[b.getAttribute('data-a')];if(f)f(b.getAttribute('data-v'));});
document.addEventListener('input',function(e){if(e.target.id!=='demoMin'||!V.demo)return;demoSet(+e.target.value);cancelAnimationFrame(V.raf);V.raf=requestAnimationFrame(function(){if(!V.demo)return;R=route();document.documentElement.className=night()?'night':'';document.getElementById('demoAt').textContent=demoAtText();document.getElementById('rest').innerHTML=body()();});});
document.addEventListener('change',function(e){
  var id=e.target.id,f=e.target.files&&e.target.files[0];if(!f||id.indexOf('gpx')!==0)return;
  var rd=new FileReader();
  rd.onerror=function(){V.msg={t:'Không đọc được file này.'};draw();window.scrollTo(0,0);};
  rd.onload=function(){try{take(id,f.name,String(rd.result));}catch(x){V.msg={t:'File này không phải GPX có đường chạy. Bạn chọn file có đuôi .gpx nhé.'};}draw();window.scrollTo(0,0);};
  rd.readAsText(f);
});
function thin(p){return p.map(function(q){return [Math.round(q[0]*1e5)/1e5,Math.round(q[1]*1e5)/1e5,Math.round(q[2])];});}
function r1(a){return a.map(function(v){return Math.round(v*10)/10;});}
function take(id,name,text){
  var g=T.gpx(text,DOMParser);
  if(id==='gpxRace'){
    var f=T.fitGates(g,RACE.gates,RACE.total);
    if(!f){V.msg={t:'File này không đi qua đủ các trạm của 50K Elephant theo đúng thứ tự, nên trang giữ route cũ. Bạn kiểm tra lại có phải file 50K không.'};return;}
    if(!g.hasEle){V.msg={t:'File này không có độ cao, nên trang giữ route cũ.'};return;}
    var o=T.toOfficial(g,f,RACE.gates,RACE.total);S.gpx={pts:thin(o.pts),ele:r1(o.ele),raw:g.total};
    var b=T.build(S.gpx.pts,S.gpx.ele,[]);V.msg={t:'Đã nạp GPX của giải: '+km(g.total)+' km, lên '+Math.round(b.up[b.up.length-1])+' m. Bảng của giải ghi 54,3 km, lên 3.049 m.'};
  }else if(id==='gpxPractice'){
    var r=T.build(g.pts,g.ele,[]);
    S.practice={name:name.replace(/\.gpx$/i,''),pts:thin(g.pts),ele:r1(g.ele),hasEle:g.hasEle,start:0,target:Math.round(S.k*T.ref(r,0,r.total)/300)*300||600};S.obs.practice=[];
    V.msg={t:'Đã nạp route thử '+km(g.total)+' km.'};
  }else{
    if(!g.seconds){V.msg={t:'File này không ghi giờ nên không tính được tốc độ. Bạn xuất lại GPX từ buổi chạy đã ghi, không phải từ route.'};return;}
    var q=T.build(g.pts,g.ele,[]),e=T.estimate(q,[{t:0,s:0},{t:g.seconds,s:q.total}],{k:1,w:.05,sd:.2});
    if(T.ref(q,0,q.total)<1500){V.msg={t:'Buổi này ngắn quá, cần ít nhất khoảng 30 phút.'};return;}
    S.k=Math.max(.4,Math.min(1.6,e.k));S.sd=.16;S.kw=1;S.kFrom='file';
    V.msg={t:'Buổi '+esc(name.replace(/\.gpx$/i,''))+': '+km(g.total)+' km trong '+dur(g.seconds)+'. Trang đã lấy mức này làm sức ban đầu.'};
  }
  save();
}
document.addEventListener('toggle',function(e){var d=e.target;if(d.id&&d.tagName==='DETAILS')V.open[d.id]=d.open;},true);
function peek(e){ // finger on the picture: height, slope and time there
  var v=e.target;while(v&&v.getAttribute&&v.getAttribute('class')!=='scene')v=v.parentNode;if(!v||!v.getBoundingClientRect||!R||!V.view)return;
  var b=v.getBoundingClientRect(),x=(e.touches?e.touches[0].clientX:e.clientX)-b.left,u=Math.max(0,Math.min(1,x/b.width*ART.W/ART.WR)),s=V.view[0]+(V.view[1]-V.view[0])*u,F=facts(),t=now(),out=document.getElementById('peek'),l=document.getElementById('pk'),g=T.slope(R,s-100,s+100),w='';
  if(!out||!l)return;l.setAttribute('x1',u*ART.WR);l.setAttribute('x2',u*ART.WR);l.setAttribute('visibility','visible');
  if(pre(t)){if(R.start)w=', khoảng '+clock(R.start+S.k*T.ref(R,0,s));}else if(F.est&&s>F.last.s)w=', khoảng '+clock(F.last.t+F.est.k*T.ref(R,F.last.s,s));
  out.innerHTML='<b>Km '+km(s)+'</b>, cao '+thou(T.at(R.ele,s))+' m, '+(T.kind(g)==='up'?'lên '+pct(g):T.kind(g)==='down'?'xuống '+pct(g):'thoai thoải')+w;
}
var MZ=8;
function mapZoom(k,u,v,to){ // what is drawn at (u,v) ends up at `to`
  var z=V.mz,n=Math.max(1,Math.min(MZ,k));if(n<1.05)n=1;to=to||[u,v];
  V.mz={k:n,x:(u+z.x)/z.k*n-to[0],y:(v+z.y)/z.k*n-to[1]};
}
/* two fingers zoom the map; one finger moves it once it is zoomed, and scrolls the page as usual when it is not */
function boxOf(e){var t=e.target;while(t&&t!==document){if(t.className&&/\bmapbox\b/.test(t.className))return t;t=t.parentNode;}return null;}
function fingers(e,b){var r=b.getBoundingClientRect(),q=358/(r.width||358),p=[].slice.call(e.touches,0,2).map(function(t){return [(t.clientX-r.left)*q,(t.clientY-r.top)*q];}),a=p[0],c=p[1]||p[0];
  return {n:p.length,u:(a[0]+c[0])/2,v:(a[1]+c[1])/2,d:Math.max(20,Math.sqrt(Math.pow(a[0]-c[0],2)+Math.pow(a[1]-c[1],2)))};}
function held(){return !!V.hold&&Date.now()-V.ht<8000;} // a finger is on the map: no redraw under it
function mapDraw(b){if(V.mraf)return;V.mraf=requestAnimationFrame(function(){V.mraf=0;if(!R||!document.body.contains(b))return;var info=V.page==='info',f=function(){return mapSvg(facts(),info);};b.firstChild.innerHTML=info?asRace(f)():f();b.className='mapbox'+(V.mz.k>1?' z':'')+(info?' dk':'');var x=b.querySelectorAll('.mz button');x[0].disabled=V.mz.k>=MZ;x[1].disabled=V.mz.k<=1;});}
function mapTouch(e){
  var b=boxOf(e);if(!b){return;}
  if(e.type==='touchstart'||e.type==='touchend'||e.type==='touchcancel'){V.ht=Date.now();V.hold=e.touches.length?fingers(e,b):null;if(e.type==='touchstart'&&e.touches.length>1&&e.cancelable)e.preventDefault();return;}
  V.ht=Date.now();var h=V.hold;if(!h||!e.touches.length)return;
  if(h.n<2&&V.mz.k===1)return;
  if(e.cancelable)e.preventDefault();
  var f=fingers(e,b);if(f.n!==h.n){V.hold=f;return;}
  mapZoom(V.mz.k*(f.n>1?f.d/h.d:1),h.u,h.v,[f.u,f.v]);V.hold=f;mapDraw(b);
}
['touchstart','touchmove','touchend','touchcancel'].forEach(function(n){document.addEventListener(n,mapTouch,{passive:false});});
// iPhone Safari ignores the viewport's zoom limits, so the page itself turns down pinches; the map does its own zooming above
['gesturestart','gesturechange'].forEach(function(n){document.addEventListener(n,function(e){e.preventDefault();},{passive:false});});
['touchstart','touchmove','mousedown'].forEach(function(n){document.addEventListener(n,peek,{passive:true});});
document.addEventListener('mousemove',function(e){if(e.buttons)peek(e);});
document.addEventListener('visibilitychange',function(){if(document.hidden)return;draw();if(V.page==='main'&&!V.demo&&S.gps&&R&&R.start&&now()>=R.start&&now()<R.start+86400&&!V.live&&!V.ask){var o=obs(),l=o[o.length-1];if(now()-l.t>120&&l.s<R.total-100)fix();}});
setInterval(function(){if(!document.hidden&&body()&&!V.demo&&!V.busy&&!V.ask&&!held()){var y=window.pageYOffset;draw();window.scrollTo(0,y);}},30000);
if('serviceWorker' in navigator){navigator.serviceWorker.register('sw.js').then(function(){return navigator.serviceWorker.ready;}).then(function(){V.offline='ready';if(V.page==='setup')draw();}).catch(function(){V.offline='no';if(V.page==='setup')draw();});}else V.offline='no';
draw();
})();
