(function (global) {
  'use strict';

  var DiceGame = function (canvasId, options) {
    options = options || {};
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) {
      console.error('Canvas element not found:', canvasId);
      return;
    }
    this.ctx = this.canvas.getContext('2d');
    this.size = options.size || 110;

    this.rotationX = -0.5;
    this.rotationY = 0.6;
    this.rotationZ = 0;

    this.isRolling = false;
    this.animationId = null;
    this.finalFace = 1;
    this.onComplete = null;

    this._faceInfo = {
      1: { normal: { x: 0, y: 0, z: 1 }, pipAxis: 'xy', flipY: false, faceZ: 0.5 },
      6: { normal: { x: 0, y: 0, z: -1 }, pipAxis: 'xy', flipY: true, faceZ: -0.5 },
      2: { normal: { x: 1, y: 0, z: 0 }, pipAxis: 'zy', flipY: false, faceX: 0.5 },
      5: { normal: { x: -1, y: 0, z: 0 }, pipAxis: 'zy', flipY: true, faceX: -0.5 },
      3: { normal: { x: 0, y: 1, z: 0 }, pipAxis: 'xz', flipY: false, faceY: 0.5 },
      4: { normal: { x: 0, y: -1, z: 0 }, pipAxis: 'xz', flipY: true, faceY: -0.5 }
    };

    this._resizeCanvas();
    this._bindResize();
    this.draw();
  };

  DiceGame.prototype._resizeCanvas = function () {
    var dpr = window.devicePixelRatio || 1;
    var rect = this.canvas.getBoundingClientRect();
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.ctx.scale(dpr, dpr);
    this.displayWidth = rect.width;
    this.displayHeight = rect.height;
  };

  DiceGame.prototype._bindResize = function () {
    var self = this;
    var resizeTimeout;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(function () {
        self._resizeCanvas();
        self.draw();
      }, 100);
    });
  };

  DiceGame.prototype._project = function (x, y, z) {
    var cosX = Math.cos(this.rotationX);
    var sinX = Math.sin(this.rotationX);
    var cosY = Math.cos(this.rotationY);
    var sinY = Math.sin(this.rotationY);
    var cosZ = Math.cos(this.rotationZ);
    var sinZ = Math.sin(this.rotationZ);

    var y1 = y * cosX - z * sinX;
    var z1 = y * sinX + z * cosX;

    var x2 = x * cosY + z1 * sinY;
    var z2 = -x * sinY + z1 * cosY;

    var x3 = x2 * cosZ - y1 * sinZ;
    var y3 = x2 * sinZ + y1 * cosZ;

    var scale = this.size * 1.5;
    var perspective = 500;
    var factor = perspective / (perspective + z2);

    return {
      x: this.displayWidth / 2 + x3 * factor * scale,
      y: this.displayHeight / 2 + y3 * factor * scale,
      z: z2,
      scale: factor
    };
  };

  DiceGame.prototype._getFaceVertices = function (face) {
    var s = 0.5;
    var faces = {
      1: [{ x: -s, y: -s, z: s }, { x: s, y: -s, z: s }, { x: s, y: s, z: s }, { x: -s, y: s, z: s }],
      6: [{ x: -s, y: -s, z: -s }, { x: s, y: -s, z: -s }, { x: s, y: s, z: -s }, { x: -s, y: s, z: -s }],
      2: [{ x: s, y: -s, z: -s }, { x: s, y: -s, z: s }, { x: s, y: s, z: s }, { x: s, y: s, z: -s }],
      5: [{ x: -s, y: -s, z: -s }, { x: -s, y: -s, z: s }, { x: -s, y: s, z: s }, { x: -s, y: s, z: -s }],
      3: [{ x: -s, y: s, z: -s }, { x: s, y: s, z: -s }, { x: s, y: s, z: s }, { x: -s, y: s, z: s }],
      4: [{ x: -s, y: -s, z: -s }, { x: s, y: -s, z: -s }, { x: s, y: -s, z: s }, { x: -s, y: -s, z: s }]
    };
    return faces[face];
  };

  DiceGame.prototype._isFaceVisible = function (face) {
    var info = this._faceInfo[face];
    var normal = info.normal;

    var cosX = Math.cos(this.rotationX);
    var sinX = Math.sin(this.rotationX);
    var cosY = Math.cos(this.rotationY);
    var sinY = Math.sin(this.rotationY);
    var cosZ = Math.cos(this.rotationZ);
    var sinZ = Math.sin(this.rotationZ);

    var y1 = normal.y * cosX - normal.z * sinX;
    var z1 = normal.y * sinX + normal.z * cosX;
    var x2 = normal.x * cosY + z1 * sinY;
    var z2 = -normal.x * sinY + z1 * cosY;

    return z2 > 0;
  };

  DiceGame.prototype._getPipPositions = function (face) {
    var s = 0.5;
    var positions = {
      1: [{ x: 0, y: 0 }],
      2: [{ x: -s * 0.5, y: -s * 0.5 }, { x: s * 0.5, y: s * 0.5 }],
      3: [{ x: -s * 0.5, y: -s * 0.5 }, { x: 0, y: 0 }, { x: s * 0.5, y: s * 0.5 }],
      4: [{ x: -s * 0.5, y: -s * 0.5 }, { x: s * 0.5, y: -s * 0.5 }, { x: -s * 0.5, y: s * 0.5 }, { x: s * 0.5, y: s * 0.5 }],
      5: [{ x: -s * 0.5, y: -s * 0.5 }, { x: s * 0.5, y: -s * 0.5 }, { x: 0, y: 0 }, { x: -s * 0.5, y: s * 0.5 }, { x: s * 0.5, y: s * 0.5 }],
      6: [{ x: -s * 0.5, y: -s * 0.5 }, { x: s * 0.5, y: -s * 0.5 }, { x: -s * 0.5, y: 0 }, { x: s * 0.5, y: 0 }, { x: -s * 0.5, y: s * 0.5 }, { x: s * 0.5, y: s * 0.5 }]
    };
    return positions[face];
  };

  DiceGame.prototype._pipTo3D = function (pip, face) {
    var info = this._faceInfo[face];
    var offset = 0.49;
    var pipX = pip.x;
    var pipY = info.flipY ? -pip.y : pip.y;

    if (info.pipAxis === 'xy') {
      return { x: pipX, y: pipY, z: info.faceZ > 0 ? offset : -offset };
    } else if (info.pipAxis === 'zy') {
      return { x: info.faceX > 0 ? offset : -offset, y: pipY, z: pipX };
    } else {
      return { x: pipX, y: info.faceY > 0 ? offset : -offset, z: info.flipY ? -pip.y : pip.y };
    }
  };

  DiceGame.prototype._drawFace = function (face) {
    var vertices = this._getFaceVertices(face);
    var projected = vertices.map(function (v) {
      return this._project(v.x, v.y, v.z);
    }.bind(this));

    var avgZ = projected.reduce(function (sum, p) { return sum + p.z; }, 0) / 4;

    var brightness = 0.55 + avgZ * 0.45;
    brightness = Math.max(0.35, Math.min(1, brightness));

    this.ctx.beginPath();
    this.ctx.moveTo(projected[0].x, projected[0].y);
    for (var i = 1; i < projected.length; i++) {
      this.ctx.lineTo(projected[i].x, projected[i].y);
    }
    this.ctx.closePath();

    var baseR = 255, baseG = 252, baseB = 245;
    var r = Math.round(baseR * brightness);
    var g = Math.round(baseG * brightness);
    var b = Math.round(baseB * brightness);

    var gradient = this.ctx.createLinearGradient(
      projected[0].x, projected[0].y,
      projected[2].x, projected[2].y
    );
    gradient.addColorStop(0, 'rgb(' + Math.min(255, r + 15) + ',' + Math.min(255, g + 10) + ',' + Math.min(255, b + 5) + ')');
    gradient.addColorStop(0.5, 'rgb(' + r + ',' + g + ',' + b + ')');
    gradient.addColorStop(1, 'rgb(' + Math.max(0, r - 20) + ',' + Math.max(0, g - 15) + ',' + Math.max(0, b - 10) + ')');

    this.ctx.fillStyle = gradient;
    this.ctx.fill();

    this.ctx.strokeStyle = 'rgba(200, 190, 170, 0.6)';
    this.ctx.lineWidth = 1;
    this.ctx.stroke();

    var pips = this._getPipPositions(face);
    var pipSize = 0.08;
    var dotColor = face === 1 ? '#e63946' : '#1d3557';

    for (var j = 0; j < pips.length; j++) {
      var pip3d = this._pipTo3D(pips[j], face);
      var pipProj = this._project(pip3d.x, pip3d.y, pip3d.z);
      var pipR = pipSize * pipProj.scale * this.size * 1.5;
      pipR = Math.max(2, pipR);

      var dotGradient = this.ctx.createRadialGradient(
        pipProj.x - pipR * 0.3, pipProj.y - pipR * 0.3, 0,
        pipProj.x, pipProj.y, pipR
      );

      if (face === 1) {
        dotGradient.addColorStop(0, '#ff6b6b');
        dotGradient.addColorStop(0.7, '#e63946');
        dotGradient.addColorStop(1, '#9d0208');
      } else {
        dotGradient.addColorStop(0, '#457b9d');
        dotGradient.addColorStop(0.7, '#1d3557');
        dotGradient.addColorStop(1, '#0a1628');
      }

      this.ctx.beginPath();
      this.ctx.arc(pipProj.x, pipProj.y, pipR, 0, Math.PI * 2);
      this.ctx.fillStyle = dotGradient;
      this.ctx.fill();
    }
  };

  DiceGame.prototype._drawShadow = function () {
    var shadowY = this.displayHeight / 2 + this.size * 1.2;
    var shadowWidth = this.size * 1.2;
    var shadowHeight = this.size * 0.3;

    var gradient = this.ctx.createRadialGradient(
      this.displayWidth / 2, shadowY, 0,
      this.displayWidth / 2, shadowY, shadowWidth
    );
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0.3)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

    this.ctx.fillStyle = gradient;
    this.ctx.beginPath();
    this.ctx.ellipse(this.displayWidth / 2, shadowY, shadowWidth, shadowHeight, 0, 0, Math.PI * 2);
    this.ctx.fill();
  };

  DiceGame.prototype.draw = function () {
    this.ctx.clearRect(0, 0, this.displayWidth, this.displayHeight);

    this._drawShadow();

    var faces = [1, 6, 2, 5, 3, 4];
    var faceDepths = [];

    for (var i = 0; i < faces.length; i++) {
      var vertices = this._getFaceVertices(faces[i]);
      var avgZ = 0;
      for (var j = 0; j < vertices.length; j++) {
        var p = this._project(vertices[j].x, vertices[j].y, vertices[j].z);
        avgZ += p.z;
      }
      avgZ /= 4;
      faceDepths.push({ face: faces[i], depth: avgZ });
    }

    faceDepths.sort(function (a, b) { return a.depth - b.depth; });

    for (var k = 0; k < faceDepths.length; k++) {
      if (this._isFaceVisible(faceDepths[k].face)) {
        this._drawFace(faceDepths[k].face);
      }
    }
  };

  DiceGame.prototype.roll = function (finalFace, duration, onComplete) {
    if (this.isRolling) return;

    this.isRolling = true;
    this.finalFace = finalFace || Math.floor(Math.random() * 6) + 1;
    this.onComplete = onComplete;
    duration = duration || 1500;

    var self = this;
    var startTime = null;
    var startRotX = this.rotationX;
    var startRotY = this.rotationY;
    var startRotZ = this.rotationZ;

    var totalSpinX = (Math.random() * 12 + 10) * Math.PI;
    var totalSpinY = (Math.random() * 12 + 10) * Math.PI;
    var totalSpinZ = (Math.random() * 8 + 6) * Math.PI;

    var finalRotations = this._getRotationForFace(this.finalFace);

    function easeOutCubic(t) {
      return 1 - Math.pow(1 - t, 3);
    }

    function animate(currentTime) {
      if (!startTime) startTime = currentTime;
      var elapsed = currentTime - startTime;
      var progress = Math.min(elapsed / duration, 1);
      var eased = easeOutCubic(progress);

      self.rotationX = startRotX + totalSpinX * eased + (finalRotations.x - startRotX) * eased;
      self.rotationY = startRotY + totalSpinY * eased + (finalRotations.y - startRotY) * eased;
      self.rotationZ = startRotZ + totalSpinZ * eased + (finalRotations.z - startRotZ) * eased;

      self.draw();

      if (progress < 1) {
        self.animationId = requestAnimationFrame(animate);
      } else {
        self.rotationX = finalRotations.x;
        self.rotationY = finalRotations.y;
        self.rotationZ = finalRotations.z;
        self.draw();
        self.isRolling = false;
        if (self.onComplete) {
          self.onComplete(self.finalFace);
        }
      }
    }

    this.animationId = requestAnimationFrame(animate);
  };

  DiceGame.prototype._getRotationForFace = function (face) {
    var rotations = {
      1: { x: -0.5, y: 0.6, z: 0 },
      2: { x: -0.5, y: -0.9, z: 0 },
      3: { x: 0.5, y: 0, z: 0 },
      4: { x: -1.6, y: 0, z: 0 },
      5: { x: -0.5, y: 2.3, z: 0 },
      6: { x: -0.5, y: -2.5, z: 0 }
    };

    var base = rotations[face];
    return {
      x: base.x,
      y: base.y,
      z: base.z + (Math.random() - 0.5) * 0.15
    };
  };

  DiceGame.prototype.setFace = function (face) {
    if (this.isRolling) return;
    this.finalFace = face;
    var rot = this._getRotationForFace(face);
    this.rotationX = rot.x;
    this.rotationY = rot.y;
    this.rotationZ = rot.z;
    this.draw();
  };

  DiceGame.prototype.destroy = function () {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
    this.isRolling = false;
  };

  global.DiceGame = DiceGame;

})(window);
