'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
global.window = {};
for (const file of ['data','exercise-library','planner']) require('../assets/js/'+file+'.js');
const exercises = window.FITNHA_DATA.EX;
const book = Object.fromEntries(exercises.map(e=>[e.id,e]));
const plan = window.createDKPlanner(exercises);

test('Rest and alternating muscle groups for every available weekday combination',()=>{
  for(let mask=1;mask<127;mask++) for(const lvl of [0,1,2]){
    const days=[0,1,2,3,4,5,6].filter(d=>mask&(1<<d));
    const types=plan.split({days,lvl});
    const load=types.filter(t=>t!=='R').length;
    assert.equal(types.length,days.length);
    assert.ok(load>=Math.min(2,days.length)&&load<=(lvl?4:3));
    days.forEach((d,i)=>{
      const j=days.indexOf((d+1)%7);
      if(j<0 || types[i]==='R' || types[j]==='R')return;
      assert.ok(['UL','LU'].includes(types[i]+types[j]),days+' '+types);
    });
  }
});

test('Hybrid alternates strength sessions regardless of light days',()=>{
  for(let days=2;days<=6;days++) for(const lvl of [0,1,2]){
    const cfg={days,lvl,mode:'hybrid'};
    let visit=0;
    plan.split(cfg).forEach((t,j)=>{
      const s=plan.session(cfg,j);
      if(t==='R')return;
      assert.equal(s.location,visit++%2?'Tại nhà':'Phòng gym');
      if(s.location==='Tại nhà')assert.ok(!s.items.some(it=>/press|cable|machine/.test(it.id)));
    });
  }
});

test('All presets fit their time limit and respect ability, equipment and progression',()=>{
  for(const mode of ['calisthenics','gym','hybrid']) for(const goal of ['mus','fat','end'])
  for(const lvl of [0,1,2]) for(const days of [1,2,3,4,5,6]) for(const mins of [20,30,45,60,75,90])
  for(const variant of [0,1]) for(let j=0;j<days;j++){
    const cfg={mode,goal,lvl,days,mins,variant,increase:true};
    let previous;
    for(const w of [0,1,2,3]){
      const s=plan.session(cfg,j,w), ids=s.items.map(it=>it.id);
      assert.equal(new Set(ids).size,ids.length);
      assert.ok(ids.length>=3&&s.secs<=mins*60&&s.metSeconds>0);
      assert.equal(s.steps[0].secs,300);
      assert.equal(s.steps.at(-1).ph,'cool');
      assert.equal(s.steps.at(-1).secs,120);
      let seconds=0;
      for(const step of s.steps){
        if(step.id&&step.id!=='stand'){
          assert.ok(book[step.id].lvl<=lvl+1&&!book[step.id].guideOnly);
          assert.ok(!['inverted_row','pullup','chinup'].includes(step.id));
        }
        seconds+=step.secs||step.loops*book[step.id].tempo.split('-').map(Number).reduce((a,b)=>a+b);
      }
      assert.equal(seconds,s.secs);
      s.items.forEach((it,k)=>{
        assert.ok(it.v>0&&it.sets<=(lvl===0?2:3));
        if(!previous)return;
        const prev=previous.items[k];
        assert.equal(it.id,prev.id);
        if(w===3){
          assert.equal(it.sets,1);
          assert.ok(it.v<=prev.v);
        }else{
          assert.equal(it.sets,prev.sets);
          assert.ok(it.v>=prev.v && it.v-prev.v<=(it.kind==='time'?5:1));
        }
      });
      if(w===3) assert.ok(s.secs<previous.secs);
      previous=s;
    }
  }
});

test('Long sessions preserve time selection and keep additional walking optional',()=>{
  for(const mins of [75,90]){
    assert.equal(plan.normalize({mins:String(mins)}).mins,mins);
    const s=plan.session({mins},0);
    assert.equal(s.items.at(-1).id,'stand');
    assert.equal(s.items.at(-1).v,(mins-60)*60);
    assert.ok(!plan.session({mins},0,3).items.some(it=>it.id==='stand'));
  }
});

test('Easy sessions, gear limits and elective increases',()=>{
  const cfg={days:[0,2,4],gear:'full',mins:45};
  const first=plan.session(cfg,0);
  assert.ok(first.items.some(it=>it.id==='inverted_row'));
  assert.ok(!first.items.some(it=>['chinup','pullup'].includes(it.id)));
  assert.deepEqual(plan.session(cfg,0,2).items,first.items);
  assert.ok(plan.session({...cfg,increase:true},0,2).secs>first.secs);
  assert.deepEqual(plan.session(cfg,0,1,true).items,plan.session(cfg,0,3).items);
  assert.ok(plan.session({...cfg,gear:'bar',lvl:2},0).items.every(it=>!['chinup','pullup'].includes(it.id)));
  assert.deepEqual(plan.normalize({days:[9,4,4,-1,0]}).days,[0,4]);
});
test('Swaps stay in their slot and preserve the remaining exercises',()=>{
  const cfg={days:3,mins:20};
  const before=plan.session(cfg,0);
  const next=plan.alternative(cfg,0,0,0);
  assert.ok(next&&next!==before.items[0].id);
  const after=plan.session({...cfg,swaps:{'0.0':next}},0);
  assert.equal(after.items[0].slot,before.items[0].slot);
  assert.deepEqual(after.items.map(it=>it.id),[next,...before.items.slice(1).map(it=>it.id)]);
  assert.deepEqual(plan.session({...cfg,swaps:{'0.0':'pullup'}},0),before);
});

test('At home with dumbbells, no machines, barbell, rack or bench are required',()=>{
 const available=new Set(['goblet_squat','rear_delt_fly','lateral_raise','ohp','hammer_curl','bicep_curl']);
 for(const lvl of [0,1,2])for(const variant of [0,1])for(const days of [2,3,4,6]){
  const cfg={gear:'db',days,lvl,variant,mins:90};
  const sessions=plan.split(cfg).map((_,i)=>plan.session(cfg,i));
  assert.equal(plan.normalize(cfg).gear,'db');
  assert.ok(sessions.some(s=>s.items.some(it=>available.has(it.id))));
  for(const s of sessions)for(const {id} of s.items){
    if(id==='stand')continue;
    assert.ok(book[id].mode!=='gym'||available.has(id),id);
    assert.ok(!/pullup|inverted_row|chinup/.test(id));
  }
 }
});
