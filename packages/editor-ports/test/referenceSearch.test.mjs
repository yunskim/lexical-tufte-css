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
