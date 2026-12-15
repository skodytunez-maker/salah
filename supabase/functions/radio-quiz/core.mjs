const sites=new Set(['https://skodytunez-maker.github.io','capacitor://localhost','http://localhost','https://localhost']);
const questions=[
 ['Сколько сур в Коране?',['110','114','120','124'],1],
 ['На сколько джузов разделён Коран?',['20','25','28','30'],3],
 ['Как называется первая сура Корана?',['Аль-Фатиха','Ан-Нас','Аль-Бакара','Аль-Ихляс'],0],
 ['Как называется последняя сура Корана?',['Аль-Фаляк','Аль-Ихляс','Ан-Нас','Аль-Каусар'],2],
 ['Сколько аятов в суре «Аль-Каусар»?',['2','3','4','5'],1]
];
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
export function project(state){
 const {phase,round,mine={},...rest}=state;
 if(phase==='idle'||phase==='waiting')return {...rest,phase};
 let score=0;
 const closed=phase==='question'?round:round+1;
 for(let i=0;i<closed;i++)if(mine[i]===questions[i][2])score++;
 if(phase==='finished')return {...rest,phase,score};
 const [text,options,correct]=questions[round];
 return {...rest,phase,round,text,options,score,choice:mine[round]??null,...(phase==='reveal'?{correct}:{})};
}
export function createQuizHandler({gate,play}){
 return async req=>{
  const origin=req.headers.get('origin')||'';
  if(!sites.has(origin))return new Response(null,{status:403});
  const headers={'access-control-allow-origin':origin,'vary':'Origin','access-control-allow-methods':'POST, OPTIONS',
   'access-control-allow-headers':'apikey, authorization, content-type','cache-control':'no-store','content-type':'application/json'};
  const reply=(status,data={})=>new Response(JSON.stringify(data),{status,headers});
  if(req.method==='OPTIONS')return new Response(null,{headers,status:204});
  if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return reply(400);
  let b;
  try{
   const reader=req.body.getReader(),decoder=new TextDecoder();let bytes=0,body='';
   for(;;){const {done,value}=await reader.read();if(done)break;
    if((bytes+=value.length)>768){await reader.cancel();return reply(413);}
    body+=decoder.decode(value,{stream:true});
   }
   b=JSON.parse(body+decoder.decode());
  }catch{return reply(400);}
  if(!b||!['start','stop','state','answer'].includes(b.action)||typeof b.player!=='string'||!uuid.test(b.player)||
   Object.keys(b).some(k=>!['action','player','game','round','choice'].includes(k))||
   (b.game!=null&&(typeof b.game!=='string'||!uuid.test(b.game)))||
   (b.action==='stop'&&!b.game)||
   (b.action==='answer'&&(!b.game||!Number.isInteger(b.round)||b.round<0||b.round>4||
    !Number.isInteger(b.choice)||b.choice<0||b.choice>3)))return reply(400);
  try{
   if(b.action==='start'||b.action==='stop'){
    const auth=req.headers.get('authorization')||'';
    if(!/^Bearer [A-Za-z0-9._-]{16,8192}$/.test(auth))return reply(403);
    const actor=await gate(auth,origin);
    if(!actor||actor.mfaRequired!==false||!(actor.owner===true&&actor.role==='owner'||actor.owner===false&&actor.role==='admin'))return reply(403);
   }
   const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode((b.game||'')+':'+b.player.toLowerCase()));
   const participant=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
   const vote=b.action==='answer';
   const state=await play(b.action,b.game??null,vote?b.round:null,vote?b.choice:null,participant);
   return state.conflict?reply(409):reply(200,project(state));
  }catch{return reply(503);}
 };
}
