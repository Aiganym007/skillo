import assert from 'node:assert/strict';
import test from 'node:test';
import { badgeText, filterChats, mergeMessages, messageLength, totalUnread, validMessage } from '../src/services/chatLogic.ts';

const message = (id, number, change, body) => ({ id, message_no: number, change_no: change, body });
test('deduplicates acknowledged messages and Realtime deltas, never overwrites newer edits', () => {
  const a = message('a', 1, 1, 'Hello');
  const b = message('b', 2, 2, 'World');
  assert.deepEqual(mergeMessages([b], [a, b]), [a, b]);
  const edited = message('a', 1, 3, 'Edited');
  assert.deepEqual(mergeMessages([edited,b], [a]), [edited,b]);
  const tombstone = { ...edited, change_no: 4, body: null, deleted_at: '2026-12-19T00:00:00Z' };
  assert.deepEqual(mergeMessages([edited,b], [tombstone]), [tombstone,b]);
});
test('Unicode length and whitespace validation', () => {
  assert.equal(messageLength('🌟'.repeat(4000)), 4000);
  assert.equal(validMessage('🌟'.repeat(4000)), true);
  assert.equal(validMessage('🌟'.repeat(4001)), false);
  assert.equal(validMessage(' \t\n  '), false);
  assert.equal(validMessage('hello\nәлем'), true);
});
test('conversation search, recent order and unread badge cap', () => {
  const chats = [{ id:'a',peer:{name:'Dana'},lastBody:'Python',lastAt:'2026-12-18T00:00:00Z',unread:99 },
    { id:'b',peer:{name:'Айдана'},lastBody:'Сәлем',lastAt:'2026-12-19T00:00:00Z',unread:2 }];
  assert.deepEqual(filterChats(chats,'').map(chat=>chat.id),['b','a']);
  assert.deepEqual(filterChats(chats,'АЙДАНА').map(chat=>chat.id),['b']);
  assert.deepEqual(filterChats(chats,'python').map(chat=>chat.id),['a']);
  assert.equal(totalUnread(chats),101);
  assert.equal(badgeText(101),'99+');
  assert.equal(badgeText(99),'99');
});
