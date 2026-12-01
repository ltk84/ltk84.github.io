import{u as l}from"./useQuery-ZBGp8gT3.js";import{s as a}from"./index-COObZ7uf.js";function x(){return l({queryKey:["sessions","active"],queryFn:async()=>{const{data:s,error:e}=await a.from("sessions").select("*, workout_plans(name)").is("completed_at",null).order("created_at",{ascending:!1}).limit(1).maybeSingle();if(e)throw new Error(`Failed to fetch active session: ${e.message}`);return s}})}function y(s){return l({queryKey:["sessions",s,"exercises"],queryFn:async()=>{const{data:e,error:r}=await a.from("sessions").select(`
          id,
          plan_id,
          session_date,
          notes,
          total_volume,
          created_at,
          completed_at,
          session_exercises (
            id,
            session_id,
            exercise_id,
            order_index,
            created_at,
            exercise:exercises (
              id,
              name,
              description,
              equipment_type,
              muscle_groups
            ),
            sets (
              id,
              session_exercise_id,
              set_number,
              reps,
              weight,
              completed,
              created_at
            )
          )
        `).eq("id",s).single();if(r)throw new Error(`Failed to fetch session: ${r.message}`);if(!e)throw new Error("Session not found");const{session_exercises:i,...o}=e,c=[...i??[]].sort((t,n)=>t.order_index-n.order_index).map(t=>({id:t.id,session_id:t.session_id,exercise_id:t.exercise_id,order_index:t.order_index,created_at:t.created_at,exercise:{id:t.exercise.id,name:t.exercise.name,description:t.exercise.description,equipment_type:t.exercise.equipment_type,muscle_groups:t.exercise.muscle_groups},sets:[...t.sets??[]].sort((n,d)=>n.set_number-d.set_number)}));return{...o,exercises:c}},enabled:!!s})}function h(s){return l({queryKey:["sessions","list",s],queryFn:async()=>{let e=a.from("sessions").select("*").order("session_date",{ascending:!1});s?.planId&&(e=e.eq("plan_id",s.planId)),s?.startDate&&(e=e.gte("session_date",s.startDate)),s?.endDate&&(e=e.lte("session_date",s.endDate)),s?.completed!==void 0&&(s.completed?e=e.not("completed_at","is",null):e=e.is("completed_at",null));const{data:r,error:i}=await e;if(i)throw new Error(`Failed to fetch sessions: ${i.message}`);return r||[]}})}async function f(s,e){let r=a.from("sets").select("weight, session_exercises!inner(exercise_id, session_id)").eq("session_exercises.exercise_id",s).eq("completed",!0).order("weight",{ascending:!1}).limit(1);e&&(r=r.neq("session_exercises.session_id",e));const i=async()=>{let n=a.from("session_exercises").select("id, sessions!inner(id, completed_at)").eq("exercise_id",s).not("sessions.completed_at","is",null).order("created_at",{ascending:!1}).limit(1);e&&(n=n.neq("session_id",e));const{data:d,error:u}=await n.maybeSingle();if(u)throw new Error(`Failed to fetch previous session: ${u.message}`);if(!d)return[];const{data:p,error:_}=await a.from("sets").select("weight, reps, set_number").eq("session_exercise_id",d.id).eq("completed",!0).order("set_number",{ascending:!0});if(_)throw new Error(`Failed to fetch previous sets: ${_.message}`);return(p||[]).map(m=>({weight:m.weight,reps:m.reps}))},[o,{data:c,error:t}]=await Promise.all([i(),r]);if(t)throw new Error(`Failed to fetch best weight: ${t.message}`);return{prevSets:o,bestWeight:c&&c.length>0?c[0].weight:null}}function q(s,e){const r=[...s].sort();return l({queryKey:["sessions",e,"prev-stats",r],queryFn:async()=>{const i=await Promise.all(r.map(async o=>[o,await f(o,e)]));return Object.fromEntries(i)},enabled:r.length>0&&!!e,staleTime:1/0})}export{y as a,q as b,h as c,f,x as u};
