(() => {
"use strict";
const $ = id => document.getElementById(id);
const bn = n => Math.round(n).toLocaleString('bn-BD');
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
const rand = (a,b)=>a+Math.random()*(b-a);
const choice = arr=>arr[Math.floor(Math.random()*arr.length)];
const COLORS=[0xef476f,0xffd166,0x06d6a0,0x118ab2,0xf78c6b,0x9b5de5,0x00bbf9,0xfee440,0xff8c1a,0x2ec4b6];
const LANDMARKS=['গণভবন','শাহবাগ','সংসদ ভবন','বিমানবন্দর','কারওয়ান বাজার','মেট্রো রেল','সীমান্ত →','ঢাকা'];
const SIGN_TEXTS=['উন্নয়নের জোয়ার','খেলা হবে','মেগা প্রকল্প','রিপোর্ট ঈদের পর','কম তেলে রান্না','তদন্ত কমিটি','ভোট ৯৯%','ডিম সিদ্ধ করে খান'];
const DIALOGUES=['খেলা হবে!','আরেকটা মেগা প্রকল্প নাও!','তদন্ত কমিটি গঠন করা হয়েছে!','রিপোর্ট আসবে ঈদের পর!','কম তেলে রান্না করো!','স্যুটকেসটা ফেলো না!','ইন্টারনেট বন্ধ করে দাও!','উন্নয়নের জোয়ার দেখো!'];

/* ---------- renderer / scene ---------- */
const renderer = new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputEncoding=THREE.sRGBEncoding;
$('scene').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87c7e8);
scene.fog = new THREE.Fog(0xa8d4ec, 70, 265);

const camera = new THREE.PerspectiveCamera(62, innerWidth/innerHeight, .1, 600);
camera.position.set(0,9,16);

scene.add(new THREE.HemisphereLight(0xcfeaff,0x5d7a4a,.95));
const sun = new THREE.DirectionalLight(0xfff2cf,1.55);
sun.position.set(35,55,25);
sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left=-55; sun.shadow.camera.right=55;
sun.shadow.camera.top=70; sun.shadow.camera.bottom=-70;
sun.shadow.camera.far=180;
scene.add(sun); scene.add(sun.target);

/* ---------- helpers ---------- */
const matCache={};
function mat(color,rough=.75,metal=.05){
  const k=color+'/'+rough+'/'+metal;
  if(!matCache[k]) matCache[k]=new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
  return matCache[k];
}
function box(parent,w,h,d,x,y,z,color,rough){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color,rough));
  m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true; parent.add(m); return m;
}
function cyl(parent,rt,rb,h,x,y,z,color,seg=14){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),mat(color));
  m.position.set(x,y,z); m.castShadow=true; parent.add(m); return m;
}
function sph(parent,r,x,y,z,color,sx=1,sy=1,sz=1,rough=.6){
  const m=new THREE.Mesh(new THREE.SphereGeometry(r,22,16),mat(color,rough));
  m.position.set(x,y,z); m.scale.set(sx,sy,sz); m.castShadow=true; parent.add(m); return m;
}
function canvasTexture(w,h,draw){
  const c=document.createElement('canvas'); c.width=w; c.height=h;
  draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);
  t.encoding=THREE.sRGBEncoding; t.anisotropy=4;
  return t;
}
function textTexture(text,bg,fg='#ffffff',sub=''){
  return canvasTexture(512,256,(g,w,h)=>{
    g.fillStyle=bg; g.fillRect(0,0,w,h);
    g.strokeStyle=fg; g.lineWidth=14; g.strokeRect(14,14,w-28,h-28);
    g.fillStyle=fg; g.textAlign='center'; g.textBaseline='middle';
    g.font='900 74px "Noto Sans Bengali",sans-serif';
    g.fillText(text,w/2,sub?h/2-34:h/2);
    if(sub){g.font='700 40px "Noto Sans Bengali",sans-serif';g.fillText(sub,w/2,h/2+58);}
  });
}

/* ---------- ground & road ---------- */
const ground=new THREE.Mesh(new THREE.PlaneGeometry(500,420),mat(0x74a95c,1));
ground.rotation.x=-Math.PI/2; ground.position.z=-130; ground.receiveShadow=true; scene.add(ground);

const roadTex=canvasTexture(256,256,(g,w,h)=>{
  g.fillStyle='#3d454d'; g.fillRect(0,0,w,h);
  g.fillStyle='rgba(255,255,255,.06)';
  for(let i=0;i<500;i++)g.fillRect(Math.random()*w,Math.random()*h,2,2);
  g.fillStyle='#ffffff'; g.fillRect(6,0,7,h); g.fillRect(w-13,0,7,h);
  g.fillStyle='#ffd23f';
  [64,128,192].forEach(x=>g.fillRect(x-4,18,8,92));
});
roadTex.wrapS=roadTex.wrapT=THREE.RepeatWrapping; roadTex.repeat.set(1,40);
const road=new THREE.Mesh(new THREE.PlaneGeometry(18,330),
  new THREE.MeshStandardMaterial({map:roadTex,roughness:.95}));
road.rotation.x=-Math.PI/2; road.position.set(0,.02,-135); road.receiveShadow=true; scene.add(road);

[-10.4,10.4].forEach(x=>{
  const walk=new THREE.Mesh(new THREE.PlaneGeometry(2.8,330),mat(0xb8b2a4,1));
  walk.rotation.x=-Math.PI/2; walk.position.set(x,.04,-135); walk.receiveShadow=true; scene.add(walk);
});

/* ---------- city dressing (recycled) ---------- */
const movers=[]; // {obj, speedFactor}
function addMover(obj,factor=1){ scene.add(obj); movers.push({obj,factor}); return obj; }

const buildingMats=[0xf2d5a0,0xe8a2a2,0xa8c6e8,0xb5dfb0,0xf6e3c5,0xd9c2e9].map(base=>
  new THREE.MeshStandardMaterial({roughness:.9,map:canvasTexture(128,256,(g,w,h)=>{
    g.fillStyle='#'+base.toString(16).padStart(6,'0'); g.fillRect(0,0,w,h);
    for(let r=0;r<10;r++)for(let c=0;c<4;c++){
      g.fillStyle=Math.random()<.22?'#ffe9a3':'#33566e';
      g.fillRect(10+c*30,12+r*24,18,14);
    }
  })}));
for(let i=0;i<46;i++){
  const side=i%2?1:-1;
  const hgt=rand(10,38), wid=rand(8,15), dep=rand(8,14);
  const b=new THREE.Mesh(new THREE.BoxGeometry(wid,hgt,dep),choice(buildingMats));
  b.position.set(side*rand(19,31),hgt/2,rand(-265,25));
  b.castShadow=true; b.receiveShadow=true;
  addMover(b);
  if(Math.random()<.4){ // rooftop water tank
    const tank=cyl(b,.9,.9,1.8,rand(-2,2),hgt/2+.9,rand(-2,2),0x222222,12);
    tank.castShadow=true;
  }
}
for(let i=0;i<34;i++){ // trees
  const t=new THREE.Group();
  cyl(t,.16,.24,2.2,0,1.1,0,0x6b4a2b,8);
  sph(t,rand(1.2,1.9),0,3.1,0,choice([0x2e8b47,0x3aa655,0x57a639]),1,1.15,1,.95);
  sph(t,rand(.8,1.2),.8,2.5,.3,0x3aa655,1,1,1,.95);
  t.position.set(choice([-1,1])*rand(12.2,15.5),0,rand(-265,25));
  addMover(t);
}
for(let i=0;i<26;i++){ // street lights
  const side=i%2?1:-1, l=new THREE.Group();
  cyl(l,.09,.12,6.4,0,3.2,0,0x54626e,8);
  const arm=box(l,1.8,.12,.12,-side*.85,6.35,0,0x54626e);
  arm.castShadow=false;
  const bulb=sph(l,.24,-side*1.7,6.25,0,0xfff3a6);
  bulb.material=new THREE.MeshBasicMaterial({color:0xfff3a6});
  l.position.set(side*10.9,0,-i*11+15);
  addMover(l);
}
// metro rail: pillars recycle, beam is one long static box
for(let i=0;i<13;i++){
  const p=new THREE.Group();
  box(p,1.1,10.5,1.1,0,5.25,0,0x9aa7b1);
  box(p,4.6,.9,1.6,0,10.7,0,0x8b98a3);
  p.position.set(14.2,0,-i*24+18);
  addMover(p);
}
const metroBeam=box(scene,4.4,.7,340,14.2,11.5,-135,0xaab6bf);
metroBeam.castShadow=false;
// metro train gliding past
const train=new THREE.Group();
for(let i=0;i<4;i++){
  const car=box(train,3.2,2.7,13,0,0,i*13.6,0xe8eef2,.35);
  box(train,3.3,.8,12.6,0,.45,i*13.6,0x118ab2,.3);
  box(train,3.3,.5,12.6,0,-.95,i*13.6,0x06d6a0,.3);
}
train.position.set(14.2,13.4,-320);
scene.add(train);

// landmark signboards
LANDMARKS.forEach((name,i)=>{
  const side=i%2?1:-1, g=new THREE.Group();
  cyl(g,.14,.18,6.4,0,3.2,0,0x3c4a55,8);
  const board=new THREE.Mesh(new THREE.BoxGeometry(6.4,2.5,.25),
    new THREE.MeshStandardMaterial({map:textTexture(name,'#087f5b'),roughness:.7}));
  board.position.y=7.2; board.castShadow=true; g.add(board);
  g.position.set(side*12.6,0,-30-i*34);
  g.rotation.y=side>0?-.28:.28;
  addMover(g);
});
// clouds
const clouds=[];
for(let i=0;i<16;i++){
  const c=new THREE.Group();
  const cm=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,transparent:true,opacity:.92});
  for(let j=0;j<4;j++){
    const s=new THREE.Mesh(new THREE.SphereGeometry(rand(2.2,4.4),16,12),cm);
    s.position.set(j*3-4.5,rand(-.6,.8),rand(-1.5,1.5)); s.scale.y=.55; c.add(s);
  }
  c.position.set(rand(-70,70),rand(30,48),rand(-260,30));
  scene.add(c); clouds.push(c);
}
// stars, moon surface and Earth (revealed in moon mode)
const starGeo=new THREE.BufferGeometry();
{
  const pts=[];
  for(let i=0;i<900;i++){
    const a=rand(0,Math.PI*2),e=rand(-.15,1.35),r=320;
    pts.push(Math.cos(a)*Math.cos(e)*r,Math.sin(e)*r,-Math.abs(Math.sin(a))*r-40);
  }
  starGeo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
}
const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xffffff,size:1.7,sizeAttenuation:false,transparent:true,opacity:0}));
scene.add(stars);
const moonGround=new THREE.Mesh(new THREE.CircleGeometry(260,48),
  new THREE.MeshStandardMaterial({roughness:1,map:canvasTexture(512,512,(g,w,h)=>{
    g.fillStyle='#9aa0a6';g.fillRect(0,0,w,h);
    for(let i=0;i<2600;i++){g.fillStyle=Math.random()<.5?'rgba(255,255,255,.14)':'rgba(0,0,0,.14)';
      g.fillRect(Math.random()*w,Math.random()*h,3,3);}
    for(let i=0;i<46;i++){const x=Math.random()*w,y=Math.random()*h,r=rand(8,42);
      g.fillStyle='rgba(70,76,84,.55)';g.beginPath();g.arc(x,y,r,0,7);g.fill();
      g.strokeStyle='rgba(230,235,240,.5)';g.lineWidth=3;g.beginPath();g.arc(x,y,r,Math.PI,Math.PI*1.7);g.stroke();}
  })}));
moonGround.material.map.wrapS=moonGround.material.map.wrapT=THREE.RepeatWrapping;
moonGround.material.map.repeat.set(10,10);
moonGround.rotation.x=-Math.PI/2;moonGround.position.set(0,.09,-130);
moonGround.receiveShadow=true;moonGround.visible=false;scene.add(moonGround);
const earth=new THREE.Mesh(new THREE.SphereGeometry(19,36,24),
  new THREE.MeshStandardMaterial({roughness:.7,map:canvasTexture(512,256,(g,w,h)=>{
    g.fillStyle='#1b6fd1';g.fillRect(0,0,w,h);
    g.fillStyle='#2ea36b';
    for(let i=0;i<26;i++){g.beginPath();g.ellipse(Math.random()*w,rand(35,h-35),rand(22,74),rand(12,38),rand(0,3),0,7);g.fill();}
    g.fillStyle='rgba(255,255,255,.75)';
    for(let i=0;i<34;i++){g.beginPath();g.ellipse(Math.random()*w,Math.random()*h,rand(24,80),rand(5,13),0,0,7);g.fill();}
  })}));
earth.position.set(-52,46,-210);earth.visible=false;scene.add(earth);
// crowd (appears as anger rises)
const crowd=[];
for(let i=0;i<36;i++){
  const p=new THREE.Group();
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.75,4,10),mat(choice(COLORS)));
  body.position.y=1.05; body.castShadow=true; p.add(body);
  sph(p,.3,0,1.95,0,0xc98d64);
  const armL=box(p,.16,.85,.16,-.5,1.75,0,0xc98d64); armL.rotation.z=.7;
  const armR=box(p,.16,.85,.16,.5,1.75,0,0xc98d64); armR.rotation.z=-.7;
  p.position.set(choice([-1,1])*rand(10.2,11.6),0,rand(-150,18));
  p.visible=false;
  addMover(p); crowd.push(p);
}

/* ---------- helicopter ---------- */
const heli=new THREE.Group();
{
  const body=sph(heli,1.55,0,0,.4,0x0da35f,1.05,.92,1.75,.35);
  body.material=new THREE.MeshStandardMaterial({color:0x0da35f,roughness:.32,metalness:.18});
  const glass=new THREE.Mesh(new THREE.SphereGeometry(1.18,24,18),
    new THREE.MeshStandardMaterial({color:0x9fdcff,roughness:.08,metalness:.35,transparent:true,opacity:.82}));
  glass.position.set(0,.28,-1.55); glass.scale.set(.92,.88,1.05); glass.castShadow=true; heli.add(glass);
  sph(heli,.42,0,.45,-1.75,0x8a5a3b);                       // pilot head
  box(heli,.72,.85,.5,0,-.25,-1.7,0x173042);                // pilot body
  // cartoon passenger: sari, hair bun, glasses
  cyl(heli,.34,.58,1.05,.72,-.15,.95,0x0e7c86,14);
  sph(heli,.38,.72,.62,.95,0xd9a077);
  sph(heli,.4,.72,.78,1.08,0x2b2b2b,1,.72,1);
  sph(heli,.2,.72,.95,1.32,0x2b2b2b);
  [-.16,.16].forEach(dx=>{
    const lens=new THREE.Mesh(new THREE.TorusGeometry(.13,.025,8,20),mat(0x173042,.4));
    lens.position.set(.72+dx,.66,.58); heli.add(lens);
  });
  const drape=box(heli,.16,1.0,.5,.48,.05,.72,0xffd23f,.7); drape.rotation.z=.5;
  const flag=new THREE.Mesh(new THREE.CircleGeometry(.62,28),mat(0xd92323,.5));
  flag.position.set(1.58,.05,.55); flag.rotation.y=Math.PI/2; heli.add(flag);
  const flag2=flag.clone(); flag2.position.x=-1.58; flag2.rotation.y=-Math.PI/2; heli.add(flag2);
  const stripe=new THREE.Mesh(new THREE.TorusGeometry(1.52,.13,10,36),mat(0xffd23f,.4));
  stripe.position.z=.95; stripe.scale.set(1.02,.92,1); heli.add(stripe);
  const boom=cyl(heli,.3,.13,5.6,0,.32,4.6,0x087f5b,12);
  boom.rotation.x=Math.PI/2-.06;
  box(heli,.14,1.5,1.0,0,.85,7.25,0xd92323);                // tail fin
  box(heli,2.0,.12,.7,0,.45,6.9,0xffd23f);                  // stabiliser
  [-1,1].forEach(s=>{                                        // skids
    const skid=cyl(heli,.09,.09,4.6,s*1.05,-1.85,-.2,0x263645,8);
    skid.rotation.x=Math.PI/2;
    const leg1=cyl(heli,.07,.07,1.1,s*.95,-1.3,-1.2,0x263645,8); leg1.rotation.z=s*.25;
    const leg2=cyl(heli,.07,.07,1.1,s*.95,-1.3,.9,0x263645,8); leg2.rotation.z=s*.25;
  });
  cyl(heli,.17,.22,.85,0,1.55,.1,0x263645,10);              // mast
}
const rotor=new THREE.Group(); rotor.position.set(0,2.02,.1); heli.add(rotor);
{
  const disc=new THREE.Mesh(new THREE.CircleGeometry(5.4,40),
    new THREE.MeshBasicMaterial({color:0x14232d,transparent:true,opacity:.16,side:THREE.DoubleSide}));
  disc.rotation.x=-Math.PI/2; rotor.add(disc);
  box(rotor,10.8,.07,.42,0,0,0,0x14232d,.4);
  box(rotor,.42,.07,10.8,0,0,0,0x14232d,.4);
  sph(rotor,.34,0,.08,0,0xd92323);
}
const tailRotor=new THREE.Group(); tailRotor.position.set(.22,.85,7.25); heli.add(tailRotor);
box(tailRotor,.07,2.1,.3,0,0,0,0x14232d,.4);
box(tailRotor,.07,.3,2.1,0,0,0,0x14232d,.4);
scene.add(heli);

/* ---------- vehicle / obstacle factories ---------- */
function wheels(g,positions,r=.42){
  positions.forEach(([x,z])=>{
    const w=cyl(g,r,r,.3,x,r,z,0x14181c,14); w.rotation.z=Math.PI/2;
  });
}
function makeRickshaw(){
  const g=new THREE.Group(), c=choice(COLORS);
  box(g,1.7,.85,2.7,0,.85,0,c);
  const canopy=sph(g,1.02,0,1.55,-.25,choice(COLORS),.92,.78,1.25,.8);
  canopy.material=mat(canopy.material.color.getHex(),.85);
  box(g,1.5,.5,.16,0,1.25,1.32,0xbfefff,.2);
  box(g,1.74,.28,2.74,0,.48,0,0xffd23f);
  wheels(g,[[-.82,.95],[.82,.95],[-.82,-.95],[.82,-.95]],.4);
  return g;
}
function makeCng(){
  const g=new THREE.Group();
  box(g,1.85,1.5,3.0,0,1.15,0,0x19a35b,.5);
  box(g,1.6,.75,.14,0,1.55,1.52,0xbfefff,.15);
  box(g,1.88,.34,3.02,0,.72,0,0xffd23f);
  wheels(g,[[-.88,1.05],[.88,1.05],[-.88,-1.05],[.88,-1.05]],.42);
  return g;
}
function makeCar(){
  const g=new THREE.Group(), c=choice(COLORS);
  box(g,2.05,.78,4.1,0,.78,0,c,.32);
  box(g,1.8,.72,2.1,0,1.48,-.15,0x173042,.18);
  box(g,1.84,.5,2.14,0,1.5,-.15,0x9fdcff,.12);
  box(g,2.08,.22,.3,0,.62,2.02,0xffffff,.3);
  wheels(g,[[-.95,1.35],[.95,1.35],[-.95,-1.35],[.95,-1.35]],.44);
  return g;
}
function makeBusTruck(type){
  const g=new THREE.Group(), isBus=type==='bus';
  const len=isBus?8.4:7.2, hgt=isBus?3.3:3.1;
  box(g,2.7,hgt,len,0,hgt/2+.45,0,isBus?0xff8c1a:0x6c4ab6,.45);
  box(g,2.45,1.0,.16,0,hgt-.15,len/2+.03,0xdff6ff,.15);
  box(g,2.74,.5,len+.04,0,.95,0,0xffd23f,.5);
  const label=new THREE.Mesh(new THREE.PlaneGeometry(2.3,1.05),
    new THREE.MeshStandardMaterial({map:textTexture(isBus?'বাস':'ট্রাক',isBus?'#c75b00':'#4a2f86'),roughness:.6}));
  label.position.set(0,1.95,len/2+.06); g.add(label);
  wheels(g,[[-1.25,len/2-1.2],[1.25,len/2-1.2],[-1.25,-len/2+1.2],[1.25,-len/2+1.2]],.58);
  return g;
}
function makeBillboard(){
  const g=new THREE.Group();
  cyl(g,.22,.3,7.4,0,3.7,0,0x5b4636,10);
  const bg='#'+choice(COLORS).toString(16).padStart(6,'0');
  const board=new THREE.Mesh(new THREE.BoxGeometry(6.6,3.3,.3),
    new THREE.MeshStandardMaterial({map:textTexture(choice(SIGN_TEXTS),bg,'#ffffff','বাপের আকাশ'),roughness:.65}));
  board.position.y=8.2; board.castShadow=true; g.add(board);
  return g;
}
function makeDrone(){
  const g=new THREE.Group();
  box(g,1.15,.42,1.15,0,0,0,0x263645,.4);
  sph(g,.24,0,-.32,0,0xff3040,.9,.9,.9,.3);
  g.userData.rotors=[];
  [[-.85,-.85],[.85,-.85],[-.85,.85],[.85,.85]].forEach(([x,z])=>{
    box(g,.9,.1,.16,x*.62,.12,z*.62,0x263645).rotation.y=Math.atan2(z,x);
    const r=box(g,1.15,.05,.18,x,.3,z,0x111111,.4);
    g.userData.rotors.push(r);
  });
  return g;
}
function makeBird(){
  const g=new THREE.Group();
  sph(g,.42,0,0,0,0xf2f2f2,.8,.75,1.5,.8);
  sph(g,.27,0,.18,.62,0xffffff);
  const beak=new THREE.Mesh(new THREE.ConeGeometry(.13,.45,10),mat(0xff9f1a,.6));
  beak.rotation.x=Math.PI/2; beak.position.set(0,.14,1.0); g.add(beak);
  g.userData.wings=[-1,1].map(s=>{
    const w=box(g,1.7,.07,.62,s*.95,.12,0,0xdfe6ec,.85);
    w.geometry.translate(s*.85,0,0); w.position.x=0; return w;
  });
  return g;
}
function makeFuel(){
  const g=new THREE.Group();
  const can=cyl(g,.62,.62,1.55,0,0,0,0xe63946,18);
  can.material=new THREE.MeshStandardMaterial({color:0xe63946,roughness:.4,emissive:0x550000});
  box(g,1.0,.22,.22,0,.95,0,0x8f1d2c);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.05,.09,10,32),
    new THREE.MeshBasicMaterial({color:0xffd23f}));
  ring.rotation.x=Math.PI/2; g.add(ring); g.userData.ring=ring;
  return g;
}
function makeTea(){
  const g=new THREE.Group();
  cyl(g,.62,.45,1.0,0,0,0,0xffffff,18);
  cyl(g,.56,.56,.16,0,.48,0,0xb5651d,18);
  const handle=new THREE.Mesh(new THREE.TorusGeometry(.4,.09,10,24),mat(0x8a4b00,.6));
  handle.position.x=.72; g.add(handle);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.0,.08,10,32),
    new THREE.MeshBasicMaterial({color:0x19c37d}));
  ring.rotation.x=Math.PI/2; ring.position.y=-.75; g.add(ring); g.userData.ring=ring;
  return g;
}
function makeSuitcase(){
  const g=new THREE.Group();
  box(g,1.5,1.05,.55,0,0,0,0x8a5a2b,.55);
  box(g,.18,1.08,.58,-.45,0,0,0x5b3a17);box(g,.18,1.08,.58,.45,0,0,0x5b3a17);
  const handle=new THREE.Mesh(new THREE.TorusGeometry(.34,.07,8,20),mat(0x3c2a12,.5));
  handle.position.y=.68;g.add(handle);
  box(g,.55,.34,.06,0,0,.31,0xffd23f,.5);
  return g;
}
function makeFile(){
  const g=new THREE.Group();
  box(g,1.05,1.4,.16,0,0,0,0xf7f1dc,.8);
  box(g,.8,.3,.05,0,.38,.1,0xd92323,.6);
  box(g,.8,.12,.05,0,-.05,.1,0x8a94a0,.8);
  box(g,.8,.12,.05,0,-.32,.1,0x8a94a0,.8);
  return g;
}
function makeEgg(){
  const g=new THREE.Group();
  sph(g,.55,0,0,0,0xffffff,.85,1.15,.85,.35);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.95,.08,10,32),new THREE.MeshBasicMaterial({color:0xffb020}));
  ring.rotation.x=Math.PI/2;ring.position.y=-.8;g.add(ring);g.userData.ring=ring;
  return g;
}
function makeScissors(){
  const g=new THREE.Group();
  [-1,1].forEach(s=>{
    const blade=box(g,.14,1.5,.05,s*.22,.45,0,0xd7dee6,.25);blade.rotation.z=s*.32;
    const grip=new THREE.Mesh(new THREE.TorusGeometry(.3,.08,8,20),mat(0xd92323,.5));
    grip.position.set(s*.48,-.55,0);g.add(grip);
  });
  sph(g,.13,0,.05,.06,0xffd23f);
  return g;
}
function makeBallot(){
  const g=new THREE.Group();
  box(g,1.5,1.25,1.1,0,0,0,0xe8f4ea,.6);
  box(g,.95,.14,.3,0,.66,0,0x173042,.5);
  const label=new THREE.Mesh(new THREE.PlaneGeometry(1.35,.72),
    new THREE.MeshStandardMaterial({map:textTexture('ভোট ৯৯%','#087f5b'),roughness:.6}));
  label.position.z=.57;g.add(label);
  return g;
}
function makeQuestion(){
  const g=new THREE.Group();
  const board=new THREE.Mesh(new THREE.PlaneGeometry(1.7,1.7),
    new THREE.MeshStandardMaterial({map:textTexture('?','#d92323'),side:THREE.DoubleSide,roughness:.6}));
  board.castShadow=true;g.add(board);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.25,.07,8,36),new THREE.MeshBasicMaterial({color:0xff3040}));
  g.add(ring);g.userData.ring=ring;
  return g;
}
function makeMoonTicket(){
  const g=new THREE.Group();
  box(g,1.7,1.0,.1,0,0,0,0xffd23f,.35);
  const label=new THREE.Mesh(new THREE.PlaneGeometry(1.55,.85),
    new THREE.MeshStandardMaterial({map:textTexture('🌕 চাঁদ','#b57d00'),roughness:.5}));
  label.position.z=.07;g.add(label);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.25,.08,10,36),new THREE.MeshBasicMaterial({color:0xffd23f}));
  g.add(ring);g.userData.ring=ring;
  return g;
}
function makeMoonRock(){
  const g=new THREE.Group();
  const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(rand(1.1,1.9),0),mat(0x7d848c,1));
  rock.position.y=1.0;rock.rotation.set(rand(0,3),rand(0,3),rand(0,3));
  rock.castShadow=true;rock.receiveShadow=true;g.add(rock);
  return g;
}
function makeMoonFlag(){
  const g=new THREE.Group();
  cyl(g,.07,.09,3.4,0,1.7,0,0xd7dee6,8);
  const flag=new THREE.Mesh(new THREE.PlaneGeometry(1.9,1.15),
    new THREE.MeshStandardMaterial({map:canvasTexture(256,160,(c,w,h)=>{
      c.fillStyle='#087f5b';c.fillRect(0,0,w,h);
      c.fillStyle='#d92323';c.beginPath();c.arc(w*.44,h/2,44,0,7);c.fill();
    }),side:THREE.DoubleSide,roughness:.7}));
  flag.position.set(.98,2.75,0);flag.castShadow=true;g.add(flag);
  g.userData.flag=flag;
  return g;
}
function makeSatellite(){
  const g=new THREE.Group();
  box(g,1.1,1.1,1.6,0,0,0,0xc8d2dc,.35);
  [-1,1].forEach(s=>{box(g,2.6,.08,1.15,s*1.95,0,0,0x2456a6,.3);});
  sph(g,.3,0,-.75,.4,0xffd23f);
  return g;
}
function makeLandingPad(){
  const g=new THREE.Group();
  const pad=cyl(g,3.4,3.7,.35,0,.18,0,0x3c4652,36);
  pad.receiveShadow=true;
  const label=new THREE.Mesh(new THREE.CircleGeometry(2.5,36),
    new THREE.MeshStandardMaterial({map:textTexture('অবতরণ','#173042','#ffd23f'),roughness:.8}));
  label.rotation.x=-Math.PI/2;label.position.y=.38;g.add(label);
  for(let i=0;i<8;i++){
    const a=i/8*Math.PI*2;
    const bulb=sph(g,.17,Math.cos(a)*3.35,.45,Math.sin(a)*3.35,0xffd23f);
    bulb.material=new THREE.MeshBasicMaterial({color:0xffd23f});
  }
  return g;
}
const FACTORIES={rickshaw:makeRickshaw,cng:makeCng,car:makeCar,bus:()=>makeBusTruck('bus'),
  truck:()=>makeBusTruck('truck'),billboard:makeBillboard,drone:makeDrone,bird:makeBird,
  fuel:makeFuel,tea:makeTea,suitcase:makeSuitcase,file:makeFile,egg:makeEgg,
  scissors:makeScissors,ballot:makeBallot,question:makeQuestion,
  moonTicket:makeMoonTicket,moonRock:makeMoonRock,moonFlag:makeMoonFlag,
  satellite:makeSatellite,landingPad:makeLandingPad};

/* ---------- particles & floaters ---------- */
const particles=[];
{
  const geo=new THREE.BoxGeometry(.22,.22,.22);
  for(let i=0;i<260;i++){
    const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0xffcf2e}));
    m.visible=false; scene.add(m);
    particles.push({mesh:m,vel:new THREE.Vector3(),life:0,spin:rand(-6,6)});
  }
}
function burst(pos,color,n=26,power=9){
  let made=0;
  for(const p of particles){
    if(p.life>0)continue;
    p.life=rand(.4,1.0); p.mesh.visible=true;
    p.mesh.material.color.setHex(color);
    p.mesh.position.copy(pos);
    p.vel.set(rand(-power,power),rand(1,power),rand(-power,power));
    if(++made>=n)break;
  }
}
const floaters=[];
function addFloater(worldPos,text,color){
  const el=document.createElement('div');
  el.textContent=text;
  el.style.cssText=`position:fixed;z-index:6;font-weight:1000;font-size:24px;color:${color};`+
    'text-shadow:2px 2px 0 #fff,-1px -1px 0 #fff;pointer-events:none;transform:translate(-50%,-50%);white-space:nowrap';
  document.body.appendChild(el);
  floaters.push({el,pos:worldPos.clone(),life:1.25});
}

/* ---------- audio ---------- */
let audio=null,muted=false;
function ensureAudio(){
  if(!audio){try{audio=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}}
  if(audio&&audio.state==='suspended')audio.resume();
}
function tone(freq,dur=.15,type='sine',vol=.08,slide=0){
  if(!audio||muted)return;
  const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
  o.type=type;o.frequency.setValueAtTime(freq,t);
  if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,freq+slide),t+dur);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(g).connect(audio.destination);o.start(t);o.stop(t+dur);
}
function noiseSfx(dur=.3,vol=.2){
  if(!audio||muted)return;
  const len=Math.floor(audio.sampleRate*dur),buf=audio.createBuffer(1,len,audio.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);
  const src=audio.createBufferSource(),g=audio.createGain(),f=audio.createBiquadFilter();
  src.buffer=buf;f.type='lowpass';f.frequency.value=850;g.gain.value=vol;
  src.connect(f).connect(g).connect(audio.destination);src.start();
}
function toast(msg){
  const t=$('toast');t.textContent=msg;t.style.opacity=1;
  clearTimeout(t._h);t._h=setTimeout(()=>t.style.opacity=0,1400);
}
function speech(msg){
  const s=$('speech');s.textContent='“'+msg+'”';s.style.opacity=1;
  clearTimeout(s._h);s._h=setTimeout(()=>s.style.opacity=0,2100);
}
function horn(){
  ensureAudio();tone(392,.28,'square',.05);setTimeout(()=>tone(494,.34,'square',.05),90);
  toast(choice(['পোঁওওও!','হর্ন দিলেই আকাশ ফাঁকা?','খেলা হবে!','সানডে-মানডে ক্লোজ!']));
}

/* ---------- game state ---------- */
let state='menu',time=0,shake=0,cameraMode=0,spawnTimer=1,speechTimer=4;
let player,entities=[];
const keys={}; let pointer=null;

function reset(){
  player={x:0,y:6.4,vx:0,vy:0,loss:0,hits:0,anger:0,fuel:100,health:100,
          speed:46,maxSpeed:46,invuln:0,fallVy:0,loot:0,weight:0,internet:100,
          blackout:0,nextBlackout:16,curfew:0,nextCurfew:24,
          tickets:0,spaceMode:0,ascent:0,moonFlags:0};
  entities.forEach(e=>scene.remove(e.obj)); entities=[];
  for(let i=0;i<12;i++)spawnEntity(rand(-190,-35));
  heli.rotation.set(0,0,0);
  scene.background.setHex(0x87c7e8);scene.fog.color.setHex(0xa8d4ec);
  scene.fog.near=70;scene.fog.far=265;sun.intensity=1.55;sun.color.setHex(0xfff2cf);
  stars.material.opacity=0;moonGround.visible=false;earth.visible=false;
  movers.forEach(m=>m.obj.visible=true);clouds.forEach(c=>c.visible=true);
  train.visible=true;metroBeam.visible=true;$('blackout').style.opacity=0;
  updateHud();
}
function spawnEntity(z=-185){
  const roll=Math.random(); let type='car';
  if(player.spaceMode===2){
    type=roll<.34?'moonRock':roll<.58?'moonFlag':roll<.72?'satellite':roll<.84?'landingPad':roll<.93?'egg':'fuel';
  }else
  if(roll<.13)type='rickshaw'; else if(roll<.24)type='cng'; else if(roll<.38)type='car';
  else if(roll<.47)type='billboard'; else if(roll<.54)type=choice(['bus','truck']);
  else if(roll<.62)type=choice(['drone','question']); else if(roll<.72)type='suitcase';
  else if(roll<.80)type='file'; else if(roll<.85)type='egg'; else if(roll<.90)type='moonTicket';
  else if(roll<.94)type='ballot'; else if(roll<.98)type='fuel'; else type=choice(['tea','scissors']);
  const obj=FACTORIES[type]();
  const lane=choice([-6.8,-3.4,0,3.4,6.8])+rand(-.5,.5);
  let y=0;
  if(type==='drone'||type==='bird')y=rand(10.6,12.4);
  else if(['fuel','suitcase','file','egg','scissors','ballot','question','moonTicket','moonFlag'].includes(type))y=rand(3.4,9.4);
  else if(type==='satellite')y=rand(9.8,12.4);
  else if(type==='tea')y=3.1;
  obj.position.set(lane,y,z);
  if(['rickshaw','cng','car','bus','truck'].includes(type))
    obj.rotation.y=lane<0?0:Math.PI;   // left lanes come toward you
  scene.add(obj);
  entities.push({type,obj,x:lane,y,hit:false,dead:false,vx:0,vy:0,spin:rand(-3,3),wob:rand(0,6.28)});
}
function updateHud(){
  $('loss').textContent='৳'+bn(player.loss);
  $('speed').textContent=bn(player.speed);
  $('angerBar').style.width=clamp(player.anger,0,100)+'%';
  $('fuelBar').style.width=clamp(player.fuel,0,100)+'%';
  $('internetBar').style.width=clamp(player.internet,0,100)+'%';
  $('healthBar').style.width=clamp(player.health,0,100)+'%';
  $('altitude').textContent=player.y<4.4?'নিচু — ধাক্কার এলাকা':player.y>9.3?'উঁচু — ড্রোন সাবধান':'মাঝারি উচ্চতা';
  $('combo').textContent=player.spaceMode===2?'🌕 চাঁদে পতাকা: '+bn(player.moonFlags)+'টি — অবতরণ প্যাডে নামুন!'
    :player.weight>=5?'🧳 হেলিকপ্টার ভারী! গতি কমছে'
    :'🧳 মালামাল: '+bn(player.loot)+'টি • 🌕 টিকিট: '+bn(player.tickets)+'/৩';
}

function checkCollision(e){
  const width=(e.type==='bus'||e.type==='truck'||e.type==='billboard')?2.5:2.0;
  if(Math.abs(e.x-player.x)>width)return;
  const y=player.y; let hit=false;
  if(['rickshaw','cng','car'].includes(e.type))hit=y<4.4;
  else if(['bus','truck'].includes(e.type))hit=y<6.0;
  else if(e.type==='billboard')hit=y>3.4&&y<10.6;
  else if(['drone','bird'].includes(e.type))hit=Math.abs(y-e.y)<2.1;
  else if(['fuel','suitcase','file','egg','scissors','ballot','question','moonTicket','moonFlag','satellite'].includes(e.type))hit=Math.abs(y-e.y)<2.4;
  else if(e.type==='moonRock')hit=y<4.2;
  else if(e.type==='landingPad')hit=y<4.4;
  else if(e.type==='tea')hit=y<5.2;
  if(!hit)return;
  e.hit=true;
  const at=new THREE.Vector3(player.x,player.y,0);
  if(e.type==='landingPad'){endGame('moon');return;}
  if(e.type==='moonTicket'||e.type==='moonFlag'){
    e.dead=true;e.vy=7;
    if(e.type==='moonTicket'){
      player.tickets++;
      addFloater(at,'🌕 চাঁদের টিকিট '+bn(player.tickets)+'/৩','#b57d00');
      tone(880,.2,'sine',.1,440);burst(at,0xffd23f,24,7);
      if(player.tickets>=3)startAscent(); else speech('চাঁদেও মেগা প্রকল্প হবে!');
    }else{
      player.moonFlags++;player.loss+=50000;
      addFloater(at,'🚩 চাঁদে পতাকা +৳৫০,০০০','#087f3f');
      speech('চাঁদেও উন্নয়নের জোয়ার!');tone(784,.22,'triangle',.1,392);burst(at,0x35d07f,24,7);
    }
    return;
  }
  if(e.type==='suitcase'||e.type==='file'||e.type==='egg'||e.type==='scissors'){
    e.dead=true;e.vy=7;
    if(e.type==='suitcase'){player.loot++;player.weight=Math.min(8,player.weight+1);player.loss+=25000;
      addFloater(at,'🧳 স্যুটকেস +৳২৫,০০০','#8a4b00');speech('স্যুটকেসটা ফেলো না!');}
    if(e.type==='file'){player.loot++;player.loss+=40000;
      addFloater(at,'📁 গোপন ফাইল +৳৪০,০০০','#173042');}
    if(e.type==='egg'){player.fuel=clamp(player.fuel+22,0,100);player.health=clamp(player.health+6,0,100);
      addFloater(at,'🥚 সিদ্ধ ডিমে শক্তি!','#b5651d');speech('ডিম সিদ্ধ করে ফ্রিজে রাখো!');}
    if(e.type==='scissors'){player.invuln=Math.max(player.invuln,5);
      addFloater(at,'🎀 উদ্বোধনী ঢাল!','#c40000');speech('আরেকটা মেগা প্রকল্প নাও!');}
    tone(740,.16,'sine',.09,260);burst(at,0xffd23f,18,6);return;
  }
  if(e.type==='question'){
    e.dead=true;e.vx=rand(-8,8);e.vy=6;shake=.45;
    if(player.invuln<=0){player.health-=5;player.anger+=14;player.invuln=.6;}
    addFloater(at,'❓ কঠিন প্রশ্ন!','#c40000');speech('তদন্ত কমিটি গঠন করা হয়েছে!');
    noiseSfx(.2,.14);return;
  }
  if(e.type==='fuel'){
    e.dead=true;e.vy=7;player.fuel=clamp(player.fuel+34,0,100);
    addFloater(at,'+ জ্বালানি','#087f3f');tone(660,.16,'sine',.09,330);burst(at,0x35d07f,18,6);return;
  }
  if(e.type==='tea'){
    e.dead=true;e.vy=7;player.anger=clamp(player.anger-24,0,100);
    addFloater(at,'চা-পয়সায় রাগ কমল','#8a4b00');tone(523,.18,'triangle',.09,180);burst(at,0xffb020,18,6);return;
  }
  if(player.invuln>0)return;
  const values={rickshaw:6000,cng:9000,car:18000,billboard:30000,drone:12000,bird:4000,bus:50000,truck:65000,ballot:99000,moonRock:20000,satellite:45000};
  const wrongSide=player.x<-3.4;
  const gain=(values[e.type]||5000)*(wrongSide?2:1);
  player.loss+=gain;player.hits++;
  e.dead=true;e.vx=(e.x<player.x?-1:1)*rand(7,13);e.vy=rand(5,10);
  shake=(e.type==='bus'||e.type==='truck')?1:.55;
  noiseSfx(.32,.22);tone(95,.35,'sawtooth',.12,-45);
  burst(at,0xffcf2e,30,10);burst(at,0xef476f,18,8);
  addFloater(at,'+৳'+bn(gain)+(wrongSide?' (দ্বিগুণ!)':''),'#c40000');
  if(e.type==='bus'||e.type==='truck'){
    player.health-=62;player.anger+=28;player.invuln=1.4;toast('বাস-ট্রাকের সঙ্গে লাগানো যাবে না!');
  }else if(e.type==='bird'){
    player.health-=7;player.anger+=5;player.invuln=.7;
  }else{
    player.health-=e.type==='billboard'?10:6;
    player.anger+=player.spaceMode===2?0:e.type==='billboard'?13:e.type==='drone'?20:e.type==='ballot'?18:9;
    if(e.type==='drone')toast('📺 সরাসরি সম্প্রচার হচ্ছে!');
    if(e.type==='ballot')speech('খেলা হবে!');
    player.invuln=.55;
  }
}

function startAscent(){
  if(player.spaceMode!==0)return;
  player.spaceMode=1;player.ascent=6;player.invuln=8;
  entities.forEach(e=>scene.remove(e.obj));entities=[];
  toast('🚀 তিন টিকিট পূর্ণ! হেলিকপ্টার মহাকাশে উঠছে!');
  speech('চাঁদেও মেগা প্রকল্প হবে!');
  tone(220,1.4,'sawtooth',.07,660);
}
function enterMoon(){
  player.spaceMode=2;player.y=8.5;player.vy=0;player.anger=0;player.internet=100;
  scene.background.setHex(0x050914);scene.fog.color.setHex(0x0a1020);
  scene.fog.near=45;scene.fog.far=240;sun.intensity=1.05;sun.color.setHex(0xdfeaff);
  stars.material.opacity=1;moonGround.visible=true;earth.visible=true;
  movers.forEach(m=>m.obj.visible=false);clouds.forEach(c=>c.visible=false);
  train.visible=false;metroBeam.visible=false;$('blackout').style.opacity=0;
  for(let i=0;i<10;i++)spawnEntity(rand(-170,-35));
  toast('🌕 চাঁদে পৌঁছেছেন! পতাকা তুলুন, অবতরণ প্যাডে নামুন');
  speech('চাঁদেও উন্নয়নের জোয়ার!');
}
function update(dt){
  time+=dt;
  const playing=state==='playing';
  let worldSpeed=playing?14+player.speed*.30:(state==='menu'?11:4);
  if(playing&&player.spaceMode===1)worldSpeed=58;
  if(playing&&player.curfew>0)worldSpeed*=.45;
  roadTex.offset.y+=worldSpeed*dt/8.25;

  for(const m of movers){
    m.obj.position.z+=worldSpeed*m.factor*dt;
    if(m.obj.position.z>34)m.obj.position.z-=300;
  }
  clouds.forEach(c=>{
    c.position.z+=worldSpeed*.35*dt;c.position.x-=dt*1.2;
    if(c.position.z>45){c.position.z=-270;c.position.x=rand(-70,70);}
  });
  train.position.z+=dt*58;
  if(train.position.z>90)train.position.z=-360;
  crowd.forEach((p,i)=>{
    p.visible=player.anger>15;
    if(p.visible)p.position.y=Math.abs(Math.sin(time*8+i*1.7))*(.12+player.anger/160);
  });

  rotor.rotation.y+=dt*(playing?52:30);
  tailRotor.rotation.x+=dt*46;

  if(playing){
    const left=keys.ArrowLeft||keys.KeyA,right=keys.ArrowRight||keys.KeyD;
    const up=keys.ArrowUp||keys.KeyW,down=keys.ArrowDown||keys.KeyS;
    player.vx+=((right?1:0)-(left?1:0))*dt*46;
    player.vy+=((up?1:0)-(down?1:0))*dt*34;
    if(pointer){
      const tx=clamp((pointer.x/innerWidth-.5)*19,-8.2,8.2);
      const ty=clamp(13.2-(pointer.y/innerHeight)*11.5,2.2,13.2);
      player.vx+=(tx-player.x)*dt*7.5;
      player.vy+=(ty-player.y)*dt*6.5;
    }
    player.vx*=Math.pow(.012,dt);
    player.vy*=Math.pow(player.spaceMode===2?.06:.012,dt);
    player.x=clamp(player.x+player.vx*dt,-8.2,8.2);
    if(player.spaceMode===1){
      player.ascent-=dt;player.y+=dt*4.6;player.speed=Math.min(160,player.speed+dt*22);
      scene.background.lerp(new THREE.Color(0x050914),dt*.55);
      scene.fog.color.lerp(new THREE.Color(0x0a1020),dt*.55);
      stars.material.opacity=Math.min(1,stars.material.opacity+dt*.35);
      if(Math.random()<.7)burst(new THREE.Vector3(player.x,player.y-2,2),0xffb020,4,4);
      if(player.ascent<=0)enterMoon();
    }else player.y=clamp(player.y+player.vy*dt,2.2,13.2);
    player.speed=Math.min(128-player.weight*4.5,player.speed+dt*1.2);
    player.maxSpeed=Math.max(player.maxSpeed,player.speed);
    player.fuel-=dt*(1.5+player.speed/95)*(player.spaceMode===2?.45:1);
    player.anger=clamp(player.anger+(player.curfew>0?dt*2.4:-dt*1.1),0,100);
    player.invuln=Math.max(0,player.invuln-dt);
    speechTimer-=dt;
    if(speechTimer<=0){speech(choice(DIALOGUES));speechTimer=rand(6,10);}
    player.nextBlackout-=dt;player.nextCurfew-=dt;
    if(player.spaceMode===0&&player.nextBlackout<=0&&player.blackout<=0){player.blackout=3;player.nextBlackout=rand(16,24);
      toast('🌐 ইন্টারনেট বন্ধ!');speech('ইন্টারনেট বন্ধ করে দাও!');}
    if(player.blackout>0){player.blackout-=dt;player.internet=0;}
    else player.internet=Math.min(100,player.internet+dt*45);
    $('blackout').style.opacity=player.blackout>0?.84:0;
    if(player.spaceMode===0&&player.nextCurfew<=0&&player.curfew<=0){player.curfew=4;player.nextCurfew=rand(22,30);
      toast('🚧 কারফিউ! যানবাহন থেমেছে, জনতা থামেনি');}
    if(player.curfew>0)player.curfew-=dt;
    shake=Math.max(0,shake-dt*2.6);

    spawnTimer-=dt;
    if(spawnTimer<=0){spawnEntity();spawnTimer=clamp(1.15-player.speed/170,.45,1.05)*rand(.75,1.2);}
    if(player.fuel<=0)endGame('fuel');
    else if(player.health<=0)endGame('crash');
    else if(player.anger>=100)endGame('crowd');
    updateHud();
  }

  if(state==='over'&&player.y>1.7){
    player.fallVy-=22*dt;player.y=Math.max(1.7,player.y+player.fallVy*dt);
    heli.rotation.z+=dt*2.4;heli.rotation.x+=dt*.8;
    if(Math.random()<.5)burst(new THREE.Vector3(player.x,player.y,0),0x555555,3,3);
  }

  for(const e of entities){
    e.wob+=dt*5;
    e.obj.position.z+=worldSpeed*dt*(e.type==='bird'?.82:1);
    e.x=e.obj.position.x;
    if(e.type==='drone'){
      e.obj.position.y=e.y+Math.sin(e.wob)*.35;
      (e.obj.userData.rotors||[]).forEach(r=>r.rotation.y+=dt*42);
    }
    if(e.type==='bird'){
      e.obj.position.y=e.y+Math.sin(e.wob*.8)*.5;
      (e.obj.userData.wings||[]).forEach((w,i)=>w.rotation.z=(i?1:-1)*Math.sin(e.wob*2.2)*.65);
    }
    if(['fuel','tea','suitcase','file','egg','scissors','ballot','question','moonTicket','moonFlag','satellite'].includes(e.type)){
      e.obj.rotation.y+=dt*2.4;
      e.obj.position.y=e.y+Math.sin(e.wob)*.35;
      if(e.obj.userData.ring)e.obj.userData.ring.rotation.z+=dt*3;
    }
    if(e.dead){
      e.obj.position.x+=e.vx*dt;
      e.obj.position.y+=e.vy*dt;e.vy-=18*dt;
      e.obj.rotation.z+=e.spin*dt;e.obj.rotation.x+=e.spin*.6*dt;
      if(e.obj.position.y<.4)e.obj.position.y=.4;
    }
    if(playing&&!e.hit&&e.obj.position.z>-2.6&&e.obj.position.z<2.6)checkCollision(e);
  }
  for(let i=entities.length-1;i>=0;i--){
    if(entities[i].obj.position.z>30){scene.remove(entities[i].obj);entities.splice(i,1);}
  }
  for(const p of particles){
    if(p.life<=0)continue;
    p.life-=dt;p.vel.y-=16*dt;
    p.mesh.position.addScaledVector(p.vel,dt);
    p.mesh.rotation.x+=p.spin*dt;p.mesh.rotation.y+=p.spin*dt;
    const s=clamp(p.life,0,1);p.mesh.scale.set(s,s,s);
    if(p.life<=0)p.mesh.visible=false;
  }

  // helicopter pose
  const bob=Math.sin(time*(player.spaceMode===2?3.2:6.5))*(player.spaceMode===2?.34:.14);
  heli.position.set(player.x,player.y+bob,0);
  if(state!=='over'){
    heli.rotation.z+=((-clamp(player.vx*.045,-.55,.55))-heli.rotation.z)*Math.min(1,dt*7);
    heli.rotation.x+=((clamp(-player.vy*.035,-.3,.3)+.06)-heli.rotation.x)*Math.min(1,dt*6);
    heli.rotation.y+=((clamp(-player.vx*.03,-.4,.4))-heli.rotation.y)*Math.min(1,dt*6);
  }
  heli.visible=cameraMode!==2;

  updateCamera(dt);
  // floaters
  for(let i=floaters.length-1;i>=0;i--){
    const f=floaters[i];f.life-=dt;f.pos.y+=dt*2.6;
    const v=f.pos.clone().project(camera);
    f.el.style.left=((v.x*.5+.5)*innerWidth)+'px';
    f.el.style.top=((-v.y*.5+.5)*innerHeight)+'px';
    f.el.style.opacity=clamp(f.life,0,1);
    if(f.life<=0){f.el.remove();floaters.splice(i,1);}
  }
}

const camTarget=new THREE.Vector3(),camPos=new THREE.Vector3(0,9,16);
function updateCamera(dt){
  if(state==='menu'){
    const a=time*.22;
    camPos.set(Math.sin(a)*17,8.5+Math.sin(time*.5)*1.5,Math.cos(a)*17);
    camera.position.lerp(camPos,Math.min(1,dt*2.5));
    camera.lookAt(0,6.2,-6);
    return;
  }
  if(cameraMode===0){       // chase
    camPos.set(player.x*.58,player.y+4.6,15.5);
    camTarget.set(player.x*.85,player.y-.4,-26);
  }else if(cameraMode===1){ // side
    camPos.set(player.x+19,player.y+2.5,4);
    camTarget.set(player.x-4,player.y-1,-12);
  }else{                    // cockpit
    camPos.set(player.x,player.y+.55,-1.4);
    camTarget.set(player.x+player.vx*.25,player.y-.8,-40);
  }
  camera.position.lerp(camPos,Math.min(1,dt*(cameraMode===2?18:4.5)));
  if(shake>0){
    camera.position.x+=rand(-.35,.35)*shake;
    camera.position.y+=rand(-.28,.28)*shake;
  }
  camera.lookAt(camTarget);
  const targetFov=state==='playing'?60+player.speed*.09:62;
  if(Math.abs(camera.fov-targetFov)>.05){camera.fov+=(targetFov-camera.fov)*Math.min(1,dt*3);camera.updateProjectionMatrix();}
}

function start(){
  ensureAudio();reset();state='playing';
  $('startScreen').style.display='none';$('gameOver').style.display='none';
  $('hornBtn').style.display='block';$('cameraBtn').style.display='block';
  toast('স্যুটকেস তুলুন, ক্যামেরা আর কঠিন প্রশ্ন এড়ান!');speech('খেলা হবে!');
}
function endGame(reason){
  if(state!=='playing')return;
  state='over';player.fallVy=0;shake=1;
  $('hornBtn').style.display='none';$('cameraBtn').style.display='none';
  noiseSfx(.65,.26);
  burst(new THREE.Vector3(player.x,player.y,0),0xff7b1c,42,11);
  const best=Math.max(player.loss,Number(localStorage.getItem('baperAkash3dBest')||0));
  localStorage.setItem('baperAkash3dBest',best);
  $('headline').textContent={
    fuel:'জ্বালানি শেষ, হেলিকপ্টার মাঠে নামল!',
    crash:'হেলিকপ্টার গেল, প্রশ্ন রয়ে গেল!',
    crowd:'স্যুটকেসসহ অন্তর্ধান, কমিটি গঠিত!',
    moon:'চাঁদে অবতরণ! সেখানেও মেগা প্রকল্পের ঘোষণা!'}[reason];
  $('report').textContent={
    fuel:'প্রত্যক্ষদর্শীরা জানান, চালক জাতীয় ক্ষতি বাড়াতে এত ব্যস্ত ছিলেন যে জ্বালানির মিটার দেখার সময় পাননি।',
    crash:'ঢাকার আকাশে দীর্ঘ তাণ্ডবের পর হেলিকপ্টারটি ক্ষতিগ্রস্ত হয়ে জরুরি অবতরণ করে। চালক পায়ে হেঁটে ঘটনাস্থল ত্যাগ করেন।',
    crowd:'নিচে জড়ো হওয়া জনতা এতটাই ক্ষুব্ধ হয় যে চালক আকাশপথেই এলাকা ছাড়তে বাধ্য হন।',
    moon:'হেলিকপ্টার সফলভাবে চাঁদে নেমেছে। সেখানে '+bn(player.moonFlags)+'টি পতাকা তোলা হয়েছে এবং প্রথম মেগা প্রকল্পের ফিতা কাটার প্রস্তুতি চলছে। তদন্ত কমিটি পৃথিবী থেকে রওনা দিয়েছে।'}[reason];
  $('finalLoss').textContent='৳'+bn(player.loss);
  $('finalHits').textContent=bn(player.hits)+'টি ধাক্কা, '+bn(player.loot)+'টি মালামাল';
  $('finalSpeed').textContent=bn(player.maxSpeed)+' কিমি/ঘণ্টা';
  $('bestLoss').textContent='৳'+bn(best);
  setTimeout(()=>$('gameOver').style.display='flex',1100);
}
function cycleCamera(){
  cameraMode=(cameraMode+1)%3;
  toast(['পেছনের ক্যামেরা','পাশের ক্যামেরা','চালকের আসন'][cameraMode]);
}

$('startBtn').onclick=start;
$('restartBtn').onclick=start;
$('hornBtn').onclick=e=>{e.stopPropagation();horn();};
$('cameraBtn').onclick=e=>{e.stopPropagation();cycleCamera();};
$('shareBtn').onclick=async()=>{
  const text=player.spaceMode===2?`🌕 শেষ ফ্লাইটে হেলিকপ্টার চালিয়ে চাঁদে নেমেছি! পতাকা ${bn(player.moonFlags)}টি, প্রকল্পের খরচ ৳${bn(player.loss)}!`:`🚁 শেষ ফ্লাইটে আমি ${bn(player.loot)}টি মালামাল নিয়ে প্রকল্পের খরচ ৳${bn(player.loss)} বাড়িয়েছি! হেলিকপ্টার গেল, প্রশ্ন রয়ে গেল!`;
  try{await navigator.clipboard.writeText(text);toast('ফলাফল কপি হয়েছে!');}
  catch(e){prompt('ফলাফলটি কপি করুন:',text);}
};
addEventListener('keydown',e=>{
  keys[e.code]=true;
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code))e.preventDefault();
  if(e.code==='Space'&&state==='playing'&&!e.repeat)horn();
  if(e.code==='KeyC'&&state==='playing')cycleCamera();
  if(e.code==='KeyM'){muted=!muted;toast(muted?'শব্দ বন্ধ':'শব্দ চালু');}
  if(e.code==='KeyP'&&state==='playing'){state='paused';toast('বিরতি — আবার P চাপুন');}
  else if(e.code==='KeyP'&&state==='paused')state='playing';
  if(e.code==='Enter'&&state!=='playing'&&state!=='paused')start();
});
addEventListener('keyup',e=>keys[e.code]=false);
const el=renderer.domElement;
el.addEventListener('pointerdown',e=>{pointer={x:e.clientX,y:e.clientY};el.setPointerCapture(e.pointerId);});
el.addEventListener('pointermove',e=>{if(pointer)pointer={x:e.clientX,y:e.clientY};});
el.addEventListener('pointerup',()=>pointer=null);
el.addEventListener('pointercancel',()=>pointer=null);
addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
});

reset();
if(typeof location!=='undefined'&&location.search.includes('debug'))
  window.__sheshFlight={player:()=>player,startAscent,enterMoon,spawnEntity};
$('loading').style.display='none';
let last=performance.now();
function loop(now){
  const dt=Math.min(.033,(now-last)/1000||0);last=now;
  if(state!=='paused')update(dt);
  renderer.render(scene,camera);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
})();
