const plain=(text:string)=>text.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();

/** Every word must appear; case and Serbian diacritics are ignored, and đ matches both "dj" and "d". */
export function matchesTextSearch(query:string,...values:string[]){
 const source=values.join(' ');
 const text=plain(source.replace(/[đĐ]/g,'dj'))+'\n'+plain(source.replace(/[đĐ]/g,'d'));
 return plain(query.replace(/[đĐ]/g,'dj')).trim().split(/\s+/).every(word=>text.includes(word));
}
