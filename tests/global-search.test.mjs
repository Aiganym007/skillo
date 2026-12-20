import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanQuery, highlightParts, searchUrl, parseSearchTab, meetupSearchParams, readRecentSearches, saveRecentSearch, clearRecentSearches, recentSearchKey, SEARCH_DEBOUNCE_MS } from '../src/services/globalSearch.ts';
import { skillAliasGroups } from '../src/data/searchAliases.ts';

test('Unicode search normalization, length bounds and URL encoding', () => {
  assert.equal(cleanQuery('  ＰＹＴＨＯＮ\t КБТУ  '), 'python кбту');
  assert.equal([...cleanQuery('✨'.repeat(150))].length,120);
  assert.equal(parseSearchTab('messages'),'all');
  assert.equal(parseSearchTab('students'),'students');
  const url=new URL(searchUrl('', 'all', 'c++','C++'),'https://example.invalid');
  assert.equal(url.searchParams.get('skill'),'c++');
  assert.equal(url.searchParams.get('label'),'C++');
  assert.equal(SEARCH_DEBOUNCE_MS,300);
});
test('safe literal highlights preserve original Unicode and punctuation', () => {
  const raw='Ағылшын  тілі <script> PYTHON Ｐｙｔｈｏｎ';
  const parts=highlightParts(raw,'ағылшын тілі Python');
  assert.equal(parts.map(p=>p.text).join(''),raw);
  assert.deepEqual(parts.filter(p=>p.match).map(p=>p.text),['Ағылшын','тілі','PYTHON','Ｐｙｔｈｏｎ']);
  assert.equal(highlightParts(raw,'ағылшын тілі').filter(p=>p.match)[0].text,'Ағылшын  тілі');
  assert.deepEqual(highlightParts('C++ vs C#','C++').filter(p=>p.match).map(p=>p.text),['C++']);
  assert.equal(highlightParts('<script>','script').map(p=>p.text).join(''),'<script>');
  assert.equal(highlightParts('Cafe\u0301','CAFÉ').filter(p=>p.match)[0].text,'Cafe\u0301');
});
test('recent search history is bounded, deduplicated, and account scoped', () => {
  const map=new Map(); const storage={getItem:key=>map.get(key),setItem:(key,value)=>map.set(key,value),removeItem:key=>map.delete(key)};
  saveRecentSearch(storage,'a','Python'); saveRecentSearch(storage,'a','  PYTHON  '); saveRecentSearch(storage,'b','English');
  assert.deepEqual(readRecentSearches(storage,'a'),['PYTHON']);
  assert.deepEqual(readRecentSearches(storage,'b'),['English']);
  for(let i=0;i<10;i++)saveRecentSearch(storage,'a','topic '+i);
  assert.equal(readRecentSearches(storage,'a').length,8);
  clearRecentSearches(storage,'a');assert.deepEqual(readRecentSearches(storage,'a'),[]);assert.deepEqual(readRecentSearches(storage,'b'),['English']);
  map.set(recentSearchKey('a'),'{broken');assert.deepEqual(readRecentSearches(storage,'a'),[]);
});
test('date filter uses local midnight and an exclusive next-day boundary', () => {
  const params=meetupSearchParams({date:'2026-12-20',category:'Tech',format:'online',capacity:true});
  assert.equal(new Date(params.from).getHours(),0);assert.equal(new Date(params.until).getDate(),21);assert.equal(params.category,'Tech');
  assert.equal(meetupSearchParams({date:'',category:'',format:'',capacity:false}).from,undefined);
});
test('curated skill aliases have unique normalized keys and preserve Java versus JavaScript', () => {
  const aliases=new Map();
  for(const group of skillAliasGroups)for(const value of group){const key=cleanQuery(value);assert.ok(!aliases.has(key)||aliases.get(key)===group[0]);aliases.set(key,group[0]);}
  assert.equal(aliases.get('java'),'Java');assert.equal(aliases.get('javascript'),'JavaScript');assert.equal(aliases.get('ағылшын тілі'),'English');
});
