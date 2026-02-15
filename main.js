// main.js - WebGL setup, input, world building, render loop

// Global WebGL variables
var gl;
var canvas;
var camera;

// Shader uniform/attribute locations
var a_Position, a_UV, a_Normal;
var u_ProjectionMatrix, u_ViewMatrix, u_ModelMatrix;
var u_BaseColor, u_TexColorWeight, u_WhichTexture;

// Buffers
var g_cubeBuffer;   // single cube (for sky, ground, gems, animals)
var g_worldBuffer;  // batched world walls
var g_worldSegs;    // [{texID, start, count}]
var g_dirty = true; // rebuild world buffer when true

// Reusable matrix to avoid allocations in render loop
var g_modelMatrix = new Matrix4();
var g_identityMatrix = new Matrix4();

// Input
var g_keys = {};

// ============================================================
// MAIN
// ============================================================
function main() {
  canvas = document.getElementById('webgl');
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;

  // Get WebGL context using textbook utility
  gl = getWebGLContext(canvas, false);
  if (!gl) { console.log('Failed to get WebGL context'); return; }

  // Init shaders using textbook utility
  var VSHADER = document.getElementById('vertex-shader').textContent;
  var FSHADER = document.getElementById('fragment-shader').textContent;
  if (!initShaders(gl, VSHADER, FSHADER)) { console.log('Failed to init shaders'); return; }

  // Get locations
  a_Position = gl.getAttribLocation(gl.program, 'a_Position');
  a_UV       = gl.getAttribLocation(gl.program, 'a_UV');
  a_Normal   = gl.getAttribLocation(gl.program, 'a_Normal');

  u_ProjectionMatrix = gl.getUniformLocation(gl.program, 'u_ProjectionMatrix');
  u_ViewMatrix       = gl.getUniformLocation(gl.program, 'u_ViewMatrix');
  u_ModelMatrix      = gl.getUniformLocation(gl.program, 'u_ModelMatrix');
  u_BaseColor        = gl.getUniformLocation(gl.program, 'u_BaseColor');
  u_TexColorWeight   = gl.getUniformLocation(gl.program, 'u_TexColorWeight');
  u_WhichTexture     = gl.getUniformLocation(gl.program, 'u_WhichTexture');

  // GL settings
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);

  // Camera
  camera = new Camera(canvas);

  // Create single-cube buffer
  g_cubeBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, g_cubeBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, CUBE_VERTS, gl.STATIC_DRAW);

  // Load procedural textures (0=brick, 1=grass, 2=stone, 3=wood)
  initTextures();

  // Input
  setupInput();

  // Start
  tick();
}

// ============================================================
// TEXTURES
// ============================================================
function initTextures() {
  var types = ['brick', 'grass', 'stone', 'wood'];
  for (var i = 0; i < 4; i++) {
    var tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, makeTexture(types[i]));
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.uniform1i(gl.getUniformLocation(gl.program, 'u_Sampler' + i), i);
  }
}

// ============================================================
// INPUT
// ============================================================
function setupInput() {
  document.addEventListener('keydown', function(e) { g_keys[e.key.toLowerCase()] = true; });
  document.addEventListener('keyup',   function(e) { g_keys[e.key.toLowerCase()] = false; });

  // Pointer lock for mouse look
  canvas.addEventListener('click', function() { canvas.requestPointerLock(); });
  document.addEventListener('mousemove', function(e) {
    if (document.pointerLockElement === canvas) {
      camera.mouseLook(e.movementX, e.movementY);
    }
  });

  // Left click = place block, right click = break block
  canvas.addEventListener('mousedown', function(e) {
    if (document.pointerLockElement !== canvas) return;
    if (e.button === 0 && placeBlock(camera)) g_dirty = true;
    if (e.button === 2 && breakBlock(camera)) g_dirty = true;
  });
  canvas.addEventListener('contextmenu', function(e) { e.preventDefault(); });

  // Resize
  window.addEventListener('resize', function() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
    gl.viewport(0, 0, canvas.width, canvas.height);
    camera.projectionMatrix.setPerspective(camera.fov, canvas.width / canvas.height, 0.1, 200);
  });
}

function handleKeys() {
  if (g_keys['w']) camera.moveForward();
  if (g_keys['s']) camera.moveBackwards();
  if (g_keys['a']) camera.moveLeft();
  if (g_keys['d']) camera.moveRight();
  if (g_keys['q']) camera.panLeft();
  if (g_keys['e']) camera.panRight();
}

// ============================================================
// WORLD BUFFER (all walls batched into one VBO for performance)
// ============================================================
function rebuildWorld() {
  // Group wall cubes by texture type
  var groups = { 0:[], 1:[], 2:[], 3:[] };

  for (var x = 0; x < 32; x++) {
    for (var z = 0; z < 32; z++) {
      var h = g_map[z][x];
      for (var y = 0; y < h; y++) {
        if (g_removed[x+','+y+','+z]) continue;
        // Pick texture based on wall height: tall=stone, medium=brick, short=wood
        var tid = h >= 3 ? 2 : h >= 2 ? 0 : 3;
        // Copy cube verts with position offset
        for (var v = 0; v < 36; v++) {
          var i = v * 8;
          groups[tid].push(
            CUBE_VERTS[i] + x, CUBE_VERTS[i+1] + y, CUBE_VERTS[i+2] + z,
            CUBE_VERTS[i+3], CUBE_VERTS[i+4],
            CUBE_VERTS[i+5], CUBE_VERTS[i+6], CUBE_VERTS[i+7]
          );
        }
      }
    }
  }

  // Add player-placed blocks (brick texture)
  for (var key in g_placed) {
    var parts = key.split(',');
    var px = +parts[0], py = +parts[1], pz = +parts[2];
    for (var v = 0; v < 36; v++) {
      var i = v * 8;
      groups[0].push(
        CUBE_VERTS[i] + px, CUBE_VERTS[i+1] + py, CUBE_VERTS[i+2] + pz,
        CUBE_VERTS[i+3], CUBE_VERTS[i+4],
        CUBE_VERTS[i+5], CUBE_VERTS[i+6], CUBE_VERTS[i+7]
      );
    }
  }

  // Merge all groups into one Float32Array (no spread operator to avoid stack overflow)
  var totalFloats = 0;
  for (var tid = 0; tid < 4; tid++) totalFloats += groups[tid].length;

  var all = new Float32Array(totalFloats);
  var offset = 0;
  g_worldSegs = [];

  for (var tid = 0; tid < 4; tid++) {
    var g = groups[tid];
    if (g.length === 0) continue;
    var startVert = offset / 8;
    for (var j = 0; j < g.length; j++) all[offset++] = g[j];
    g_worldSegs.push({ texID: tid, start: startVert, count: g.length / 8 });
  }

  // Upload to GPU
  if (g_worldBuffer) gl.deleteBuffer(g_worldBuffer);
  g_worldBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, g_worldBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, all, gl.STATIC_DRAW);
  g_dirty = false;
}

// ============================================================
// DRAW HELPERS
// ============================================================
function bindCubeAttribs(buffer) {
  var FSIZE = Float32Array.BYTES_PER_ELEMENT;
  var stride = 8 * FSIZE;
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.vertexAttribPointer(a_Position, 3, gl.FLOAT, false, stride, 0);
  gl.enableVertexAttribArray(a_Position);
  gl.vertexAttribPointer(a_UV, 2, gl.FLOAT, false, stride, 3 * FSIZE);
  gl.enableVertexAttribArray(a_UV);
  gl.vertexAttribPointer(a_Normal, 3, gl.FLOAT, false, stride, 5 * FSIZE);
  gl.enableVertexAttribArray(a_Normal);
}

// Draw a single cube with given transform, color, and texture settings
function drawCube(matrix, r, g, b, texWeight, texID) {
  bindCubeAttribs(g_cubeBuffer);
  gl.uniformMatrix4fv(u_ModelMatrix, false, matrix.elements);
  gl.uniform4f(u_BaseColor, r, g, b, 1.0);
  gl.uniform1f(u_TexColorWeight, texWeight);
  gl.uniform1i(u_WhichTexture, texID);
  gl.drawArrays(gl.TRIANGLES, 0, 36);
}

// Draw the batched world walls
function drawWorld() {
  if (!g_worldBuffer || g_worldSegs.length === 0) return;

  bindCubeAttribs(g_worldBuffer);
  gl.uniformMatrix4fv(u_ModelMatrix, false, g_identityMatrix.elements);
  gl.uniform4f(u_BaseColor, 1, 1, 1, 1);
  gl.uniform1f(u_TexColorWeight, 1.0);  // full texture

  for (var i = 0; i < g_worldSegs.length; i++) {
    var seg = g_worldSegs[i];
    gl.uniform1i(u_WhichTexture, seg.texID);
    gl.drawArrays(gl.TRIANGLES, seg.start, seg.count);
  }
}

// ============================================================
// RENDER LOOP
// ============================================================
var g_startTime = performance.now();
var g_frames = 0;
var g_lastFPS = performance.now();

function tick() {
  requestAnimationFrame(tick);

  var now  = performance.now();
  var time = (now - g_startTime) / 1000;

  handleKeys();
  updateAnimals();
  checkGems(camera);
  if (g_dirty) rebuildWorld();

  // Clear
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(0.6, 0.75, 0.95, 1.0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  // Pass camera matrices
  gl.uniformMatrix4fv(u_ProjectionMatrix, false, camera.projectionMatrix.elements);
  gl.uniformMatrix4fv(u_ViewMatrix, false, camera.viewMatrix.elements);

  // --- Sky box (big cube, base color only, no texture) ---
  gl.disable(gl.CULL_FACE);
  g_modelMatrix.setTranslate(-50, -10, -50);
  g_modelMatrix.scale(150, 80, 150);
  drawCube(g_modelMatrix, 0.55, 0.7, 0.95, 0.0, 0);
  gl.enable(gl.CULL_FACE);

  // --- Ground (flat cube with grass texture) ---
  g_modelMatrix.setTranslate(0, -0.01, 0);
  g_modelMatrix.scale(32, 0.01, 32);
  drawCube(g_modelMatrix, 0.3, 0.6, 0.2, 1.0, 1);

  // --- World walls (batched) ---
  drawWorld();

  // --- Gems (floating colored cubes) ---
  for (var i = 0; i < 5; i++) {
    if (g_gemFound[i]) continue;
    var gem = g_gemSpots[i];
    var gy = 1.0 + Math.sin(time * 2) * 0.3;
    g_modelMatrix.setTranslate(gem.x + 0.25, gy, gem.z + 0.25);
    g_modelMatrix.rotate(time * 60, 0, 1, 0);
    g_modelMatrix.scale(0.4, 0.4, 0.4);
    drawCube(g_modelMatrix, 0.2, 0.9, 1.0, 0.0, 0);
  }

  // --- Animals (cats: body + head + tail) ---
  for (var i = 0; i < g_animals.length; i++) {
    var a = g_animals[i];

    // Body
    g_modelMatrix.setTranslate(a.x, 0.15, a.z);
    g_modelMatrix.rotate(a.angle, 0, 1, 0);
    g_modelMatrix.scale(0.6, 0.3, 0.3);
    drawCube(g_modelMatrix, 0.85, 0.45, 0.1, 0.0, 0);

    // Head
    g_modelMatrix.setTranslate(a.x, 0.25, a.z);
    g_modelMatrix.rotate(a.angle, 0, 1, 0);
    g_modelMatrix.translate(0.5, 0, 0.05);
    g_modelMatrix.scale(0.22, 0.22, 0.22);
    drawCube(g_modelMatrix, 0.9, 0.5, 0.15, 0.0, 0);

    // Tail
    g_modelMatrix.setTranslate(a.x, 0.25, a.z);
    g_modelMatrix.rotate(a.angle, 0, 1, 0);
    g_modelMatrix.translate(-0.3, 0.1, 0.1);
    g_modelMatrix.scale(0.25, 0.06, 0.06);
    drawCube(g_modelMatrix, 1.0, 0.6, 0.2, 0.0, 0);
  }

  // FPS counter
  g_frames++;
  if (now - g_lastFPS >= 1000) {
    document.getElementById('hud').textContent = 'FPS: ' + g_frames;
    g_frames = 0;
    g_lastFPS = now;
  }
}

// Start when page loads
window.onload = main;
