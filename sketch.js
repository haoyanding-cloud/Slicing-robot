let video;
const maxXChange = 125;
const maxYChange = 5;
const yNoiseChange = 0.01;
const mouseYNoiseChange = 0.3;
const timeNoiseChange = 0.033;
let facemesh;
let handpose; 
let facePredictions = [];
let handPredictions = [];
let particles = []; 

function setup() { 
  video = createCapture(VIDEO);
  video.size(640, 480);
  video.hide();
  createCanvas(640 - maxXChange * 2, 480 - maxYChange * 2); 
  
  facemesh = ml5.facemesh(video, { flipHorizontal: true }, () => console.log("Facial expression ready"));
  facemesh.on("predict", res => facePredictions = res);

  handpose = ml5.handpose(video, { flipHorizontal: true }, () => console.log("Hand model is ready"));
  handpose.on("predict", res => handPredictions = res);

  background(255);
}

function draw() {
  for (let i = 0; i < video.height / 60; i++) {
    drawStreak();
  }
  drawFaceMesh();
  updateHandParticles();
}

function updateHandParticles() {
  if (handPredictions.length > 0) {
    let finger = handPredictions[0].landmarks[8];
    let hx = finger[0] - maxXChange;
    let hy = finger[1] - maxYChange;

    for (let i = 0; i < 5; i++) {
      particles.push(new Particle(hx, hy));
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    particles[i].update();
    particles[i].show();
    if (particles[i].finished()) {
      particles.splice(i, 1);
    }
  }
}

class Particle {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = random(-2, 2);
    this.vy = random(-2, 2);
    this.alpha = 255;
    this.color = color(random(100, 255), 0, random(200, 255));
  }
  finished() { return this.alpha < 0; }
  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.alpha -= 5;
  }
  show() {
    noStroke();
    fill(this.color.levels[0], this.color.levels[1], this.color.levels[2], this.alpha);
    ellipse(this.x, this.y, 8);
  }
}

function getFaceYRange() {
  let minY = height, maxY = 0;
  if (facePredictions.length > 0) {
    const mesh = facePredictions[0].keypoints || facePredictions[0].scaledMesh;
    if (Array.isArray(mesh)) {
      mesh.forEach(pt => {
        let py = pt.y !== undefined ? pt.y : pt[1];
        minY = min(minY, py); maxY = max(maxY, py);
      });
    }
  }
  return { min: minY, max: maxY };
}

function drawFaceMesh() {
  if (facePredictions.length === 0) return;
  const mesh = facePredictions[0].keypoints || facePredictions[0].scaledMesh;
  if (!Array.isArray(mesh)) return;
  stroke(255, 180);
  strokeWeight(1);
  noFill();
  for (let i = 0; i < mesh.length; i += 5) { 
    const pt = mesh[i];
    const x = (pt.x !== undefined ? pt.x : pt[0]) - maxXChange;
    const y = (pt.y !== undefined ? pt.y : pt[1]) - maxYChange;
    ellipse(x, y, 2);
  }
}

function drawStreak() {
  let y = floor(random(height));
  let h = floor(random(20, 30));
  let faceY = getFaceYRange();
  let xMulti = (y >= faceY.min && y <= faceY.max) ? 2 : 1;
  let n = noise(y * yNoiseChange, (mouseY * mouseYNoiseChange + frameCount) * timeNoiseChange);
  let xChange = floor(map(n, 0.06, 0.94, -maxXChange * xMulti, maxXChange * xMulti));
  image(video, xChange - maxXChange, y - maxYChange, video.width, h, 0, y, video.width, h);
}