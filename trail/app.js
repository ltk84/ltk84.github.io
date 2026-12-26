(function(){
'use strict';
var T=window.Trail,RACE=window.TRAIL_RACE,DRAWN=window.TRAIL_ROUTE,KEY='trail.v1';
var $view=document.getElementById('view'),$bar=document.getElementById('bar');
var S=load(),V={page:'main',ask:null,msg:null,busy:false,demo:null,zoom:false,live:false,offline:'checking'},R=null,liveId=null,lock=null;

/* ---------- state ---------- */
function load(){
  var d={mode:'race',wave:'A',late:false,theme:'auto',k:0.85,kw:1,sd:0.2,kFrom:'default',gpx:null,obs:{race:[],practice:[]},practice:null,gps:false},s={};
  try{s=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch(e){}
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
  F.done=last.s>=R.total-100;
  if(F.next){
    F.q=Math.max(0,F.next.g.cut-last.t)/F.next.f.secs;
    F.way=T.ahead(R,last.s,F.next.g.s);
    F.mine=T.pace(R,F.way.a,F.way.b,F.est.k);F.need=F.mine*F.q;
    F.kinds=T.byKind(R,last.s,F.next.g.s,F.est.k*F.q);
    var rank={ok:0,tight:1,risk:2,short:3};
    F.worse=F.rows.filter(function(x){return x!==F.next&&x.v&&rank[x.v]>rank[F.next.v];}).sort(function(a,b){return rank[b.v]-rank[a.v]||a.left-b.left;})[0]||null;
  }
  return F;
}

/* ---------- pictures ---------- */
function profile(F){
  var a=0,b=R.total,s=F.last?F.last.s:0,W=358,H=132,top=24,base=108;
  if(V.zoom&&F.next){a=Math.max(0,s-500);b=Math.min(R.total,F.next.g.s+300);}
  var pts=[],lo=1e9,hi=-1e9,n=120,i;
  for(i=0;i<=n;i++){var e=T.at(R.ele,a+(b-a)*i/n);pts.push(e);lo=Math.min(lo,e);hi=Math.max(hi,e);}
  if(hi-lo<60)hi=lo+60;
  function X(m){return 2+(m-a)/(b-a)*(W-4);}function Y(e){return base-8-(e-lo)/(hi-lo)*(base-top-12);}
  function area(to){var d='M'+X(a).toFixed(1)+' '+base,j;for(j=0;j<=n;j++){var m=a+(b-a)*j/n;if(m>to)break;d+='L'+X(m).toFixed(1)+' '+Y(pts[j]).toFixed(1);}var m2=Math.min(to,b);return d+'L'+X(m2).toFixed(1)+' '+Y(T.at(R.ele,m2)).toFixed(1)+'L'+X(m2).toFixed(1)+' '+base+'Z';}
  var g='';
  R.gates.forEach(function(q,j){if(q.s<a||q.s>b)return;var x=X(q.s),lab=x>W-14?'end':'middle';g+='<line x1="'+x+'" x2="'+x+'" y1="'+(top-6)+'" y2="'+base+'" stroke="var(--ink)" stroke-width="'+(q.cut?1.6:.8)+'"'+(q.cut?'':' stroke-dasharray="2 3"')+'/><text x="'+Math.min(W-2,x)+'" y="'+(top-10)+'" text-anchor="'+lab+'">'+(j+1)+'</text>';});
  var me=F.last&&(V.demo||F.o.length>1||practice()||now()>=R.start),x=X(s);
  return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Biểu đồ độ cao, đang ở km '+km(s)+'">'+
    '<path d="'+area(b)+'" fill="var(--hill)"/>'+(me?'<path d="'+area(s)+'" fill="var(--done)"/>':'')+g+
    (me?'<line x1="'+x+'" x2="'+x+'" y1="'+top+'" y2="'+base+'" stroke="var(--short)" stroke-width="2.5"/><circle cx="'+x+'" cy="'+Y(T.at(R.ele,s))+'" r="6.5" fill="var(--short)" stroke="var(--bg)" stroke-width="2.5"/>':'')+
    '<line x1="0" x2="'+W+'" y1="'+base+'" y2="'+base+'" stroke="var(--ink)"/>'+
    '<text x="0" y="125">km '+km(a,0)+'</text><text x="'+W+'" y="125" text-anchor="end">km '+km(b)+'</text>'+
    '<text x="'+W/2+'" y="125" text-anchor="middle">thấp '+Math.round(lo)+' m, cao '+Math.round(hi)+' m</text></svg>';
}
function map(F){
  var p=R.pts,la0=90,la1=-90,lo0=180,lo1=-180;p.forEach(function(q){la0=Math.min(la0,q[0]);la1=Math.max(la1,q[0]);lo0=Math.min(lo0,q[1]);lo1=Math.max(lo1,q[1]);});
  var c=Math.cos((la0+la1)/2*Math.PI/180),w=(lo1-lo0)*c||1e-4,h=(la1-la0)||1e-4,W=358,k=Math.min((W-60)/w,380/h),H=Math.max(140,h*k+44),ox=(W-w*k)/2;
  function P(q){return [ox+(q[1]-lo0)*c*k,22+(la1-q[0])*k];}
  function pos(s){for(var i=1;i<p.length-1&&p[i][2]<s;i++);var u=(s-p[i-1][2])/((p[i][2]-p[i-1][2])||1);return [p[i-1][0]+(p[i][0]-p[i-1][0])*u,p[i-1][1]+(p[i][1]-p[i-1][1])*u];}
  function line(list){return 'M'+list.map(function(q){q=P(q);return q[0].toFixed(1)+' '+q[1].toFixed(1);}).join('L');}
  var s=F.last?F.last.s:0,done=p.filter(function(q){return q[2]<s;});if(s>0)done.push(pos(s));
  var g='',seen=[],xy=p.map(P);
  R.gates.forEach(function(q,i){var z=P(pos(q.s)),hit=function(d){return xy.filter(function(o){return Math.abs(o[1]-z[1])<9&&(o[0]-z[0])*d>5&&(o[0]-z[0])*d<22;}).length;},a=hit(1),b=hit(-1),side=a===b?(z[0]>W/2?1:-1):a<b?1:-1,y=z[1]+4;seen.forEach(function(o){if(o.side===side&&Math.abs(o.y-y)<14&&Math.abs(o.x-z[0])<30)y=o.y+15;});seen.push({side:side,y:y,x:z[0]});
    g+='<circle cx="'+z[0]+'" cy="'+z[1]+'" r="4.5" fill="var(--bg)" stroke="var(--ink)" stroke-width="2"/><text x="'+(z[0]+side*10)+'" y="'+y+'" text-anchor="'+(side>0?'start':'end')+'">'+(i+1)+'</text>';});
  var m=P(pos(s)),st=P(p[0]);
  return '<svg viewBox="0 0 '+W+' '+Math.round(H)+'" role="img" aria-label="Bản đồ route"><path d="'+line(p)+'" fill="none" stroke="var(--mute)" stroke-width="3" stroke-linejoin="round"/>'+
    (done.length>1?'<path d="'+line(done)+'" fill="none" stroke="var(--done)" stroke-width="5" stroke-linejoin="round"/>':'')+g+
    '<text x="'+(st[0]+10)+'" y="'+(st[1]+4)+'">Xuất phát</text><circle cx="'+m[0]+'" cy="'+m[1]+'" r="8" fill="var(--short)" stroke="var(--bg)" stroke-width="3"/></svg>';
}

/* ---------- main page ---------- */
function top(F){
  return '<div class="top"><p class="t">'+(F.last&&F.o.length>1?'<b>Km '+km(F.last.s)+'</b> / '+km(R.total):'<b>'+(practice()?'Chạy thử':RACE.name)+'</b>')+'</p><div><button type="button" class="link" data-a="theme">'+(night()?'Nền sáng':'Nền tối')+'</button><button type="button" class="link" data-a="setup">Cài đặt</button></div></div>';
}
function demoBar(){return V.demo?'<div class="demo"><div class="row"><b>GIẢ LẬP: '+esc(V.demo.name)+'</b><button type="button" class="link" data-a="demoOff">Thoát</button></div><label class="row" for="demoMin"><span id="demoAt">'+demoAtText()+'</span></label><input type="range" id="demoMin" min="0" max="'+V.demo.max+'" step="5" value="'+V.demo.min+'"></div>':'';}
function demoAtText(){return 'Kéo để xem lúc '+clock(now());}
function main(){
  var F=facts(),t=now(),h=top(F);
  if(!R){return h+'<div class="hero"><p class="k">Chạy thử gần nhà</p><p class="n long">Cần một file GPX</p><p class="s">Xuất từ Garmin Connect hoặc Strava một route Lâm hay chạy, rồi nạp ở Cài đặt.</p></div>';}
  h+=hero(F,t);
  h+=asks();
  if(V.msg)h+='<div class="box"><p>'+V.msg.t+'</p>'+(V.msg.pick?btn('pick','Chọn trạm hoặc nhập km'):'')+'<button type="button" class="link in" data-a="clear">Đóng</button></div>';
  if(F.next&&!F.done&&t>=(R.start||Infinity)){
    if(F.worse)h+='<p class="note"><b>Cổng khó hơn ở phía sau: '+F.worse.g.name+'</b>, '+(F.worse.left>=0?'chỉ dư ':'đang thiếu ')+dur(F.worse.left)+'.</p>';
    h+='<p class="stretch">Đoạn tới: '+slopeText(F.way)+'</p><div class="pace"><div><p class="lab">Cần tối thiểu</p><p class="val">'+(F.q<=0?'hết giờ':pace(F.need)+' <small>/km</small>')+'</p></div><div><p class="lab">Với sức hiện tại</p><p class="val">'+pace(F.mine)+' <small>/km</small></p></div></div>';
  }
  h+='<h2 style="margin-bottom:0">Độ cao'+(F.next&&F.last&&F.last.s>0?'<button type="button" class="link" data-a="zoom" style="float:right;margin-top:-10px">'+(V.zoom?'Cả route':'Tới cổng kế')+'</button>':'')+'</h2>'+profile(F);
  h+=table(F,t);
  if(F.next&&F.kinds&&F.q>0&&t>=(R.start||Infinity)){
    var k=F.kinds,n=[['up','Lên dốc'],['flat','Thoai thoải'],['down','Xuống dốc']].filter(function(x){return k[x[0]];});
    h+='<h2>Pace tối thiểu tới '+F.next.g.name+'</h2><table><tr>'+n.map(function(x){return '<th style="text-align:left">'+x[1]+'<br>'+km(k[x[0]].m)+' km</th>';}).join('')+'</tr><tr>'+n.map(function(x){return '<td style="text-align:left;font-weight:650;font-size:19px">'+pace(k[x[0]].pace)+'</td>';}).join('')+'</tr></table><p class="small">Pace lúc đang di chuyển. Trang đã chừa sẵn khoảng 5% thời gian để dừng nghỉ.</p>';
  }
  h+=recent(F);
  if(!V.demo&&R.start&&t>=R.start&&!F.done)h+=btn('live',V.live?'Đang theo liên tục, bấm để tắt':'Theo liên tục','Chỉ chạy khi màn hình mở, tốn pin hơn');
  h+='<h2>Bản đồ</h2>'+map(F);
  if(!V.demo&&F.o.length>1)h+='<button type="button" class="link in" data-a="undo">Xoá vị trí vừa lưu</button>';
  if(!practice())h+='<p class="small" style="margin-top:14px">Trang chỉ để tham khảo. Vạch dẫn đường, đồng hồ và quyết định của ban tổ chức mới là chính thức.</p>';
  return h;
}
function hero(F,t){
  function box(c,k,n,s){return '<div class="hero '+c+'"><p class="k">'+k+'</p><p class="n'+(n.length>13?' long':'')+'">'+n+'</p><p class="s">'+s+'</p></div>';}
  if(practice()&&!R.start)return box('','Route thử '+km(R.total)+' km, lên '+Math.round(R.up[R.up.length-1])+' m','Sẵn sàng','Mục tiêu xong trong '+dur(S.practice.target)+'. Bấm Bắt đầu khi xuất phát.');
  if(t<R.start){var p=T.plan(R,R.start,900);return box('','Xuất phát '+clock(R.start)+' ngày 9/1, wave '+S.wave,'Còn '+dur(R.start-t),'Cổng gắt nhất là '+p.gate.name+', cut-off '+clock(p.gate.cut)+'. Giờ nên qua từng trạm ở bảng bên dưới.');}
  if(F.done)return box('ok','Đã tới cuối route',dur(F.last.t-R.start),'Chúc mừng Lâm.');
  if(!F.next)return box('ok','Đã qua hết cut-off','Còn '+km(R.total-F.last.s)+' km','');
  var x=F.next,g=x.g,late=t>g.cut;
  if(late)return box('short',g.name+', cut-off '+clock(g.cut),'Quá '+dur(t-g.cut),F.o.length>1?'Theo vị trí lúc '+clock(F.last.t)+', Lâm chưa tới trạm này. Hỏi nhân viên của giải.':'Chưa có vị trí nào. Bấm Lấy vị trí hoặc Nhập tay.');
  if(F.o.length<2)return box('',g.name+', cut-off '+clock(g.cut),'Chưa có vị trí','Bấm Lấy vị trí. Nếu GPS không lên, bấm Nhập tay.');
  var word=x.left>=0?(x.v==='tight'?'Sát, dư ':'Dư '):'Thiếu ',old=t-F.last.t>600;
  return box(TONE[x.v],'Tới '+g.name+' (còn '+km(g.s-F.last.s)+' km)',word+dur(x.left),'Cut-off '+clock(g.cut)+'. Dự kiến tới '+clock(x.f.eta)+', có thể từ '+clock(x.f.early)+' đến '+clock(x.f.late)+'.'+(old?' Tính từ vị trí lúc '+clock(F.last.t)+', cách đây '+dur(t-F.last.t)+'.':''));
}
function asks(){
  if(!V.ask)return '';
  var a=V.ask,h='<div class="box"><p><b>'+(a.jump?'Vị trí này không khớp với lần trước':'Route đi qua chỗ này hơn một lần')+'</b></p><p>Lâm đang ở đâu?</p>';
  a.options.forEach(function(s){var n=R.gates.filter(function(g){return g.s>=s-150;})[0];h+=btn('choose','Km '+km(s),n?(Math.abs(n.s-s)<=150?'Ở '+n.name:'Trước '+n.name):'','',s);});
  return h+'<button type="button" class="link in" data-a="clear">Không phải chỗ nào ở trên</button></div>';
}
function table(F,t){
  var pre=t<R.start||!R.start,p=pre&&R.start?T.plan(R,R.start,900):null;
  var h='<h2>Các trạm</h2><table><tr><th>Trạm</th><th>Cut-off</th><th>'+(pre?'Nên qua':'Dự kiến')+'</th>'+(pre?'':'<th>Dư, thiếu</th>')+'</tr>';
  (F.rows||R.gates.map(function(g){return {g:g};})).forEach(function(x,i){
    var g=x.g,c='',nm=/^(.*?)(?: \((.+)\)|, (về đích))$/.exec(g.name);
    if(pre)c='<td>'+(p?clock(R.start+p.k*T.ref(R,0,g.s)):'–')+'</td>';
    else if(x.passed)c='<td>'+(x.at?clock(x.at):'–')+'</td><td>'+(x.at&&g.cut?(x.at<=g.cut?'đã qua':'qua trễ'):'đã qua')+'</td>';
    else c='<td>'+clock(x.f.eta)+'</td><td class="'+(x.v?TONE[x.v]:'')+'">'+(x.v?(x.left>=0?'dư ':'thiếu ')+short(x.left):'')+'</td>';
    h+='<tr class="'+(x.passed&&!pre?'past':x===F.next&&!pre?'next':'')+'"><td>'+(i+1)+'. '+(nm?nm[1]:g.name)+'<small>km '+km(g.s)+(nm?', '+(nm[2]||nm[3]):'')+'</small></td><td>'+(g.cut?clock(g.cut):g.off?'sau '+short(g.off):'–')+'</td>'+c+'</tr>';
  });
  h+='</table>';
  if(p)h+='<p class="small" style="margin-top:8px">Đi đều sức theo cột Nên qua thì qua mọi cổng sớm ít nhất 15 phút, về đích sau '+dur(p.k*T.ref(R,0,R.total))+'.</p>';
  return h;
}
function recent(F){
  var o=F.o;if(!o||o.length<2)return '';
  var b=o[o.length-1],a=o[o.length-2];
  for(var i=o.length-2;i>=0&&b.t-a.t<900;i--)a=o[i];
  var d=b.s-a.s,s=b.t-a.t;if(d<150||s<60)return '<h2>Đoạn vừa qua</h2><p>Gần như đứng yên '+dur(s)+'.</p>';
  return '<h2>Đoạn vừa qua</h2><p>'+km(d)+' km trong '+dur(s)+', pace '+pace(s/(d/1000))+' /km, lên '+Math.round(T.at(R.up,b.s)-T.at(R.up,a.s))+' m, xuống '+Math.round(T.at(R.down,b.s)-T.at(R.down,a.s))+' m.</p><p class="small">Sức bỏ ra ngang với đi đường bằng '+pace(T.flatPace(R,a.s,b.s,s))+' /km.</p>';
}

/* ---------- other pages ---------- */
function head(t){return '<div class="top"><p class="t"><b style="font-size:20px">'+t+'</b></p><button type="button" class="link" data-a="home">Xong</button></div>';}
function pick(){
  var h=head('Lâm đang ở đâu?')+'<p class="small">Chọn trạm vừa tới. Số này thay cho GPS.</p>';
  if(R)R.gates.forEach(function(g,i){h+=btn('at',(i+1)+'. '+g.name,'km '+km(g.s),'',g.s);});
  h+='<h2>Hoặc nhập km trên đồng hồ</h2><div class="field"><label for="km">Số km đã đi</label><input id="km" type="text" inputmode="decimal" placeholder="18,4" autocomplete="off"></div>';
  h+='<div class="field"><label for="ago">Cách đây mấy phút</label><input id="ago" type="text" inputmode="numeric" value="0" autocomplete="off"></div><p class="small" style="margin-top:6px">Số phút này áp dụng cho cả nút chọn trạm ở trên.</p>'+btn('useKm','Dùng số km này','','main');
  return h;
}
function setup(){
  var h=head('Cài đặt');
  if(V.msg)h+='<div class="box"><p>'+V.msg.t+'</p><button type="button" class="link in" data-a="clear">Đóng</button></div>';
  h+='<h2 style="margin-top:8px">Đang dùng cho</h2>'+seg('mode',[['race','Giải 50K'],['practice','Chạy thử']],S.mode);
  if(S.mode==='race'){
    h+='<h2>Giờ xuất phát</h2>'+seg('wave',[['A','Wave A, 05:00'],['B','Wave B, 05:10']],S.wave);
    h+='<h2>Route của giải</h2><p class="small">'+(S.gpx?'Đang dùng file GPX Lâm đã nạp: '+km(S.gpx.raw)+' km. Km của các trạm đã chỉnh theo bảng của giải.':'Đang dùng route Tân vẽ lại từ bản đồ trên trang của giải. Phần nhìn thấy được lệch khoảng 20 m, vài đoạn bị che có thể lệch nhiều hơn. Lâm nạp GPX thật trước ngày chạy nhé.')+'</p>'+file('gpxRace',S.gpx?'Nạp file GPX khác':'Nạp GPX của giải');
    if(S.gpx)h+=btn('dropGpx','Bỏ file này, dùng lại bản vẽ');
    h+='<h2>Cut-off ở Gan Reo và Elephant Hill</h2>'+seg('late',[['0','13:00 và 14:00'],['1','14:00 và 15:00']],S.late?'1':'0')+'<p class="small" style="margin-top:8px">Trang của giải ghi hai giờ khác nhau: bảng ghi 13:00 và 14:00, hình độ cao ghi 14:00 và 15:00. Trang này lấy giờ sớm hơn cho tới khi Lâm hỏi được ban tổ chức.</p>';
  }else{
    h+='<h2>Route chạy thử</h2>'+(S.practice?'<p class="small">'+esc(S.practice.name)+': '+km(S.practice.pts[S.practice.pts.length-1][2])+' km'+(S.practice.hasEle?'':', file không có độ cao nên coi như đường bằng')+'.</p>':'<p class="small">Một file GPX xuất từ Garmin Connect hoặc Strava, của route Lâm hay chạy.</p>')+file('gpxPractice',S.practice?'Nạp route khác':'Nạp GPX chạy thử');
    if(S.practice){
      h+='<h2>Phải xong trong</h2><div class="step"><button type="button" data-a="target" data-v="-300" aria-label="Bớt 5 phút">−</button><div>'+dur(S.practice.target)+'</div><button type="button" data-a="target" data-v="300" aria-label="Thêm 5 phút">+</button></div>';
      if(S.practice.start)h+=btn('restart','Chạy lại từ đầu','Xoá giờ xuất phát và các vị trí của buổi thử');
      if(S.obs.practice.length)h+=btn('learn','Lấy tốc độ buổi này cho ngày chạy');
    }
  }
  var rr=T.build((S.gpx||DRAWN).pts,(S.gpx||DRAWN).ele,[]),fin=S.k*T.ref(rr,0,rr.total);
  h+='<h2>Sức của Lâm</h2><div class="step"><button type="button" data-a="k" data-v="-1" aria-label="Nhanh hơn 15 phút">−</button><div><small>Về đích sau</small>'+dur(fin)+'</div><button type="button" data-a="k" data-v="1" aria-label="Chậm hơn 15 phút">+</button></div><p class="small" style="margin-top:8px">'+({default:'Đây là mức tạm, vì chưa có buổi chạy nào của Lâm.',file:'Tính từ buổi chạy cũ Lâm đã nạp.',practice:'Tính từ buổi chạy thử.',hand:'Lâm tự đặt.'})[S.kFrom]+' Vào giải, trang tự chỉnh theo thời gian thật.</p>'+file('gpxOld','Tính từ một buổi chạy cũ','GPX có giờ, càng dốc và càng dài càng tốt');
  h+='<h2>Xem trước như đang chạy</h2><p class="small">Vị trí giả, không ghi vào buổi chạy thật.</p>';
  DEMOS.forEach(function(d,i){h+=btn('demo',d.name,d.sub,'',i);});
  h+='<h2>Trước ngày chạy</h2><p class="small">'+OFFLINE[V.offline]+'</p><p class="small">Tối 8/1, bật chế độ máy bay rồi mở lại trang này một lần để chắc là nó vẫn chạy.</p>';
  h+='<h2>Trang tính thế nào</h2><p class="small">Route được cắt thành đoạn 50 m. Mỗi đoạn tính thời gian theo năng lượng đi bộ của Minetti ở đúng độ dốc đó, có trần tốc độ trên đường bằng và khi xuống dốc, vì lúc đó chân chứ không phải sức giới hạn tốc độ.</p><p class="small">Càng về sau càng chậm: thời gian tăng theo sức bỏ ra mũ 1,10 như trong thesis. Dốc xuống chậm thêm tối đa 20% sau 2.500 m đổ dốc, vì đùi mỏi. Thời gian dừng lấy 5,3%, cũng từ thesis.</p><p class="small">Sau mỗi lần có vị trí, trang so thời gian thật với thời gian tính rồi chỉnh lại sức của Lâm, giờ gần đây tính nặng hơn. Khoảng giờ được đặt để khoảng 8 trên 10 lần giờ thật nằm trong đó. Con số này mới thử trên người chạy giả lập.</p>';
  h+='<h2>Dữ liệu</h2><p class="small">Vị trí và file GPX chỉ nằm trên máy này, không gửi đi đâu.</p>'+btn('wipe',V.sure?'Bấm lần nữa để xoá':'Xoá các vị trí đã lưu');
  return h;
}
function file(id,label,sub){return '<label class="btn file">'+label+(sub?'<small>'+sub+'</small>':'')+'<input type="file" id="'+id+'"></label>';}
var OFFLINE={checking:'Đang lưu trang để dùng khi mất sóng.',ready:'Trang đã lưu trên máy, mở được khi mất sóng.',no:'Trình duyệt này chưa lưu được trang để dùng khi mất sóng. Thử mở bằng Safari rồi thêm vào màn hình chính.'};
var DEMOS=[{name:'Đi khoẻ',sub:'Qua mọi cổng khá sớm',k:.7},{name:'Sát giờ ở Gan Reo',sub:'Tới cổng gắt nhất chỉ sớm vài phút',k:.885},{name:'Đuối dần',sub:'Trễ cut-off nếu không nhanh lên',k:.98},{name:'Nghỉ lâu ở Lam Ha',sub:'Dừng 40 phút ở km 22,8',k:.78,stop:2400,at:22800}];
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
    else V.msg={t:e&&e.code===1?'Trang chưa được phép xem vị trí. Mở Cài đặt của iPhone, tìm Chrome, bật Vị trí.':'Chưa bắt được GPS. Ra chỗ thoáng rồi thử lại, hoặc nhập tay.',pick:true};
    save();draw();
  }
}
function place(la,lo,acc,quiet){
  if(!R)return;
  var t=now(),o=obs(),last=o[o.length-1]||null,k=last?T.estimate(R,o,prior()).k:S.k,L=T.locate(R,la,lo,acc,t,last,k);
  if(!R.start||t<R.start){if(!quiet)V.msg={t:L.state==='off'?'Lâm đang cách route '+far(L.d)+'. Khi xuất phát, trang mới bắt đầu ghi vị trí.':'GPS chạy tốt, Lâm đang ở gần km '+km(L.state==='ask'?L.options[0]:L.s)+'. Khi xuất phát, trang mới bắt đầu ghi vị trí.'};return;}
  if(L.state==='off'){if(!quiet)V.msg={t:'<b>Lâm đang cách route '+far(L.d)+'.</b> Route nằm về phía '+compass(L.dx,L.dy)+'. Tìm vạch dẫn đường của giải trước. Nếu Lâm vẫn đang trên đường có vạch, hãy nhập tay.',pick:true};return;}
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
    liveId=navigator.geolocation.watchPosition(function(p){var t=Date.now();if(t-seen<15000||p.coords.accuracy>60)return;seen=t;S.gps=true;place(p.coords.latitude,p.coords.longitude,p.coords.accuracy,true);if(V.page==='main')draw();},function(){}, {enableHighAccuracy:true,maximumAge:5000});
    if(navigator.wakeLock)navigator.wakeLock.request('screen').then(function(l){if(V.live)lock=l;else l.release();}).catch(function(){});
  }
}

/* ---------- drawing and taps ---------- */
function night(){if(S.theme!=='auto')return S.theme==='night';var h=new Date().getHours()+new Date().getMinutes()/60;if(V.demo){var d=new Date((now()+7*3600)*1000);h=d.getUTCHours()+d.getUTCMinutes()/60;}return h<6||h>=17.75;}
function draw(){
  R=route();
  document.documentElement.className=night()?'night':'';
  var c=document.querySelector('meta[name=theme-color]');if(c)c.setAttribute('content',night()?'#070b09':'#ffffff');
  $view.innerHTML=V.page==='pick'?pick():V.page==='setup'?setup():demoBar()+'<div id="rest">'+main()+'</div>';
  var b='';
  if(V.page==='main'){
    if(V.demo)b='<button type="button" class="main" data-a="demoOff">Thoát giả lập</button>';
    else if(practice()&&!S.practice)b='<button type="button" class="main" data-a="setup">Nạp GPX chạy thử</button>';
    else if(practice()&&!S.practice.start)b='<button type="button" class="main" data-a="go">Bắt đầu</button>';
    else b='<button type="button" class="main" data-a="fix"'+(V.busy?' disabled':'')+'>'+(V.busy?'Đang tìm GPS…':'Lấy vị trí')+'</button><button type="button" data-a="pick">Nhập tay</button>';
  }else b='<button type="button" class="main" data-a="home">Xong</button>';
  $bar.innerHTML='<div class="in">'+b+'</div>';
}
function go(p){V.page=p;V.sure=false;draw();window.scrollTo(0,0);}
function num(id){var e=document.getElementById(id);return e?parseFloat(String(e.value).replace(',','.')):NaN;}
function manual(s){
  var t=now()-60*Math.max(0,num('ago')||0);
  if(!R.start||now()<R.start){V.msg={t:'Chưa tới giờ xuất phát nên trang chưa ghi vị trí.'};return go('main');}
  addObs({t:Math.max(R.start+1,t),s:Math.round(Math.max(0,Math.min(R.total,s))),src:'hand'});V.msg=null;V.ask=null;go('main');
}
var ACT={
  home:function(){V.msg=null;go('main');},setup:function(){V.msg=null;go('setup');},pick:function(){V.msg=null;V.ask=null;go('pick');},
  theme:function(){S.theme=night()?'day':'night';save();draw();},
  fix:fix,clear:function(){V.msg=null;V.ask=null;draw();},zoom:function(){V.zoom=!V.zoom;draw();},
  choose:function(v){addObs({t:V.ask.t,s:Math.round(+v),src:'gps'});V.ask=null;draw();},
  at:function(v){manual(+v);},useKm:function(){var k=num('km');if(!(k>=0)||k*1000>R.total+3000){document.getElementById('km').focus();return;}manual(k*1000);},
  undo:function(){(practice()?S.obs.practice:S.obs.race).pop();save();draw();},
  mode:function(v){live(false);S.mode=v;save();draw();},wave:function(v){S.wave=v;save();draw();},late:function(v){S.late=v==='1';save();draw();},
  dropGpx:function(){S.gpx=null;save();draw();},
  target:function(v){S.practice.target=Math.max(600,S.practice.target+(+v));save();draw();},
  go:function(){S.practice.start=Date.now()/1000;S.obs.practice=[];save();draw();},
  restart:function(){S.practice.start=0;S.obs.practice=[];save();draw();},
  learn:function(){R=route();var e=T.estimate(R,obs(),prior());S.k=e.k;S.sd=Math.max(.12,e.sd);S.kw=1.5;S.kFrom='practice';save();V.msg={t:'Đã lấy tốc độ của buổi thử.'};draw();window.scrollTo(0,0);},
  k:function(v){var s=(S.gpx||DRAWN),r=T.build(s.pts,s.ele,[]),h=T.ref(r,0,r.total),f=Math.round(S.k*h/900+(+v))*900;S.k=Math.max(8*3600,Math.min(24*3600,f))/h;S.kFrom='hand';S.sd=.2;S.kw=1;save();draw();},
  demo:function(i){live(false);var d=DEMOS[+i],m={};for(var n in d)m[n]=d[n];V.demo=m;m.start=RACE.waves[S.wave];m.r=route();R=m.r;m.max=Math.min(1120,Math.ceil((m.k*T.ref(R,0,R.total)+(m.stop||0))/300)*5);demoSet(Math.round((m.k*T.ref(R,0,m.stop?25000:21000)+(m.stop||0))/300)*5);V.msg=null;V.ask=null;go('main');},
  demoOff:function(){V.demo=null;V.page='setup';go('setup');},
  live:function(){live(!V.live);draw();},
  wipe:function(){if(!V.sure){V.sure=true;return draw();}V.sure=false;S.obs={race:[],practice:[]};save();V.msg={t:'Đã xoá các vị trí đã lưu.'};draw();window.scrollTo(0,0);}
};
document.addEventListener('click',function(e){var b=e.target;while(b&&b!==document&&!(b.getAttribute&&b.getAttribute('data-a')))b=b.parentNode;if(!b||b===document||b.disabled)return;var f=ACT[b.getAttribute('data-a')];if(f)f(b.getAttribute('data-v'));});
document.addEventListener('input',function(e){if(e.target.id!=='demoMin'||!V.demo)return;demoSet(+e.target.value);cancelAnimationFrame(V.raf);V.raf=requestAnimationFrame(function(){if(!V.demo)return;R=route();document.documentElement.className=night()?'night':'';document.getElementById('demoAt').textContent=demoAtText();document.getElementById('rest').innerHTML=main();});});
document.addEventListener('change',function(e){
  var id=e.target.id,f=e.target.files&&e.target.files[0];if(!f||id.indexOf('gpx')!==0)return;
  var rd=new FileReader();
  rd.onerror=function(){V.msg={t:'Không đọc được file này.'};draw();window.scrollTo(0,0);};
  rd.onload=function(){try{take(id,f.name,String(rd.result));}catch(x){V.msg={t:'File này không phải GPX có đường chạy. Lâm chọn file có đuôi .gpx nhé.'};}draw();window.scrollTo(0,0);};
  rd.readAsText(f);
});
function thin(p){return p.map(function(q){return [Math.round(q[0]*1e5)/1e5,Math.round(q[1]*1e5)/1e5,Math.round(q[2])];});}
function r1(a){return a.map(function(v){return Math.round(v*10)/10;});}
function take(id,name,text){
  var g=T.gpx(text,DOMParser);
  if(id==='gpxRace'){
    var f=T.fitGates(g,RACE.gates,RACE.total);
    if(!f){V.msg={t:'File này không đi qua đủ các trạm của 50K Elephant theo đúng thứ tự, nên trang giữ route cũ. Lâm kiểm tra lại có phải file 50K không.'};return;}
    if(!g.hasEle){V.msg={t:'File này không có độ cao, nên trang giữ route cũ.'};return;}
    var o=T.toOfficial(g,f,RACE.gates,RACE.total);S.gpx={pts:thin(o.pts),ele:r1(o.ele),raw:g.total};
    var b=T.build(S.gpx.pts,S.gpx.ele,[]);V.msg={t:'Đã nạp GPX của giải: '+km(g.total)+' km, lên '+Math.round(b.up[b.up.length-1])+' m. Bảng của giải ghi 54,3 km, lên 3.049 m.'};
  }else if(id==='gpxPractice'){
    var r=T.build(g.pts,g.ele,[]);
    S.practice={name:name.replace(/\.gpx$/i,''),pts:thin(g.pts),ele:r1(g.ele),hasEle:g.hasEle,start:0,target:Math.round(S.k*T.ref(r,0,r.total)/300)*300||600};S.obs.practice=[];
    V.msg={t:'Đã nạp route thử '+km(g.total)+' km.'};
  }else{
    if(!g.seconds){V.msg={t:'File này không ghi giờ nên không tính được tốc độ. Lâm xuất lại GPX từ buổi chạy đã ghi, không phải từ route.'};return;}
    var q=T.build(g.pts,g.ele,[]),e=T.estimate(q,[{t:0,s:0},{t:g.seconds,s:q.total}],{k:1,w:.05,sd:.2});
    if(T.ref(q,0,q.total)<1500){V.msg={t:'Buổi này ngắn quá, cần ít nhất khoảng 30 phút.'};return;}
    S.k=Math.max(.4,Math.min(1.6,e.k));S.sd=.16;S.kw=1;S.kFrom='file';
    V.msg={t:'Buổi '+esc(name.replace(/\.gpx$/i,''))+': '+km(g.total)+' km trong '+dur(g.seconds)+'. Trang đã lấy mức này làm sức ban đầu.'};
  }
  save();
}
document.addEventListener('visibilitychange',function(){if(document.hidden)return;draw();if(V.page==='main'&&!V.demo&&S.gps&&R&&R.start&&now()>=R.start&&now()<R.start+86400&&!V.live&&!V.ask){var o=obs(),l=o[o.length-1];if(now()-l.t>120&&l.s<R.total-100)fix();}});
setInterval(function(){if(!document.hidden&&V.page==='main'&&!V.demo&&!V.busy&&!V.ask){var y=window.pageYOffset;draw();window.scrollTo(0,y);}},30000);
if('serviceWorker' in navigator){navigator.serviceWorker.register('sw.js').then(function(){return navigator.serviceWorker.ready;}).then(function(){V.offline='ready';if(V.page==='setup')draw();}).catch(function(){V.offline='no';if(V.page==='setup')draw();});}else V.offline='no';
draw();
})();
