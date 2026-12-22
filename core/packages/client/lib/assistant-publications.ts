// Only enrich existing public entries. Excluded/noindex routes must stay absent.
import {createHash} from 'node:crypto';
import {parseHTML} from 'linkedom';
import posts from '../app/[lang]/regulation/_data/posts.json';

const articles = new Map(posts.map(post=>['/regulation/post/'+post.id,post]));
const bodies = new Map<string,string>();

export function publicArticle(page:{href:string;lang:string}) {
  const post=articles.get(page.href);
  const lang=page.lang;
  if(!post || (lang!=='zh' && lang!=='en'))return;
  const key=lang+page.href;
  let text=bodies.get(key);
  if(text===undefined){
    const {document}=parseHTML('<html><body>'+post.html[lang]+'</body></html>');
    document.querySelectorAll('script,style,form,nav,[hidden],[aria-hidden="true"]').forEach(n=>n.remove());
    document.querySelectorAll('p,li,tr,h1,h2,h3,h4').forEach(n=>n.appendChild(document.createTextNode('\n\n')));
    text=(document.body.textContent??'').replace(/[^\S\n]+/g,' ').replace(/\n{3,}/g,'\n\n').trim().slice(0,60000);
    bodies.set(key,text);
  }
  return {title:post.title[lang],sourceType:'reference' as const,sourceUpdated:post.date,
    sourceVersion:createHash('sha256').update(text).digest('hex'),text};
}
