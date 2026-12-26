import{u as x}from"./useQuery-jXPWjU-Q.js";import{s as g}from"./index-M0NnYFSH.js";import{g as y}from"./equipment-DPdRZ0ef.js";import{s as k}from"./BodyMap-BDgjwMRi.js";function K(o){return x({queryKey:["exercise-history",o],queryFn:async()=>{const{data:c,error:n}=await g.from("session_exercises").select(`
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
        `).eq("exercise_id",o).not("sessions.completed_at","is",null);if(n)throw n;return(c?.map(s=>{const e=(s.sets||[]).filter(t=>t.completed),i=y(s.exercises?.equipment_type),p=e.reduce((t,r)=>t+r.reps*r.weight*i,0),u=e.map(t=>t.weight),h=u.length>0?Math.max(...u):0,_=u.length>0?u.reduce((t,r)=>t+r,0)/u.length:0,m=e.reduce((t,r)=>t+r.reps,0);return{session_id:s.session_id,session_date:s.sessions.session_date,exercise_id:s.exercise_id,exercise_name:s.exercises.name,sets:e.map(t=>({id:t.id,reps:t.reps,weight_kg:t.weight,created_at:t.created_at})),total_volume:p,max_weight:h,avg_weight:_,total_reps:m}})||[]).filter(s=>s.sets.length>0).sort((s,e)=>e.session_date.localeCompare(s.session_date))},enabled:!!o})}function W(o){return x({queryKey:["exercise-stats",o],queryFn:async()=>{const{data:c,error:n}=await g.from("session_exercises").select(`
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
        `).eq("exercise_id",o).not("sessions.completed_at","is",null);if(n)throw n;if(!c||c.length===0)return null;const a=c,s=y(a[0]?.exercises?.equipment_type),e=a.flatMap(r=>(r.sets||[]).filter(w=>w.completed)),i=e.reduce((r,w)=>r+w.reps*w.weight*s,0),p=e.reduce((r,w)=>r+w.reps,0),u=e.map(r=>r.weight),h=u.length>0?Math.max(...u):0,_=a.map(r=>r.sessions.session_date).sort(),m=_[0]||null,t=_[_.length-1]||null;return{exercise_id:o,exercise_name:a[0]?.exercises?.name||"",total_sessions:a.length,total_volume:i,total_sets:e.length,total_reps:p,max_weight:h,latest_session_date:t,first_session_date:m}},enabled:!!o})}function V(o){return x({queryKey:["exercise-trend",o],queryFn:async()=>{const{data:c,error:n}=await g.from("session_exercises").select(`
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
        `).eq("exercise_id",o).not("sessions.completed_at","is",null);if(n)throw n;return(c?.map(s=>{const e=(s.sets||[]).filter(m=>m.completed),i=y(s.exercises?.equipment_type),p=e.reduce((m,t)=>m+t.reps*t.weight*i,0),u=e.map(m=>m.weight),h=u.length>0?Math.max(...u):0,_=e.reduce((m,t)=>m+t.reps,0);return{date:s.sessions.session_date,weight:h,volume:p,reps:_,sets:e.length}})||[]).filter(s=>s.sets>0).sort((s,e)=>s.date.localeCompare(e.date))},enabled:!!o})}function R(){return x({queryKey:["dashboard-stats"],queryFn:async()=>{const o=new Date,c=new Date(o.getFullYear(),o.getMonth(),o.getDate()),n=new Date(c);n.setDate(n.getDate()-7);const a=new Date(c);a.setDate(a.getDate()-14);const s=new Date(c);s.setDate(s.getDate()-s.getDay());const{data:e}=await g.from("sessions").select("id, total_volume, session_date").not("completed_at","is",null),i=e||[],p=i.length,u=i.reduce((l,d)=>l+(d.total_volume||0),0),h=i.filter(l=>new Date(l.session_date)>=n).reduce((l,d)=>l+(d.total_volume||0),0),_=i.filter(l=>{const d=new Date(l.session_date);return d>=a&&d<n}).reduce((l,d)=>l+(d.total_volume||0),0),m=i.filter(l=>new Date(l.session_date)>=n).length,t=i.filter(l=>new Date(l.session_date)>=s).length,r=[];for(let l=5;l>=0;l--){const d=new Date(c);d.setDate(d.getDate()-d.getDay()-l*7);const f=new Date(d);f.setDate(f.getDate()+7);const v=i.filter(E=>{const D=new Date(E.session_date);return D>=d&&D<f}).length;r.push(v)}const{count:w}=await g.from("exercises").select("*",{count:"exact",head:!0}),{count:q}=await g.from("workout_plans").select("*",{count:"exact",head:!0});return{total_sessions:p,total_exercises:w||0,total_workout_plans:q||0,total_volume:u,sessions_this_month:m,sessions_this_week:t,volume_7d:h,volume_prev_7d:_,weekly_sessions:r}}})}function T(o=5){return x({queryKey:["top-exercises",o],queryFn:async()=>{const{data:c,error:n}=await g.from("session_exercises").select(`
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
        `).not("sessions.completed_at","is",null);if(n)throw n;const a=new Map;return c?.forEach(e=>{const i=e.exercise_id,p=e.exercises.name,u=(e.sets||[]).filter(t=>t.completed),h=y(e.exercises?.equipment_type),_=u.reduce((t,r)=>t+r.reps*r.weight*h,0);a.has(i)||a.set(i,{name:p,volume:0,sessions:new Set});const m=a.get(i);m.volume+=_}),Array.from(a.entries()).map(([e,i])=>({exercise_id:e,exercise_name:i.name,total_volume:i.volume,session_count:i.sessions.size})).sort((e,i)=>i.total_volume-e.total_volume).slice(0,o)}})}function A(o){return x({queryKey:["muscle-sets",o],staleTime:0,queryFn:async()=>{const{data:c,error:n}=await g.from("session_exercises").select("exercises(muscle_groups), sessions!inner(session_date, completed_at), sets(completed)").not("sessions.completed_at","is",null).gte("sessions.session_date",o);if(n)throw n;return k((c??[]).map(a=>({muscle_groups:a.exercises?.muscle_groups,sets:(a.sets??[]).filter(s=>s.completed).length})))}})}function P(o=5){return x({queryKey:["recent-sessions",o],queryFn:async()=>{const{data:c,error:n}=await g.from("sessions").select(`
          id,
          plan_id,
          session_date,
          notes,
          total_volume,
          workout_plans (
            name
          )
        `).not("completed_at","is",null).order("session_date",{ascending:!1}).limit(o);if(n)throw n;return c}})}export{P as a,T as b,A as c,K as d,W as e,V as f,R as u};
