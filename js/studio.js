/* Offline 3D studio. Coordinates in cm, with +x lateral, +y up and +z forward.
   The exercise presets and movement guides live in form.js. */
const formStudio=(()=>{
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
 // Satin porcelain anatomy, graphite textiles and machined steel.

 const pearl=0xdbe3fa,light=0xdde1eb,cloth=0x2e324b,trim=0x9976ff,
  pad=0x393d58,frame=0x535975,steel=0x9eaac4,rubber=0x25283c,
  wire=0xfdb863,seam=0x171927;
 // Precompute local positions and smooth normals for the durag.
 function sculpt(rows,cols,section){
  const rings=Array.from({length:rows+1},(_,j)=>Array.from({length:cols},(_,i)=>section(j/rows,i*360/cols)));
  for(const [j,ring] of rings.entries())for(const [i,node] of ring.entries()){
   const horizontal=sub(ring[(i+1)%cols].p,ring[(i+cols-1)%cols].p);
   const vertical=sub(rings[Math.min(rows,j+1)][i].p,rings[Math.max(0,j-1)][i].p);
   node.normal=unit(cross(horizontal,vertical))
  }
  return rings
 }
 // A tied durag sits above the brows and sweeps down to the nape.
 function capPoint(t,a,extra=0){
  const y=-.25+5.25*cos(a),h=y+(12.8-y)*t;
  const r=Math.sqrt(Math.max(.0001,1-(Math.max(0,h-3)/9.81)**2));
  const fold=.14*sin(t*175+sin(a*3)*24)*(1-t)+extra;
  return [(8.75+fold)*r*sin(a),h,(10.85+fold)*r*cos(a)]
 }
 const crown=sculpt(28,64,(t,a)=>({p:capPoint(t,a),color:0x353450}));
 const bandMesh=sculpt(8,64,(t,a)=>({p:capPoint(t*.19,a,.24),color:t<.125?0x777398:seam}));
 const previewMeshes=new Map([crown,bandMesh].map(rings=>[
  rings,rings.filter((_,i)=>!(i%2)).map(row=>row.filter((_,i)=>!(i%2)))
 ]));
 // A small depth-buffered renderer keeps the artifact offline and works without GPU access.
 // Profiles are rings [distance along segment, radius across, radius in depth].
 function renderer(ctx,w,h){
  let project,zoom,hotColor;
  let gpu,img,data,depth;
  const sides=w<320?12:w<=540?16:24,cs=Array.from({length:sides},(_,i)=>[cos(i*360/sides),sin(i*360/sides)]);
  function tri(a,b,c,color){
   if(gpu)return gpu.tri(a,b,c,color);
   const x=a[0],y=a[1],bx=b[0]-x,by=b[1]-y,cx=c[0]-x,cy=c[1]-y,D=bx*cy-by*cx;
   if(Math.abs(D)<.001)return;
   const x0=Math.max(0,Math.ceil(Math.min(x,b[0],c[0]))),x1=Math.min(w-1,Math.max(x,b[0],c[0])),
    y0=Math.max(0,Math.ceil(Math.min(y,b[1],c[1]))),y1=Math.min(h-1,Math.max(y,b[1],c[1]));
   const ux=cy/D,vx=-by/D,uy=-cx/D,vy=bx/D,dz=b[2]-a[2],ez=c[2]-a[2],dl=b[3]-a[3],el=c[3]-a[3],
    R=color>>16,G=(color>>8)&255,B=color&255,
    ds=b[4]-a[4],es=c[4]-a[4];
   for(let j=y0;j<=y1;j++){
    let u=(x0-x)*ux+(j-y)*uy,v=(x0-x)*vx+(j-y)*vy,i=j*w+x0;
    for(let k=x0;k<=x1;k++,u+=ux,v+=vx,i++){
     if(u<-.00001||v<-.00001||u+v>1.00001)continue;
     const z=a[2]+dz*u+ez*v;
     if(z<=depth[i])continue;
     depth[i]=z;
     const l=a[3]+dl*u+el*v,p=i*4;
     const spec=a[4]+ds*u+es*v;
     data[p]=R*l+spec;data[p+1]=G*l+spec*1.04;data[p+2]=B*l+spec*1.25;
     data[p+3]=255
    }
   }
  }
  function mesh(rings,base,up,front){
   if(w<=540)rings=previewMeshes.get(rings);
   const origin=project(base),r=project(X,true),n=project(up,true),f=project(front,true);
   function transform(x,y,z){
    return [x*r[0]+y*n[0]+z*f[0],x*r[1]+y*n[1]+z*f[1],x*r[2]+y*n[2]+z*f[2]]
   }
   let prev;
   for(const row of rings){
    const ring=row.map(({p,normal})=>{
     const [x,y,z]=transform(...p),[nx,ny,nz]=transform(...normal);
     const key=Math.max(0,(-.52*nx-.72*ny+.46*nz)/zoom);
     const l=.36+.71*key+.14*Math.max(0,(nx-.35*ny)/zoom);
     const rim=65*(1-Math.min(1,Math.abs(nz/zoom)))**3;
     return [origin[0]+x,origin[1]+y,origin[2]+z,l,rim+23*key**9]
    });
    if(prev)for(let i=0;i<ring.length;i++){
     const j=(i+1)%ring.length,paint=row[i].color;
     tri(prev[i],ring[i],ring[j],paint);tri(prev[i],ring[j],prev[j],paint)
    }
    prev=ring
   }
  }
  function loft(a,b,profile,color,axis=X,box=false,bow=null){
   const d=sub(b,a),L=len(d);if(L<.001)return;
   const n=unit(d),r=perp(n,Math.abs(dot(n,axis))>.999?Math.abs(n[1])<.9?Y:Z:axis),f=cross(r,n);
   const A=project(a),end=project(b),radius=zoom*profile.reduce((r,p)=>Math.max(r,p[1],p[2]||0),0);
   if(Math.max(A[0],end[0]) < -radius||Math.min(A[0],end[0])>w+radius||
      Math.max(A[1],end[1]) < -radius||Math.min(A[1],end[1])>h+radius)return;
   const metal=color===steel||color===frame,matte=color===cloth||color===pad||color===rubber;
   const N=project(n,true),R=project(r,true),F=project(f,true),curve=bow&&project(bow,true);
   let prev;
   profile.forEach(([t,rx,ry=rx],i)=>{
    const lo=profile[Math.max(i-1,0)],hi=profile[Math.min(i+1,profile.length-1)],
     ds=L*(hi[0]-lo[0]),dx=hi[1]-lo[1],dy=(hi[2]??hi[1])-(lo[2]??lo[1]);
    const ring=cs.map(([u,v])=>{
     const x=box?Math.sign(u)*Math.abs(u)**.32:u,y=box?Math.sign(v)*Math.abs(v)**.32:v;
     const nx=(box?x**5:x)/rx,ny=(box?y**5:y)/ry,nz=-(dx*x*nx+dy*y*ny)/ds,q=Math.hypot(nx,ny,nz)*zoom;
     const lx=(R[0]*nx+F[0]*ny+N[0]*nz)/q,ly=(R[1]*nx+F[1]*ny+N[1]*nz)/q,lz=(R[2]*nx+F[2]*ny+N[2]*nz)/q;
     // Broad softbox, grazing blue rim and a pair of strip reflections in metal.
     const key=Math.max(0,-.52*lx-.72*ly+.46*lz),edge=1-Math.min(1,Math.abs(lz));
     const lit=(color===hotColor ? .72 : .34)+.71*key+.16*Math.max(0,lx-.35*ly);
     const shine=Math.max(0,-.32*lx-.43*ly+.844*lz);
     const spec=(matte?12:32)*shine**12+84*edge**3+
      (metal?112*Math.max(0,1-7*Math.abs(lz-.73))+55*Math.max(0,1-11*Math.abs(lz-.94)):0);
     const z=L*t,r=rx*x,f=ry*y;
     const p=[A[0]+N[0]*z+R[0]*r+F[0]*f,A[1]+N[1]*z+R[1]*r+F[1]*f,A[2]+N[2]*z+R[2]*r+F[2]*f,lit,spec];
     if(curve)for(let k=0;k<3;k++)p[k]+=curve[k]*4*t*(1-t);
     return p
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
  const count=w<320?7:14,ellipse=Array.from({length:count+1},(_,i)=>[(1-cos(i*180/count))/2,Math.max(.001,sin(i*180/count))]);
  function oval(a,b,x,color,y=x,axis=X){
   loft(a,b,ellipse.map(([t,r])=>[t,r*x,r*y]),color,axis)
  }
  function finish(){
   if(gpu)return gpu.finish(ctx);
   if(w<=400){ctx.putImageData(img,0,0);return}
   // Depth-aware contact shading. Nearby surfaces occlude one another,
   // while objects far in front (e.g. a grip) do not cast an outline.
   const p=Math.max(1,Math.round(zoom*.72)),row=p*w;
   const occlude=delta=>{
    const t=delta/p;
    return t>1.6&&t<19?Math.min(1,(t-1.6)*.65,(19-t)*.1):0
   };
   for(let i=0;i<depth.length;i++){
    const z=depth[i];if(!z)continue;
    const shade=occlude(depth[i+p]-z)+occlude(depth[i-p]-z)+
     occlude(depth[i+row]-z)+occlude(depth[i-row]-z)+
     occlude(depth[i+p+row]-z)+occlude(depth[i-p-row]-z)+
     occlude(depth[i+p-row]-z)+occlude(depth[i-p+row]-z);
    const k=i*4,l=1-.068*shade;
    data[k]=data[k]*l;data[k+1]=data[k+1]*l;data[k+2]=data[k+2]*l+3
   }
   ctx.putImageData(img,0,0)
  }
  function clear(projection,scale,u){
   hotColor=accent(u);
   project=projection;zoom=scale;
   gpu=w>=560&&studioGPU();
   if(gpu)return gpu.start(w,h);
   if(!img){img=ctx.createImageData(w,h);data=img.data;depth=new Float32Array(w*h)}
   depth.fill(0);data.fill(0)
  }
  return {mesh,loft,tube,oval,finish,clear}
 }
 const accent=u=>0xff783d-Math.round(u*36)*256;
 // A purpose-built articulated demonstrator. Each shell follows a pair
 // of landmarks, so the hand, joint guides and handles stay in register.
 function athlete(m,g,grip=false){
  const {mesh,loft,oval,tube}=g,{H,B,C,U,F,N,D,face,limbs,muscle,effort}=m;
  const mint=0x75ffdf,carbon=0x25283d,alloy=0x939fbd;
  const hot=accent(effort);
  const active=(zone,base=pearl)=>zone===muscle?hot:base;
  const bearing=(p,r)=>oval(at(p,Y,-r),at(p,Y,r),r,carbon);
  function hinge(p,axis,r){
   bearing(p,r);
   const disc=(h,t,w,c)=>tube(at(p,axis,h*r),at(p,axis,t*r),w*r,c);
   disc(.54,.91,.77,frame);disc(.9,.96,.59,trim);disc(.95,1,.43,seam)
  }
  for(const {s,S,E,W,G,th,off} of limbs){
   if(grip&&m.s!==s)continue;
   const side=mul(X,s),arm=unit(sub(E,S)),fore=unit(sub(W,E));
   const paint=(zone,base)=>off?base||pearl:active(zone,base);
   if(!grip){
    const flex=1-dot(arm,fore);
    const mid=m.reference[s===1?0:1],midArm=unit(sub(mid.E,mid.S)),midFore=unit(sub(mid.W,mid.E));
    const guide=Math.abs(dot(midArm,midFore))<.99999?perp(midArm,midFore):Math.abs(dot(arm,F))<.95?F:U;
    const pole=perp(arm,Math.abs(dot(arm,fore))<.99999?fore:guide);
    tube(at(C,side,10),S,5.7,carbon);
    tube(S,E,4.3,carbon);
    // The upper-arm plates contract towards the shoulder during flexion.
    const edge=(t,h)=>at(mix(S,E,t),pole,h);
    oval(edge(.15,2),edge(.96-.06*flex,2),5.45,paint('biceps'),4.65+flex*.9,cross(arm,pole));
    oval(edge(.09,-2.45),edge(.94,-2.2),5.8,paint('triceps',alloy),4.65,cross(arm,pole));
    // Each head wraps around a common socket. The insertion follows
    // the lateral humerus, independent of elbow flexion and grip.
    bearing(S,7.4);
    const plate=(head,base)=>!off&&m.delt===head?hot:base;
    const lift=dot(arm,U),over=Math.max(0,lift),out=dot(arm,side);
    // Rotate the outer-arm direction towards the top of the shoulder
    // during abduction, keeping the attachment clear of the elbow.
    const lateral=unit(at(mul(side,1-.88*out*out),U,out));
    const insertion=at(at(S,arm,15),lateral,5.9);
    // Anterior and posterior fans begin on the outer clavicle and
    // scapular spine. Offset the two edges of their shared insertion.
    for(const sign of [1,-1]){
     const front=sign===1,dir=mul(F,sign);
     const origin=at(at(at(S,side,front?-5:-8),U,front?1.6:2.6),dir,front?6.8:6);
     const facing=unit(at(dir,U,Math.max(0,dot(arm,dir))*1.35));
     const tip=at(insertion,facing,3.6);
     const bow=at(at(mul(side,2+over*2.5),U,-3.6*over),dir,2.6);
     loft(origin,tip,[[0,.05],[.06,3.4,2.1],[.19,5.4,3.5],[.36,6.1,4.2],
      [.54,5.6,4.1],[.75,3.75,3.4],[.93,1.6,1.7],[1,.05]],
      front?plate('front',pearl):plate('rear',0xb5c1e0),cross(sub(tip,origin),facing),false,bow)
    }
    // The middle head arches over the acromion and down the outer arm.
    const acromion=at(at(S,side,.5),U,6.9);
    const arch=at(mul(side,5.1+over*2),U,2.4-4*over);
    loft(acromion,insertion,[[0,.05],[.05,3.8,2],[.12,5.4,3.2],[.24,6.3,4.3],[.33,6.6,4.7],[.42,6.55,4.65],
     [.61,5.4,4.1],[.81,3.6,2.8],[.96,1.35,1.15],[1,.05]],
     plate('side',0xced7f3),F,false,arch);
    hinge(E,perp(arm,Math.abs(dot(arm,X))>.93?F:side),5.1)
   }
   tube(E,W,3,carbon);
   loft(E,W,[[.12,3],[.18,5.1],[.29,5.65],[.49,5.1],[.84,3.45],[.91,3.25],[.94,2.4]],paint('forearms'));
   const along=unit(sub(G,W)),back=mul(cross(along,th),-s);
   const hand=(h,z,x=0)=>at(at(at(G,along,h),back,z),th,x);
   bearing(W,3.25);
   tube(hand(-7,1),hand(.5,2.6),4.45,carbon,1.85,th,true);
   tube(hand(-6,2.6),hand(-.3,4),3.8,pearl,.8,th,true);
   for(const x of [-3.25,-1.1,1.05,3.2]){
    tube(hand(-.7,2.8,x),hand(3,1.4,x),1,pearl);
    tube(hand(3,1.5,x),hand(2,-2.05,x),.98,alloy);
    tube(hand(2,-2,x),hand(-.7,-2.65,x),.95,pearl)
   }
   tube(hand(-5,1,3.5),hand(-3,-2.8,4.3),1.42,alloy);
   tube(hand(-3,-2.8,4.3),hand(-.75,-3.1,1.4),1.32,pearl)
  }
  if(grip)return;
  const torso=(x,h,z)=>at(at(at(B,X,x),U,h),F,z);
  const lower=unit(sub(B,H));
  loft(at(H,lower,-10),B,[[0,6,7],[.2,15,10],[.49,17,12],[.8,13,10],[1,11,8]],carbon);
  tube(mix(H,B,.29),mix(H,B,.47),15.6,cloth,12.1);
  tube(mix(H,B,.44),mix(H,B,.49),15.65,trim,12.15);
  loft(torso(0,-7,0),torso(0,36,0),[[0,12,8],[.3,12,9],[.62,16,10],[.87,20,10],[1,6,5]],carbon);
  for(const {s,S} of limbs){
   const chest=active('chestM');
   // Independent breastplates, abdominal ribs and scapular panels.
   loft(torso(s*6.6,14,6),at(mix(C,S,.53),F,5),[[0,3,2],[.07,6.7,4],[.18,7.7,5.7],[.42,8.8,6.8],[.7,9,6.45],[.91,8.2,5],[1,3,1]],chest,X);
   oval(torso(s*1,29,6),at(S,F,4),5.2,m.delt==='front'&&muscle==='chestU'?0xffd08c:active('chestU',chest),5.8,U);
   // Recessed collar and luminous status strips.
   tube(torso(s*1,34,5),torso(s*12,36,3),1,frame);
   oval(torso(s*3,36,-2),at(S,F,-2),5.2,active('traps',alloy),6,U);
   oval(torso(s*5,14,-6),at(S,F,-5),8,m.delt==='rear'&&muscle==='back'?0xffd08c:active('back'),5);
   oval(torso(s*6,-2,-5),torso(s*14,26,-5),7.5,active('lats',alloy),6.5);
   for(let j=0;j<3;j++){
    const r=4.65+j*.62,h=j*6.25-4;
    loft(torso(s*(r+.48),h,7),torso(s*(r+.48),h+6,7.5),[[0,r*.63,2],[.18,r*.92,3.1],[.62,r,3.65],[.92,r*.97,3.2],[1,r*.63,2]],active('abs',alloy),X,true)
   }
  }
  // Recess the Forma mark between the two chest plates.
  tube(torso(0,22,9.5),torso(0,29,9.5),3.15,carbon,1.4,X,true);
  for(let i=-1;i<=1;i++){
   tube(torso(i*1.38-.61,24,10.95),torso(i*1.38+.61,27,10.95),.41,mint)
  }
  tube(C,N,5.9,active('neck',carbon));
  tube(at(C,D,-1),at(C,D,3),7.4,frame);
  tube(at(C,D,2),at(C,D,2.55),7.5,trim);
  tube(torso(0,32,-10),torso(0,15,-10),2.5,frame);
  for(let j=0;j<3;j++)tube(torso(0,29-j*3,-12.4),torso(0,28-j*3,-12.4),1.25,mint,.4);
  const skull=at(N,D,2.3),head=(h,z,x=0)=>at(at(at(skull,D,h),face,z),X,x);
  // A single smoked face shield and luminous sight line indicate gaze.
  loft(head(-12,1),head(6,0),[[0,2,3],[.08,4.7,6.7],[.31,7.1,8.6],[.68,8.2,9.9],[1,7.8,9]],pearl);
  loft(head(-8,4),head(4.9,3),[[0,3,4.6],[.14,6,6.2],[.42,7.8,7.65],[.88,8,7.6],[1,6.7,7.27]],0x161b32,X,true);
  for(const s of [-1,1]){
   tube(head(.2,11.04,0),head(.2,10.8,5.7*s),.52,mint,.59,D)
  }
  for(const s of [-1,1]){
   tube(head(-1,0,s*7),head(-1,0,s*8.8),3.45,carbon);
   tube(head(-1,0,s*8.7),head(-1,0,s*9),2.45,trim);
   tube(head(-1,0,s*8.98),head(-1,0,s*9.2),1.75,seam)
  }
  mesh(crown,skull,D,face);mesh(bandMesh,skull,D,face);
  // Crown piping, knot, folded flap and two slim ties. Keep the ends close
  // to the neck on a pad, and let them hang under gravity when upright.
  const cap=(t,a)=>{const [,h,z]=capPoint(t,a,.18);return head(h,z)};
  for(const a of [0,180])for(let j=2;j<10;j++)tube(cap(j/10,a),cap((j+1)/10,a),.19,0x83809e);
  const knot=head(-3.5,-10);
  oval(head(-5.7,-9.7),head(-1.4,-10.6),2.65,cloth,2.2);
  const down=unit(at(mul(D,-1),Y,-.45)),tail=at(knot,down,14);
  loft(knot,tail,[[0,2,.9],[.25,4.8,1.25],[.82,6,.85],[1,5.6,.5]],cloth);
  for(const {s} of limbs){
   const R=mul(X,s);
   const tie=at(at(knot,R,4),face,-1),tip=at(at(tail,R,s===1?6.3:4.5),down,s===1?1.4:4.6);
   oval(knot,tie,1.5,seam);
   loft(tie,at(tip,face,-1.6),[[0,1.5,1],[.4,1.2,.65],[.9,1.64,.42],[1,1.4,.34]],0x484664);
  }
  for(const {s,J,K,A,T,off} of limbs){
   const R=mul(X,s),shin=unit(sub(A,K)),q=unit(cross(sub(K,J),X)),calf=unit(cross(shin,X));
   const paint=(zone,base)=>off?base||pearl:active(zone,base);
   tube(J,K,5.75,carbon);
   const quad=(t,d)=>at(mix(J,K,t),q,d);
   loft(quad(.13,2),quad(.92,2),[[0,6],[.23,9.4],[.47,9.5],[.8,7.3],[1,5]],paint('quads'));
   oval(quad(.04,-3.5),quad(.94,-3),8.6,paint('hams',alloy),6.6);
   oval(at(quad(.21,1),R,-6),at(quad(.8,0),R,-4),4.1,paint('adductors',alloy));
   const hip=at(J,q,1),cuff=quad(.31,1);
   loft(hip,cuff,[[-.64,4],[0,11.5],[.65,11.55],[1,11.2]],cloth);
   tube(mix(hip,cuff,.88),cuff,11.5,trim);
   hinge(K,R,6.45);
   tube(K,A,3.65,carbon);
   loft(K,A,[[.1,3.8],[.19,6],[.33,6.3],[.65,4.6],[.87,3.75]],pearl);
   oval(at(mix(K,A,.1),calf,-3),at(mix(K,A,.75),calf,-2),6.2,paint('calves',alloy),5.4);
   const sole=cross(X,T);
   tube(at(A,shin,-11),A,4.25,cloth);tube(at(A,shin,-11),at(A,shin,-10),4.4,trim);
   const heel=at(A,T,-6),toe=at(A,T,19);
   loft(at(heel,sole,1),at(toe,sole,4),[[0,3,3],[.14,5,6.7],[.4,5.1,6.4],[.68,5.6,4],[.92,5.6,3],[1,3,2]],cloth);
   tube(at(heel,sole,7),at(toe,sole,7),5.6,light,1.4,X,true);
   tube(at(heel,sole,8.5),at(toe,sole,8.5),5.5,rubber,.65,X,true);
   for(let i=0;i<4;i++){
    const p=at(at(A,T,2+i*2.3),sole,-4+i*.99);
    tube(at(p,X,-3.6),at(p,X,3.6),.5,light)
   }
   tube(at(at(A,R,4.9),sole,.1),at(at(A,R,5.2),T,9),.9,trim)
  }
 }
 return {X,Y,Z,O,rad,sin,cos,mul,plus,sub,dot,len,unit,cross,at,mix,arc,up,front,perp,bend,cloth,trim,pad,frame,steel,rubber,wire,seam,renderer,athlete}
})();
