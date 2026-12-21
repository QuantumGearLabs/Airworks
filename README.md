# AirWorks

Original 3D aviation sandbox. Open `index.html` from any static HTTP server (GitHub Pages works). All files are self-contained; a bundled Three.js module is included and a Canvas software fallback handles browsers without WebGL.

## Flight controls

- W/S: increase/decrease throttle.
- Arrow Down/Up: pull nose up / push nose down. Left/right arrows: bank or steer on the ground.
- A/D: yaw/rudder; Space: wheel brakes.
- G: gear (fixed skids for helicopters); F: flaps; C: camera.
- E: airport services, contract delivery, or rescue pickup; R: request ATC clearance.
- P or Escape: pause. Helicopters use throttle for lift (50% hover), Up to move forwards, Down to move backwards, and Space to descend.

Start at Northport International with $2,500. Park at an airport and press E to access the aircraft shop, refueling, and contracts. Land at the selected destination and stop, then press E to receive your reward. For rescue, use a helicopter to land within 55 m of the incident and return to the assigned airport. Progress is saved locally by the Save button and every 15 seconds.

Three.js is MIT licensed; the copyright header is retained in three.mjs.
