import * as T from 'three';
import { buildStore } from './store.mjs';
import { bounds, stops, paths, move, readPad } from './layout.mjs';

const get = id => document.getElementById(id);
const stage = get('stage');
const dialog = get('instructions');
const load = get('load');

try {
  run();
} catch (error) {
  load.textContent = 'The 3D view could not start. Open the SketchUp reference in the tour panel to see the layout.';
  console.error(error);
}

function run() {
  const renderer = new T.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.55));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  stage.append(renderer.domElement);
  const { scene, ceiling, stock } = buildStore();
  const walkCamera = new T.PerspectiveCamera(63,1,.07,100);
  const planCamera = new T.OrthographicCamera(-20,20,20,-20,.1,120);
  planCamera.position.set(40,42,43);
  planCamera.lookAt(16,.1,9);
  let plan = false, controllerConnected = false, dirty = true;
  let x, z, yaw, pitch, current = 0, guided = null, lastTime = 0;
  let touchX = 0, touchZ = 0, drag = null, padState = {}, stickPointer = null;
  const controls = new Set();
  const targetEuler = new T.Euler(0,0,0,'YXZ');
  const focus = () => document.hasFocus() && !document.hidden && !dialog.open;
  const viewYaw = (px,pz,tx,tz) => Math.atan2(px-tx,pz-tz);
  const clampPitch = value => T.MathUtils.clamp(value,-1.28,1.28);
  const blendAngle = (from,to,alpha) => from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*alpha;

  function resize() {
    const width = Math.max(1,stage.clientWidth), height = Math.max(1,stage.clientHeight);
    renderer.setSize(width,height,false);
    const aspect = width/height;
    walkCamera.aspect=aspect;walkCamera.updateProjectionMatrix();
    const half = Math.max(13.6,21/aspect);
    Object.assign(planCamera,{left:-half*aspect,right:half*aspect,top:half,bottom:-half});
    planCamera.updateProjectionMatrix();dirty=true;
  }

  function showView(next) {
    plan=next;ceiling.visible=!plan;dirty=true;
    get('walk').setAttribute('aria-pressed',String(!plan));
    get('plan').setAttribute('aria-pressed',String(plan));
    get('touch').hidden=plan;
    updateUI();
  }
  function updateUI() {
    get('mode').textContent=plan?'Floor plan':(stops[current]?.title??'Free walk');
    get('guide').textContent=guided?'Pause tour':'Play tour';
    stopButtons.forEach((button,i)=>button.setAttribute('aria-current',String(i===current)));
  }
  function jump(index) {
    const stop=stops[index];
    guided=null;current=index;x=stop.x;z=stop.z;pitch=-.055;
    yaw=viewYaw(x,z,stop.tx,stop.tz);showView(false);
  }
  function freeWalk() {
    if(current===null && !guided)return;
    current=null;guided=null;updateUI();
  }
  function playTour() {
    if(guided){guided=null;updateUI();return;}
    jump(0);
    guided={target:1,pathIndex:0,wait:1.7};
    updateUI();
  }
  function guideTick(dt) {
    if(guided.wait>0){guided.wait-=dt;return;}
    const stop=stops[guided.target];
    const route=paths[guided.target-1];
    const waypoint=route[guided.pathIndex];
    const [tx,tz]=waypoint??[stop.x,stop.z];
    const distance=Math.hypot(tx-x,tz-z);
    if(distance>.025){
      const step=Math.min(distance,dt*2.35);
      const follow=viewYaw(x,z,tx,tz);
      x+=(tx-x)*step/distance;z+=(tz-z)*step/distance;
      const aim=!waypoint&&distance<1.3?blendAngle(follow,viewYaw(stop.x,stop.z,stop.tx,stop.tz),1-distance/1.3):follow;
      yaw=blendAngle(yaw,aim,1-Math.exp(-dt*5));dirty=true;
    }else if(waypoint){
      guided.pathIndex+=1;
    }else{
      const aim=viewYaw(stop.x,stop.z,stop.tx,stop.tz);
      const gap=Math.abs(Math.atan2(Math.sin(aim-yaw),Math.cos(aim-yaw)));
      yaw=blendAngle(yaw,aim,1-Math.exp(-dt*5));dirty=true;
      if(gap>.07)return;
      current=guided.target;
      guided=current===stops.length-1?null:{target:current+1,pathIndex:0,wait:2.2};
      updateUI();
    }
  }
  function resetInput() {
    controls.clear();touchX=0;touchZ=0;drag=null;stickPointer=null;
    get('thumb').style.transform='';
  }
  const stopButtons=stops.map((stop,i)=>{
    const li=document.createElement('li');
    const button=document.createElement('button');
    const number=document.createElement('span');number.className='number';number.textContent=String(i+1).padStart(2,'0');
    const label=document.createElement('span');
    const title=document.createElement('b');title.textContent=stop.title;
    const description=document.createElement('small');description.textContent=stop.note;
    label.append(title,description);button.append(number,label);button.addEventListener('click',()=>jump(i));
    li.append(button);get('stops').append(li);return button;
  });
  get('walk').onclick=()=>showView(false);
  get('plan').onclick=()=>{guided=null;showView(true);};
  get('guide').onclick=playTour;
  get('stock').onchange=()=>{stock.visible=get('stock').checked;dirty=true;};
  get('help').onclick=()=>{resetInput();dialog.showModal();};
  const movementKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
  window.addEventListener('keydown',event=>{
    if(dialog.open||event.target.tagName === 'INPUT')return;
    if(event.code==='KeyR')jump(0);
    if(!movementKeys.has(event.code)||plan)return;
    controls.add(event.code);event.preventDefault();
  });
  window.addEventListener('keyup',event=>controls.delete(event.code));
  window.addEventListener('blur',resetInput);
  document.addEventListener('visibilitychange',resetInput);
  stage.addEventListener('pointerdown',event=>{
    if(plan||!event.isPrimary||(event.pointerType==='mouse'&&event.button!==0))return;
    stage.setPointerCapture(event.pointerId);drag={id:event.pointerId,x:event.clientX,y:event.clientY};
    if(document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });
  stage.addEventListener('pointermove',event=>{
    if(!drag||drag.id!==event.pointerId||!focus())return;
    yaw-=(event.clientX-drag.x)*.0042;
    pitch=clampPitch(pitch-(event.clientY-drag.y)*.0042);
    drag.x=event.clientX;drag.y=event.clientY;
    freeWalk();dirty=true;
  });
  ['pointerup','pointercancel','lostpointercapture'].forEach(name=>stage.addEventListener(name,event=>{
    if(drag?.id===event.pointerId)drag=null;
  }));
  const stick=get('stick');
  function stickMove(event) {
    if(stickPointer!==event.pointerId)return;
    const rect=stick.getBoundingClientRect();
    const dx=(event.clientX-rect.left-rect.width/2)/31;
    const dz=(event.clientY-rect.top-rect.height/2)/31;
    const norm=Math.max(1,Math.hypot(dx,dz));
    touchX=dx/norm;touchZ=dz/norm;
    get('thumb').style.transform='translate('+touchX*23+'px,'+touchZ*23+'px)';
  }
  stick.addEventListener('pointerdown',event=>{
    if(stickPointer!==null)return;
    stickPointer=event.pointerId;stick.setPointerCapture(event.pointerId);stickMove(event);
  });
  stick.addEventListener('pointermove',stickMove);
  ['pointerup','pointercancel','lostpointercapture'].forEach(name=>stick.addEventListener(name,event=>{
    if(stickPointer!==event.pointerId)return;
    stickPointer=null;touchX=0;touchZ=0;get('thumb').style.transform='';
  }));
  function frame(time) {
    const dt=Math.min(.05,(time-(lastTime||time))/1000);
    lastTime=time;
    const active=focus();
    padState=readPad(navigator.getGamepads?.(),padState,active);
    if(controllerConnected!==padState.connected){
      controllerConnected=padState.connected;
      get('controller').textContent=controllerConnected?'Xbox connected':'Xbox ready';
    }
    if(padState.pressed[0])jump(((current??-1)+1)%stops.length);
    if(padState.pressed[1])jump(0);
    if(padState.pressed[3]){guided=null;showView(!plan);}
    if(active&&!plan) {
      const key=(...codes)=>Number(codes.some(code=>controls.has(code)));
      const side=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')+padState.axes[0]+touchX;
      const forward=key('KeyW','ArrowUp')-key('KeyS','ArrowDown')-padState.axes[1]-touchZ;
      if(side||forward||padState.axes[2]||padState.axes[3]){
        freeWalk();
        yaw-=padState.axes[2]*dt*2.35;
        pitch=clampPitch(pitch-padState.axes[3]*dt*1.85);
        const step=dt*2.65/Math.max(1,Math.hypot(side,forward));
        [x,z]=move(x,z,(Math.cos(yaw)*side-Math.sin(yaw)*forward)*step,
          (-Math.sin(yaw)*side-Math.cos(yaw)*forward)*step);
        dirty=true;
      }
      if(guided)guideTick(dt);
    }
    if(dirty){
      walkCamera.position.set(x,bounds.eye,z);
      walkCamera.quaternion.setFromEuler(targetEuler.set(pitch,yaw,0));
      renderer.render(scene,plan?planCamera:walkCamera);
      dirty=false;
    }
    requestAnimationFrame(frame);
  }
  new ResizeObserver(resize).observe(stage);
  resize();jump(0);frame(performance.now());load.hidden=true;
}
