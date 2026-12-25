// Headless smoke test: stubs DOM + WebGL renderer, simulates gameplay frames.
const fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'..');
function makeEl(id){return{id,style:{},textContent:'',onclick:null,_h:null,
  appendChild(){},remove(){},setPointerCapture(){},addEventListener(){},
  getContext(){return ctx2d;}};}
const ctx2d=new Proxy({},{get:(t,p)=>p in t?t[p]:(...a)=>{},set:()=>true});
const els={};let rafCb=null;const listeners={};
const ctx={console,performance,Math,JSON,Number,String,Array,Object,Set,Map,Promise,
  innerWidth:1280,innerHeight:800,devicePixelRatio:1,
  localStorage:{_:{},getItem(k){return this._[k]||null},setItem(k,v){this._[k]=v}},
  navigator:{clipboard:{writeText:async()=>{}}},location:{search:'?debug'},
  document:{getElementById:id=>els[id]||(els[id]=makeEl(id)),
    createElement:t=>makeEl(t),body:makeEl('body')},
  addEventListener:(ev,fn)=>{listeners[ev]=fn;},
  requestAnimationFrame:cb=>{rafCb=cb;},
  setTimeout:()=>0,clearTimeout:()=>{}};
ctx.self=ctx;ctx.globalThis=ctx;ctx.window=ctx;vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root,'lib/three.min.js'),'utf8'),ctx);
ctx.THREE.WebGLRenderer=class{constructor(){this.domElement=makeEl('canvas');this.shadowMap={};}
  setPixelRatio(){}setSize(){}render(){}};
vm.runInContext(fs.readFileSync(path.join(root,'game.js'),'utf8'),ctx);
els.startBtn.onclick();
let t=performance.now();
const frames=n=>{for(let i=0;i<n;i++){const cb=rafCb;rafCb=null;t+=16.7;cb(t);}};
listeners.keydown({code:'ArrowLeft',preventDefault(){}});frames(700);
listeners.keyup({code:'ArrowLeft'});
listeners.keydown({code:'ArrowDown',preventDefault(){}});frames(1600);
listeners.keydown({code:'KeyC',preventDefault(){}});
listeners.keydown({code:'Space',preventDefault(){}});frames(600);
// moon mode: ascend, enter moon, spawn moon entities
els.restartBtn.onclick();ctx.__sheshFlight.startAscent();frames(450);
const mode=ctx.__sheshFlight.player().spaceMode;
frames(900);
console.log('moon spaceMode:',mode);
if(mode!==2)throw new Error('moon mode not reached');
console.log('frames OK | score:',els.loss.textContent,'| combo:',els.combo.textContent,
  '| speech:',els.speech.textContent||'(none)','| blackout opacity:',els.blackout.style.opacity);
console.log('ALL TESTS PASSED');
