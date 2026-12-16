// The recordings are held by the listener. Only cue points and their fingerprint
// belong to the app. Never fetch the compilation or retain the owner's files.
export const personalAlbum={
  "sha": "ff5bc4fcfbabcca5a425fa5ea41309633f25596a97097d60a6fb5aed1274e6ed",
  "size": 20354509,
  "tracks": [
    {
      "id": "hayat",
      "title": "Al Hayat",
      "artist": "Ahmed Al Muqit",
      "start": 0,
      "length": 4215223,
      "duration": 351
    },
    {
      "id": "madeena",
      "title": "Al Madeena",
      "artist": "",
      "start": 4215223,
      "length": 2791445,
      "duration": 233
    },
    {
      "id": "farhat",
      "title": "Farhat al amr",
      "artist": "Anas Dosari",
      "note": "Голосовая метка на 0:44",
      "start": 7006668,
      "length": 1969215,
      "duration": 164
    },
    {
      "id": "arrows",
      "title": "Arrows of Yesterday",
      "artist": "Castillo Nasheeds",
      "note": "Гром, дождь и протяжный фон",
      "start": 8975883,
      "length": 2313404,
      "duration": 193
    },
    {
      "id": "eid",
      "title": "Beats of Happiness",
      "artist": "Eid Nasheed",
      "note": "Мелодический фон и ритм",
      "start": 11289287,
      "length": 2441300,
      "duration": 203
    },
    {
      "id": "hoor",
      "title": "Hoor al Ayn",
      "artist": "",
      "note": "Повтор куплета о войне",
      "start": 13730587,
      "length": 2233156,
      "duration": 186
    },
    {
      "id": "ilahi",
      "title": "Ya Ilahi",
      "artist": "Ishaq Ayubi",
      "note": "Ритм похож на инструментальный",
      "start": 15963743,
      "length": 3091122,
      "duration": 258
    },
    {
      "id": "protection",
      "title": "I Seek Protection",
      "artist": "Muhammad Al-Muqit",
      "start": 19054865,
      "length": 1299644,
      "duration": 108
    }
  ]
};
export async function unpackAlbum(file,crypto){
 if(file.size!==personalAlbum.size||!file.arrayBuffer||!crypto?.subtle)return null;
 const sum=new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer()));
 if(Array.from(sum,b=>b.toString(16).padStart(2,'0')).join('')!==personalAlbum.sha)return null;
 return personalAlbum.tracks.map(t=>({...t,kind:'vocal',enabled:!t.note,file:file.slice(t.start,t.start+t.length,'audio/mpeg')}));
}

export function paintPersonalList(host,items,labels){
 const doc=host.ownerDocument;
 host.replaceChildren();
 host.hidden=!items.length;
 if(!items.length)return;
 const head=doc.createElement('header');
 head.innerHTML='<strong>'+labels.personal+'</strong><span>'+labels.program+'</span>';
 host.append(head);
 for(const [i,t] of items.entries()){
  const row=doc.createElement('div'),button=doc.createElement('button'),check=doc.createElement('input');
  button.type='button';button.dataset.auditionLocal=i;
  button.innerHTML='<i aria-hidden="true"></i><span><bdi></bdi><small></small></span><time dir="ltr"></time>';
  button.querySelector('bdi').textContent=t.title;
  button.querySelector('small').textContent=t.artist;
  button.querySelector('time').textContent=Math.floor(t.duration/60)+':'+String(t.duration%60).padStart(2,'0');
  if(t.note){
   const note=doc.createElement('small');note.lang='ru';note.className='rs-note';note.textContent=t.note;
   button.querySelector('span').append(note);
  }
  check.type='checkbox';check.checked=t.enabled;check.dataset.includeLocal=i;
  check.setAttribute('aria-label',labels.programText+' · '+t.title);
  row.append(button,check);host.append(row);
 }
}
