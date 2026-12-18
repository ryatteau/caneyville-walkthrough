import assert from 'node:assert/strict';
import { clear, move, stops, paths, readPad } from './src/layout.mjs';

for (let i=0; i<paths.length; i++) {
  const route = [[stops[i].x,stops[i].z], ...paths[i], [stops[i+1].x,stops[i+1].z]];
  for (let j=1; j<route.length; j++) {
    const [x,z] = route[j-1], [nextX,nextZ] = route[j];
    const samples = Math.ceil(Math.hypot(nextX-x,nextZ-z)/.03);
    for (let k=0; k<=samples; k++) {
      const along = k/samples;
      assert(clear(x+(nextX-x)*along,z+(nextZ-z)*along), 'Guided path intersects a fixture or wall');
    }
  }
}
assert(!clear(17.5,2), 'Recess should be outside the store');
assert.deepEqual(move(.27,13,-.08,0),[.27,13], 'Player should stop at the perimeter');
assert.deepEqual(move(7.02,5,-.18,0),[7.02,5], 'Player should stop at the gondola');
assert.deepEqual(move(7.02,5,0,-.1),[7.02,4.9], 'Player should be able to move along the aisle');

const pad = (buttons = [], axes = [.12,-.7,.55,-.5]) => ({
  index:0, connected:true, mapping:'standard', axes,
  buttons:Array.from({ length:17 },(_,i)=>({ pressed:buttons.includes(i) })),
});
let state=readPad([pad()]);
assert.equal(state.axes[0],0);
assert(state.axes[1]<0 && state.axes[2]>0 && state.axes[3]<0);
state=readPad([pad([0,1,3])],state);
assert([0,1,3].every(i=>state.pressed[i]));
state=readPad([pad([0,1,3])],state);
assert(!state.pressed.some(Boolean),'Held buttons should trigger once');
state=readPad([pad([3])],state,false);
assert.deepEqual(state.axes,[0,0,0,0]);
assert(!state.pressed.some(Boolean));
state=readPad([],state);
assert.equal(state.connected,false);
state=readPad([pad([3])],state);
assert.equal(state.connected,true);
assert(!state.pressed.some(Boolean),'Reconnect should not trigger a held button');
assert.equal(readPad([{...pad(),mapping:''}]).connected,false);
console.log('Passed: guided path, collision, stick axes, dead zone, button edges, focus, disconnect, reconnect.');
