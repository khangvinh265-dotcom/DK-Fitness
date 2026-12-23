/* DK Fitness • máy tập dùng chung hệ tọa độ với bộ xương, đơn vị mét.
   +Y lên, +Z về trước người tập. Chỉ tạo mesh khi mở máy lần đầu. */
window.createDKStations = function (T, scene, { chromeMat, rubberMat, trimGoldMat, syncCableSeg }) {
  const frame = new T.MeshStandardMaterial({color:0x181818, roughness:.42, metalness:.48});
  const steel = new T.MeshStandardMaterial({color:0x4e4e4e, roughness:.43, metalness:.57});
  const pad = new T.MeshStandardMaterial({color:0x161616, roughness:.75});
  const accent = new T.MeshStandardMaterial({color:0xc8102e, roughness:.38, metalness:.24});
  const cable = new T.MeshStandardMaterial({color:0x0e0e0e, roughness:.56});
  const cylinder = new T.CylinderGeometry(1,1,1,32);
  const boxes = new Map();
  const halfPi = Math.PI / 2, diagonal = Math.SQRT1_2;
  const sides = [-1,1];
  function group(parent,name,x=0,y=0,z=0) {
    const g = new T.Group();
    g.name = name;
    g.position.set(x,y,z);
    parent.add(g);
    return g;
  }
  function part(parent,geometry,material,x,y,z) {
    const o = new T.Mesh(geometry,material);
    o.position.set(x,y,z);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  }
  // Round the edges of cushions and powder-coated beams using a shared geometry.
  function box(parent,material,x,y,z,w,h,d,r=.007) {
    const key = [w,h,d,r].join('/');
    if (!boxes.has(key)) {
      r = Math.min(r,w*.48,h*.48,d*.48);
      const n = r ? 6 : 1;
      const geo = new T.BoxGeometry(w,h,d,n,n,n);
      if (r) {
        const {position,normal} = geo.attributes;
        const v = new T.Vector3(), core = new T.Vector3();
        const limits = new T.Vector3(w/2-r,h/2-r,d/2-r);
        const min = limits.clone().negate();
        for (let i=0;i<position.count;i++) {
          v.fromBufferAttribute(position,i);
          for (const axis of ['x','y','z']) {
            if (Math.abs(v[axis]) > 1e-6) v[axis] = Math.sign(v[axis])*limits[axis]+v[axis]*r/(limits[axis]+r);
          }
          core.copy(v).clamp(min,limits);
          v.sub(core).normalize();
          normal.setXYZ(i,v.x,v.y,v.z);
          core.addScaledVector(v,r);
          position.setXYZ(i,core.x,core.y,core.z);
        }
      }
      boxes.set(key,geo);
    }
    return part(parent,boxes.get(key),material,x,y,z);
  }
  function tube(parent,material,x,y,z,r,length,axis='y') {
    const o = part(parent,cylinder,material,x,y,z);
    o.scale.set(r,length,r);
    if (axis==='x') o.rotation.z = halfPi;
    if (axis==='z') o.rotation.x = halfPi;
    return o;
  }
  function ring(parent,material,x,y,z,r,thickness) {
    const o = part(parent,new T.TorusGeometry(r,thickness,8,40),material,x,y,z);
    o.rotation.y = halfPi;
    return o;
  }
  function beam(parent,material,x,y1,z1,y2,z2,w,h=w) {
    const o = box(parent,material,x,(y1+y2)/2,(z1+z2)/2,w,h,Math.hypot(y2-y1,z2-z1));
    o.rotation.x = -Math.atan2(y2-y1,z2-z1);
    return o;
  }
  function stabilizer(parent,z,width) {
    box(parent,frame,0,.045,z,width,.07,.095);
    for (const s of sides) box(parent,rubberMat,s*(width/2-.045),.042,z,.096,.084,.106,.012);
  }
  function badge(parent,x,y,z) {
    // Three inlaid diagonal marks are repeated on the tower and leg press.
    for (let i=-1;i<=1;i++) box(parent,i===0?trimGoldMat:accent,x,y,z+i*.032,.006,.058,.017,.002).rotation.x=-.34;
  }

  function makePress() {
    const base = group(scene,'DK • Leg Press');
    stabilizer(base,-.73,.93);
    stabilizer(base,1.03,.93);
    const track = group(base,'Rails',0,.5,0);
    track.rotation.x = Math.PI/4;
    const sled = group(track,'Sled');
    const tread = group(sled,'Footplate');
    // Local Y follows the runners. Local -Z points towards the toes.
    box(tread,frame,0,.031,0,.645,.052,.413,.018);
    box(tread,rubberMat,0,.006,0,.614,.012,.388,.005);
    for (let i=-7;i<=7;i++) box(tread,steel,0,0,i*.024,.584,.003,.006,0);
    box(tread,accent,0,.025,-.208,.604,.022,.005,.002);
    box(sled,steel,0,.096,.239,.76,.094,.083);
    const struts = sides.map(s=>box(sled,frame,s*.273,.077,0,.048,.049,1));
    const back = group(base,'Seat back',0,.5,0);
    back.rotation.x = -40*Math.PI/180;
    box(back,frame,0,.35,-.185,.115,.96,.066);
    box(back,pad,0,.271,-.144,.406,.644,.072,.035);
    box(back,pad,0,.717,-.119,.304,.237,.088,.037);
    box(back,accent,0,.615,-.179,.246,.012,.009,.004);
    box(base,pad,0,.358,.045,.404,.081,.34,.033).rotation.x=-.12;
    box(base,frame,0,.301,.038,.41,.042,.322);
    beam(base,frame,0,.062,-.63,.57,-.32,.077);
    beam(base,steel,0,.07,.14,.305,.035,.073);
    for (const z of [-.61,.12]) box(base,frame,0,.067,z,.74,.058,.065);
    for (const s of sides) {
      const x = s*.367;
      box(base,frame,x,.083,.15,.068,.082,1.81);
      box(base,frame,x,.637,1.03,.068,1.106,.073);
      beam(base,frame,x,.11,-.012,1.153,1.03,.064,.076);
      beam(base,steel,x,.117,.695,.543,1.03,.044);
      tube(track,chromeMat,x,.403,.245,.023,1.404);
      for (const y of [-.278,1.096]) box(track,steel,x,y,.281,.085,.07,.142);
      for (const y of [.424,1.074]) tube(track,rubberMat,x,y,.245,.039,.036);
      tube(sled,steel,x,0,.245,.042,.219);
      for (const y of [-.10,.10]) tube(sled,accent,x,y,.245,.044,.014);
      box(sled,frame,x,.026,.116,.067,.16,.283,.013);
      box(sled,steel,s*.325,.028,0,.078,.058,.101);
      tube(sled,chromeMat,s*.51,.01,.141,.025,.347,'x');
      for (let i=0;i<3;i++) {
        const px = s*(.443+.049*i);
        tube(sled,pad,px,.01,.141,.189,.046,'x');
        ring(sled,steel,px+s*.023,.01,.141,.171,.005);
      }
      tube(sled,frame,s*.568,.01,.141,.124,.011,'x');
      ring(sled,accent,s*.575,.01,.141,.113,.005);
      tube(sled,trimGoldMat,s*.59,.01,.141,.043,.042,'x');
      tube(sled,steel,s*.686,.01,.141,.026,.006,'x');
      box(base,steel,s*.23,.313,.019,.074,.045,.105);
      tube(base,chromeMat,s*.257,.374,.098,.014,.134);
      tube(base,rubberMat,s*.257,.441,.008,.019,.232,'z').name='Seat grip';
      tube(base,trimGoldMat,s*.257,.441,-.11,.02,.012,'z');
      badge(base,s*.402,.083,.396);
      for (const y of [.143,1.136]) tube(base,trimGoldMat,s*.405,y,1.03,.014,.012,'x');
    }
    return {base,sled,tread,struts};
  }

  function makeLat() {
    const base = group(scene,'DK • Lat Pulldown');
    const tower = group(base,'Tower');
    const stack = group(tower,'Selected plates');
    const bar = group(base,'Pulldown bar');
    const handle = group(base,'Single grip');
    const rollers = group(base,'Thigh rollers');
    stabilizer(base,-.17,.64);
    stabilizer(base,.87,1.12);
    box(base,frame,0,.086,.349,.097,.068,1.11);
    box(base,frame,0,.245,0,.093,.364,.093);
    tube(base,chromeMat,0,.394,0,.036,.106);
    box(base,accent,0,.391,0,.1,.022,.10);
    box(base,steel,0,.436,0,.316,.033,.315);
    box(base,pad,0,.47,0,.361,.064,.395,.029);
    box(rollers,frame,0,.352,.296,.045,.517,.054);
    tube(rollers,chromeMat,0,.624,.296,.019,.133);
    tube(rollers,steel,0,.673,.296,.022,.48,'x');
    for (const s of sides) {
      tube(rollers,pad,s*.134,.673,.296,.064,.2,'x');
      tube(rollers,accent,s*.235,.673,.296,.055,.006,'x');
      tube(rollers,trimGoldMat,s*.242,.673,.296,.019,.009,'x');
      box(tower,frame,s*.219,1.052,.87,.056,2.035,.093,.015);
      box(tower,steel,s*.218,1.173,.927,.038,1.68,.014);
      box(tower,accent,s*.219,1.815,.82,.051,.068,.013);
      tube(tower,chromeMat,s*.094,1.053,.87,.011,1.92);
      beam(tower,frame,s*.218,.12,.68,.577,.87,.047);
      box(tower,frame,s*.211,.095,.805,.066,.05,.337);
      badge(tower,s*.25,1.205,.87);
      beam(tower,steel,s*.044,1.862,.832,2.09,.428,.026,.045);
    }
    box(tower,frame,0,.118,.87,.458,.067,.228);
    box(tower,frame,0,2.059,.87,.493,.102,.159,.021);
    box(tower,frame,0,1.858,.87,.442,.044,.074);
    box(tower,frame,0,2.095,.53,.113,.068,.838,.017);
    box(tower,accent,0,2.099,.112,.116,.046,.014);
    box(tower,steel,0,1.352,.943,.31,1.355,.019);
    for (let i=0;i<12;i++) {
      const y = .173+i*.041, holder = i<7 ? tower : stack;
      box(holder,pad,0,y,.87,.318,.037,.142,.008);
      box(holder,steel,-.098,y,.798,.068,.009,.004,0);
      tube(holder,cable,0,y,.797,.007,.007,'z');
    }
    tube(stack,trimGoldMat,0,.46,.773,.012,.067,'z');
    tube(stack,accent,0,.46,.736,.021,.018,'z');
    box(stack,steel,0,.665,.87,.263,.043,.132);
    tube(stack,chromeMat,0,.701,.87,.018,.051);
    const housings = [.195,.81].map(z=>group(tower,'Pulley bracket',0,2.008,z));
    const wheels = housings.map(bracket=>{
      const rotor = group(bracket,'Pulley');
      tube(rotor,pad,0,0,0,.061,.037,'x');
      for(const s of sides) {
        ring(rotor,steel,s*.02,0,0,.049,.005);
        tube(rotor,trimGoldMat,s*.027,0,0,.014,.023,'x');
        box(rotor,accent,s*.022,.029,0,.005,.031,.01,0);
        box(bracket,frame,s*.043,.043,0,.014,.112,.034);
      }
      return rotor;
    });
    const topLine=tube(tower,cable,0,2.068,.503,.004,.615,'z');
    const loadLine = tube(tower,cable,0,0,0,.004,1);
    const pullLine = tube(base,cable,0,0,0,.004,1);
    loadLine.name='Stack cable';
    pullLine.name='Grip cable';
    const stopper = part(base,new T.SphereGeometry(.023,16,12),rubberMat,0,0,0);
    tube(bar,chromeMat,0,0,0,.014,.844,'x');
    tube(bar,frame,0,0,0,.026,.084,'x');
    tube(bar,steel,0,.029,0,.01,.059);
    for(const s of sides) {
      tube(bar,rubberMat,s*.35,0,0,.019,.141,'x');
      tube(bar,trimGoldMat,s*.278,0,0,.02,.011,'x');
      const tip = tube(bar,steel,s*.469,-.021,0,.015,.108,'x');
      tip.rotation.z += s>0 ? -.415 : .415;
      tube(bar,accent,s*.52,-.043,0,.02,.015,'x');
    }
    tube(handle,rubberMat,0,0,0,.017,.155,'z');
    const straps = sides.map(s=>tube(handle,steel,0,0,s*.076,.007,.108));
    return {base,tower,stack,bar,handle,rollers,loadLine,pullLine,wheels,stopper,straps,topLine,housings};
  }

  let press, lat;
  const twinPath={x:0,front:.195}, singlePath={x:.241,front:.465};
  function select(prop) {
    if (press) press.base.visible = false;
    if (lat) lat.base.visible = false;
    if (prop==='leg_press') {
      press ??= makePress();
      press.base.visible = true;
    }
    if (prop==='lat_pulldown' || prop==='iliac_cable') {
      lat ??= makeLat();
      lat.base.visible = true;
      const single = prop==='iliac_cable';
      const {x,front}=single ? singlePath : twinPath;
      lat.tower.position.x = x;
      lat.housings[0].position.z=front;
      lat.topLine.position.z=(.81+front)/2;
      lat.topLine.scale.y=.81-front;
      lat.bar.visible = lat.rollers.visible = !single;
      lat.handle.visible = single;
    }
  }

  // Foot and carriage are parameterized by the same distance along the rail.
  function pressPose(calf,depth,ankle) {
    const reach = calf ? .838 : .836 - .246*depth;
    const flex = calf ? (-16+35*depth)*Math.PI/180 : 0;
    ankle.set(.148,.5+diagonal*reach,diagonal*reach);
    if (press) {
      press.sled.position.y = reach + (calf ? .071*Math.cos(flex)+.13*Math.sin(flex) : .071);
      press.tread.position.z = calf ? -.28 : -.047;
      const end = press.tread.position.z-.112;
      for (const strut of press.struts) {
        strut.position.z = (.24+end)/2;
        strut.scale.z = .24-end;
      }
    }
    return -3*Math.PI/4 + flex;
  }
  function barPose(depth,center) {
    center.set(0,1.613-.536*depth,.121-.107*depth+.085*Math.sin(Math.PI*depth));
  }
  const tip = new T.Vector3(), exit = new T.Vector3(), delta = new T.Vector3();
  function pull(single,grip,depth) {
    const path = single ? singlePath : twinPath;
    exit.set(path.x,2.008,path.front-.06);
    delta.subVectors(exit,grip).normalize();
    tip.copy(grip);
    if (single) {
      delta.multiplyScalar(.117);
      tip.add(delta);
    } else tip.y += .056;
    const length=tip.distanceTo(exit);
    // Prep samples the extended position before the first rendered frame.
    if (depth===0) path.rest=length;
    if (!lat) return;
    const {bar,handle,stack,loadLine,pullLine,stopper,wheels,straps} = lat;
    (single ? handle : bar).position.copy(grip);
    if (single) {
      for (let i=0;i<2;i++) syncCableSeg(straps[i],0,0,sides[i]*.076,delta.x,delta.y,delta.z,.006);
    }
    syncCableSeg(pullLine,exit.x,exit.y,exit.z,tip.x,tip.y,tip.z,.005);
    // Cable stop travels with the handle, below the top pulley.
    stopper.position.copy(tip).lerp(exit,.037/length);
    // A single fixed pulley takes up exactly the length paid out at the handle.
    const rise = Math.max(0,length-path.rest);
    stack.position.y = rise;
    syncCableSeg(loadLine,0,2.008,.87,0,.724+rise,.87,.005);
    for(const wheel of wheels) wheel.rotation.x = -rise/.061;
  }
  return {select,pressPose,barPose,pull};
};
