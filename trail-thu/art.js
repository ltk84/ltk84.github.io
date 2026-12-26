/* Pictures, all drawn from the app icon: pine-green sky, pale mountain, yellow flag, red dot. */
(function(root,make){if(typeof module!=='undefined')module.exports=make();else root.TRAIL_ART=make();})(this,function(){
'use strict';
var W=390,WR=374; // the route ends a little before the edge, so the last flag is whole
// hour: sky top, sky bottom, mountain
var SKY=[[0,'#04100c','#0c2c24','#4a655c'],[4.8,'#04100c','#0c2c24','#4a655c'],[5.6,'#0b3a30','#58786a','#8fa69c'],[6.3,'#17604f','#f0c79a','#d5e2dc'],[8,'#1c6f5d','#a5d3c4','#eaf2ee'],
  [12,'#1f7a66','#8ecbb9','#eff5f2'],[16,'#1d6c5a','#cfd9ae','#eaf1ec'],[17.4,'#14503f','#f2b878','#d3ded7'],[18.2,'#0a2f26','#6d6a55','#7f968c'],[19.2,'#04100c','#0c2c24','#4a655c'],[24,'#04100c','#0c2c24','#4a655c']];
function hex(c){return [1,3,5].map(function(i){return parseInt(c.substr(i,2),16);});}
function mix(a,b,t){a=hex(a);b=hex(b);return '#'+a.map(function(v,i){return ('0'+Math.round(v+(b[i]-v)*t).toString(16)).slice(-2);}).join('');}
function sky(h){for(var i=1;i<SKY.length-1&&SKY[i][0]<h;i++);var a=SKY[i-1],b=SKY[i],t=Math.max(0,Math.min(1,(h-a[0])/(b[0]-a[0])));return [mix(a[1],b[1],t),mix(a[2],b[2],t),mix(a[3],b[3],t)];}
function n1(v){return v.toFixed(1);}

/* o: {H, ele(s), a, b, me, dot, hour, gates:[{s,n,cut,next}], peek} */
function scene(o){
  var H=o.H||214,top=o.top||78,base=H,i,N=130,c=sky(o.hour),e=[],lo=1e9,hi=-1e9;
  for(i=0;i<=N;i++){var v=o.ele(o.a+(o.b-o.a)*i/N);e.push(v);lo=Math.min(lo,v);hi=Math.max(hi,v);}
  if(hi-lo<60)hi=lo+60;
  function X(s){return (s-o.a)/(o.b-o.a)*WR;}
  function Y(v){return base-26-(v-lo)/(hi-lo)*(base-26-top);}
  function area(to,stop){var d='M0 '+base,j;for(j=0;j<=N;j++){var s=o.a+(o.b-o.a)*j/N;if(s>to)break;d+='L'+n1(X(s))+' '+n1(Y(e[j]));}var m=Math.min(to,o.b);var y=n1(Y(o.ele(m)));return d+'L'+n1(X(m))+' '+y+(to>=o.b&&!stop?'L'+W+' '+y+'L'+W:'L'+n1(X(m)))+' '+base+'Z';}
  function far(dy,amp,sh){var d='M0 '+base,j;for(j=0;j<=26;j++){var k=0,q=0,m;for(m=-7;m<=7;m++){var w=Math.max(0,Math.min(N,(j*5+m+sh+N)%N));k+=e[Math.round(w)];q++;}d+='L'+j*15+' '+n1(Y(lo+(k/q-lo)*amp)-dy);}return d+'L'+W+' '+base+'Z';}
  var g='<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+c[0]+'"/><stop offset=".78" stop-color="'+c[1]+'"/></linearGradient></defs><rect width="'+W+'" height="'+H+'" fill="url(#sk)"/>';
  var dark=o.hour<5.9||o.hour>18;
  if(dark)for(i=0;i<34;i++)g+='<circle cx="'+(i*97%W)+'" cy="'+(6+i*53%96)+'" r="'+(i%5?0.8:1.4)+'" fill="#fff" opacity="'+(i%3?.45:.85)+'"/>';
  if(o.hour>6&&o.hour<17.75){var sw=o.dot?342:300,p=(o.hour-6.15)/11.45,sy=(o.dot?112:122)-Math.sin(Math.max(0,Math.min(1,p))*Math.PI)*92;g+='<circle cx="'+n1(24+p*sw)+'" cy="'+n1(sy)+'" r="24" fill="#ffd45e" opacity=".22"/><circle cx="'+n1(24+p*sw)+'" cy="'+n1(sy)+'" r="14" fill="#ffd45e"/>';}
  g+='<path d="'+far(26,.9,47)+'" fill="'+mix(c[1],c[2],.22)+'"/><path d="'+far(11,.8,88)+'" fill="'+mix(c[1],c[2],.5)+'"/>';
  g+='<path d="'+area(o.b)+'" fill="'+c[2]+'"/>';
  if(o.dot&&o.me>o.a)g+='<path d="'+area(o.me,1)+'" fill="'+mix(c[2],'#0b4a3a',.5)+'"/>';
  if(o.hi){var hd='',a1=Math.max(o.a,o.hi[0]),b1=Math.min(o.b,o.hi[1]);for(i=0;i<=30;i++){var hs=a1+(b1-a1)*i/30;hd+=(i?'L':'M')+n1(X(hs))+' '+n1(Y(o.ele(hs)));}
    g+='<path d="'+hd+'" fill="none" stroke="#0b4a3a" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="'+hd+'" fill="none" stroke="#ffd45e" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/>';}
  o.gates.forEach(function(q){if(q.s<o.a||q.s>o.b)return;var x=X(q.s),y=Y(o.ele(q.s)),h=q.cut?34:20,l=x>W-22?-1:1;x=Math.max(1.5,Math.min(W-1.5,x));
    g+='<path d="M'+n1(x)+' '+n1(y+3)+'V'+n1(y-h)+'" stroke="'+(q.cut?'#ffd45e':'#fff')+'" stroke-width="'+(q.next?3:2)+'"/>'+
      (q.cut?'<path d="M'+n1(x)+' '+n1(y-h)+'l'+(l*(q.next?19:14))+' '+(q.next?7:5)+'l'+(-l*(q.next?19:14))+' '+(q.next?7:5)+'z" fill="#ffd45e"/>':'')+
      '<text x="'+n1(Math.max(6,Math.min(W-6,x)))+'" y="'+n1(y-h-5)+'" text-anchor="middle" class="num">'+q.n+'</text>';});
  if(o.dot){var mx=Math.max(9,Math.min(W-9,X(o.me))),my=Y(o.ele(o.me));g+='<circle class="ring" cx="'+n1(mx)+'" cy="'+n1(my)+'" r="9" fill="none" stroke="#fff" stroke-width="2"/><circle cx="'+n1(mx)+'" cy="'+n1(my)+'" r="8" fill="#b01818" stroke="#fff" stroke-width="3.5"/>';}
  g+='<line id="pk" x1="0" x2="0" y1="0" y2="'+base+'" stroke="#fff" stroke-width="1.5" stroke-dasharray="3 3" visibility="hidden"/>';
  return '<svg class="scene" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+o.label+'">'+g+'</svg>';
}

/* time left, drawn: now, the 80% window of arrival, the cut-off */
function gauge(now,f,cut,clock){
  var end=Math.max(cut,f.late)+Math.max(600,(Math.max(cut,f.late)-now)*.04),w=358;
  function X(t){return 4+Math.max(0,Math.min(1,(t-now)/(end-now)))*(w-8);}
  var e=X(f.eta),c=X(cut),a=X(f.early),b=X(f.late);
  function lab(x,t,y,cls){var half=t.length*3.6;return '<text x="'+n1(Math.max(half,Math.min(w-half,x)))+'" y="'+y+'" text-anchor="middle"'+(cls?' class="'+cls+'"':'')+'>'+t+'</text>';}
  return '<svg class="gauge" viewBox="0 0 '+w+' 58" role="img" aria-label="Dự kiến tới '+clock(f.eta)+', cut-off '+clock(cut)+'"><rect x="0" y="26" width="'+w+'" height="8" rx="4" fill="currentColor" opacity=".25"/><rect x="'+n1(a)+'" y="22" width="'+n1(Math.max(4,b-a))+'" height="16" rx="4" fill="currentColor" opacity=".38"/><rect x="0" y="26" width="'+n1(e)+'" height="8" rx="4" fill="currentColor"/><circle cx="'+n1(e)+'" cy="30" r="8" fill="currentColor"/>'+
    '<path d="M'+n1(c)+' 42V8l'+(c>w-20?-14:14)+' 5l'+(c>w-20?14:-14)+' 5" fill="currentColor" stroke="currentColor" stroke-width="2.5"/>'+
    lab(c-(c>w-20?60:c>120?44:-50),'cut-off '+clock(cut),14)+lab(e,'tới '+clock(f.eta),55,'b')+(e>92?'<text x="0" y="55">'+clock(now)+'</text>':'')+'</svg>';
}

/* one bottle per leg: solid is the low end, faint the high end */
function bottles(legs,cur){
  var H=190,k=36,x0=32,st=45.5,base=164,g='';
  g+='<line x1="24" x2="'+(W-4)+'" y1="'+(base-k)+'" y2="'+(base-k)+'" stroke="#ffd45e" stroke-width="1.5" stroke-dasharray="4 4"/><text x="0" y="'+(base-k+4)+'" class="y">1 L</text>';
  legs.forEach(function(l,i){var x=x0+i*st,h1=l.lo*k,h2=Math.min(l.hi*k,136),big=l.lo>1.02,c=big?'#ffd45e':'#dfe9e4',w=30;
    g+='<rect x="'+x+'" y="'+n1(base-h2)+'" width="'+w+'" height="'+n1(h2)+'" rx="7" fill="'+c+'" opacity=".28"/><rect x="'+x+'" y="'+n1(base-h1)+'" width="'+w+'" height="'+n1(h1)+'" rx="'+Math.min(7,h1/2).toFixed(1)+'" fill="'+c+'"/>'+
      '<rect x="'+(x+9)+'" y="'+n1(base-h2-7)+'" width="12" height="6" rx="2" fill="'+c+'" opacity=".5"/>'+
      '<text x="'+(x+w/2)+'" y="'+n1(base-h1+(h1>20?17:-4))+'" text-anchor="middle" class="'+(h1>20?'in':'num')+'">'+l.lo.toFixed(1).replace('.',',')+'</text>'+
      '<text x="'+(x+w/2)+'" y="'+(base+19)+'" text-anchor="middle" class="num"'+(i===cur?' style="fill:#ffd45e"':' opacity=".8"')+'>'+(i+1)+'</text>';
    if(i===cur)g+='<circle cx="'+(x+w/2)+'" cy="'+(base+25)+'" r="0" fill="#ffd45e"/>';});
  return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Lượng nước nên mang cho từng chặng, tính bằng lít">'+g+'</svg>';
}

function pack(n,all){
  var h=Math.round(118*n/all),y=140-h;
  return '<svg viewBox="0 0 132 152" class="pack" role="img" aria-label="Balo đã có '+n+' trên '+all+' món"><defs><clipPath id="pk1"><path d="M24 52a42 42 0 0184 0v76a12 12 0 01-12 12H36a12 12 0 01-12-12z"/></clipPath></defs>'+
    '<path d="M48 14a18 14 0 0136 0" fill="none" stroke="#dfe9e4" stroke-width="5"/><path d="M24 70q-14 4-14 22v26q0 8 14 8M108 70q14 4 14 22v26q0 8-14 8" fill="none" stroke="#dfe9e4" stroke-width="5"/>'+
    '<g clip-path="url(#pk1)"><rect width="132" height="152" fill="#dfe9e4" opacity=".2"/><rect y="'+y+'" width="132" height="'+(h+14)+'" fill="'+(n===all?'#7fe0ae':'#ffd45e')+'"/></g>'+
    '<path d="M24 52a42 42 0 0184 0v76a12 12 0 01-12 12H36a12 12 0 01-12-12z" fill="none" stroke="#dfe9e4" stroke-width="5"/><path d="M40 92h52v32H40z" fill="none" stroke="#0b4a3a" stroke-width="4" stroke-linejoin="round"/><path d="M40 104h52" stroke="#0b4a3a" stroke-width="4"/>'+
    (n===all?'<path d="M50 62l12 12 22-24" fill="none" stroke="#0b4a3a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>':'')+'</svg>';
}

function wedge(g){var r=Math.max(-20,Math.min(20,g*70));return '<svg class="wedge" viewBox="0 0 48 40" aria-hidden="true"><path d="'+(r>=0?'M3 34H45V'+n1(34-Math.max(3,r*1.4))+'Z':'M45 34H3V'+n1(34+Math.min(-3,r*1.4))+'Z')+'" fill="currentColor"/></svg>';}

/* 24 px line icons */
var P={
 phone:'M7 2h10v20H7zM11 19h2',gps:'M8 6h8v12H8zM9 6l1-4h4l1 4M9 18l1 4h4l1-4M12 9v3l2 1',water:'M9 2h6v4H9zM8 6h8l1 4v10a2 2 0 01-2 2H9a2 2 0 01-2-2V10zM7 14h10',blanket:'M3 5h18v12H3zM3 9h18M8 5v12M13 5v12M6 20h12',
 whistle:'M3 9h12l6-3v4l-4 2a6 6 0 11-9-1H3zM11 13.5v1',lamp:'M3 9c4-5 14-5 18 0M8 9h8v6H8zM12 18v3M6 17l-2 3M18 17l2 3',aid:'M4 7h16v13H4zM9 7V4h6v3M12 10v7M8.5 13.500h7',jacket:'M8 3l-5 4v13h5V11M16 3l5 4v13h-5V11M8 3c1 4 7 4 8 0M8 11v10h8V11M12 7v14',
 pack:'M6 10a6 6 0 0112 0v11H6zM9 5V3h6v2M9 14h6v4H9z',bandage:'M4 12a5 8 0 1010 0 5 8 0 10-10 0M9 4h7a5 8 0 010 16H9M9 10v4',id:'M3 5h18v14H3zM7 14a2.500 2.500 0 015 0M9.500 9.500v.1M14 10h4M14 14h4',power:'M6 4h12v17H6zM10 4V2h4v2M13 8l-3 5h4l-3 5',
 light:'M12 9a3 3 0 100 6 3 3 0 000-6M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',bowl:'M3 11h18a9 9 0 01-18 0M8 21h8M14 8l5-6',food:'M7 4h10l-1 4 1 12H7l1-12zM10 11h4',cup:'M5 6h11v10a4 4 0 01-4 4H9a4 4 0 01-4-4zM16 9h2a3 3 0 010 6h-2',
 cap:'M4 14a8 8 0 0116 0zM12 14h9l1 3H12M12 6V4',tights:'M7 3h10l1 18h-4l-2-11-2 11H6z',warm:'M8 3l-5 4 2 4 2-1v11h10V10l2 1 2-4-5-4c-1 3-7 3-8 0',wind:'M2 9h12a3 3 0 10-3-3M2 13h17a3 3 0 11-3 3M2 17h8a2 2 0 11-2 2',glasses:'M2 10h20M4 10a4 4 0 008 0M12 10a4 4 0 008 0',neck:'M5 11a7 7 0 0114 0zM5 11v9l4-2v-7M19 11h3',
 sun:'M12 8a4 4 0 100 8 4 4 0 000-8M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',shoes:'M3 7v11h18v-3l-7-3-4-5zM3 15h18M12 11l-2 1',cash:'M2 6h20v12H2zM12 9a3 3 0 100 6 3 3 0 000-6M5 9v.1M19 15v.1',blister:'M5 13l8-8a4 4 0 016 6l-8 8a4 4 0 01-6-6M9 9l6 6',chafe:'M8 8h8v13H8zM10 8V3h4v5',tape:'M12 4a8 8 0 100 16h9M12 9a3 3 0 100 6 3 3 0 000-6M12 4a8 8 0 018 8',
 d:'M6 3h12l-2 18H8zM7 10h10',h:'M4 10h13v6a4 4 0 01-4 4H8a4 4 0 01-4-4zM17 12h1a2 2 0 010 5h-1M8 3v3M12 3v3',f:'M12 7c-6-3-9 2-7 8 1 4 4 7 7 5 3 2 6-1 7-5 2-6-1-11-7-8M12 7c0-3 1-4 3-5',s:'M3 16h18l-2 4H5zM5 16a7 7 0 0114 0M12 9V6',m:'M3 12h18a9 9 0 01-18 0M8 9c-1-2 1-3 0-5M12 9c-1-2 1-3 0-5M16 9c-1-2 1-3 0-5',b:'M5 8h14l1 13H4zM9 8a3 3 0 016 0',c:'M5 4h14v17H5zM9 2h6v4H9zM9 13l2 2 4-4',
 pin:'M12 21c-5-6-7-8-7-12a7 7 0 0114 0c0 4-2 6-7 12M12 6.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5',flag:'M6 21V3l12 4.500L6 12',map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
 run:'M2 20l7-12 4 6 3-4 6 10zM9 8V3l5 2-5 2',eat:'M9 2h6v4H9zM8 6h8l1 4v10a2 2 0 01-2 2H9a2 2 0 01-2-2V10zM12 11l-2 4h4l-2 4',race:'M4 5h16v16H4zM4 10h16M8 2v5M16 2v5M8 14h3M13 14h3M8 17.500h3',cog:'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5',moon:'M20 14A8.500 8.500 0 1110 4a7 7 0 0010 10',day:'M12 8a4 4 0 100 8 4 4 0 000-8M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2'};
function icon(n,c){return '<svg class="i '+(c||'')+'" viewBox="0 0 24 24" aria-hidden="true"><path d="'+(P[n]||'')+'"/></svg>';}
return {WR:WR,W:W,scene:scene,gauge:gauge,bottles:bottles,pack:pack,wedge:wedge,icon:icon,sky:sky,mix:mix,names:P};
});
