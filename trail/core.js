/* Cut-off maths. No DOM here, so the same file runs in the page and in the tests.
   Idea (after Iusztin's segment method): cut the route into 50 m pieces, give each a time from its slope
   (Minetti 2002 energy cost, with a speed cap where legs and footing limit, not energy), add them up,
   then scale by one personal factor k that is re-estimated from the runner's real time so far. */
(function(root,make){if(typeof module!=='undefined')module.exports=make();else root.Trail=make();})(this,function(){
'use strict';
var STEP=50, HOUR=3600;
var A={ // every assumption in one place
  power:5,        // W/kg net, about 40% of a VO2max of 48
  flat:1.5,       // m/s cap on flat trail
  bend:3.5,       // Tobler's exponent for the cap on slopes
  tire:0.10,      // time grows as effort^1.10 (thesis: exponent 1.10 for R1, Riegel about 1.08)
  quad:0.20, quadAt:2500, // steep descents up to 20% slower after 2500 m of descent
  stop:0.053,     // share of total time standing still (thesis median)
  sd0:0.18, w0:1, // doubt about k before any data, and its weight in hours
  sdMin:0.05, noise:0.10, z:1.28 // z: 80% range
};
function clamp(v,a,b){return v<a?a:v>b?b:v;}
function minettiWalk(g){g=clamp(g,-0.45,0.45);return ((((280.5*g-58.7)*g-76.8)*g+51.9)*g+19.6)*g+2.5;}
function speed(g){ // m/s, fresh, for k = 1
  g=clamp(g,-0.45,0.45);
  var energy=A.power/minettiWalk(g);
  var cap=A.flat*Math.exp(-A.bend*Math.abs(g+0.05))/Math.exp(-A.bend*0.05);
  return Math.min(energy,cap);
}
var R=6371008.8, RAD=Math.PI/180;
function dist(a,b,c,d){var x=(d-b)*RAD*Math.cos((a+c)/2*RAD),y=(c-a)*RAD;return Math.sqrt(x*x+y*y)*R;}

/* pts: [lat,lon,metres along]; ele: height every 50 m; gates: [{name,s,cut,...}] sorted by s */
function build(pts,ele,gates){
  var n=ele.length,total=pts[pts.length-1][2],i;
  var cum=[0],cost=[0],up=[0],down=[0],grade=[],h=0;
  for(i=0;i<n-1;i++){
    var ds=Math.min(STEP,total-i*STEP); if(ds<=0)break;
    var de=ele[i+1]-ele[i], g=clamp(de/ds,-0.45,0.45), raw=ds/speed(g);
    var f=Math.pow(Math.max(h/HOUR,1),A.tire);
    if(g<-0.05)f*=1+A.quad*Math.min(1,down[i]/A.quadAt);
    grade.push(g); h+=raw; cost.push(h);
    cum.push(cum[i]+raw*f/(1-A.stop));
    up.push(up[i]+Math.max(0,de)); down.push(down[i]+Math.max(0,-de));
  }
  return {pts:pts,ele:ele,gates:gates||[],total:total,cum:cum,cost:cost,up:up,down:down,grade:grade};
}
function at(arr,s){var x=clamp(s/STEP,0,arr.length-1),i=Math.min(Math.floor(x),arr.length-2);return arr[i]+(arr[i+1]-arr[i])*(x-i);}
function ref(r,a,b){return at(r.cum,b)-at(r.cum,a);} // seconds for k = 1, stops and tiredness included

function gpx(text,Parser){ // -> {pts,ele,time?}
  var doc=new Parser().parseFromString(text,'application/xml'),list=doc.getElementsByTagName('trkpt');
  if(!list.length)list=doc.getElementsByTagName('rtept');
  var raw=[],i;
  for(i=0;i<list.length;i++){
    var la=parseFloat(list[i].getAttribute('lat')),lo=parseFloat(list[i].getAttribute('lon'));
    if(!isFinite(la)||!isFinite(lo))continue;
    var e=list[i].getElementsByTagName('ele')[0],t=list[i].getElementsByTagName('time')[0];
    raw.push([la,lo,e?parseFloat(e.textContent):NaN,t?Date.parse(t.textContent):NaN]);
  }
  return fromPoints(raw);
}
function fromPoints(raw){
  if(raw.length<2)throw new Error('empty');
  var pts=[[raw[0][0],raw[0][1],0]],e=[raw[0][2]],s=0,hasEle=0,i;
  for(i=1;i<raw.length;i++){
    var p=raw[i],q=pts[pts.length-1],d=dist(q[0],q[1],p[0],p[1]);
    if(d<3)continue;
    s+=d;pts.push([p[0],p[1],s]);e.push(p[2]);
  }
  if(s<300)throw new Error('short');
  for(i=0;i<e.length;i++)if(isFinite(e[i]))hasEle++;
  var ok=hasEle>e.length*0.8;
  if(ok)for(i=0;i<e.length;i++)if(!isFinite(e[i]))e[i]=i?e[i-1]:0;
  var t0=raw[0][3],t1=raw[raw.length-1][3];
  return {pts:pts,ele:ok?sample(pts,e,s):flat(s),fine:ok?sample(pts,e,s,true):null,hasEle:ok,total:s,seconds:t1>t0?(t1-t0)/1000:0};
}
function flat(s){var a=[];for(var i=0;i<=Math.ceil(s/STEP);i++)a.push(0);return a;}
function sample(pts,e,total,fine){ // every 50 m, then a 3-point mean unless fine
  var out=[],j=0,n=Math.ceil(total/STEP),i,k;
  for(i=0;i<=n;i++){
    var s=Math.min(i*STEP,total);
    while(j<pts.length-2&&pts[j+1][2]<s)j++;
    var w=pts[j+1][2]-pts[j][2];
    out.push(e[j]+(e[j+1]-e[j])*(w?clamp((s-pts[j][2])/w,0,1):0));
  }
  return fine?out:out.map(function(_,x){var a=0,c=0;for(k=-1;k<=1;k++)if(out[x+k]!==undefined){a+=out[x+k];c++;}return a/c;});
}

/* all places on the route near a point: best one per pass */
function nearby(r,la,lo){
  var p=r.pts,kx=RAD*R*Math.cos(la*RAD),ky=RAD*R,all=[],i;
  for(i=0;i<p.length-1;i++){
    var ax=(p[i][1]-lo)*kx,ay=(p[i][0]-la)*ky,bx=(p[i+1][1]-lo)*kx,by=(p[i+1][0]-la)*ky;
    var dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy,t=l?clamp(-(ax*dx+ay*dy)/l,0,1):0;
    var x=ax+t*dx,y=ay+t*dy;
    all.push({d:Math.sqrt(x*x+y*y),s:p[i][2]+t*(p[i+1][2]-p[i][2]),dx:x,dy:y});
  }
  all.sort(function(a,b){return a.d-b.d;});
  var out=[];
  for(i=0;i<all.length&&out.length<6;i++){
    if(out.length&&all[i].d>out[0].d+400)break;
    var far=true;for(var j=0;j<out.length;j++)if(Math.abs(out[j].s-all[i].s)<400)far=false;
    if(far)out.push(all[i]);
  }
  return out;
}
/* last: {t,s} known before, k: current factor. -> {state:'on'|'off'|'ask', s, d, options} */
function locate(r,la,lo,acc,t,last,k){
  var c=nearby(r,la,lo),err=Math.max(40,acc||40);
  if(!c.length)return {state:'off',d:Infinity};
  if(c[0].d>Math.max(120,Math.min(400,2*err)))return {state:'off',d:c[0].d,s:c[0].s,dx:c[0].dx,dy:c[0].dy};
  c.forEach(function(o){
    o.score=Math.pow(o.d/err,2);
    if(last){
      var dt=Math.max(0,t-last.t),fast=reach(r,last.s,dt/(k*0.45)),exp=reach(r,last.s,dt/k),wide=300+0.45*(exp-last.s);
      o.score+=Math.pow((o.s-exp)/wide,2)*0.5;
      if(o.s<last.s-250-err)o.score+=30;
      if(o.s>fast+400+err)o.score+=30;
    }
  });
  c.sort(function(a,b){return a.score-b.score;});
  var close=c.filter(function(o){return o.score-c[0].score<3&&Math.abs(o.s-c[0].s)>400&&o.d<150+err;});
  if(close.length)return {state:'ask',d:c[0].d,options:[c[0]].concat(close).slice(0,3).sort(function(a,b){return a.s-b.s;}).map(function(o){return o.s;})};
  return {state:'on',s:c[0].s,d:c[0].d,jump:c[0].score>=30};
}
function reach(r,s,sec){ // where one gets from s in sec seconds at k = 1
  var goal=at(r.cum,s)+sec,a=0,b=r.cum.length-1;
  if(goal>=r.cum[b])return r.total;
  while(b-a>1){var m=(a+b)>>1;if(r.cum[m]<=goal)a=m;else b=m;}
  return Math.min(r.total,(a+(goal-r.cum[a])/(r.cum[b]-r.cum[a]))*STEP);
}

/* obs: [{t,s}] in time order, first one is the start. prior: {k,w,sd} */
function estimate(r,obs,prior){
  var k0=prior&&prior.k||1,w0=prior&&prior.w||A.w0,sd0=prior&&prior.sd||A.sd0;
  var parts=[],a=obs[0],still=0,i;
  for(i=1;i<obs.length;i++){
    var b=obs[i],p=obs[i-1];
    if(Math.abs(b.s-p.s)<80&&b.t-p.t>180)still+=b.t-p.t;
    var h=ref(r,a.s,b.s);
    if(h>=600||(i===obs.length-1&&h>=240)){
      var el=b.t-a.t,move=el-still,spare=Math.max(0,still-A.stop/(1-A.stop)*move);
      parts.push({h:h/HOUR,r:clamp((el-spare)/h,0.3,5)});a=b;still=0;
    }
  }
  var sw=0,sl=0,after=0;
  for(i=parts.length-1;i>=0;i--){ // recent hours count more
    var w=parts[i].h*Math.exp(-after/4);after+=parts[i].h;
    sw+=w;sl+=w*Math.log(parts[i].r);
  }
  return {k:Math.exp((w0*Math.log(k0)+sl)/(w0+sw)),sd:Math.max(A.sdMin,sd0/Math.sqrt(1+sw/0.8)),hours:sw};
}
function forecast(r,from,s,est){ // from: {t,s}
  var h=ref(r,from.s,s),m=est.k*h,sd=Math.sqrt(est.sd*est.sd+A.noise*A.noise/Math.max(h/HOUR,0.7));
  return {eta:from.t+m,early:from.t+m*Math.exp(-A.z*sd),late:from.t+m*Math.exp(A.z*sd),need:0,secs:m};
}
function verdict(cut,f){return f.late<=cut?'ok':f.eta<=cut?'tight':f.early<=cut?'risk':'short';}

function plan(r,start,buffer){ // even effort that clears every cut-off with a buffer
  var best=null;
  r.gates.forEach(function(g){if(!g.cut)return;var k=(g.cut-start-buffer)/ref(r,0,g.s);if(!best||k<best.k)best={k:k,gate:g};});
  return best;
}
/* stretch ahead with one kind of slope */
function kind(g){return g>0.05?'up':g<-0.05?'down':'flat';}
function slope(r,a,b){a=clamp(a,0,r.total);b=clamp(b,0,r.total);return b>a?(at(r.ele,b)-at(r.ele,a))/(b-a):0;}
function ahead(r,s,stop){
  var end=Math.min(stop||r.total,r.total);if(end-s<150)return {a:s,b:end,g:slope(r,s,end),kind:kind(slope(r,s,end))};
  var k=kind(slope(r,s,s+300)),b=s+300;
  while(b<end&&b-s<2000&&kind(slope(r,b-100,b+200))===k)b+=100;
  b=Math.min(b,end);var g=slope(r,s,b);
  return {a:s,b:b,g:g,kind:kind(g)};
}
/* the whole route as climbs, descents and easy ground: turning points at least 30 m apart in height,
   with easy stretches of 400 m or more taken out of them. -> [{a,b,kind,g,h}] in metres, h: height gained or lost */
function pieces(r){
  if(r.parts)return r.parts;
  var e=r.ele,n=r.grade.length,ends=[0],dir=0,hi=0,lo=0,out=[],i,j;
  for(i=1;i<=n;i++){
    if(e[i]>e[hi])hi=i;if(e[i]<e[lo])lo=i;
    if(dir>=0&&e[hi]-e[i]>=30){if(hi>0)ends.push(hi);dir=-1;lo=i;}
    else if(dir<=0&&e[i]-e[lo]>=30){if(lo>0)ends.push(lo);dir=1;hi=i;}
  }
  ends.push(n);
  function add(a,b,k){ // short scraps join what is before them
    var q=out[out.length-1];
    if(q&&(q.kind===k||b-a<4)){q.b=b;return;}
    out.push({a:a,b:b,kind:k});
  }
  for(j=1;j<ends.length;j++){
    var a=ends[j-1],b=ends[j],k=e[b]>e[a]?'up':'down',easy=[],from=a;
    if(b<=a)continue;
    for(i=a;i<b;i++){var x=Math.max(a,i-4),y=Math.min(b,i+5);easy.push(Math.abs(e[y]-e[x])<0.05*STEP*(y-x));}
    for(i=a;i<b;){
      if(!easy[i-a]){i++;continue;}
      var z=i;while(z<b&&easy[z-a])z++;
      if(z-i>=8||(i===a&&z-i>=4)||(z===b&&z-i>=4)){if(i>from)add(from,i,k);add(i,z,'flat');from=z;}
      i=z;
    }
    if(b>from)add(from,b,k);
  }
  r.parts=out.map(function(q){var s=q.a*STEP,t=Math.min(r.total,q.b*STEP),h=at(e,t)-at(e,s),g=h/(t-s);return {a:s,b:t,h:Math.abs(h),g:g,kind:kind(g)};});
  return r.parts;
}
/* what the runner is on now, and the next real climb or descent */
function terrain(r,s,stop){
  var p=pieces(r),i=0,j;while(i<p.length-1&&p[i].b<=s+50)i++;
  var q=p[i],end=q.b,k=q.kind;
  if(end-s<50)end=Math.min(r.total,s+50);
  for(j=i+1;j<p.length&&p[j].kind===k;j++)end=p[j].b;
  var h=at(r.ele,end)-at(r.ele,s),now={a:s,b:end,h:Math.abs(h),g:end>s?h/(end-s):0,kind:k},next=null;
  for(;j<p.length;j++)if(p[j].kind!=='flat'&&p[j].h>=30){next=p[j];break;}
  return {now:now,next:next};
}
function pace(r,a,b,k){return b-a<1?0:k*ref(r,a,b)*(1-A.stop)/((b-a)/1000);} // s/km while moving
function byKind(r,a,b,k){ // mean moving pace for up, flat, down between a and b
  var o={up:[0,0],flat:[0,0],down:[0,0]};
  for(var s=a;s<b;s+=100){var e=Math.min(b,s+100),q=o[kind(slope(r,s-50,e+50))];q[0]+=ref(r,s,e);q[1]+=e-s;}
  var out={};for(var n in o)out[n]=o[n][1]<200?null:{pace:k*o[n][0]*(1-A.stop)/(o[n][1]/1000),m:o[n][1]};
  return out;
}
function flatPace(r,a,b,sec){ // same effort on flat ground, s/km
  return sec/((at(r.cost,b)-at(r.cost,a))*speed(0)/1000);
}
/* put the official gates on a loaded GPX; null when it is another route */
function fitGates(track,gates,total){
  var r={pts:track.pts},last=-1,out=[];
  for(var i=0;i<gates.length;i++){
    var g=gates[i],want=g.s/total*track.total,c=nearby(r,g.lat,g.lon).filter(function(o){return o.d<250&&o.s>last;});
    c.sort(function(a,b){return Math.abs(a.s-want)-Math.abs(b.s-want);});
    if(!c.length||Math.abs(c[0].s-want)>3500)return null;
    last=c[0].s;out.push(last);
  }
  return out;
}
/* The mean above flattens short bumps, and with them a sixth of the climb the organisers count. Between two gates, put back as
   much of the bumps as gives the climb in their table (gate.up, from the start); at the gates keep the height in the file. */
function bumps(a,b,gates){
  var out=a.slice(),i0=0,from=0;
  gates.forEach(function(g){
    var i1=Math.min(a.length-1,Math.round(g.s/STEP)),want=g.up-from,lo=0,hi=2.5,n,i;
    function put(w){var c=0;for(i=i0;i<=i1;i++){out[i]=i===i0||i===i1?b[i]:a[i]+w*(b[i]-a[i]);if(i>i0)c+=Math.max(0,out[i]-out[i-1]);}return c;}
    if(put(hi)>want){for(n=0;n<30;n++){var m=(lo+hi)/2;if(put(m)<want)lo=m;else hi=m;}put(lo);}
    i0=i1;from=g.up;
  });
  return out;
}
/* fewer points for the same line, never more than tol metres away (Douglas-Peucker) */
function slim(p,tol){
  var keep=p.map(function(){return false;}),todo=[[0,p.length-1]],kx=RAD*R*Math.cos(p[0][0]*RAD),ky=RAD*R;keep[0]=keep[p.length-1]=true;
  while(todo.length){
    var q=todo.pop(),a=p[q[0]],b=p[q[1]],dx=(b[1]-a[1])*kx,dy=(b[0]-a[0])*ky,l=dx*dx+dy*dy,far=tol,at=0;
    for(var i=q[0]+1;i<q[1];i++){var x=(p[i][1]-a[1])*kx,y=(p[i][0]-a[0])*ky,t=l?clamp((x*dx+y*dy)/l,0,1):0,d=Math.sqrt(Math.pow(x-t*dx,2)+Math.pow(y-t*dy,2));if(d>far){far=d;at=i;}}
    if(at){keep[at]=true;todo.push([q[0],at],[at,q[1]]);}
  }
  return p.filter(function(_,i){return keep[i];});
}
/* rescale a track so that its gates sit at the official km */
function toOfficial(track,found,gates,total){
  var xs=[0],ys=[0];found.forEach(function(s,i){xs.push(i===gates.length-1?track.total:s);ys.push(gates[i].s);});
  function map(s){for(var i=1;i<xs.length-1&&s>xs[i];i++);return ys[i-1]+(ys[i]-ys[i-1])*clamp((s-xs[i-1])/(xs[i]-xs[i-1]),0,1);}
  function back(y){for(var i=1;i<ys.length-1&&y>ys[i];i++);return xs[i-1]+(xs[i]-xs[i-1])*clamp((y-ys[i-1])/(ys[i]-ys[i-1]),0,1);}
  function every(a){var o=[];for(var y=0;y<total+STEP;y+=STEP)o.push(at(a,back(Math.min(y,total))));return o;}
  var ele=every(track.ele);if(track.fine&&gates[0].up)ele=bumps(ele,every(track.fine),gates);
  return {pts:slim(track.pts.map(function(p){return [p[0],p[1],map(p[2])];}),3),ele:ele};
}
return {A:A,STEP:STEP,minettiWalk:minettiWalk,speed:speed,dist:dist,build:build,at:at,ref:ref,gpx:gpx,fromPoints:fromPoints,nearby:nearby,locate:locate,reach:reach,pieces:pieces,terrain:terrain,
  estimate:estimate,forecast:forecast,verdict:verdict,plan:plan,kind:kind,slope:slope,ahead:ahead,pace:pace,byKind:byKind,flatPace:flatPace,fitGates:fitGates,toOfficial:toOfficial,slim:slim};
});
