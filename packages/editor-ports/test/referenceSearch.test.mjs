import assert from 'node:assert/strict';
import {test} from 'node:test';
import {referenceScore} from '../dist/index.js';

test('Reference matching ranks exact titles, initials, partial words and tags',()=>{
 assert.equal(referenceScore('Five mornings','Five mornings'),0);
 assert.equal(referenceScore('fv mrn','Five mornings'),5);
 assert.equal(referenceScore('ㅂㄷ','바다 여행'),3);
 assert.equal(referenceScore('여행 바다','바다 여행'),4);
 assert.equal(referenceScore('weather','Five mornings','Weather chart'),4);
 assert.equal(referenceScore('unrelated','Five mornings'),Infinity);
});

import {parseReferenceTrigger} from '../dist/index.js';
test('reference triggers preserve the full typed range including spaces',()=>{
 for(const [scope,kind] of Object.entries({page:'document',asset:'asset',task:'task',thread:'thread'})){
  const before='Keep [[done]] then ';
  assert.deepEqual(parseReferenceTrigger(before+'[['+scope+': 회의  자료\u00a0정리 '),{start:before.length,text:'회의 자료 정리',kind});
 }
 assert.equal(referenceScore('회의자료 정리','회의 자료정리'),0);
 assert.equal(referenceScore('자료 회의','회의자료 정리'),4);
 assert.equal(parseReferenceTrigger('[[two words ').text,'two words');
 for(const input of ['[[done]]','[[a\nb','[[a]','\\[[literal','ordinary words'])assert.equal(parseReferenceTrigger(input),null);
});
