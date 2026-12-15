import postgres from 'npm:postgres@3.4.9';
import {createQuizHandler} from './core.mjs';
const sql=postgres(Deno.env.get('SUPABASE_DB_URL')!,{max:2,prepare:false,idle_timeout:15,connect_timeout:6});
const gate=async(authorization:string,origin:string)=>{
 const response=await fetch('https://kbltwszfvphgbxdbczsb.supabase.co/functions/v1/staff-cabinet',{
  method:'POST',headers:{authorization,origin,'Content-Type':'application/json',apikey:'sb_publishable_D2OGfXHyZCN_DQJpR9LTNg_mOD03jnR'},
  body:JSON.stringify({action:'gate',args:{}}),redirect:'error',signal:AbortSignal.timeout(6000)
 });
 return response.ok?(await response.json()).data:null;
};
const play=async(cmd:string,game:string|null,idx:number|null,pick:number|null,who:string)=>{
 const rows=await sql`select salah_radio_private.play(${cmd},${game}::uuid,${idx}::int,${pick}::int,${who}) as result`;
 return rows[0].result;
};
Deno.serve(createQuizHandler({gate,play}));
