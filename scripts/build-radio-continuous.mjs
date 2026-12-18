import fs from 'node:fs/promises';
const input=await fs.readFile(new URL('../dist/js/radio-candidates.js',import.meta.url),'utf8');
const timing=await fs.readFile(new URL('../dist/js/radio-rotation.js',import.meta.url),'utf8');
const target=new URL('../supabase/functions/radio-program/day.mjs',import.meta.url);
function fragment(from,to){
 const start=input.indexOf(from),end=input.indexOf(to,start);
 if(start<0||end<=start)throw Error('Missing radio source');
 return input.slice(start,end).trimEnd();
}
const data=fragment('const dayCatalogue=','// The same clock');
// Only measured durations and reciter IDs are needed on the server.
const catalogue=JSON.parse(data.slice(data.indexOf('['),-1).replace(/,\s*\]$/,']')).map(([id,,values])=>[id,null,values]);
const result=['// Generated from radio-candidates.js. Run node scripts/build-radio-continuous.mjs.',
 timing.match(/const RADIO_OPENING_MS=.*?;/)[0],
 timing.slice(timing.indexOf('export const minuteReadings='),timing.indexOf('export function radioTimeline')).trimEnd(),
 'const dayCatalogue='+JSON.stringify(catalogue)+';',
 fragment('export function radioDayNumber','export function radioVerseLengths'),
 fragment('// BEGIN shared draw','// END shared draw'),''].join('\n');
if(process.argv.includes('--check')){
 if(await fs.readFile(target,'utf8')!==result)throw Error('Radio day planner drift');
}else await fs.writeFile(target,result);

