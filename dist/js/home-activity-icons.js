const paths={
 count:'<path d="M4 14v-3a8 8 0 0 1 16 0v3M4 12h3v8H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 1-2Zm16 0h-3v8h2a2 2 0 0 0 2-2v-4a2 2 0 0 0-1-2Z"/>',
 readers:'<path d="M12 5C9 3 6 3 3 4v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v15"/>',
 dhikr:'<circle cx="12" cy="4" r="2"/><circle cx="6" cy="7" r="2"/><circle cx="5" cy="13" r="2"/><circle cx="9" cy="18" r="2"/><circle cx="15" cy="18" r="2"/><circle cx="19" cy="13" r="2"/><circle cx="18" cy="7" r="2"/><path d="M12 6v9m0 0-2 7m2-7 2 7"/>'
};
const dayPaths={
 count:'<path d="M2.8 15v-3.2a9.2 9.2 0 0 1 18.4 0V15" stroke-width="2.1"/><g fill="currentColor" stroke="none"><rect x="1.7" y="11.6" width="6.4" height="9.6" rx="2.6"/><rect x="15.9" y="11.6" width="6.4" height="9.6" rx="2.6"/></g><path class="activity-accent" d="M10 15v2m2-4v6m2-4v2" stroke-width="1.35"/>',
 readers:'<path d="M2 5Q7 3 12 6Q17 3 22 5V19Q17 17 12 20Q7 17 2 19Z" fill="currentColor" fill-opacity=".2"/><path d="M12 6v14M5 9q2-.5 4 .3M5 12q2-.5 4 .3"/><path class="activity-accent" d="M16 5v8l1.8-1.6 1.8 1.6V4.5Z" fill="currentColor" stroke="none"/>',
 dhikr:'<g fill="currentColor" stroke="none">'+[[12,3],[7.5,4.6],[4.9,8.5],[5.3,13.2],[8,17],[16,17],[18.7,13.2],[19.1,8.5],[16.5,4.6]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="1.95"/>').join('')+'</g><path class="activity-accent" d="M12 17v2m0 0-2 3m2-3 2 3" stroke-width="2.3"/>'
};
export const homeActivityIcon=kind=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><g class="activity-default">'+(paths[kind]||'')+'</g><g class="activity-day" display="none">'+(dayPaths[kind]||'')+'</g></svg>';
