const test = require('node:test');
const assert = require('node:assert/strict');
global.window = {};
require('../assets/js/data.js');
require('../assets/js/exercise-aliases.js');
require('../assets/js/exercise-library.js');
const { EX } = window.FITNHA_DATA;
const { list, primary, secondary, regions } = window.DK_EXERCISE_LIBRARY;
const ids = (mode, filter, query = '') => list(mode,filter,query).map(e => e.id);
test('catalogue aliases only resolve to existing DK exercises',()=>{
  const records = require('../reference/movekit/exercises.json');
  assert.equal(new Set(records.map(e=>e.slug)).size,697);
  assert.ok(records.every(e=>!e.preview && !e.poster));
  for(const [id,names] of Object.entries(window.DK_SEARCH_NAMES)){
    for(const name of names) assert.ok(ids('all','all',name).includes(id),name);
  }
  assert.equal(ids('gym','all','Angled Leg Press')[0],'leg_press');
  assert.equal(ids('all','lats','Front Lat Pulldown')[0],'lat_pulldown');
  assert.equal(ids('all','all','Press-Up')[0],'pushup');
});

test('existing exercise IDs remain unique and 24 interactive entries are added', () => {
  assert.equal(new Set(ids('all','all')).size,86);
  const added=EX.filter(e=>e.calisthenicsVariant);
  assert.equal(added.length,24);
  for (const e of added) {
    assert.equal(e.mode,'calisthenics');
    assert.ok(e.name && e.en && e.steps.length >= 2 && e.err.length && e.base.length === 3);
    assert.ok([1,2,3].includes(e.lvl));
  }
});
test('split filters include primary targets, never just secondary muscles', () => {
  for (const key of Object.keys(regions)) {
    assert.ok(ids('all',key).length > 0);
    for (const e of EX) {
      assert.equal(ids('all',key).includes(e.id),primary(e).includes(key));
      if (secondary(e).includes(key)) assert.ok(!ids('all',key).includes(e.id));
    }
  }
  assert.ok(ids('calisthenics','chest_upper').includes('feet_elevated_pushup'));
  assert.ok(ids('calisthenics','chest_mid').includes('pushup'));
  assert.ok(ids('calisthenics','chest_lower').includes('dips'));
  assert.ok(ids('calisthenics','lats').includes('pullup'));
  assert.ok(!ids('calisthenics','traps').includes('pullup'));
  assert.ok(ids('calisthenics','traps').includes('inverted_row'));
  assert.ok(!ids('calisthenics','lats').includes('inverted_row'));
});
test('Vietnamese with and without diacritics, English, aliases and filters', () => {
  for (const q of ['Kéo người ngang','keo nguoi ngang','Inverted Row','Australian Pull-up','invertedrow']) {
    assert.equal(ids('all','all',q)[0],'inverted_row');
  }
  assert.equal(ids('all','lats','Pull-up')[0],'pullup');
  assert.deepEqual(ids('calisthenics','traps','Australian Pull-up'),['inverted_row']);
  assert.deepEqual(ids('all','all','a result that does not exist'),[]);
  assert.deepEqual(ids('all','all','---'),ids('all','all'));
});
