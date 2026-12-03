import{u as x}from"./useQuery-BehTXXJB.js";import{s as w}from"./index-BQbecm7J.js";import{g as y}from"./equipment-DFAacX3w.js";function b(n){return x({queryKey:["exercise-history",n],queryFn:async()=>{const{data:c,error:a}=await w.from("session_exercises").select(`
          session_id,
          exercise_id,
          sessions!inner (
            session_date,
            completed_at
          ),
          exercises (
            id,
            name,
            equipment_type
          ),
          sets (
            id,
            reps,
            weight,
            completed,
            created_at
          )
        `).eq("exercise_id",n).not("sessions.completed_at","is",null);if(a)throw a;return(c?.map(t=>{const e=(t.sets||[]).filter(s=>s.completed),o=y(t.exercises?.equipment_type),p=e.reduce((s,i)=>s+i.reps*i.weight*o,0),u=e.map(s=>s.weight),h=u.length>0?Math.max(...u):0,_=u.length>0?u.reduce((s,i)=>s+i,0)/u.length:0,d=e.reduce((s,i)=>s+i.reps,0);return{session_id:t.session_id,session_date:t.sessions.session_date,exercise_id:t.exercise_id,exercise_name:t.exercises.name,sets:e.map(s=>({id:s.id,reps:s.reps,weight_kg:s.weight,created_at:s.created_at})),total_volume:p,max_weight:h,avg_weight:_,total_reps:d}})||[]).filter(t=>t.sets.length>0).sort((t,e)=>e.session_date.localeCompare(t.session_date))},enabled:!!n})}function F(n){return x({queryKey:["exercise-stats",n],queryFn:async()=>{const{data:c,error:a}=await w.from("session_exercises").select(`
          session_id,
          exercise_id,
          sessions!inner (
            session_date,
            completed_at
          ),
          exercises (
            id,
            name,
            equipment_type
          ),
          sets (
            reps,
            weight,
            completed
          )
        `).eq("exercise_id",n).not("sessions.completed_at","is",null);if(a)throw a;if(!c||c.length===0)return null;const l=c,t=y(l[0]?.exercises?.equipment_type),e=l.flatMap(i=>(i.sets||[]).filter(g=>g.completed)),o=e.reduce((i,g)=>i+g.reps*g.weight*t,0),p=e.reduce((i,g)=>i+g.reps,0),u=e.map(i=>i.weight),h=u.length>0?Math.max(...u):0,_=l.map(i=>i.sessions.session_date).sort(),d=_[0]||null,s=_[_.length-1]||null;return{exercise_id:n,exercise_name:l[0]?.exercises?.name||"",total_sessions:l.length,total_volume:o,total_sets:e.length,total_reps:p,max_weight:h,latest_session_date:s,first_session_date:d}},enabled:!!n})}function W(n){return x({queryKey:["exercise-trend",n],queryFn:async()=>{const{data:c,error:a}=await w.from("session_exercises").select(`
          session_id,
          exercises (
            equipment_type
          ),
          sessions!inner (
            session_date,
            completed_at
          ),
          sets (
            reps,
            weight,
            completed
          )
        `).eq("exercise_id",n).not("sessions.completed_at","is",null);if(a)throw a;return(c?.map(t=>{const e=(t.sets||[]).filter(d=>d.completed),o=y(t.exercises?.equipment_type),p=e.reduce((d,s)=>d+s.reps*s.weight*o,0),u=e.map(d=>d.weight),h=u.length>0?Math.max(...u):0,_=e.reduce((d,s)=>d+s.reps,0);return{date:t.sessions.session_date,weight:h,volume:p,reps:_,sets:e.length}})||[]).filter(t=>t.sets>0).sort((t,e)=>t.date.localeCompare(e.date))},enabled:!!n})}function K(){return x({queryKey:["dashboard-stats"],queryFn:async()=>{const n=new Date,c=new Date(n.getFullYear(),n.getMonth(),n.getDate()),a=new Date(c);a.setDate(a.getDate()-7);const l=new Date(c);l.setDate(l.getDate()-14);const t=new Date(c);t.setDate(t.getDate()-t.getDay());const{data:e}=await w.from("sessions").select("id, total_volume, session_date").not("completed_at","is",null),o=e||[],p=o.length,u=o.reduce((r,m)=>r+(m.total_volume||0),0),h=o.filter(r=>new Date(r.session_date)>=a).reduce((r,m)=>r+(m.total_volume||0),0),_=o.filter(r=>{const m=new Date(r.session_date);return m>=l&&m<a}).reduce((r,m)=>r+(m.total_volume||0),0),d=o.filter(r=>new Date(r.session_date)>=a).length,s=o.filter(r=>new Date(r.session_date)>=t).length,i=[];for(let r=5;r>=0;r--){const m=new Date(c);m.setDate(m.getDate()-m.getDay()-r*7);const f=new Date(m);f.setDate(f.getDate()+7);const q=o.filter(E=>{const D=new Date(E.session_date);return D>=m&&D<f}).length;i.push(q)}const{count:g}=await w.from("exercises").select("*",{count:"exact",head:!0}),{count:v}=await w.from("workout_plans").select("*",{count:"exact",head:!0});return{total_sessions:p,total_exercises:g||0,total_workout_plans:v||0,total_volume:u,sessions_this_month:d,sessions_this_week:s,volume_7d:h,volume_prev_7d:_,weekly_sessions:i}}})}function V(n=5){return x({queryKey:["top-exercises",n],queryFn:async()=>{const{data:c,error:a}=await w.from("session_exercises").select(`
          exercise_id,
          exercises (
            id,
            name,
            equipment_type
          ),
          sessions!inner (
            completed_at
          ),
          sets (
            reps,
            weight,
            completed
          )
        `).not("sessions.completed_at","is",null);if(a)throw a;const l=new Map;return c?.forEach(e=>{const o=e.exercise_id,p=e.exercises.name,u=(e.sets||[]).filter(s=>s.completed),h=y(e.exercises?.equipment_type),_=u.reduce((s,i)=>s+i.reps*i.weight*h,0);l.has(o)||l.set(o,{name:p,volume:0,sessions:new Set});const d=l.get(o);d.volume+=_}),Array.from(l.entries()).map(([e,o])=>({exercise_id:e,exercise_name:o.name,total_volume:o.volume,session_count:o.sessions.size})).sort((e,o)=>o.total_volume-e.total_volume).slice(0,n)}})}function R(n=5){return x({queryKey:["recent-sessions",n],queryFn:async()=>{const{data:c,error:a}=await w.from("sessions").select(`
          id,
          plan_id,
          session_date,
          notes,
          total_volume,
          workout_plans (
            name
          )
        `).not("completed_at","is",null).order("session_date",{ascending:!1}).limit(n);if(a)throw a;return c}})}export{R as a,V as b,b as c,F as d,W as e,K as u};
