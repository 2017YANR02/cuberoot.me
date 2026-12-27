import {expect,it} from 'vitest';
import {dataTurn} from '../src/utils/site_assistant_data_turn.js';
import {advanceResourceRead} from '@cuberoot/shared/site-assistant';

const active={kind:'podium',id:'Spring2025',event:'222',limit:3} as const;
const query=(question:string,resource?:Parameters<typeof dataTurn>[0]['resource'])=>
  dataTurn({question,resource,prior:active,year:2026,history:[]});

it('composes field, placement, speech act and order without changing data identity',()=>{
  for(const action of ['麻烦帮我确认一下','再查一遍','请单独看下']){
    for(const noun of ['金字塔冠军','四阶冠军']){
      for(const q of [action+noun,noun+'，'+action]){
        expect(query(q)).toMatchObject({kind:'podium',intent:{event:noun.startsWith('金')?'pyram':'444',id:'Spring2025',limit:1}});
      }
    }
  }
});

it('only inherits from the last committed subject and preserves an unknown restriction',()=>{
  const order=advanceResourceRead('我的苹果订阅')!;
  expect(order).toBeDefined();
  expect(query('周期，再帮我核对一下',order)).toMatchObject({kind:'resource',plan:{path:order.path,detail:'订阅周期'}});
  expect(query('四阶冠军',order)?.kind).not.toBe('podium');
  for(const q of ['她的周期，查一下','上个月的周期，再确认一下','删除我的订阅','别查我的苹果订阅'])expect(query(q,order)?.kind).not.toBe('resource');
  for(const q of ['不看三阶冠军','Spring2025 与 Fall2025 谁是三阶冠军','上个月四阶冠军','换个话题，二阶冠军'])expect(query(q)?.kind).not.toBe('podium');
});
