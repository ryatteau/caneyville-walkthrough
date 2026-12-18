import * as T from 'three';
import { rooms, outline, racks, perimeter, counters, feature } from './layout.mjs';

const paint = (color, options = {}) => new T.MeshStandardMaterial({ color, roughness: 0.82, ...options });
const shape = { box: new T.BoxGeometry(), can: new T.CylinderGeometry(.5, .5, 1, 12) };
const mix = [0xddd9c9,0x494c47,0x9c563d,0xbb8a42,0x3d6667,0xaeb9ab];

export function buildStore() {
  const scene = new T.Scene();
  scene.background = new T.Color(0x313432);
  const ceiling = new T.Group();
  const stock = new T.Group();
  const shell = new T.Group();
  scene.add(shell, ceiling, stock);
  const batches = new Map();
  const cream = paint(0xe9e4d5), steel = paint(0xb8b3a0), dark = paint(0x3c403e);
  const wall = paint(0xe2dfd1), trim = paint(0x5e614f), orange = paint(0xcb5b28);
  const wood = paint(0xa5744d), black = paint(0x252927), white = paint(0xf7f1df);
  const silver = paint(0xc3c8c5, { metalness: .18 });
  const glow = new T.MeshBasicMaterial({ color: 0xfff5dc });
  const glass = paint(0x668c91, { transparent: true, opacity: .27, depthWrite: false });
  const floor = paint(0xffffff, { map: texture(256, 256, (ctx) => {
    ctx.fillStyle = '#bdb7ab'; ctx.fillRect(0, 0, 256, 256);
    let seed = 123;
    for (let i = 0; i < 6200; i++) {
      seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
      ctx.fillStyle = seed % 2 ? '#40393213' : '#fffbeb27';
      ctx.fillRect(seed % 256, (seed >>> 14) % 256, 1 + (seed >>> 24) % 4, 1);
    }
    ctx.fillStyle = '#786d5d28'; ctx.fillRect(0,0,256,1); ctx.fillRect(0,0,1,256);
  }, true) });
  const packages = mix.map((color, i) => paint(0xffffff, { map: texture(128,128,ctx => {
    ctx.fillStyle = '#' + color.toString(16).padStart(6,'0'); ctx.fillRect(0,0,128,128);
    ctx.fillStyle = '#f3ecda'; ctx.fillRect(8,31,112,65);
    ctx.fillStyle = '#262925'; ctx.font = 'bold 18px Arial'; ctx.textAlign = 'center';
    ctx.fillText(['INTERIOR','PRO SERIES','WORKSHOP','TRADE','HARDWARE','SUPPLY'][i],64,59);
    ctx.fillRect(23,70,82,4); ctx.fillRect(37,80,54,2);
  }) }));
  const shadowMaterial = new T.MeshBasicMaterial({ map: texture(96,96,ctx => {
    const g = ctx.createRadialGradient(48,48,4,48,48,48);
    g.addColorStop(0,'#24201980');g.addColorStop(1,'#24201900');
    ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
  }), transparent:true, depthWrite:false });
  const shadowGeometry = new T.PlaneGeometry();
  shadowGeometry.rotateX(-Math.PI/2);
  function instance(x,y,z,w,h,d,material,group=shell,geometry=shape.box) {
    const key = [group.id, material.id, geometry.id].join('/');
    if (!batches.has(key)) batches.set(key,{ group, material, geometry, placements: [] });
    batches.get(key).placements.push([x,y,z,w,h,d]);
  }
  function shadow(x,z,w,d) {
    instance(x,.007,z,w,1,d,shadowMaterial,shell,shadowGeometry);
  }
  function placard(text, x, y, z, w, h, { rotation = 0, background = '#242b27', detail = '', color = '#fff7e3' } = {}) {
    const map = texture(512,192,ctx => {
      ctx.fillStyle=background;ctx.fillRect(0,0,512,192);
      ctx.fillStyle='#ff671f';ctx.fillRect(0,182,512,10);
      ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='bold 59px Arial';ctx.fillText(text,256,detail?72:93,460);
      if(detail){ctx.font='25px Arial';ctx.fillText(detail,256,128,460);}
    });
    const mesh = new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.FrontSide}));
    mesh.position.set(x,y,z);mesh.rotation.y=rotation;scene.add(mesh);
  }
  function shelf(row, single = false) {
    const across = row.w > row.d;
    const length = across ? row.w : row.d;
    const depth = across ? row.d : row.w;
    const height = single ? 2.36 : row === feature ? 1.43 : 1.74;
    const bayCount = Math.max(1, Math.round(length / 1.06));
    const bay = length / bayCount;
    const body = (s,y,t,sw,h,tw,mat,group=shell,geometry=shape.box) =>
      instance(row.x+(across?s:t),y,row.z+(across?t:s),across?sw:tw,h,across?tw:sw,mat,group,geometry);
    shadow(row.x,row.z,row.w+.48,row.d+.62);
    body(0,.08,0,length,.16,depth,dark);
    body(0,height/2,0,length,height,.065,steel);
    for(let i=0;i<=bayCount;i++){
      const s=Math.min(length/2-.028, -length/2 + i*bay+.026);
      body(s,height/2,0,.046,height+.04,.11,dark);
    }
    const levels = row===feature ? [.14,.45,.77,1.07] : single ? [.15,.56,.94,1.31,1.68,2.04] : [.15,.47,.79,1.11,1.43];
    levels.forEach((level,j) => {
      body(0,level,0,length,.037,depth,cream);
      for (const side of [-1,1]) {
        body(0,level+.015,side*(depth/2-.009),length,.028,.019,dark);
        for(let k=0;k<bayCount;k++){
          const s=-length/2+bay*(k+.5);
          body(s-.28*bay,level+.017,side*(depth/2+.002),.09,.023,.012,white);
          for(let n=0;n<Math.max(2,Math.floor(bay/.17));n++){
            const count=Math.max(2,Math.floor(bay/.17));
            const index = n + k*3 + j + Math.round((row.x+row.z)*5);
            if(index % 13===0) continue;
            const slot=s+bay*(n+.5)/count-bay/2;
            const cylindrical=row.kind==='paint' || (row===feature && j<2);
            const h=(cylindrical?.19:.14)+(index%4)*.023;
            const w=bay/count*(.76+index%3*.07);
            const t=side*(depth*.31 - index%3*.008);
            const group=stock;
            body(slot,level+.02+h/2,t,w,h,cylindrical?w:depth*.3,packages[(index+Math.floor(n/3))%packages.length],group,cylindrical?shape.can:shape.box);
            if(cylindrical) body(slot,level+.027+h,t,w*1.05,.018,w*1.05,silver,group,shape.can);
          }
        }
      }
    });
    if(row!==feature&&!single){
      for(const side of [-1,1]){
        body(side*(length/2-.025),.81,0,.03,1.38,depth*.98,cream);
        for (const tier of [.21,.51,.81,1.11]) {
          body(side*(length/2-.055),tier,0,.11,.035,depth+.035,steel);
        }
      }
    }
  }
  rooms.forEach(({x,z,w,d}) => {
    const geo = new T.PlaneGeometry(w,d);
    const uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(x+uv.getX(i)*w)/3,(z+(1-uv.getY(i))*d)/3);
    const mesh=new T.Mesh(geo,floor);
    mesh.rotation.x=-Math.PI/2;mesh.position.set(x+w/2,0,z+d/2);shell.add(mesh);
    instance(x+w/2,3.72,z+d/2,w,.08,d,wall,ceiling);
  });
  function wallSegment(x1,z1,x2,z2){
    const w=Math.max(.14,Math.abs(x2-x1)),d=Math.max(.14,Math.abs(z2-z1));
    const x=(x1+x2)/2,z=(z1+z2)/2;
    instance(x,1.85,z,w,3.7,d,wall);
    instance(x,.12,z,w+.014,.24,d+.014,trim);
    instance(x,2.99,z,w+.02,.065,d+.02,orange);
  }
  for(let i=0;i<outline.length-1;i++){
    const [x,z]=outline[i], [nx,nz]=outline[i+1];
    if(z===15.7&&nz===15.7){
      wallSegment(x,z,4.05,z); wallSegment(2.1,z,nx,nz);
    } else wallSegment(x,z,nx,nz);
  }
  instance(3.075,3.04,15.7,1.95,1.32,.14,wall);
  instance(3.075,1.14,15.73,1.87,2.25,.025,glass);
  for(const x of [2.1,3.075,4.05]) instance(x,1.2,15.69,.064,2.4,.09,dark);
  instance(3.075,2.41,15.69,1.95,.065,.09,dark);
  instance(3.075,.011,14.89,2.3,.018,1.25,dark);
  placard('EXIT',3.075,2.61,15.60,.59,.21,{rotation:Math.PI,background:'#3b624b'});

  for(const row of racks)shelf(row);
  for(const row of perimeter)shelf(row,true);
  shelf(feature);
  placard('PROJECT PICKS',4.50,1.57,8.802,1.04,.36,{detail:'Paint & workshop essentials'});
  placard('PAINT',5.7,2.67,7.35,1.95,.48,{detail:'Brushes · Finishes · Supplies'});
  placard('HAND TOOLS',11,2.67,7.35,1.95,.48);
  placard('ELECTRICAL',24,2.67,6.3,2.3,.51);
  placard('FASTENERS',18.1,2.64,10.52,2.04,.45,{rotation:Math.PI});
  placard('PLUMBING',27.35,2.64,10.52,2.04,.45,{rotation:Math.PI});
  placard('CHECKOUT',2.25,2.58,11.38,2.25,.52,{rotation:Math.PI});
  placard('CANEYVILLE HARDWARE',11.0,3.12,0.13,6.6,.62,{detail:'TOOLS  •  PAINT  •  HOME REPAIR'});

  counters.forEach(({x,z,w,d},i)=>{
    shadow(x,z,w+.45,d+.5);
    instance(x,.49,z,w,.98,d,wood);
    instance(x,1.01,z,w+.08,.08,d+.08,dark);
    instance(x,.11,z,w+.013,.16,d+.01,black);
    if(i===0){
      instance(x+.65,1.16,z,.35,.23,.27,black);
      instance(x+.65,1.37,z,.43,.29,.07,dark);
      instance(x-.61,1.095,z,.34,.085,.21,cream);
    }
  });
  for(const z of [2,5.3,8.6,11.9,15.2,17.0]){
    for(const x of [2.1,6.9,11.6,15,19.6,24.1,28.8]){
      if(!rooms.some(r=>x>r.x+.3&&x<r.x+r.w-.3&&z>r.z+.6&&z<r.z+r.d-.6))continue;
      instance(x,3.61,z,.32,.11,1.95,dark,ceiling);
      instance(x,3.55,z,.21,.035,1.83,glow,ceiling);
    }
  }
  const ambient=new T.HemisphereLight(0xfff6e3,0x979e98,2.12);
  const light=new T.DirectionalLight(0xfff1dd,1.8);light.position.set(1,8,10);
  const fill=new T.DirectionalLight(0xebf1ff,.95);fill.position.set(30,12,4);
  scene.add(ambient,light,fill);
  const dummy=new T.Object3D();
  for(const {group,material,geometry,placements} of batches.values()){
    const mesh=new T.InstancedMesh(geometry,material,placements.length);
    placements.forEach(([x,y,z,w,h,d],i)=>{
      dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate=true;
    group.add(mesh);
  }
  return { scene, ceiling, stock };
}

function texture(w,h,draw,repeat=false){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d'));
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  if(repeat)map.wrapS=map.wrapT=T.RepeatWrapping;
  return map;
}
