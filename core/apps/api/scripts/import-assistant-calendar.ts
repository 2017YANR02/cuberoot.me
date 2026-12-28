/** Install one complete, dated calendar from a published stats directory. */
import {readFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {saveCalendar,validateCalendar} from '../src/utils/site_assistant_calendar.js';

const [input,date,output]=process.argv.slice(2);
if(!input||!date||!output)throw Error('Expected <snapshot dir> <YYYY-MM-DD> <calendar dir>');
const [past,upcoming,names,countries]=await Promise.all(
  ['all_past_comps','all_upcoming_comps','comp_names_zh','countries'].map(async file=>
    JSON.parse(await readFile(join(input,file+'.json'),'utf8'))));
const calendar=validateCalendar({past,upcoming,names,countries},date);
if(past.length<10000||!upcoming.length||countries.length<150||Object.keys(names).length<100)throw Error('Incomplete calendar');
await saveCalendar(resolve(output),calendar);
console.log({date,competitions:calendar.index.size,names:Object.keys(names).length,countries:countries.length});
