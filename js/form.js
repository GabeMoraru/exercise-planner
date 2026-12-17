/* Form notes: w = muscles worked (main · also), s = setup, d = how to do it. First setup line shows in the session. */
const HOW={
 pecfly:{w:'Mid chest · upper chest, front delts',s:['Handles level with mid chest (set seat height)'],d:['Elbows bend to 90° in the stretch','Straighten the arms as the hands meet']},
 incline:{w:'Upper chest · mid chest, front delts, triceps',s:['Set handles at upper chest height','Align forearms with the press path'],d:['Elbows 30–45° from your sides','Press up and in. Stop just short on plates, lock out on pins']},
 rowH:{w:'Rear delts, traps · lats',s:['Use straps; chest stays on the pad','Grip that lets elbows flare 45–60°'],d:['Stop at 90°, elbows in line with your back','Lower to a full arm stretch']},
 rowW:{w:'Rear delts, traps · lats',s:['Chest on the pad; use straps','Grip that lets elbows flare 45–60°'],d:['Stop at 90°, elbows in line with your back','Reach long at the bottom']},
 kelsoH:{w:'Traps',s:['Right after the rows, same machine and straps'],d:['Arms straight; pinch shoulder blades together','A few reps is enough']},
 kelsoW:{w:'Traps',s:['Right after the rows, same machine and straps'],d:['Arms straight; pinch shoulder blades together','A few reps is enough']},
 pushdown:{w:'Triceps',s:['One arm; D-handle (or cuff)'],d:['Elbow pinned at your side','Lock out fully at the bottom']},
 ohext:{w:'Triceps · long head',s:['Double rope, cable about chest height','Stand facing away, staggered stance'],d:['Elbows out in a Y, deep stretch behind the head','Lock out fully overhead']},
 preacher:{w:'Brachioradialis, biceps · brachialis',s:['Align elbows with the machine pivot','Armpits tight on the pad'],d:['Curl to about 90°, a little past is fine','Lower to straight or nearly straight arms']},
 dbcurl:{w:'Biceps, brachioradialis · brachialis',s:['Stand tall, one arm at a time'],d:['Thumb up at the bottom, turn palm up early','Curl to about 90° or a bit higher, lower to straight']},
 latM:{w:'Side delts',s:['Pads on the outside of the elbows'],d:['Raise to 90°, upper arms level with the floor','Can’t reach 90° = 1 RIR; stuck under ~20° = 0 RIR']},
 latC:{w:'Side delts · front delts',s:['Cable at or just below knee height; cuff or D-handle','Start with the arm 30–40° out from your side'],d:['Raise until the arm is parallel to the floor','Missing 90° counts as 0 RIR']},
 pulldown:{w:'Lats · traps',s:['Use straps; hands about 2× shoulder width'],d:['Stay almost upright, don’t row it','Pull the bar to mouth or eye level, same every rep']},
 frontraise:{w:'Upper chest · front delts',s:['Back on a 45–60° bench, small arch'],d:['Raise up and slightly inward','Stop just above parallel to the floor']},
 revcurl:{w:'Brachioradialis · biceps, brachialis',s:['Overhand grip, wrists in line with elbows'],d:['Curl to 90°','No swinging']},
 toepress:{w:'Calves (gastrocnemius) · soleus',s:['One leg, knee straight, balls of the foot on the edge'],d:['Long stretch at the bottom, pause','Push only to a flat foot or slightly past']},
 toepressB:{w:'Calves (gastrocnemius) · soleus',s:['Knees straight, balls of the feet on the edge'],d:['Long stretch at the bottom, pause','Push only to a flat foot or slightly past']},
 legext:{w:'Quads',s:['Knees lined up with the machine’s pivot','Pull yourself into the seat with the handles'],d:['Feet neutral, toes pointed up','Squeeze at the top, slow down']},
 legextU:{w:'Quads',s:['Knee lined up with the machine’s pivot','Other foot up on the seat, out of the way'],d:['One leg at a time, toes pointed up','Squeeze at the top, slow down']},
 curlS:{w:'Hamstrings',s:['Lean back; feet turned out slightly'],d:['Toes pointed up','Curl fully, control the way back']},
 curlL:{w:'Hamstrings',s:['Knees just off the pad’s edge, hips down'],d:['Toes pointed up','Curl heels to glutes, slow down']},
 legpress:{w:'Quads, adductor magnus · glutes',s:['Feet where you get the deepest knee bend'],d:['Lower back never rounds off the pad','Slow 4 s down, then drive up']},
 legpressM:{w:'Quads · glutes, adductors',s:['Feet where you get the deepest knee bend'],d:['Lower back stays on the pad','Go deep, don’t lock out hard']},
 adduct:{w:'Adductors',s:['Pull yourself into the seat with the handles','Open the range a bit more each warm-up set'],d:['Squeeze knees together','Slow stretch back out']},
 crunchM:{w:'Abs',s:['Pads high on the chest'],d:['Round the spine, hips stay put','Exhale as you crunch']},
 crunchC:{w:'Abs',s:['Kneel; rope by your head, cable just above head height'],d:['Roll the spine down, don’t bend at the hips','Slow on the way up']},
 wrist:{w:'Wrist flexors',s:['Seated, forearms on the thighs, wrists past the knees'],d:['Let the weight roll to your fingers','Curl the wrist up fully']},
 neck:{w:'Neck flexors',s:['Lie face up, head off the bench end','Plate on the forehead, held with both hands'],d:['Tuck chin toward chest','Lower slowly to a stretch']},
 convpress:{w:'Mid chest · front delts, triceps',s:['Handles level with mid chest; shoulder blades back'],d:['Press until hands come together','Lower to a deep stretch']},
 smithInc:{w:'Upper chest · front delts, triceps',s:['Bench at 30–45°, bar over upper chest'],d:['Touch the upper chest','Press straight up']},
 cableFly:{w:'Upper chest · front delts',s:['Cables at knee height, step forward slightly'],d:['Sweep up and in, arms straightening','Elbows bend to 90° in the stretch']},
 cableRow:{w:'Upper back · rear delts, lats',s:['Wide grip, chest up'],d:['Elbows wide, pull to upper belly','Reach long, torso still']},
 uniRow:{w:'Lats · upper back',s:['One arm, handle at belly height'],d:['Let the shoulder reach forward','Drive the elbow to the hip']},
 pulldownN:{w:'Lats · upper back',s:['Close neutral grip, thighs locked in'],d:['Chest up, slight lean','Pull elbows down to the ribs']},
 uniPull:{w:'Lats',s:['Cable high, one arm, kneel or sit'],d:['Full stretch overhead','Elbow down to your side']},
 smithShrug:{w:'Traps',s:['Bar at mid thigh, straps on'],d:['Shoulders straight up to the ears','Pause, then slow down']},
 latDB:{w:'Side delts',s:['Chest on a steep bench, about 70°'],d:['Raise out to the side to shoulder height','Slow on the way down']},
 revFly:{w:'Rear delts · traps',s:['Chest on the pad, handles at shoulder height'],d:['Sweep arms back, wide','Don’t shrug']},
 cableRear:{w:'Rear delts · traps',s:['One arm; cable at shoulder height on the other side'],d:['Sweep the arm out and back, about 75° from your side','Shoulders stay down']},
 crossExt:{w:'Triceps',s:['Cable high on the other side'],d:['Upper arm about 45° out from your side, elbow still','Straighten the arm along that line']},
 cableCurl:{w:'Biceps · brachialis',s:['EZ bar on a low cable'],d:['Elbows at your sides','Curl to 90°, then slow down']},
 smithSquat:{w:'Quads · glutes, adductors',s:['Feet forward of the bar, toes turned out slightly'],d:['Sit as deep as you can, back neutral','Drive up through the whole foot']},
 uniPecFly:{w:'Chest · front delts',s:['Handle level with mid chest'],d:['One arm; sweep to the middle','Slow stretch back']},
 shoulderPress:{w:'Front delts · triceps',s:['Back flat on the pad'],d:['Lower to about chin level','Press up, no hard lockout']},
 elbowDB:{w:'Biceps',s:['Elbow braced on a pad or thigh'],d:['Full stretch at the bottom','Curl to the top']},
 inclineCurl:{w:'Biceps long head',s:['Back on a 45–60° bench, arms hanging straight down'],d:['Keep elbows behind your body','Full stretch at the bottom, curl to 90°']},
 preacherU:{w:'Biceps · brachialis',s:['One arm; armpit tight to the pad'],d:['Full stretch at the bottom','Curl up without lifting off the pad']},
 hack:{w:'Quads · glutes, adductors',s:['Back and shoulders flat on the pads','Feet where you get the deepest knee bend'],d:['Sink deep, knees travel forward','Drive up, no hard lockout']},
 plateLP:{w:'Quads · glutes, adductors',s:['Feet low on the sled for more knee bend'],d:['Lower back stays on the pad','Go deep, don’t lock out hard']},
 bbBench:{w:'Chest · front delts, triceps',s:['Eyes under the bar; shoulder blades back and down','Grip a bit wider than the shoulders'],d:['Lower to mid chest, elbows about 45° out','Press up and slightly back']},
 inclineBB:{w:'Upper chest · front delts, triceps',s:['Bench at 30–45°; shoulder blades back'],d:['Lower to the upper chest','Press straight up']},
 dbBench:{w:'Chest · front delts, triceps',s:['Kick the dumbbells up off your knees','Shoulder blades back and down'],d:['Lower to a deep stretch beside the chest','Press up and slightly in']},
 inclineDB:{w:'Upper chest · front delts, triceps',s:['Bench at 30–45°'],d:['Lower to a deep stretch at the upper chest','Press up and slightly in']},
 row90:{w:'Upper back, rear delts · traps',s:['Chest on the pad; use straps','Wide grip so elbows flare to 90°, level with the shoulders'],d:['Stop at 90°, elbows in line with your back','Reach long at the bottom']},
 row90C:{w:'Upper back, rear delts · traps',s:['Chest on an incline bench facing a low cable','Rope or two D-handles; elbows out to 90°'],d:['Stop at 90°, elbows level with your back','Reach long at the bottom']},
 pushEZs:{w:'Triceps',s:['EZ bar on a high cable; chest on an incline bench pad, facing the cable'],d:['Elbows pinned, upper arms still','Lock out fully at the bottom']},
 pushEZ:{w:'Triceps',s:['EZ bar on a high cable; stand tall, slight lean'],d:['Elbows pinned at your sides','Lock out fully at the bottom']},
 cableChest:{w:'Chest · front delts, triceps',s:['Cables at chest height; staggered stance, facing away'],d:['Press until the hands meet','Let the elbows travel back to a stretch']}
};
/* Form viewer. World units are cm. +x is lateral, +y up, +z forward.
   Both the model and the guides sample the same continuous rep. */
const formView=(()=>{
 const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],O=[0,0,0],rad=Math.PI/180;
 const sin=a=>Math.sin(a*rad),cos=a=>Math.cos(a*rad),
  mul=(a,s)=>a.map(v=>v*s),plus=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),
  dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1)),
  cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d],
  at=(a,b,s)=>plus(a,mul(b,s)),mix=(a,b,u)=>at(a,sub(b,a),u),
  arc=(a,b,t)=>at(mul(a,cos(t)),b,sin(t)),up=t=>arc(Y,Z,t),front=t=>up(t+90),
  perp=(d,v)=>unit(at(v,d,-dot(d,v)));
 // Two-link inverse kinematics. The pole fixes the plane of elbow/knee flexion.
 function bend(a,b,l,r,pole){
  const d=sub(b,a),n=unit(d),k=len(d),x=(l*l-r*r+k*k)/(2*k);
  return at(at(a,n,x),perp(n,pole),Math.sqrt(Math.max(0,l*l-x*x)))
 }
 const skin=0xb5b8ce,light=0xc6c8db,cloth=0x43455f,trim=0x8383b0,
  pad=0x484c69,frame=0x626984,steel=0xa9b2ce,rubber=0x33364c,
  active=0x56ddbc,wire=0xffc179;
 // A small depth-buffered renderer keeps the artifact offline and works without GPU access.
 // Profiles are rings [distance along segment, radius across, radius in depth].
 function renderer(ctx,w,h,project,zoom){
  const img=ctx.createImageData(w,h),data=img.data,depth=new Float32Array(w*h);
  const sides=16,cs=Array.from({length:sides},(_,i)=>[cos(i*360/sides),sin(i*360/sides)]);
  function tri(a,b,c,color){
   const x=a[0],y=a[1],bx=b[0]-x,by=b[1]-y,cx=c[0]-x,cy=c[1]-y,D=bx*cy-by*cx;
   if(Math.abs(D)<.001)return;
   const x0=Math.max(0,Math.ceil(Math.min(x,b[0],c[0]))),x1=Math.min(w-1,Math.max(x,b[0],c[0])),
    y0=Math.max(0,Math.ceil(Math.min(y,b[1],c[1]))),y1=Math.min(h-1,Math.max(y,b[1],c[1]));
   const ux=cy/D,vx=-by/D,uy=-cx/D,vy=bx/D,dz=b[2]-a[2],ez=c[2]-a[2],dl=b[3]-a[3],el=c[3]-a[3],
    R=color>>16,G=(color>>8)&255,B=color&255;
   for(let j=y0;j<=y1;j++){
    let u=(x0-x)*ux+(j-y)*uy,v=(x0-x)*vx+(j-y)*vy,i=j*w+x0;
    for(let k=x0;k<=x1;k++,u+=ux,v+=vx,i++){
     if(u<-.00001||v<-.00001||u+v>1.00001)continue;
     const z=a[2]+dz*u+ez*v;
     if(z<=depth[i])continue;
     depth[i]=z;
     const l=a[3]+dl*u+el*v,p=i*4;
     data[p]=R*l;data[p+1]=G*l;data[p+2]=B*l;data[p+3]=255
    }
   }
  }
  function loft(a,b,profile,color,axis=X,box=false){
   const d=sub(b,a),L=len(d);if(L<.001)return;
   const n=unit(d),r=perp(n,Math.abs(dot(n,axis))>.999?Math.abs(n[1])<.9?Y:Z:axis),f=cross(r,n);
   const A=project(a),end=project(b),radius=zoom*profile.reduce((r,p)=>Math.max(r,p[1],p[2]||0),0);
   if(Math.max(A[0],end[0]) < -radius||Math.min(A[0],end[0])>w+radius||
      Math.max(A[1],end[1]) < -radius||Math.min(A[1],end[1])>h+radius)return;
   const N=project(n,true),R=project(r,true),F=project(f,true);
   let prev;
   profile.forEach(([t,rx,ry=rx],i)=>{
    const lo=profile[Math.max(i-1,0)],hi=profile[Math.min(i+1,profile.length-1)],
     ds=L*(hi[0]-lo[0]),dx=hi[1]-lo[1],dy=(hi[2]??hi[1])-(lo[2]??lo[1]);
    const ring=cs.map(([u,v])=>{
     const x=box?Math.sign(u)*Math.abs(u)**.32:u,y=box?Math.sign(v)*Math.abs(v)**.32:v;
     const nx=(box?x**5:x)/rx,ny=(box?y**5:y)/ry,nz=-(dx*x*nx+dy*y*ny)/ds,q=Math.hypot(nx,ny,nz)*zoom;
     const lx=(R[0]*nx+F[0]*ny+N[0]*nz)/q,ly=(R[1]*nx+F[1]*ny+N[1]*nz)/q,lz=(R[2]*nx+F[2]*ny+N[2]*nz)/q;
     const lit=.49+.68*Math.max(0,-.45*lx-.76*ly+.46*lz)+.19*Math.max(0,lx)**4+.11*Math.max(0,1-Math.abs(lz))**3;
     const z=L*t,r=rx*x,f=ry*y;
     return [A[0]+N[0]*z+R[0]*r+F[0]*f,A[1]+N[1]*z+R[1]*r+F[1]*f,A[2]+N[2]*z+R[2]*r+F[2]*f,lit]
    });
    if(prev)for(let k=0;k<sides;k++){
     const j=(k+1)%sides;
     tri(prev[k],ring[k],ring[j],color);tri(prev[k],ring[j],prev[j],color)
    }
    prev=ring
   })
  }
  function tube(a,b,x,color,y=x,axis=X,box=false){
   const e=Math.min(.2,Math.min(x,y)*.26/(len(sub(a,b))||1));
   loft(a,b,[[0,.001,.001],[.01*e,x*.88,y*.88],[e,x,y],[1-e,x,y],[1-.01*e,x*.88,y*.88],[1,.001,.001]],color,axis,box)
  }
  function oval(a,b,x,color,y=x,axis=X){
   loft(a,b,[[0,.01,.01],[.08,.55*x,.55*y],[.24,.86*x,.86*y],[.5,x,y],[.76,.86*x,.86*y],[.92,.55*x,.55*y],[1,.01,.01]],color,axis)
  }
  function finish(){
   // Contact shadows and a fine silhouette at overlaps.
   const p=Math.max(2,Math.round(zoom*1.35)),row=p*w;
   for(let i=0;i<depth.length;i++){
    const z=depth[i];if(!z)continue;
    const t=z+2*zoom,l=1-.08*((depth[i+p]>t)+(depth[i-p]>t)+(depth[i+row]>t)+(depth[i-row]>t));
    const k=i*4;data[k]*=l;data[k+1]*=l;data[k+2]*=l
   }
   ctx.putImageData(img,0,0)
  }
  return {loft,tube,oval,finish,clear(){depth.fill(0);data.fill(0)}}
 }
 function athlete(m,g){
  const {loft,oval,tube}=g,{H,B,U,F,C,N,D,face,limbs,muscle}=m;
  const tint=(part,base=skin)=>muscle===part?active:base;
  const torso=(h,z=0,x=0)=>at(at(at(B,U,h),F,z),X,x);
  loft(H,B,[[0,13,9],[.48,13,9],[1.25,15,10]],skin);
  loft(B,C,[[-.13,13,9],[0,14,9],[.36,17,10.7],[.67,19,11],[.9,20,9],[1,18,8],[1.16,5,5]],skin);
  loft(at(H,Y,-10),mix(H,B,.46),[[0,9,8],[.25,16,11],[.64,17,12],[1,14,11]],cloth);
  tube(mix(H,B,.29),mix(H,B,.46),14.8,trim,11.8);
  // Neck, sculpted head, jaw and ears.
  tube(at(C,U,-4),N,6.3,tint('neck'),6);
  loft(at(N,D,-10),at(N,D,12),[[0,4,5],[.16,6.3,7.6],[.45,8.1,9.6],[.69,8.3,9.4],[.84,7.2,8],[.96,4.4,5],[1,.1]],skin);
  const head=(h,z)=>at(at(N,D,h),face,z);
  loft(head(-10,4),head(5,4),[[0,3.2,4.5],[.2,5.5,5.2],[.57,6.6,5.9],[.73,6.7,5.4],[.8,6.6,6],[1,6,4]],skin);
  loft(head(-4,9),head(2,9),[[0,.5,1],[.22,1.6,3],[1,.7,.7]],skin);
  for(const l of limbs){
   const {s,S,E,W,G,J,K,A,T}=l,R=mul(X,s);
   oval(at(head(-4,0),R,7.7),at(head(1,0),R,8.1),1,skin,1.55);
   oval(torso(26,0,4*s),at(S,U,3),6,tint('traps'),5,F);
   // Sternal (mid) and clavicular (upper) heads light up separately.
   const pec=muscle==='chest'||muscle==='chestM'?active:light,clav=muscle==='chest'||muscle==='chestU'?active:light;
   loft(torso(18,9,9*s),torso(29.5,8.3,9.3*s),[[0,4,1],[.12,7.6,3.3],[.42,8.6,4.4],[.85,8.9,4],[1,8.8,3.7]],pec);
   loft(torso(29.5,8.3,9.3*s),torso(34,7.7,9.5*s),[[-.06,8.6,3.5],[.3,8.9,3.6],[.7,8,2.4],[1,4,1]],clav);
   oval(torso(5,-6,10*s),torso(32,-5.6,14*s),6.1,tint('lats'),4.8);
   oval(torso(12,-9.4,4*s),at(S,F,-6),5.4,tint('back'),3.5,U);
   oval(torso(18,-10,3*s),torso(40,-5,5*s),4.8,tint('traps',tint('back')),3.3);
   for(let i=0;i<3;i++)oval(torso(i*6+1,8.85+i*.6,3.7*s),torso(i*6+8,8.85+i*.6,3.7*s),3.6,tint('abs',skin),1.15);
   // Upper arm bulk follows the elbow plane, including at full extension.
   const a=unit(sub(E,S)),v=unit(sub(W,E)),curl=perp(a,dot(a,v)>.99995?F:v);
   loft(S,E,[[0,5],[.25,5.9],[.5,5.5],[.77,4.5],[1,4],[1.09,1.6]],skin);
   oval(at(S,a,-6.8),at(S,a,13),7.6,muscle==='rear'?active:tint('delts',tint('back',light)),7.8);
   oval(at(mix(S,E,.2),curl,3),at(mix(S,E,.92),curl,2),4,tint('biceps',light),3.7,curl);
   oval(at(mix(S,E,.16),curl,-3),at(mix(S,E,.9),curl,-2.6),4.1,tint('triceps'),4,curl);
   loft(E,W,[[-.12,.4],[0,4.1],[.18,5],[.36,4.6],[.61,3.4],[.84,2.65],[1,2.6]],tint('forearms'));
   // A fist around the handle. The dark back of the hand and the warm thumb show the grip:
   // thumbs in = overhand, thumbs out = underhand, thumbs up = neutral.
   const hand=unit(sub(G,W)),th=l.th||mul(R,-1),bk=mul(cross(hand,th),-s);
   // Palm, then fingers wrapped around the handle: knuckles (dark) behind, fingertips in front.
   loft(at(W,hand,-1),at(G,hand,-1),[[0,3,2],[.4,4.3,2.5],[1,4.6,2.7]],light,th);
   loft(at(at(W,bk,1.9),hand,.5),at(at(G,bk,2.2),hand,-1),[[0,2.2,.8],[.5,4,1.2],[1,4.2,1.1]],cloth,th);
   tube(at(at(G,th,-4.3),bk,2.5),at(at(G,th,3.4),bk,2.5),2.2,cloth);
   tube(at(at(G,th,-4.3),hand,2.6),at(at(G,th,3.4),hand,2.6),2.2,light);
   tube(at(at(G,th,-4),bk,-2.5),at(at(G,th,3),bk,-2.5),1.9,light);
   oval(at(at(W,th,2.6),hand,1),at(at(at(G,th,5.2),bk,-1.8),hand,1.2),2.4,0xe39a73,2.1);
   // Shorts, quadriceps, knee, calves and trainers.
   const thigh=unit(sub(K,J)),shin=unit(sub(A,K)),q=cross(thigh,X);
   loft(J,K,[[0,8],[.28,9.7],[.56,8.2],[.85,6.1],[1,5.5],[1.09,2.5]],tint('adductors'));
   oval(at(mix(J,K,.18),q,3.2),at(mix(J,K,.93),q,2.6),7.5,tint('quads',light),6.8,q);
   oval(at(mix(J,K,.16),q,-3.8),at(mix(J,K,.84),q,-3.8),6,tint('hams'),6.5,q);
   loft(J,K,[[-.22,5],[0,10.7],[.28,11],[.42,10.5]],cloth);
   tube(mix(J,K,.38),mix(J,K,.42),10.6,trim);
   loft(K,A,[[-.1,2],[0,5.5],[.17,5.8],[.34,6.1],[.62,4.4],[.88,3.4],[1,3.6]],skin);
   const sole=cross(X,T);
   oval(at(mix(K,A,.06),T,-2),at(mix(K,A,.72),T,-2.7),5,tint('calves'),5.8);
   tube(at(A,shin,-9),A,4.1,trim);
   const heel=at(A,T,-6),toe=at(A,T,19);
   loft(at(heel,sole,1),at(toe,sole,4),[[0,3,3],[.14,5,6.7],[.4,5.1,6.4],[.68,5.6,4],[.92,5.6,3],[1,3,2]],cloth);
   tube(at(heel,sole,7),at(toe,sole,7),5.6,light,1.4,X,true)
  }
 }
 // Exercise presets. Cameras are [azimuth, elevation]. Guides follow anatomical
 // landmarks, not a second animation. Angles describe this program's targets.
 const specs={};
 function group(keys,move,view,axis,path,stop,options={}){
  for(const key of keys.split(' '))specs[key]={move,view,axis,path,stop,...options}
 }
 group('incline','press',[66,12],'S','G','Up + in',{t:-25,seat:1,back:1,bench:65,alt:[0,25]});
 group('convpress','press',[48,15],'S','G','Meet',{seat:1,back:1});
 group('cableChest','press',[42,17],'S','G','Meet',{cable:'Chest'});
 group('inclineBB smithInc inclineDB','press',[68,12],'S','G','Upper chest',{t:-55,seat:1,back:1,bench:35,alt:[0,55]});
 group('bbBench dbBench','press',[57,21],'S','G','Mid chest',{t:-90,seat:1,back:1,bench:0,alt:[0,90]});
 group('shoulderPress','over',[15,4],'S','G','Soft elbows',{seat:1,back:1,t:-8});
 group('pecfly uniPecFly','fly',[6,57],'S','G','Midline',{seat:1,back:1,grip:'up',gripView:[62,14]});
 group('cableFly','fly',[36,8],'S','G','Chest',{cable:'Knee height',grip:'sup'});
 group('revFly','fly',[150,32],'S','G','Shoulder line',{seat:1,chest:1,grip:'down',gripView:[150,45]});
 group('cableRear','fly',[174,48],'S','G','75°',{cable:'Shoulder',grip:'up'});
 group('rowH','row',[89,10],'S','E','90°',{t:50,chest:1,alt:[180,50]});
 group('rowW','row',[92,10],'S','E','90°',{seat:1,chest:1,alt:[180,0]});
 group('row90','row',[91,72],'S','E','90°',{seat:1,chest:1,alt:[180,0]});
 group('row90C','row',[95,44],'S','E','90°',{t:45,chest:1,bench:45,cable:'Low',alt:[180,45]});
 group('cableRow uniRow','row',[99,11],'S','E','Back line',{seat:1,cable:'Belly'});
 group('kelsoH kelsoW','shrug',[115,30],'S','G','Retract',{chest:1});
 Object.assign(specs.kelsoH,{t:50});specs.kelsoW.seat=1;
 group('smithShrug','shrug',[26,8],'S','G','Straight up');
 group('pulldown pulldownN uniPull','pull',[162,7],'S','E','Ribs',{t:-10,seat:1,cable:'High'});
 specs.pulldownN.grip=specs.uniPull.grip='neu';
 specs.pulldown.stop='Eye level';specs.pulldown.path='G';
 group('latC','raise',[0,0],'S','E','90°',{cable:'Knee height',alt:[42,8],grip:'fwd'});
 group('latM','raise',[0,10],'S','E','90°',{seat:1,back:1,grip:'fwd'});
 group('latDB','raise',[180,0],'S','E','90°',{t:20,chest:1,bench:70,alt:[70,12],grip:'fwd'});
 group('frontraise','front',[69,8],'S','G','Just above level',{seat:1,back:1,t:-40,bench:50,grip:'neu'});
 group('pushdown pushEZ pushEZs','extend',[74,8],'E','G','Straight',{cable:'High'});
 Object.assign(specs.pushEZs,{t:25,chest:1,bench:65});
 group('ohext','extend',[118,8],'E','G','Overhead',{t:12,cable:'Chest',grip:'neu',alt:[20,10],gripView:[180,12]});
 group('crossExt','extend',[14,26],'E','G','Straight',{cable:'High',grip:'up'});
 group('preacher preacherU elbowDB','curl',[66,9],'E','G','90°',{seat:1,t:14,grip:'sup'});
 group('dbcurl','curl',[48,8],'E','G','90°',{grip:'sup'});
 group('inclineCurl','curl',[76,10],'E','G','90°',{t:-35,bench:55,seat:1,back:1,grip:'sup'});
 group('revcurl cableCurl','curl',[62,12],'E','G','90°',{cable:'Low'});
 specs.cableCurl.grip='sup';specs.elbowDB.stop='Full curl';
 group('wrist','wrist',[87,9],'W','G','Curl',{seat:1,t:32,alt:[57,26],grip:'sup'});
 group('legext legextU curlS','knee',[72,9],'K','A','Straight',{seat:1,back:1,t:-10});
 Object.assign(specs.curlS,{t:-25,stop:'Tuck'});
 group('curlL','knee',[109,9],'K','A','Heels in',{t:90,alt:[148,21]});
 group('toepress toepressB','calf',[95,5],'A','toe','Neutral',{t:-45,seat:1,back:1,alt:[129,11]});
 group('legpress plateLP legpressM','sled',[84,6],'K','A','Soft knees',{t:-45,seat:1,back:1,alt:[126,32]});
 specs.legpressM.t=-15;
 group('hack smithSquat','squat',[74,7],'K','J','Stand tall');
 group('adduct','adduct',[8,47],'J','K','Knees in',{seat:1,back:1});
 group('crunchM','crunch',[75,6],'B','S','Round',{seat:1});
 group('crunchC','crunch',[83,6],'B','S','Round',{cable:'Head height',grip:'neu'});
 group('neck','neck',[87,6],'C','N','Tuck',{seat:1,t:-90,back:1,alt:[132,26]});
 // Build the entire scene in world space before choosing a camera.
 function pose(key,u,swap=false){
  const d=specs[key],{move,seat,back,chest}=d,is=(...keys)=>keys.includes(key),has=x=>move===x,
   smith=is('smithSquat','smithShrug','smithInc'),db=EX[key].eq==='db',
   flat=d.bench===0,prone=is('curlL'),kneel=is('crunchC'),hack=is('hack'),
   sled=has('sled')||has('calf'),tilt=is('legpressM')?0:45,
   t=has('squat')?(hack?-30:27-24*u):has('crunch')?(kneel?20:0)+12*u:d.t||0,
   base=up(t),U=up(t+(has('crunch')?u*48:0)),F=cross(X,U),
   H=has('squat')?(hack?[0,33+37*u,-8-37*Math.tan(30*rad)*u]:[0,37+47*u,-52*sin(t)+8*cos(t)]):O,
   B=at(H,base,19),C=at(B,U,33),D=up(has('neck')?-106+44*u:t+(has('crunch')?u*65:0)),
   face=cross(X,D),N=at(at(C,D,18),face,1.5),gear=[],anchors=[],limbs=[],pivots=[];
  let muscle=EX[key].g;
  if(is('pulldown','pulldownN','uniPull','uniRow'))muscle='lats';
  if(is('revFly','cableRear'))muscle='rear';
  if(muscle==='chest')muscle=is('incline','smithInc','inclineBB','inclineDB','cableFly')?'chestU':'chestM';
  if(is('frontraise'))muscle='chestU';
  const bar=(a,b,r=2,c=frame)=>gear.push([a,b,r,c]),
   block=(a,b,w,h,c=pad,axis=X)=>gear.push([a,b,w,c,h,axis,true]),
   across=(p,r,w,c)=>bar(at(p,X,-w),at(p,X,w),r,c),
   disc=(p,dir,r,w,c)=>bar(at(p,dir,-w),at(p,dir,w),r,c),
   pulley=(p,end)=>{
    anchors.push(p);bar(p,end,.83,wire);
    disc(p,X,5,2.6,rubber);disc(p,X,3.7,3,wire);disc(p,X,1.8,3.4,frame);
    block(at(p,Y,-15),at(p,Y,15),1.6,2.5,frame)
   };
  let bench;
  if(seat&&!flat&&!has('neck')){
   block([0,-14,-10],[0,-14,has('knee')?37:22],17,4);
   block([0,-17,4],[0,-53,4],4,4,frame)
  }
  if(back||chest||prone){
   const start=at(H,F,chest?15:prone?15:-14),a=at(start,U,chest?13:prone?-41:flat||has('neck')?-24:-6),
    b=at(start,U,chest?47:prone?54:has('neck')?54:is('ohext')?45:73);
   block(a,b,chest?11:14,4);block(at(a,F,chest||prone?6:-6),at(b,F,chest||prone?6:-6),4,2,frame);
   const mount=mix(a,b,.44);
   block(mount,at(mount,Y,-52),3,3,frame);bench=[a,b]
  }
  for(const s of [1,-1]){
   const R=mul(X,s),off=is('dbcurl')?s===(swap?1:-1):s<0&&(EX[key].uni||is('uniPecFly','elbowDB')),
    shoulder=at(C,R,19),J=at(H,R,10);
   let S=shoulder,K=at(J,seat?Z:mul(Y,-1),44),A=at(K,Y,-43),T=Z;
   if(has('squat')){
    A=[s*(is('smithSquat')?15:13),0,hack?20:16];K=bend(J,A,44,43,is('smithSquat')?arc(Z,R,14):Z);T=hack?front(-30):is('smithSquat')?arc(Z,R,14):Z
   }else if(sled){
    const drive=up(90-tilt);
    A=at(J,drive,off?48:has('calf')?87:42+44*u);
    K=bend(J,A,44,43,Y);T=up(-tilt+(has('calf')&&!off?-24*(1-u):0))
   }else if(has('knee')){
    if(prone)K=at(J,Z,-44);
    if(off&&!prone&&!is('curlS')){
     // The resting leg sits bent on the seat, clear of the pad.
     K=at(J,unit([s*.45,.42,.79]),44);A=at(K,unit([s*.05,-.6,-.8]),43);T=Z;
    }else{
    const angle=prone?-90+109*u:is('curlS')?94+111*u:off?180:193-101*u;
    A=at(K,up(angle),43);T=up(angle-90)}
   }else if(has('adduct')){
    const dir=arc(Z,R,48*(1-u));K=at(J,dir,44);A=at(K,Y,-43);T=dir
   }else if(kneel){
    K=at(J,up(193),44);A=at(K,Z,-43);T=mul(Y,-1)
   }else if(is('uniRow','cableRow')){
    K=at(J,up(78),44);A=at(K,up(110),43);T=Y
   }else if(is('cableChest','cableFly')||chest&&!seat){
    K=at(J,up(171+s*9),44);A=at(K,up(190+s*14),43)
   }
   let E,G,W;
   const reach=(target,pole)=>{
    const v=sub(target,S);G=at(S,unit(v),Math.min(64.99,len(v)));
    E=bend(S,G,32,33,pole)
   },swing=(a,b)=>{E=at(S,a,32);G=at(E,b,33)};
   if(has('squat')){
    reach(hack?at(at(S,F,13),R,7):at(at(C,F,-8),R,43),at(F,mul(U,-1),2))
   }else if(off&&!sled&&!has('knee')){
    if(is('dbcurl'))swing(up(174),up(170));
    else swing(arc(mul(Y,-1),R,9),up(seat?110:171))
   }else if(has('press')){
    const machine=d.bench==null||is('incline'),inc=is('incline'),fixed=is('smithInc','inclineBB','bbBench'),
     push=machine?arc(F,U,inc?22:0):Y,
     start=machine?at(at(at(S,R,inc?21:28),U,inc?-24:-13),push,inc?32:24):at(at(S,R,22),Z,flat?18:9),
     bottom=machine?start:at(start,Y,db?9:14),
     end=machine?at(at(S,push,63),R,inc?-5:-14):at(at(at(S,Y,66),R,fixed?22:-5),Z,is('smithInc','inclineBB')?9:1),
     pole=machine?at(R,U,inc?-1.12:-.5):at(R,Z,flat?.85:.4);
    // Fixed-width bars stay parallel to the floor through the entire press.
    if(fixed)end[1]=S[1]+Math.sqrt(64.8**2-22**2-(end[2]-S[2])**2);
    const target=mix(bottom,end,u);
    if(is('incline','convpress')){
     // Plate and selectorized press levers pivot above and behind the shoulders,
     // so each handle sweeps an arc around that pivot.
     const pv=at(at(at(S,U,inc?44:40),F,-16),R,inc?10:16),
      a=sub(bottom,pv),b=sub(end,pv),g=at(pv,unit(mix(a,b,u)),len(a)+(len(b)-len(a))*u);
     reach(g,pole);pivots.push([s,pv])
    }else reach(target,pole);
    if(d.cable)pulley([s*72,44,-42],G)
   }else if(has('over')){
    reach(mix([s*44,63,6],[s*23,115,4],u),[s,-1.2,.6])
   }else if(has('fly')){
    const reverse=is('revFly','cableRear'),x=reverse?1-u:u,side=is('cableRear')?arc(R,mul(Y,-1),15):R,
     along=is('cableFly')?up(162-70*u):Z,angle=is('cableFly')?53+46*u:reverse?8+91*x:99*x,
     elbow=reverse?16:90*(1-u);
    const ua=arc(side,along,angle-8);
    swing(ua,is('cableFly')?arc(ua,perp(ua,Z),elbow):arc(side,along,angle-8+elbow));
    if(d.cable)pulley(is('cableRear')?[-s*95,40,92]:[s*84,-44,-23],G)
   }else if(has('row')||has('shrug')){
    const shrug=has('shrug'),wide=is('row90','row90C'),side=arc(mul(U,-1),R,wide?90:is('uniRow')?14:45);
    if(smith){S=at(S,Y,u*7);swing(up(169),up(169))}
    else{
     S=at(S,F,(shrug?8:4)*(1-u));
     // End exactly in the plane of the back, forearm normal to that plane.
     // Keep the grip width fixed throughout the pull.
     if(shrug){const dir=unit(at(F,side,.38));swing(dir,dir)}
     else reach(at(at(S,side,32),F,56.4-23.4*u),side);
     if(d.cable&&!is('cableRow'))pulley(is('row90C')?[s*51,-74,119]:[0,27,112],G)
    }
   }else if(has('pull')){
    const wide=is('pulldown'),one=is('uniPull'),x=wide?43:one?24:8;
    reach([s*x,wide?106-35*u:110-63*u,14],wide?[s,-.85,.3]:[s*.26,-1,.2]);
   }else if(has('raise')){
    const angle=(is('latC')?4:10)*(1-u)+90*u,plane=arc(R,Z,25),dir=arc(mul(Y,-1),plane,angle);
    swing(dir,is('latM')?Z:arc(dir,Z,is('latC')?17:9));
    if(is('latC'))pulley([-65,-44,32],G);
    if(is('latM')){
     const roller=at(E,arc(R,Y,angle),7);
     disc(roller,Z,5,9,pad);
     bar(at(S,Z,-11),at(roller,Z,-9),2,frame)
    }
   }else if(has('front')){
    swing(up(176-94*u),arc(up(168-87*u),R,-10))
   }else if(has('extend')){
    const turn=(a,b,t)=>{const n=unit(a),q=perp(n,b),w=Math.acos(Math.max(-1,Math.min(1,dot(n,unit(b)))))/rad;return arc(n,q,w*t)};
    if(is('crossExt')){
     const ua=arc(mul(Y,-1),arc(R,Z,20),45),fa0=unit(sub(at(C,R,-18),at(S,ua,32)));
     swing(ua,turn(fa0,ua,u));pulley([-64,112,22],G)
    }else if(is('ohext')){
     // Elbows flare out in a Y; the forearms fold behind the head.
     const ua=unit(at(at(U,R,.5),F,.12)),fa0=unit(at(at(mul(U,-.55),F,-1),R,-.3));
     swing(ua,turn(fa0,ua,u))
    }
    else{
     swing(up(178),up(61+117*u));
     if(is('pushdown'))pulley([s*19,104,51],G)
    }
   }else if(has('curl')){
    const support=is('preacher','preacherU','elbowDB'),a=support?136:is('inclineCurl')?182:174,
     end=is('elbowDB')?a-132:a-90;
    swing(up(a),up(a-4+(end-a+4)*u));
    if(support)block(at(at(S,up(a),3),front(a),7),at(at(E,up(a),6),front(a),7),11,3)
   }else if(has('wrist')){
    E=at(S,up(176),32);W=at(E,Z,26);G=at(W,up(130-90*u),8);
    block(at(E,Z,-4),at(W,Z,-3),9,6)
   }else if(has('crunch')||has('neck')){
    reach(at(at(at(N,D,has('neck')?4:0),face,has('neck')?13:4),R,has('neck')?10:12),at(F,R,.6))
   }else if(prone)swing(up(160),up(105));
   else if(is('adduct')||sled||has('knee'))reach([s*24,-6,6],mul(Z,-1));
   else swing(up(174),up(112));
   if(!W)W=mix(E,G,26/33);
   const hd=unit(sub(G,W)),gp=d.grip||'pro',
    want=is('dbcurl')?arc(Z,R,off?0:Math.min(90,u*180)):gp==='sup'?R:gp==='up'?Y:gp==='fwd'?Z:gp==='down'?mul(cross(hd,Y),s):gp==='neu'?cross(hd,X):mul(R,-1),
    rest=at(want,hd,-dot(hd,want)),th=len(rest)>.2?unit(rest):perp(hd,cross(hd,X));
   const toe=at(at(A,T,14),cross(X,T),8);
   limbs.push({s,S,E,W,G,J,K,A,T,toe,off,th})
  }
  const {G,K,A,T,toe}=limbs[0],mid=p=>mix(limbs[0][p],limbs[1][p],.5),handle=mid('G');
  if(is('cableRow')){across(handle,1.6,G[0]+4,steel);pulley([0,27,112],handle)}
  if(has('pull')){
   const p=is('uniPull')?G:handle;
   pulley([p[0],137,14],p);
   if(!is('uniPull'))across(handle,1.6,G[0]+6,steel);
   across([0,13,31],5,25,pad)
  }
  if(is('pushEZ','pushEZs','cableCurl','revcurl')){
   const high=has('extend');
   pulley([0,high?106:-78,high?58:has('wrist')?68:33],handle);
   for(const s of [-1,1]){
    const p=at(handle,X,s*10),q=at(at(handle,X,s*25),Y,3);
    bar(handle,p,1.35,steel);bar(p,q,1.35,steel)
   }
  }
  if(is('crunchC','ohext')){
   const q=is('ohext')?[0,30,-78]:[0,82,46],p=at(handle,unit(sub(q,handle)),is('ohext')?22:15);
   for(const l of limbs)bar(l.G,p,1.8,trim);
   pulley(q,p)
  }
  if(has('neck'))disc(at(at(N,face,13),D,4),face,13,1.9,frame);
  if(is('crunchM'))across(at(at(C,F,17),U,-7),6,24,pad);
  if(smith||is('inclineBB','bbBench')){
   const p=has('squat')?at(C,F,-8):handle;
   across(p,1.6,81,steel);
   for(const s of [-1,1]){
    const q=at(p,X,s*60);
    disc(q,X,16,3,frame);disc(q,X,6,3.5,trim);
    if(smith)block([s*74,-91,p[2]],[s*74,148,p[2]],1.7,1.7)
   }
  }
  if(hack){
   const p=at(H,F,-15);block(at(p,U,-14),at(p,U,64),17,5);
   block(at(p,U,-46),at(p,U,112),6,3,frame);
   across(at(C,U,10),6,28,pad)
  }
  if(has('squat'))block(at(at(mid('A'),T,-14),cross(X,T),11),at(at(mid('A'),T,31),cross(X,T),11),30,3);
  if(sled){
   const dir=up(90-tilt),a=up(-tilt),p=at(toe,dir,3);
   p[0]=0;
   block(at(p,a,has('calf')?-3:-28),at(p,a,21),29,3);
   block(p,at(p,dir,40),6,4,frame);
   if(!is('legpressM'))across(at(p,dir,14),11,20,frame)
  }
  if(has('knee')){
   const a=unit(sub(A,K)),p=at(at(A,a,-7),cross(a,X),is('curlS','curlL')?-9:9);
   across(at(p,X,-10),5,22,pad);
   bar(at(K,X,15),at(p,X,15),2.6);across(at(K,X,15),4,2,trim);
   if(is('curlS'))across([0,11,32],4,24,pad)
  }
  if(is('rowH','kelsoH')){
   across(handle,1.5,G[0]+4,steel);
   const p=at(handle,F,16);
   bar([0,-85,-97],p,2.8);disc(p,U,17,4,frame)
  }
  for(const {s,G,E,K,J,off,th} of limbs){
   const R=mul(X,s);
   if(db&&(!off||is('dbcurl'))){
    const axis=limbs.find(l=>l.s===s).th;
    disc(G,axis,1.5,12,steel);
    for(const i of [-1,1]){
     const p=at(G,axis,9*i);disc(p,axis,8,3,rubber);disc(p,axis,6.3,3.4,trim);disc(p,axis,2.4,3.8,steel)
    }
   }
   if(off)continue;
   if(is('adduct')){
    const p=at(K,unit(cross(Y,sub(K,J))),-6*s);
    block(at(p,Y,-15),at(p,Y,9),2.5,9)
   }
   if(is('incline','convpress','shoulderPress','rowW','row90','kelsoW','preacher','preacherU','revFly','pecfly','uniPecFly')){
    const flatH=is('revFly'),fly=has('fly'),row=has('row')||has('shrug'),pre=has('curl'),
     p=flatH?at(G,th,-12):at(G,R,fly?0:11);
    // Pec decks carry a vertical and a horizontal handle: the pec fly grips the vertical one,
    // the reverse fly the horizontal one (palms down).
    if(flatH){
     // Each machine arm is an upright post; the horizontal handle sticks out from it
     // into the hand, and the post's lower sleeve is the vertical handle.
     bar(at(p,Y,-17),p,2.15,steel);disc(at(p,Y,-9),Y,2.5,7,trim);
     bar(p,at(G,th,4),1.5,steel);disc(at(G,th,-1),th,2.6,6,trim);disc(at(G,th,5),th,3,.8,trim)
    }else disc(G,fly?Y:X,fly?2.6:1.9,fly?17:11,fly?trim:steel);
    if(fly&&!flatH){{const q=at(G,Y,15),t=sub(C,G);t[1]=0;bar(q,at(q,unit(t),13),1.7,steel);disc(at(q,unit(t),13),unit(t),2.3,1,trim)}
    }
    const pv=pivots.find(v=>v[0]===s)?.[1],
     end=fly?at(p,Y,30):pre?at(E,R,11):row?[s*55,-27,76]:
     is('shoulderPress')?[s*54,48,-55]:pv||[s*54,6,74];
    bar(p,end,2.15,steel);
    if(!fly&&!pre)bar(end,at(end,unit(sub(p,end)),Math.min(len(sub(p,end))*.8,row?48:52)),3.5,frame);
    disc(end,X,4,3,trim);
    if(pv)bar(pv,[pv[0],-87,pv[2]],3,frame);
    if(fly)bar(end,[s*19,end[1],0],2.4)
   }
  }
  return {H,B,C,U,F,N,D,face,limbs,muscle,gear,anchors,bench,...limbs[swap?1:0]}
 }
 const amber='#ffd08c',mint='#81ffe0',violet='#c4b2ff';
 function camera(canvas,key,alt,guides,hand=false){
  const d=specs[key],{move,axis,path,stop}=d,lower=['knee','adduct','squat','sled','calf'].includes(move),
   [yaw,pitch]=hand?d.gripView||[0,12]:alt?(d.alt||(d.view[0]<45||d.view[0]>145?[72,10]:[19,18])):d.view,
   right=arc(X,Z,-yaw),toward=arc(arc(Z,X,yaw),Y,pitch),vertical=cross(toward,right),
   project=p=>[dot(p,right),-dot(p,vertical),dot(p,toward)],
   samples=Array.from({length:33},(_,i)=>pose(key,i/32)),start=samples[0],end=samples.at(-1);
  const points=[];let ctr=null;
  for(const m of samples){
   const focus=hand?['W','G']:move==='calf'?['K','A','toe']:move==='wrist'?['E','W','G']:move==='neck'?['B','N','G','E']:
    lower?['J','K','A','toe',...(move==='squat'||move==='sled'?['N']:['B'])]:['N','S','E','G','B'];
   if(!hand)for(const k of focus)points.push(project(m[k]));
   if(hand){points.push(...[sub(m.W,m.G),mul(sub(m.E,m.G),.25),mul(m.th,8),mul(m.th,-8),[0,6,0],[0,-6,0]].map(v=>project(v)));continue}
   if((!lower&&move!=='wrist'&&move!=='neck')||move==='adduct'){
    const l=m.limbs[1];points.push(project(move==='adduct'?l.K:l.S));
    if(!l.off&&move!=='adduct')points.push(project(l.G),project(l.E))
   }
   if(d.bench!=null)points.push(...m.bench.map(project));
   points.push(...m.anchors.map(project))
  }
  const w=canvas.width,h=canvas.height,px=w/400,
   span=j=>{const a=points.map(p=>p[j]);return [Math.min(...a),Math.max(...a)]},
   [x0,x1]=span(0),[y0,y1]=span(1),margin=hand?5:move==='calf'||move==='wrist'?10:16,
   zoom=Math.min((w-50*px)/(x1-x0+margin*2),(h-24*px)/(y1-y0+margin*2)),
   project3=(p,dir=false)=>{const [x,y,z]=project(p);return dir?[x*zoom,y*zoom,z*zoom]:
    [w/2+(x-(ctr?ctr[0]:(x0+x1)/2))*zoom,h/2+(y-(ctr?ctr[1]:(y0+y1)/2))*zoom,5000+z*zoom]},
   screen=p=>project3(p).map(v=>v/px),
   ctx=canvas.getContext('2d'),g=renderer(ctx,w,h,project3,zoom);
  const tracks=[samples.map(m=>screen(m[alt&&d.alt&&move==='press'?'E':path]))];
  if(key==='dbcurl')tracks.push(samples.map((_,i)=>screen(pose(key,i/32,true).G)));
  function line(points,c,width=1.6,dash=[]){
   ctx.beginPath();ctx.setLineDash(dash);for(const [x,y] of points)ctx.lineTo(x,y);
   ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke();ctx.setLineDash([])
  }
  function ring([x,y],r,c,fill='#171825'){
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=1.8;ctx.strokeStyle=c;ctx.stroke()
  }
  function label(p,text,color,side,dy=0){
   ctx.font='600 14px -apple-system, BlinkMacSystemFont, Arial, sans-serif';
   const width=ctx.measureText(text).width+16;
   let x=p[0]+side*(width/2+21);
   if(x<width/2+5||x>395-width/2)x=p[0]-side*(width/2+21);
   x=Math.max(width/2+6,Math.min(394-width/2,x));
   const y=Math.max(15,Math.min(h/px-16,p[1]+dy));
   line([p,[x,y]],color,1.25);
   ctx.fillStyle='#141622f5';ctx.beginPath();ctx.roundRect(x-width/2,y-12,width,24,7);ctx.fill();
   ctx.strokeStyle=color+'61';ctx.lineWidth=1;ctx.stroke();
   ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,x,y+.8)
  }
  function overlay(m,swap){
   const pathPts=tracks[swap?1:0],a=pathPts[0],b=pathPts.at(-1);
   ctx.save();ctx.scale(px,px);ctx.lineJoin='round';ctx.lineCap='round';
   if(d.bench!=null&&yaw>35&&yaw<145){
    const [p,q]=m.bench.map(screen),dir=q[0]>p[0]?1:-1,angle=Math.atan2(q[1]-p[1],q[0]-p[0]);
    const base=dir>0?0:angle>0?Math.PI:-Math.PI;
    line([q,p,[p[0]+dir*48,p[1]]],'#d1d6edcc',1.25,[4,4]);
    line(Array.from({length:20},(_,i)=>{const t=base+(angle-base)*i/19;return [p[0]+23*Math.cos(t),p[1]+23*Math.sin(t)]}),'#e0e5ff');
    label([p[0]+dir*33,p[1]],d.bench+'°','#e0e5ff',dir,0)
   }
   if(m.anchors.length){
    const p=screen(m.anchors[0]);
    ring(p,5,amber);label(p,d.cable,amber,p[0]<200?1:-1,p[1]<40?12:-10)
   }
   const flare=alt&&d.alt&&(move==='press'||move==='row');
   if(flare){
    // This view looks squarely at the torso, so the angle from the ribs
    // is independent of bench tilt. Trace the elbow instead of the grip.
    const ref=move==='row'?end:start,dir=move==='row'?-1:1;
    const angle=Math.atan2(Math.abs(ref.E[0]-ref.S[0]),dot(sub(ref.S,ref.E),ref.U))/rad;
    const j=screen(ref.S),k=screen(ref.E),r=Math.min(32,len(sub(k,j).slice(0,2))*.66);
    line([[j[0],j[1]+55],j,k],mint,1.45,[4,3]);
    line(Array.from({length:19},(_,i)=>[j[0]+dir*r*sin(angle*i/18),j[1]+r*cos(angle*i/18)]),mint);
    label(k,Math.round(angle/5)*5+'°',mint,dir,24)
   }
   if(move==='raise'||(move==='row'&&!flare)){
    const j=screen(end.S);
    line([j,b],mint,1.5,[4,4]);
    if(move==='raise')line([j,screen(at(end.S,Y,-32))],mint,1.3,[4,4]);
    if(move==='row'){
     const f=screen(end.W),v=unit(sub(j,b).slice(0,2)),r=unit(sub(f,b).slice(0,2)),p=b.slice(0,2);
     line([at(p,v,11),at(at(p,v,11),r,11),at(p,r,11)],mint,1.7)
    }
   }
   line(pathPts,'#161624bb',4.5);line(pathPts,violet,2.3);
   const i=21,tip=pathPts[i],v=unit(sub(tip,pathPts[i-3]).slice(0,2)),r=[-v[1],v[0]];
   line([at(at(tip,v,-6),r,4),tip,at(at(tip,v,-6),r,-4)],violet,2.5);
   ring(a,3.2,violet);ring(b,4,violet,violet);
   if(move==='row'&&d.chest)ring(screen(m.E),4.5,mint);
   const bottom=move==='press'&&d.bench!=null&&key!=='incline',point=bottom?a:b;
   if(!flare)label(point,stop,violet,point[0]<200?-1:1,point[1]<150?-17:17);
   const pivot=screen(m[axis]);
   ring(pivot,6.3,mint);ring(pivot,1.4,mint,mint);
   ctx.restore()
  }
  // A close-up of the working hand shows the grip: thumb direction and back of the hand.
  const grip=guides&&!hand&&!lower&&!['neck','crunch'].includes(move)&&key!=='latM'&&(()=>{
   const c=document.createElement('canvas');c.width=c.height=Math.round(w*.27);return [c,camera(c,key,alt,false,true)]})();
  return (u,swap=false)=>{
   const m=pose(key,u,swap);
   if(hand)ctr=project(m.G);
   g.clear();athlete(m,g);
   for(const item of m.gear)g.tube(...item);
   g.finish();
   if(grip){
    const [c,draw]=grip,sz=c.width,x=8*px,y=h-sz-8*px;draw(u,swap);
    ctx.save();ctx.beginPath();ctx.roundRect(x,y,sz,sz,12*px);ctx.fillStyle='#1b1c2b';ctx.fill();ctx.clip();
    ctx.drawImage(c,x,y);ctx.restore();
    ctx.beginPath();ctx.roundRect(x,y,sz,sz,12*px);ctx.strokeStyle='#c4b2ff55';ctx.lineWidth=1.5*px;ctx.stroke()
   }
   if(guides)overlay(m,swap)
  }
 }
 const names={S:'Shoulder',E:'Elbow',G:'Hand',K:'Knee',A:'Ankle',toe:'Forefoot',W:'Wrist',B:'Spine',C:'Neck',J:'Hip',N:'Head'};
 function html(key){
  const {axis,path}=specs[key];
  return `<section data-demo="${key}" class="studio">
   <div class="dmTop"><button class="dmGuides" aria-label="Movement guides" aria-pressed="true"><i></i>${names[axis]}<b>↗</b><span>${names[path]} path</span></button>
   <button class="dmView" aria-label="Alternate view" aria-pressed="false"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10"/></svg>View</button></div>
   <canvas width="800" height="600" role="img" aria-label="${esc(EX[key].n)}. ${names[path]} path. ${specs[key].stop}.${specs[key].cable?' '+specs[key].cable+' pulley.':''}"></canvas>
</section>`
 }
 let dispose;
 function start(){
  dispose?.();
  const el=panel.querySelector('[data-demo]');if(!el)return;
  const key=el.dataset.demo,canvas=el.querySelector('canvas'),
   view=el.querySelector('.dmView'),guides=el.querySelector('.dmGuides'),
   [e,p,c,q]=[...EX[key].tempo].map(Number),lift=c||.9,hold=q||.52,lower=e||1,period=lift+hold+lower+(p||.55);
  let time=-.5,swap=false,alt=false,show=true,frame,last=performance.now(),draw,prev,visible=true;
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting});
  observer.observe(canvas);
  function paint(){
   const t=time-lift-hold,x=time<0?0:time<lift?time/lift:t<0?1:t<lower?1-t/lower:0;
   if(x!==prev){draw(x*x*(3-2*x),swap);prev=x}
  }
  function tick(now){
   if(!el.isConnected||!panel.open){dispose();return}
   if(visible&&now-last>=31){
    time+=Math.min(100,now-last)/1000;
    if(time>=period){
     time-=period;
     if(key==='dbcurl'){swap=!swap;prev=null}
    }
    last=now;paint()
   }
   frame=requestAnimationFrame(tick)
  }
  function rebuild(){
   const d=specs[key],path=alt&&d.alt&&d.move==='press'?'E':d.path;
   guides.querySelector('span').textContent=names[path]+' path';
   draw=camera(canvas,key,alt,show);prev=null;paint()
  }
  view.onclick=()=>{view.setAttribute('aria-pressed',alt=!alt);rebuild()};
  guides.onclick=()=>{guides.setAttribute('aria-pressed',show=!show);rebuild()};
  dispose=()=>{cancelAnimationFrame(frame);observer.disconnect();panel.removeEventListener('close',dispose)};
  panel.addEventListener('close',dispose);
  rebuild();frame=requestAnimationFrame(tick)
 }
 return {specs,html,start}
})();
const {specs:DEMO,html:demoPlayer,start:demoStart}=formView;
const cueList=(a,t)=>a?.length?`<h3 class="cueHead">${t}</h3><ul class="cues">${a.map(c=>`<li>${esc(c)}</li>`).join('')}</ul>`:'';
function demoSheet(ex,back){
 const d=DEMO[ex],e=EX[ex],w=HOW[ex];if(!d)return;
 const list=(t,a)=>cueList(a,t);
 sheet(e.n,`${back?`<button class="text" id="dmBack">${icon('left',16)}Back</button>`:''}<p class="note">${esc(w?.w||e.m)} · Tempo ${e.tempo}</p>${demoPlayer(ex)}
 ${list('Setup',w?.s)}${list('Do',w?.d)}
 <a class="primary" href="https://www.youtube.com/results?search_query=${encodeURIComponent(e.n)}" target="_blank" rel="noopener">${icon('play',18)} Watch a video</a>`);
 if(back)$('dmBack').onclick=back;
 demoStart()}
/* Mirrored muscle maps, cropped to the relevant upper or lower body. */
function muscle(group){
 const lower=['calves','quads','hams','adductors'].includes(group);
 const back=['traps','back','hams','calves','triceps'].includes(group);
 const shape=(g,d)=>`<path d="${d}" fill="url(#${g===group?'active':'base'})"/>`;
 const arm=shape('delts','M14 17Q2 17 4 34L12 29 19 20Z')+
 shape(back?'triceps':'biceps','M4 34L12 29Q14 39 5 46L2 45Z')+
 shape('forearms','M2 45L6 46 1 67H-5Z');
 const torso=shape('neck','M27 -2H37L38 10 32 18 26 10Z')+
 shape('traps','M26 7Q25 13 10 17L22 24 32 36V14Z')+
 (back?shape('back','M14 19L24 22 32 35V58L22 51 13 32Z')+
 shape('back','M15 21Q19 26 29 29Q20 39 15 32Z'):
 shape('','M14 26L32 27V64L22 59 18 43Z')+
 shape('chest','M13 23Q15 17 31 20V33Q23 39 13 30Z')+
 [36,43,50,57].map(y=>shape('abs',`M24 ${y}l7-1v7l-6 0Z`)).join(''))+arm;
 const leg=shape('','M15 0H32V19L24 30 13 17Z')+
 shape(back?'hams':'quads','M13 13Q25 18 26 32L23 45 17 42Q10 26 13 13Z')+
 shape('adductors','M22 17L32 21 25 40Q27 30 22 17Z')+
 shape('','M17 42L23 44 24 51 16 50Z')+
 shape('calves','M16 49L24 50Q26 56 21 72L16 79Q9 60 16 49Z');
 const side=lower?leg:torso;
 return `<svg aria-hidden="true" class="muscle" viewBox="${lower?(group==='calves'?'1 30 62 62':'2 0 60 60'):'0 3 64 64'}" stroke="#272437" stroke-width="1"><g>${side}</g><g transform="translate(64 0) scale(-1 1)">${side}</g></svg>`
}
