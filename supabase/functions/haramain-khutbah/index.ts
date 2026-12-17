import {makeHandler} from './core.mjs';
// Public catalogue only. Use the same publishable client key as SALAH.
const handler=makeHandler();
Deno.serve((req:Request)=>{
 if(req.method!=='OPTIONS'&&req.headers.get('apikey')!=='sb_publishable_D2OGfXHyZCN_DQJpR9LTNg_mOD03jnR')
  return Response.json({error:'client'},{status:401,headers:{'Access-Control-Allow-Origin':'*','Cache-Control':'no-store'}});
 return handler(req);
});
