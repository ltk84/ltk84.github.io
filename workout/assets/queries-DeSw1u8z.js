import{u}from"./useQuery-DYfZvJns.js";import{s as d}from"./index-ZSXm07hw.js";function p(){return u({queryKey:["workout-plans"],queryFn:async()=>{const{data:r,error:s}=await d.from("workout_plans").select("*, plan_exercises(id, target_sets, exercise:exercises(muscle_groups))").order("created_at",{ascending:!1});if(s)throw new Error(`Failed to fetch workout plans: ${s.message}`);return(r||[]).map(({plan_exercises:o,...a})=>{const c=o??[],i=new Map;return c.forEach(t=>t.exercise?.muscle_groups?.forEach(n=>i.set(n,(i.get(n)??0)+1))),{...a,exercise_count:c.length,total_sets:c.reduce((t,n)=>t+(n.target_sets??0),0),muscle_groups:[...i.entries()].sort((t,n)=>n[1]-t[1]).map(([t])=>t)}})}})}function m(r){return u({queryKey:["workout-plans",r],queryFn:async()=>{const{data:s,error:o}=await d.from("workout_plans").select("*").eq("id",r).single();if(o)throw new Error(`Failed to fetch workout plan: ${o.message}`);if(!s)throw new Error("Workout plan not found");return s},enabled:!!r})}function w(r){return u({queryKey:["workout-plans",r,"exercises"],queryFn:async()=>{const{data:s,error:o}=await d.from("workout_plans").select("*").eq("id",r).single();if(o)throw new Error(`Failed to fetch workout plan: ${o.message}`);if(!s)throw new Error("Workout plan not found");const a=s,{data:c,error:i}=await d.from("plan_exercises").select(`
          id,
          plan_id,
          exercise_id,
          order_index,
          created_at,
          target_sets,
          target_reps,
          tempo,
          exercise:exercises (
            id,
            name,
            description
          )
        `).eq("plan_id",r).order("order_index",{ascending:!0});if(i)throw new Error(`Failed to fetch plan exercises: ${i.message}`);const t=(c||[]).map(e=>({id:e.id,plan_id:e.plan_id,exercise_id:e.exercise_id,order_index:e.order_index,created_at:e.created_at,target_sets:e.target_sets,target_reps:e.target_reps,tempo:e.tempo,exercise:{id:e.exercise.id,name:e.exercise.name,description:e.exercise.description}}));return{id:a.id,name:a.name,description:a.description,created_at:a.created_at,updated_at:a.updated_at,user_id:a.user_id,exercises:t}},enabled:!!r})}export{w as a,m as b,p as u};
