// Made-up runners on the race route. The "truth" differs from the model on purpose: other tiredness, own strengths, random stops.
const T=require('../core.js'),R=require('../route.js'),C=require('../race.js');
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function runner(seed,o={}){
  const u=rng(seed),n=()=>Math.sqrt(-2*Math.log(u()+1e-12))*Math.cos(2*Math.PI*u());
  const r=T.build(R.pts,R.ele,C.gates),k=o.k||0.6+0.5*u(),tire=o.tire===undefined?0.03+0.17*u():o.tire,up=Math.exp(.12*n()),dn=Math.exp(.15*n());
  const start=o.start||C.waves.A,time=[start];let h=0,noise=1;
  for(let i=0;i<r.grade.length;i++){
    if(i%10===0)noise=Math.exp(.15*n());
    const g=r.grade[i],raw=Math.min(50,r.total-i*50)/T.speed(g);h+=raw;
    let dt=raw*k*Math.pow(Math.max(h/3600,1),tire)*noise*(g>.05?up:g<-.05?dn:1);
    if(o.break&&i*50===o.break.s)dt+=o.break.min*60;
    if(C.gates.some(x=>x.s>=i*50&&x.s<i*50+50)&&i<r.grade.length-1)dt+=o.quiet?180:60*(3+u()*u()*17);
    time.push(time[i]+dt);
  }
  const s=t=>{let i=time.findIndex(x=>x>t);if(i<0)return r.total;return Math.max(0,(i-1+(t-time[i-1])/(time[i]-time[i-1]))*50)};
  const when=x=>T.at(time,x);
  const pos=x=>{const p=r.pts;let i=1;while(i<p.length-1&&p[i][2]<x)i++;const w=(x-p[i-1][2])/((p[i][2]-p[i-1][2])||1);return[p[i-1][0]+(p[i][0]-p[i-1][0])*w,p[i-1][1]+(p[i][1]-p[i-1][1])*w]};
  const fix=(x,m)=>{const p=pos(x);return[p[0]+n()*m/111195,p[1]+n()*m/108800]};
  return{r,k,time,s,when,pos,fix,u,start,end:time[time.length-1]};
}
module.exports={T,R,C,runner};
if(require.main===module){
  const prior={k:.85,w:1,sd:.2};let miss=0,ask=0,fixes=0,worst=0;const res={};
  for(let seed=1;seed<=400;seed++){
    const q=runner(seed),obs=[{t:q.start,s:0}];let t=q.start;
    while((t+=(20+70*q.u())*60)<q.end-600){
      const x=q.s(t),acc=8+q.u()*30,f=q.fix(x,acc/2),est=T.estimate(q.r,obs,prior),L=T.locate(q.r,f[0],f[1],acc,t,obs[obs.length-1],est.k);
      fixes++;let s=L.s;if(L.state==='ask'){ask++;s=L.options.reduce((a,b)=>Math.abs(b-x)<Math.abs(a-x)?b:a)}
      if(L.state==='off'||Math.abs(s-x)>300){miss++;worst=Math.max(worst,Math.abs(s-x));if(process.env.V)console.log(seed,x|0,s|0,L);continue}
      obs.push({t,s});const e2=T.estimate(q.r,obs,prior),el=t-q.start,nx=q.r.gates.find(g=>g.cut&&g.s>s+500);
      for(const[n,g]of[['next',nx&&nx.s],['finish',q.r.total]])if(g){
        const f2=T.forecast(q.r,obs[obs.length-1],g,e2),truth=q.when(g),h=Math.min(3,Math.floor(el/3600/3));
        const naive=t+el/Math.max(s,1)*(g-s),b=res[n+' '+['0-3h','3-6h','6-9h','9h+'][h]]||(res[n+' '+['0-3h','3-6h','6-9h','9h+'][h]]={n:0,in:0,m:0,v:0});
        b.n++;b.in+=truth>=f2.early&&truth<=f2.late;b.m+=Math.abs(f2.eta-truth)/(truth-t);b.v+=Math.abs(naive-truth)/(truth-t);
      }
    }
  }
  console.log('fixes',fixes,'asked which pass',ask,'wrong place',miss,'worst m',Math.round(worst));
  for(const k in res){const b=res[k];console.log(k.padEnd(13),'n',b.n,'inside range',(b.in/b.n*100).toFixed(0)+'%','error',(b.m/b.n*100).toFixed(1)+'%','plain distance/time',(b.v/b.n*100).toFixed(1)+'%')}
}
