import postgres from 'npm:postgres@3.4.9';
import {createTogetherHandler} from './core.mjs';
const sql=postgres(Deno.env.get('SUPABASE_DB_URL')!,{max:1,prepare:false,idle_timeout:20,connect_timeout:5});
Deno.serve(createTogetherHandler({sql,url:Deno.env.get('SUPABASE_URL')!,key:Deno.env.get('SUPABASE_ANON_KEY')!}));
