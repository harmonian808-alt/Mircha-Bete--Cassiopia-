import test from 'node:test';
import assert from 'node:assert/strict';
import { matches, groupAdverts } from '../build.mjs';
const base={area:'Bole',property_type:'apartment',bedrooms:2,size_m2:100,
  price_amount:50000,currency:'ETB',price_period:'monthly',floor:3,eligible:true};
test('similar adverts group once while different floors and currencies stay separate',()=>{
  assert.equal(matches(base,{...base,price_amount:52000,size_m2:103}),true);
  assert.equal(matches(base,{...base,floor:4}),false);
  assert.equal(matches(base,{...base,currency:'USD'}),false);
  assert.equal(matches(base,{...base,size_m2:null}),false);
});
test('exact links are counted and retained once, with missing fields filled',()=>{
  const rows=groupAdverts([{...base,source_url:'https://example.org/a',size_m2:null},
    {...base,source_url:'https://example.org/a'},
    {...base,source_url:'https://example.org/b',price_amount:51000}]);
  assert.equal(rows.length,1);
  assert.equal(rows[0].length,2);
  assert.equal(rows[0].find(x=>x.source_url.endsWith('/a')).input_count,2);
});
test('does not chain dissimilar adverts through a middle match',()=>{
  const rows=groupAdverts([0,1,2].map((n)=>({...base,source_url:'https://example.org/'+n,
    price_amount:50000+n*2500})));
  assert.equal(rows.length,2);
});
