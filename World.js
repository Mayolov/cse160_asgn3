// World.js - Map data, cube geometry, textures, block ops, gems, animals

// ============================================================
// CUBE VERTICES (36 verts x 8 floats: position3, uv2, normal3)
// ============================================================
var CUBE_VERTS = new Float32Array([
  // Front face (+Z)
  0,0,1, 0,0, 0,0,1,  1,0,1, 1,0, 0,0,1,  1,1,1, 1,1, 0,0,1,
  0,0,1, 0,0, 0,0,1,  1,1,1, 1,1, 0,0,1,  0,1,1, 0,1, 0,0,1,
  // Back face (-Z)
  1,0,0, 0,0, 0,0,-1, 0,0,0, 1,0, 0,0,-1, 0,1,0, 1,1, 0,0,-1,
  1,0,0, 0,0, 0,0,-1, 0,1,0, 1,1, 0,0,-1, 1,1,0, 0,1, 0,0,-1,
  // Top face (+Y)
  0,1,1, 0,0, 0,1,0,  1,1,1, 1,0, 0,1,0,  1,1,0, 1,1, 0,1,0,
  0,1,1, 0,0, 0,1,0,  1,1,0, 1,1, 0,1,0,  0,1,0, 0,1, 0,1,0,
  // Bottom face (-Y)
  0,0,0, 0,0, 0,-1,0, 1,0,0, 1,0, 0,-1,0, 1,0,1, 1,1, 0,-1,0,
  0,0,0, 0,0, 0,-1,0, 1,0,1, 1,1, 0,-1,0, 0,0,1, 0,1, 0,-1,0,
  // Right face (+X)
  1,0,1, 0,0, 1,0,0,  1,0,0, 1,0, 1,0,0,  1,1,0, 1,1, 1,0,0,
  1,0,1, 0,0, 1,0,0,  1,1,0, 1,1, 1,0,0,  1,1,1, 0,1, 1,0,0,
  // Left face (-X)
  0,0,0, 0,0, -1,0,0, 0,0,1, 1,0, -1,0,0, 0,1,1, 1,1, -1,0,0,
  0,0,0, 0,0, -1,0,0, 0,1,1, 1,1, -1,0,0, 0,1,0, 0,1, -1,0,0,
]);

// ============================================================
// 32x32 MAP  (0 = empty, 1-4 = wall height)
// ============================================================
var g_map = [
  [4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4],
  [4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
  [4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
  [4,0,0,2,2,2,0,0,0,0,0,2,2,0,0,4,4,0,0,3,3,3,3,0,0,0,0,0,0,0,0,4],
  [4,0,0,2,0,2,0,0,0,0,0,2,0,0,0,0,0,0,0,3,0,0,3,0,0,0,0,1,1,1,0,4],
  [4,0,0,2,0,2,0,0,0,0,0,2,0,0,0,0,0,0,0,3,0,0,3,0,0,0,0,1,0,1,0,4],
  [4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4,4,0,0,3,0,0,3,0,0,0,0,1,0,1,0,4],
  [4,0,0,0,0,0,0,0,1,1,0,0,0,0,0,4,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
  [4,0,0,0,0,0,0,1,0,0,1,0,0,0,0,4,4,0,0,0,0,0,0,0,0,2,2,0,0,0,0,4],
  [4,0,0,0,0,0,0,1,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,0,0,0,0,0,4],
  [4,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,0,0,0,0,0,4],
  [4,0,0,2,0,0,0,0,0,0,0,0,0,0,0,4,4,0,0,0,0,0,0,0,0,2,2,2,0,0,0,4],
  [4,0,0,2,0,0,0,0,0,0,0,0,3,3,3,4,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
  [4,0,0,2,2,2,2,0,0,0,0,0,3,0,0,4,4,0,0,0,0,1,1,1,1,0,0,0,0,0,0,4],
  [4,0,0,0,0,0,0,0,0,0,0,0,3,0,0,4,4,0,0,0,0,1,0,0,1,0,0,0,0,0,0,4],
  [4,4,4,4,0,0,4,4,4,0,0,4,4,4,4,4,4,4,4,4,0,0,0,0,0,0,4,4,4,4,4,4],
  [4,4,4,4,0,0,4,4,4,0,0,4,4,4,4,4,4,4,4,4,0,0,0,0,0,0,4,4,4,4,4,4],
  [4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
  [4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
  [4,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,3,0,0,0,2,2,0,0,0,4],
  [4,0,0,0,1,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,3,0,3,0,0,0,2,0,0,0,0,4],
  [4,0,0,0,1,0,1,0,0,2,2,0,0,0,0,4,4,0,0,0,3,0,3,0,0,0,2,0,0,0,0,4],
  [4,0,0,0,0,0,0,0,0,2,0,0,0,0,0,4,4,0,0,0,0,0,0,0,0,0,2,2,2,0,0,4],
  [4,0,0,0,0,0,0,0,0,2,0,0,0,0,0,4,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
  [4,0,0,0,0,0,0,0,0,2,2,2,0,0,0,4,4,0,0,1,1,0,0,0,0,0,0,0,0,0,0,4],
  [4,0,0,3,3,0,0,0,0,0,0,0,0,0,0,4,4,0,0,1,0,0,0,0,0,0,3,3,3,0,0,4],
  [4,0,0,3,0,0,0,0,0,0,0,0,0,0,0,4,4,0,0,1,0,0,0,0,0,0,3,0,3,0,0,4],
  [4,0,0,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,3,0,3,0,0,4],
  [4,0,0,3,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
  [4,0,0,0,0,0,0,0,0,0,0,2,2,2,0,4,4,0,0,0,0,0,0,0,1,1,0,0,0,0,0,4],
  [4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
  [4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4],
];

// Blocks placed/removed by the player
var g_placed  = {};   // key "x,y,z" -> true
var g_removed = {};   // key "x,y,z" -> true

// ============================================================
// BLOCK HELPERS
// ============================================================
function blockAt(x, y, z) {
  var key = x + ',' + y + ',' + z;
  if (g_removed[key]) return false;
  if (g_placed[key])  return true;
  if (x < 0 || x >= 32 || z < 0 || z >= 32 || y < 0) return false;
  return y < g_map[z][x];
}

// Cast a ray from camera, return first hit block and the empty block before it
function raycast(cam) {
  var yr = cam.yaw * Math.PI / 180;
  var pr = cam.pitch * Math.PI / 180;
  var dx = Math.cos(pr) * Math.sin(yr);
  var dy = Math.sin(pr);
  var dz = Math.cos(pr) * Math.cos(yr);
  var px = -1, py = -1, pz = -1;

  for (var t = 0.5; t < 6; t += 0.1) {
    var bx = Math.floor(cam.eye.elements[0] + dx * t);
    var by = Math.floor(cam.eye.elements[1] + dy * t);
    var bz = Math.floor(cam.eye.elements[2] + dz * t);
    if (blockAt(bx, by, bz)) {
      return { hitX: bx, hitY: by, hitZ: bz, prevX: px, prevY: py, prevZ: pz };
    }
    px = bx; py = by; pz = bz;
  }
  return null;
}

function placeBlock(cam) {
  var r = raycast(cam);
  if (!r) return false;
  var x = r.prevX, y = r.prevY, z = r.prevZ;
  if (x >= 0 && x < 32 && z >= 0 && z < 32 && y >= 0 && y < 8 && !blockAt(x, y, z)) {
    g_placed[x + ',' + y + ',' + z] = true;
    return true;
  }
  return false;
}

function breakBlock(cam) {
  var r = raycast(cam);
  if (!r) return false;
  var x = r.hitX, y = r.hitY, z = r.hitZ;
  if (x === 0 || x === 31 || z === 0 || z === 31) return false;  // keep outer walls
  var key = x + ',' + y + ',' + z;
  if (g_placed[key])  { delete g_placed[key]; return true; }
  if (blockAt(x,y,z)) { g_removed[key] = true; return true; }
  return false;
}

// ============================================================
// PROCEDURAL TEXTURES (no image files needed)
// ============================================================
function makeTexture(type) {
  var c = document.createElement('canvas');
  c.width = c.height = 64;
  var ctx = c.getContext('2d');

  if (type === 'brick') {
    ctx.fillStyle = '#8B4513'; ctx.fillRect(0, 0, 64, 64);
    for (var row = 0; row < 8; row++) {
      var off = (row % 2) * 8;
      for (var col = -1; col < 5; col++) {
        var bx = col * 16 + off, by = row * 8;
        var r = 155 + Math.random() * 40 | 0;
        var g = 55 + Math.random() * 30 | 0;
        var b = 25 + Math.random() * 20 | 0;
        ctx.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')';
        ctx.fillRect(bx + 1, by + 1, 14, 6);
      }
    }
  }
  else if (type === 'grass') {
    ctx.fillStyle = '#3a7d2c'; ctx.fillRect(0, 0, 64, 64);
    for (var i = 0; i < 600; i++) {
      var gg = 70 + Math.random() * 80 | 0;
      ctx.fillStyle = 'rgba(' + (30 + Math.random()*40|0) + ',' + gg + ',' + (20 + Math.random()*30|0) + ',0.5)';
      ctx.fillRect(Math.random()*64, Math.random()*64, 1+Math.random()*2, 1+Math.random()*2);
    }
  }
  else if (type === 'stone') {
    ctx.fillStyle = '#888'; ctx.fillRect(0, 0, 64, 64);
    for (var row = 0; row < 4; row++) {
      var off = (row % 2) * 8;
      for (var col = -1; col < 5; col++) {
        var v = 100 + Math.random() * 60 | 0;
        ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
        ctx.fillRect(col*16+off+1, row*16+1, 14, 14);
        ctx.strokeStyle = '#555'; ctx.strokeRect(col*16+off, row*16, 16, 16);
      }
    }
  }
  else {  // wood
    ctx.fillStyle = '#b5813c'; ctx.fillRect(0, 0, 64, 64);
    for (var i = 0; i < 6; i++) {
      var wy = i * 11;
      var r = 140 + Math.random() * 40 | 0;
      var g = 100 + Math.random() * 30 | 0;
      var b = 40 + Math.random() * 20 | 0;
      ctx.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')';
      ctx.fillRect(0, wy + 1, 64, 9);
      ctx.strokeStyle = '#7a5520';
      ctx.beginPath(); ctx.moveTo(0, wy); ctx.lineTo(64, wy); ctx.stroke();
    }
  }
  return c;
}

// ============================================================
// GEM HUNT GAME
// ============================================================
var g_gemSpots = [{x:4,z:4}, {x:27,z:5}, {x:20,z:21}, {x:5,z:26}, {x:25,z:27}];
var g_gemFound = [false, false, false, false, false];
var g_gemTotal = 0;

function checkGems(cam) {
  for (var i = 0; i < 5; i++) {
    if (g_gemFound[i]) continue;
    var dx = cam.eye.elements[0] - (g_gemSpots[i].x + 0.5);
    var dz = cam.eye.elements[2] - (g_gemSpots[i].z + 0.5);
    if (dx * dx + dz * dz < 2.0) {
      g_gemFound[i] = true;
      g_gemTotal++;
      document.getElementById('gems').textContent = 'Gems: ' + g_gemTotal + '/5';
      var lines = [
        "A gem! 5 are hidden in these ruins...",
        "Wow so many gems",
        "Three found!",
        "Four! One more!",
        "ALL GEMS FOUND!"
      ];
      showMsg(lines[g_gemTotal - 1]);
    }
  }
}

function showMsg(text) {
  var el = document.getElementById('msg');
  el.textContent = text;
  el.style.display = 'block';
  setTimeout(function() { el.style.display = 'none'; }, 3000);
}

// ============================================================
// ANIMALS (wandering cats made of cubes)
// ============================================================
var g_animals = [
  { x: 10, z: 10, angle: 0 },
  { x: 22, z: 8,  angle: 90 },
  { x: 14, z: 25, angle: 200 }
];

function updateAnimals() {
  for (var i = 0; i < g_animals.length; i++) {
    var a = g_animals[i];
    a.angle += (Math.random() - 0.5) * 3;
    var nx = a.x + Math.cos(a.angle * Math.PI / 180) * 0.02;
    var nz = a.z + Math.sin(a.angle * Math.PI / 180) * 0.02;
    var ix = Math.floor(nx), iz = Math.floor(nz);
    if (ix > 1 && ix < 30 && iz > 1 && iz < 30 && g_map[iz][ix] === 0) {
      a.x = nx; a.z = nz;
    } else {
      a.angle += 90 + Math.random() * 90;
    }
  }
}
