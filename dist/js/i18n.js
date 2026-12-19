import{createTranslator,translateUiElements}from './i18n-core.js';
import ru from './i18n-runtime/ru.js';
import{UI_LANGUAGE_CODES}from './interface-languages.js';
// The main shell opts in. Standalone consumers keep the synchronous all-language API.
export const selectedOnly=globalThis.document?.documentElement?.dataset?.catalogues==='selected';
const translator=createTranslator(selectedOnly?{ru}:(await import('./i18n-catalogues.js')).UI_CATALOGUES);
const pending=new Map(),failures=new Map();
export const languageReady=code=>translator.hasLanguage(code);
export function prepareLanguage(code){
 if(!UI_LANGUAGE_CODES.includes(code))return Promise.reject(Error('invalid_language'));
 if(languageReady(code))return Promise.resolve();
 if(!pending.has(code)){
  // A failed module URL can remain rejected for the life of the web view.
  const retries=failures.get(code)||0;
  const task=import('./i18n-runtime/'+code+'.js'+(retries?'?retry='+retries:''))
   .then(({default:catalogue})=>translator.addCatalogue(code,catalogue))
   .catch(error=>{failures.set(code,retries+1);throw error;})
   .finally(()=>pending.delete(code));
  pending.set(code,task);
 }
 return pending.get(code);
}
export const t=(key,parameters)=>translator.t(key,parameters);
export const getLanguage=()=>translator.getLanguage();
export const getLocale=()=>translator.getLocale();
export const getDirection=()=>translator.getDirection();
export const setInterfaceLanguage=code=>translator.setLanguage(code);
export const subscribeLanguage=listener=>translator.subscribe(listener);
export const translateUi=root=>translateUiElements(root,translator);
