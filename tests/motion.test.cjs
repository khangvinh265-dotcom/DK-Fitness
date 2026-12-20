const test=require('node:test');
const assert=require('node:assert/strict');
let step;
const ctx=new Proxy({},{get:()=>()=>ctx});
const els={};
global.document={createElement:()=>({addEventListener(){}}),querySelectorAll:()=>[],querySelector:key=>els[key]??={
  appendChild(){},addEventListener(){}, classList:ctx, getContext:()=>ctx,getClientRects:()=>[],style:{},dataset:{}
}};
global.getComputedStyle=()=>({backgroundColor:'#112233'});
global.ResizeObserver=global.IntersectionObserver=global.MutationObserver=class{observe(){}};
global.requestAnimationFrame=f=>{step=f};
global.cancelAnimationFrame=()=>{};
global.THREE={...require('../assets/vendor/three.min.js'),WebGLRenderer:class{shadowMap={}; setPixelRatio(){} render(){}},PMREMGenerator:class{compileEquirectangularShader(){} fromScene(){return {}} dispose(){}}};
global.window={THREE};
require('../assets/js/data.js');
require('../assets/js/exercise-library.js');
require('../assets/js/mannequin3d-pro.js');
require('../assets/js/ai-coach.js');
const {EX,MUS}=window.FITNHA_DATA;
const EXM=Object.fromEntries(EX.map(e=>[e.id,e]));
const E=window.createMannequin3D({MUS,EXM});
const ai=window.createAICoach({EX,EXM,E,S:{aiHist:[]}});

async function simulate(id,transform,ms=14500){
  const coach=window.createAICoach({EX,EXM,S:{aiHist:[]},E:{...E,motion(id,front){
    const project=E.motion(id,front);
    return seconds=>transform(project(seconds),seconds);
  }}});
  coach.setEx(id);
  await coach.start(true);
  const now=performance.now();
  for(let t=0;t<ms;t+=50) step(now+t);
  const state=coach.state();
  coach.stop(false);
  return state;
}
test('all exercises have a 3D clip and a matching camera mode',()=>{
  for(const e of EX){
    assert.equal(ai.camSupport(e.id),e.kind==='time'?'hold':'reps',e.id);
    E.setEx(e.id);
    assert.ok(E.motion(e.id,false)(0)[11],e.id);
  }
});
for(const {id,kind} of EX.filter(e=>e.calisthenicsVariant)){
  test(id+' counts complete cycles or seconds in the projected 3D demo',async()=>{
    const s=await simulate(id,points=>points);
    assert.equal(s.gate,'active');
    if(kind==='time'){
      assert.ok(s.holdSec>10);
      assert.equal(s.reps,0);
    }else{
      assert.equal(s.reps,2);
      assert.equal(s.goodReps,2);
    }
  });
}
test('a missing arm prevents bilateral analysis',async()=>{
  const s=await simulate('archer_pushup',lm=>{
    lm[16].visibility=.1;
    return lm;
  });
  assert.equal(s.gate,'scan');
  assert.equal(s.reps,0);
});
test('lowering both legs pauses the hollow hold timer',async()=>{
  const s=await simulate('hollow_hold',(lm,t)=>{
    if(t>2) for(const i of [27,28]) lm[i].y=lm[i-4].y;
    return lm;
  });
  assert.ok(s.holdSec>2 && s.holdSec<3);
  assert.match(s.feedback,/Nhấc vai/);
});
test('occlusion during a repetition cancels partial movement',async()=>{
  const s=await simulate('staggered_pushup',(lm,t)=>{
    if(t>1.6 && t<2.3) for(const i of [11,12]) lm[i].visibility=.05;
    return lm;
  },9600);
  assert.equal(s.reps,0);
});
