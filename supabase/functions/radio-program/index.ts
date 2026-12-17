import postgres from 'npm:postgres@3.4.9';
import {createProgramHandler,withAudience} from './core.mjs';
const sql=postgres(Deno.env.get('SUPABASE_DB_URL')!,{max:2,prepare:false,idle_timeout:15,connect_timeout:6});
const gate=async(authorization:string,origin:string)=>{
 const response=await fetch('https://kbltwszfvphgbxdbczsb.supabase.co/functions/v1/staff-cabinet',{
  method:'POST',headers:{authorization,origin,'Content-Type':'application/json',apikey:'sb_publishable_D2OGfXHyZCN_DQJpR9LTNg_mOD03jnR'},
  body:JSON.stringify({action:'gate',args:{}}),redirect:'error',signal:AbortSignal.timeout(6000)
 });
 return response.ok?(await response.json()).data:null;
};

import webpush from 'npm:web-push@3.6.7';
import {notificationService} from './notifications.mjs';

async function programme(action:string,id:string|null,plan:Record<string,unknown>|null){
 // Bind the serialized plan as text. A jsonb parameter would encode it again.
 const [row]=await sql`select salah_radio_private.programme(${action},${id}::uuid,${plan?JSON.stringify(plan):null}::text::jsonb) as result`;
 return action==='headline'||action==='state'?withAudience(sql,row.result):row.result;
}
const {alerts,dispatch}=notificationService(sql,webpush);
const notify=(id:string)=>{
 const task=dispatch(id).catch(()=>console.warn('Radio notification batch failed'));
 const runtime=(globalThis as typeof globalThis & {EdgeRuntime?:{waitUntil:(p:Promise<void>)=>void}}).EdgeRuntime;
 runtime?.waitUntil(task);
};
Deno.serve(createProgramHandler({gate,programme,alerts,notify}));
