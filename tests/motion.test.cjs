const test=require('node:test');
const assert=require('node:assert/strict');
let step, scene;
const ctx=new Proxy({},{get:()=>()=>ctx});
const els={};
global.document={createElement:()=>({addEventListener(){}}),querySelectorAll:()=>[],querySelector:key=>els[key]??={
  appendChild(){},addEventListener(){}, classList:ctx, getContext:()=>ctx,getClientRects:()=>[],style:{},dataset:{}
}};
global.getComputedStyle=()=>({backgroundColor:'#112233'});
global.ResizeObserver=global.IntersectionObserver=global.MutationObserver=class{observe(){}};
global.requestAnimationFrame=f=>{step=f};
global.cancelAnimationFrame=()=>{};
global.THREE={...require('../assets/vendor/three.min.js'),WebGLRenderer:class{
  shadowMap={};
  setPixelRatio(){}
  render(world){scene=world;world.updateMatrixWorld(true)}
},PMREMGenerator:class{compileEquirectangularShader(){} fromScene(){return {}} dispose(){}}};
global.window={THREE};
require('../assets/js/data.js');
require('../assets/js/exercise-library.js');
require('../assets/js/dk-stations.js');
require('../assets/js/dk-anatomy.js');
require('../assets/js/mannequin3d-pro.js');
require('../assets/js/ai-coach.js');
const {EX,MUS}=window.FITNHA_DATA;
const EXM=Object.fromEntries(EX.map(e=>[e.id,e]));
const E=window.createMannequin3D({MUS,EXM});
const ai=window.createAICoach({EX,EXM,E,S:{aiHist:[]}});
const mesh=name=>scene.getObjectByName(name);
const world=(name,...xyz)=>mesh(name).localToWorld(new THREE.Vector3(...xyz));
const near=(a,b,tolerance=.0001)=>assert.ok(Math.abs(a-b)<tolerance, a+' vs '+b);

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
test('five deformable surfaces have finite vertices and normals in all 86 motions',()=>{
  assert.equal(E.getSkin(),'anatomy');
  assert.equal(EX.length,86);
  for(const e of EX) {
    for(const t of [0,.25,.52,.83]) {
      E.setEx(e.id,{snap:true,t});
      for(const name of ['Torso','l leg','r leg','l arm','r arm']) {
        const part=mesh(name);
        assert.ok(part.visible);
        for(const key of ['position','normal']) {
          const values=part.geometry.attributes[key].array;
          for(let i=0;i<values.length;i++) if(!Number.isFinite(values[i])) assert.fail([e.id,t,name,key,i].join(' '));
        }
      }
    }
  }
});
test('anatomy and older styles toggle without leaving meshes on the wrong skeleton',()=>{
  E.setEx('leg_press');
  for(const style of ['athlete','porcelain','bronze','carbon','anatomy']){
    E.setSkin(style);
    assert.equal(mesh('Torso').visible,style==='anatomy');
    assert.equal(els['#stage'].dataset.skin,style);
    assert.ok(mesh('DK • Leg Press').visible);
  }
  E.setEx('squat');
  assert.ok(!mesh('DK • Leg Press').visible && !mesh('DK • Lat Pulldown').visible);
});
test('strict pull-up keeps a fixed grip through shoulder set, lift, hold and return',()=>{
  let bottom,previous,peak;
  const period=EXM.pullup.tempo.split('-').reduce((sum,n)=>sum+Number(n),0);
  near(period,7.47);
  for(let i=0;i<=150;i++){
    E.setEx('pullup',{snap:true,t:Math.min(i*.05/period,1)});
    const bar=world('Pull-up bar'),hip=world('lHip'),chin=world('neck',0,.072,.052);
    const sh=world('lSh'),ank=world('lAnk');
    for(const [side,sign] of [['l',1],['r',-1]]){
      const grip=world(side+'Wr',0,-.054,0);
      near(grip.x,sign*.255);near(grip.y,bar.y);near(grip.z,bar.z);
      const elbow=world(side+'El'),shoulder=world(side+'Sh');
      // Limit lateral drift on descent without pushing the elbows far forward.
      assert.ok(sign*(elbow.x-grip.x)<.015);
      assert.ok(Math.abs(elbow.z-grip.z)<.10);
      near(shoulder.distanceTo(elbow),.29);
      near(elbow.distanceTo(world(side+'Wr')),.25);
      if(i===60) assert.ok(elbow.y<shoulder.y+.025);
      if(i===0) assert.ok(shoulder.distanceTo(world(side+'Wr'))>.539);
      if(i>=69 && i<=71){
        assert.ok(shoulder.y-elbow.y>.18);
        assert.ok(Math.hypot(elbow.x-grip.x,elbow.z-grip.z)<.06);
        assert.ok(chin.y>bar.y+.03);
      }
    }
    if(!i) bottom={hip,sh,ank};
    const toe=world('lAnk',0,-.071,.13);
    assert.ok(toe.y>=0);
    if(i<=9 || i>=140) near(toe.y,0,.003);
    if(i===13){
      assert.ok(hip.y>bottom.hip.y+.008);
      near(sh.y,bottom.sh.y);
    }
    if(i===69) peak=hip.y;
    if(i>=69 && i<=71) near(hip.y,peak);
    if(i && i<=69) assert.ok(hip.y>=previous-.0001);
    if(i>71) assert.ok(hip.y<=previous+.0001);
    if(Math.abs(chin.y-bar.y)<.1) assert.ok(bar.z-chin.z>.09);
    assert.ok(Math.abs(ank.z-bottom.ank.z)<.1 && Math.abs(ank.x)<.07);
    if(i===150) near(hip.distanceTo(bottom.hip),0);
    previous=hip.y;
  }
});
test('dumbbell handles stay inside the grip and rotate with the hands',()=>{
  for(const id of ['bicep_curl','hammer_curl','lateral_raise','rear_delt_fly','db_row',
    'incline_bicep_curl','ohp','db_bench_press','incline_db_press']){
    for(let i=0;i<=24;i++){
      E.setEx(id,{snap:true,t:i/24});
      for(const side of ['l','r']){
        const name=side+'Dumbbell';
        const active=!(id==='db_row' && side==='l');
        assert.equal(mesh(name).visible,active);
        if(!active) continue;
        assert.ok(mesh(name+'Grip').visible);
        const center=world(name),shaft=world(name,1,0,0).sub(center);
        near(world(name+'Grip').distanceTo(center),0);
        near(world(side+'Wr').distanceTo(center),.054);
        near(world(name,0,.054,0).distanceTo(world(side+'Wr')),0);
        if(id==='bicep_curl') assert.ok(Math.abs(shaft.x)>.98);
        if(id==='hammer_curl') assert.ok(Math.abs(shaft.x)<.14);
        if(id==='ohp') near(shaft.y,0);
      }
    }
  }
});
test('both wrists support the same upper plate in the goblet squat',()=>{
  for(let i=0;i<=20;i++){
    E.setEx('goblet_squat',{snap:true,t:i/20});
    assert.ok(mesh('Goblet grip').visible && !mesh('lDumbbell').visible);
    for(const [side,s] of [['l',1],['r',-1]]){
      near(world('Goblet grip',.035,-s*.073,-.014).distanceTo(world(side+'Wr')),0);
    }
  }
  E.setEx('pullup');
  assert.ok(!mesh('Goblet grip').visible && !mesh('rDumbbell').visible);
});
test('bar variants keep both grips planted and limit flare through the entire cycle',()=>{
  const widths={chinup:.205,neutral_grip_pullup:.22,band_assisted_pullup:.255,
    negative_pullup:.255,scapular_pullup:.255,hanging_knee_raise:.255,
    hanging_leg_raise:.255,inverted_row:.24,high_inverted_row:.32};
  for(const [id,width] of Object.entries(widths)){
    const straight=id==='scapular_pullup'||id.startsWith('hanging_');
    const row=id.endsWith('inverted_row');
    const parallel=id==='neutral_grip_pullup';
    let min=Infinity,max=-Infinity,top=-Infinity,prev;
    for(let i=0;i<=60;i++){
      E.setEx(id,{snap:true,t:i/60});
      const bar=world('Pull-up bar');
      const hip=world('lHip');
      min=Math.min(min,hip.y);max=Math.max(max,hip.y);
      top=Math.max(top,world('neck',0,.072,.052).y-bar.y);
      for(const [side,sign] of [['l',1],['r',-1]]){
        const grip=world(side+'Wr',0,-.054,0);
        if(parallel) near(grip.distanceTo(world(sign===1?'Left parallel grip':'Right parallel grip')),0);
        else {near(grip.y,bar.y);near(grip.z,bar.z);}
        near(grip.x,sign*width);
        const elbow=world(side+'El'),sh=world(side+'Sh'),wr=world(side+'Wr');
        near(elbow.distanceTo(sh),.29);near(elbow.distanceTo(wr),.25);
        assert.ok(sign*(elbow.x-grip.x)<.015,id+' elbow flare at '+i);
        if(straight) assert.ok(sh.distanceTo(wr)>.539);
        if(row) near(world(side+'Ank').y,.076);
      }
      if(id==='negative_pullup'){
        if(i>=6 && i<=46) assert.ok(hip.y<=prev+.0001);
        if(i===0||i===60) near(world('lAnk',0,-.071,0).y,.70,.002);
      }
      prev=hip.y;
    }
    if(id==='scapular_pullup') near(max-min,.048,.002);
    if(!row&&!straight) assert.ok(top>.03 && max-min>.50,id);
  }
});
test('machine grips and hands follow the same rigid lever or fixed side rail',()=>{
   for(const [id,name] of [['chest_press_machine','Chest Press'],['pec_deck','Pec Deck'],
     ['leg_extension','Leg Extension'],['leg_curl','Leg Curl']]){
     const fly=id==='pec_deck', legs=id.startsWith('leg_');
     let start,armRadius,highest=0;
     for(let i=0;i<=50;i++){
       E.setEx(id,{t:i/50,snap:true});
       assert.ok(mesh('DK • '+name).visible);
       const rise=mesh(name+' selected plates').position.y;
       highest=Math.max(highest,rise);
       if(i===0||i===50) near(rise,0);
       for(const [side,sign] of [['l',1],['r',-1]]){
         const grip=world(name+' grip '+sign);
         near(world(side+'Wr',0,-.054,0).distanceTo(grip),0);
         near(world(side+'MachineGrip').distanceTo(grip),0);
         assert.ok(mesh(side+'MachineGrip').visible && !mesh(side+'BarGrip').visible);
         near(world(side+'El').distanceTo(world(side+'Wr')),.25);
         if(legs) continue;
         near(world(side+'Ank').y,.071);
         const radius=world(name+' lever '+sign).distanceTo(grip);
         armRadius??=radius;
         near(radius,armRadius);
         if(side==='r') continue;
         if(i===0) start=grip;
         if(i===25){
           if(fly) assert.ok(grip.x<.09 && start.x>.72);
           else assert.ok(grip.z-start.z>.28);
         }
         if(i===50) near(start.distanceTo(grip),0);
       }
     }
     assert.ok(highest>.2);
     E.setEx('pullup',{snap:true,t:0});
     assert.ok(!mesh('DK • '+name).visible && !mesh('lMachineGrip').visible);
   }
 });
 test('overhead extension cups one plate, with both elbows fixed throughout',()=>{
   const elbows={};
   for(let i=0;i<=30;i++){
     E.setEx('overhead_tricep_ext',{t:i/30,snap:true});
     assert.ok(!mesh('lDumbbell').visible && mesh('rDumbbell').visible);
     assert.ok(mesh('Goblet grip').visible && !mesh('rDumbbellGrip').visible);
     for(const [side,s] of [['l',1],['r',-1]]){
       const elbow=world(side+'El');
       elbows[side]??=elbow;
       near(elbow.distanceTo(elbows[side]),0);
       near(world('Goblet grip',.035,-s*.073,-.014).distanceTo(world(side+'Wr')),0);
     }
   }
 });
 test('45 degree sled, grips and sole contact throughout both leg press cycles',()=>{
  for(const id of ['leg_press','calf_press']){
    const travel=[];
    for(let frame=0;frame<=40;frame++) {
      E.setEx(id,{t:frame/40});
      const position=world('Sled');
      near(position.y-position.z,.5);
      travel.push(position.y);
      for(const [s,sign] of [['l',1],['r',-1]]) {
        const plate=mesh('Footplate');
        const toe=plate.worldToLocal(world(s+'Ank',0,-.071,.13));
        const heel=plate.worldToLocal(world(s+'Ank',0,-.071,-.038));
        near(toe.y,0);
        assert.ok(Math.abs(toe.z)<.193 && Math.abs(toe.x)<.30);
        if(id==='leg_press') near(heel.y,0);
        else assert.ok(heel.z>.21);
        const grip=world(s+'Wr',0,-.054,0);
        near(grip.x,sign*.257);near(grip.y,.441);near(grip.z,.008);
      }
    }
    near(travel[0],travel.at(-1));
    assert.ok(Math.max(...travel)-Math.min(...travel)>(id==='leg_press' ? .16 : .05));
  }
});
test('lat grips follow palms and the moving weight stack conserves cable length',()=>{
  for(const id of ['lat_pulldown','iliac_lat_pulldown']){
    const single=id==='iliac_lat_pulldown';
    let total, maxRise=0;
    for(let frame=0;frame<=40;frame++) {
      E.setEx(id,{t:frame/40});
      const grip=single?'Single grip':'Pulldown bar';
      assert.ok(mesh(grip).visible);
      for(const side of single?['l']:['l','r']){
        const palm=world(side+'Wr',0,-.054,single ? .005 : 0);
        const x=single?0:side==='l' ? .35 : -.35;
        near(palm.distanceTo(world(grip,x,0,0)),0);
        near(world(side+'Ank').y,.071);
      }
      const length=mesh('Stack cable').scale.y+mesh('Grip cable').scale.y;
      total??=length;
      near(length,total,.001);
      const rise=mesh('Selected plates').position.y;
      if(frame===0||frame===40) near(rise,0);
      maxRise=Math.max(maxRise,rise);
    }
    assert.ok(maxRise>.5 && maxRise<1.1);
  }
});
for(const id of ['leg_press','calf_press','lat_pulldown','iliac_lat_pulldown','squat','pushup','pullup']){
  test(id+' still counts complete repetitions in the camera simulation',async()=>{
    const period=EXM[id].tempo.split('-').reduce((s,v)=>s+Number(v),0);
    const result=await simulate(id,lm=>lm,period*3200);
    assert.ok(result.reps>=2 && result.goodReps>=2,result.feedback);
  });
}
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
