// H3 particle logo (hero). Based on Daniel Shiffman's "Steering Text Paths"
// https://thecodingtrain.com  —  https://www.youtube.com/watch?v=4hA7G3gup-4
// Runs only on pages that have #sketch-parent and load p5.

var SIZE = 380;
var font;
var vehicles = [];
var dotColor;

function preload() {
  font = loadFont('./style/Roboto-Black.ttf');
}

function setup() {
  var parent = document.getElementById('sketch-parent');
  if (!parent) { noLoop(); noCanvas(); return; }

  var canvas = createCanvas(SIZE, SIZE);
  canvas.parent('sketch-parent');

  var dark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  dotColor = dark ? '#bee3db' : '#555b6e';

  // Center "H3" in the canvas
  var fontSize = 220;
  var b = font.textBounds('H3', 0, 0, fontSize);
  var x = (width - b.w) / 2 - b.x;
  var y = (height - b.h) / 2 - b.y;
  var points = font.textToPoints('H3', x, y, fontSize, { sampleFactor: 0.25 });

  for (var i = 0; i < points.length; i++) {
    vehicles.push(new Vehicle(points[i].x, points[i].y));
  }
}

function draw() {
  clear();
  for (var i = 0; i < vehicles.length; i++) {
    var v = vehicles[i];
    v.behaviors();
    v.update();
    v.show();
  }
}

function Vehicle(x, y) {
  this.pos = createVector(random(width), random(height));
  this.target = createVector(x, y);
  this.vel = p5.Vector.random2D();
  this.acc = createVector();
  this.r = 4;
  this.maxspeed = 10;
  this.maxforce = 1;
}

Vehicle.prototype.behaviors = function () {
  // Canvas is scaled by CSS; map mouse into canvas coordinates.
  var el = document.querySelector('#sketch-parent canvas');
  var scale = el ? width / el.getBoundingClientRect().width : 1;
  var mouse = createVector(mouseX * scale, mouseY * scale);

  var arrive = this.arrive(this.target);
  var flee = this.flee(mouse);
  arrive.mult(1);
  flee.mult(5);
  this.applyForce(arrive);
  this.applyForce(flee);
};

Vehicle.prototype.applyForce = function (f) {
  this.acc.add(f);
};

Vehicle.prototype.update = function () {
  this.pos.add(this.vel);
  this.vel.add(this.acc);
  this.acc.mult(0);
};

Vehicle.prototype.show = function () {
  stroke(dotColor);
  strokeWeight(this.r);
  point(this.pos.x, this.pos.y);
};

Vehicle.prototype.arrive = function (target) {
  var desired = p5.Vector.sub(target, this.pos);
  var d = desired.mag();
  var speed = this.maxspeed;
  if (d < 100) {
    speed = map(d, 0, 100, 0, this.maxspeed);
  }
  desired.setMag(speed);
  var steer = p5.Vector.sub(desired, this.vel);
  steer.limit(this.maxforce);
  return steer;
};

Vehicle.prototype.flee = function (target) {
  var desired = p5.Vector.sub(target, this.pos);
  var d = desired.mag();
  if (d < 50) {
    desired.setMag(this.maxspeed);
    desired.mult(-1);
    var steer = p5.Vector.sub(desired, this.vel);
    steer.limit(this.maxforce);
    return steer;
  }
  return createVector(0, 0);
};

// Footer year
document.addEventListener('DOMContentLoaded', function () {
  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
});
