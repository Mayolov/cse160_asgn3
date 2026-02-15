// Camera.js - First person camera using textbook Matrix4 and Vector3
// Camera.js - First person camera using textbook Matrix4 and Vector3

class Camera {
  constructor(canvas) {
    this.fov = 60;
    this.eye = new Vector3([16, 1.5, 16]);
    this.at  = new Vector3([16, 1.5, 15]);
    this.up  = new Vector3([0, 1, 0]);

    this.speed = 0.15;
    this.yaw   = 180;
    this.pitch = 0;

    this.viewMatrix       = new Matrix4();
    this.projectionMatrix = new Matrix4();

    this.projectionMatrix.setPerspective(this.fov, canvas.width / canvas.height, 0.1, 200);
    this.updateView();
  }

  updateView() {
    var yr = this.yaw * Math.PI / 180;
    var pr = this.pitch * Math.PI / 180;
    this.at.elements[0] = this.eye.elements[0] + Math.cos(pr) * Math.sin(yr);
    this.at.elements[1] = this.eye.elements[1] + Math.sin(pr);
    this.at.elements[2] = this.eye.elements[2] + Math.cos(pr) * Math.cos(yr);

    this.viewMatrix.setLookAt(
      this.eye.elements[0], this.eye.elements[1], this.eye.elements[2],
      this.at.elements[0],  this.at.elements[1],  this.at.elements[2],
      this.up.elements[0],  this.up.elements[1],  this.up.elements[2]
    );
  }

  getForward() {
    var f = new Vector3();
    f.set(this.at);
    f.sub(this.eye);
    f.elements[1] = 0;
    f.normalize();
    return f;
  }

  moveForward() {
    var f = this.getForward();
    f.mul(this.speed);
    this.eye.add(f);
    this.updateView();
  }

  moveBackwards() {
    var f = this.getForward();
    f.mul(-this.speed);
    this.eye.add(f);
    this.updateView();
  }

  moveLeft() {
    var f = this.getForward();
    var s = Vector3.cross(this.up, f);
    s.normalize();
    s.mul(this.speed);
    this.eye.add(s);
    this.updateView();
  }

  moveRight() {
    var f = this.getForward();
    var s = Vector3.cross(f, this.up);
    s.normalize();
    s.mul(this.speed);
    this.eye.add(s);
    this.updateView();
  }

  panLeft() {
    this.yaw += 3;
    this.updateView();
  }

  panRight() {
    this.yaw -= 3;
    this.updateView();
  }

  mouseLook(dx, dy) {
    this.yaw   -= dx * 0.15;
    this.pitch -= dy * 0.15;
    if (this.pitch >  89) this.pitch =  89;
    if (this.pitch < -89) this.pitch = -89;
    this.updateView();
  }
}