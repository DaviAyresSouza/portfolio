(() => {
  const vertex = `
    attribute vec2 position;
    varying vec2 uv;
    void main() {
      uv = position * .5 + .5;
      gl_Position = vec4(position, 0.0, 1.0);
    }
  `;
  const fragment = `
    precision mediump float;
    varying vec2 uv;
    uniform vec2 head;
    uniform vec2 body;
    uniform vec2 tail;
    uniform float strength;
    uniform float phase;

    float drop(vec2 point, vec2 center, vec2 stretch, float radius) {
      vec2 axis = normalize(stretch + vec2(.001, .0));
      vec2 delta = point - center;
      vec2 shape = vec2(dot(delta, axis), dot(delta, vec2(-axis.y, axis.x)));
      shape.x /= 1.0 + min(length(stretch) * 2.1, .65);
      return radius / (dot(shape, shape) + .014);
    }

    float surface(vec2 point) {
      vec2 bend = vec2(sin(point.y * 14.0 + phase), cos(point.x * 16.0 - phase));
      point += bend * .017;
      return drop(point, head, head - body, .065)
        + drop(point, body, head - tail, .038)
        + drop(point, tail, body - tail, .019);
    }

    void main() {
      vec2 point = vec2(uv.x * 1.25, uv.y);
      float height = surface(point);
      float silhouette = smoothstep(.63, .83, height);
      if (silhouette < .005) {
        gl_FragColor = vec4(0.0);
        return;
      }
      vec2 slope = (vec2(surface(point + vec2(.008, 0.0)),
                         surface(point + vec2(0.0, .008))) - height) / .008;
      vec3 normal = normalize(vec3(-slope * .18, 1.0));
      float lighting = .5 + .5 * (normal.x * .76 - normal.y * .54);
      float fold = sin(lighting * 7.0 - height * .55 + .7);
      float reflection = lighting + fold * .17;
      vec3 chrome = mix(vec3(.018, .024, .055), vec3(.30, .38, .53), smoothstep(.35, .62, reflection));
      chrome = mix(chrome, vec3(.97, .99, 1.0), smoothstep(.60, .76, reflection));
      float rim = smoothstep(.69, .80, height) * (1.0 - smoothstep(.90, 1.20, height));
      vec3 tint = mix(vec3(.21, .40, .96), vec3(1.0, .70, .33), smoothstep(.18, .74, lighting));
      chrome = mix(chrome, tint, rim * .88);
      float highlight = (lighting - .68 + fold * .07) * 10.0;
      chrome = mix(chrome, vec3(1.0), exp(-highlight * highlight) * .9);
      gl_FragColor = vec4(chrome, silhouette * strength);
    }
  `;

  function renderer() {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 512;
    canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl', { premultipliedAlpha: false, antialias: false, preserveDrawingBuffer: true });
    if (!gl) return null;
    const program = gl.createProgram();

    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

    gl.useProgram(program);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const vertices = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const points = ['head', 'body', 'tail'].map(name => gl.getUniformLocation(program, name));
    const alpha = gl.getUniformLocation(program, 'strength');
    const time = gl.getUniformLocation(program, 'phase');
    return {
      canvas,
      draw(positions, strength, phase) {
        positions.forEach(({ x, y }, index) => gl.uniform2f(points[index], x * 1.25, 1 - y));
        gl.uniform1f(alpha, strength);
        gl.uniform1f(time, phase);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    };
  }

  function canvasRenderer() {
    const canvas = document.createElement('canvas');
    canvas.width = 192;
    canvas.height = 154;
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const image = ctx.createImageData(canvas.width, canvas.height);
    const pixels = image.data;
    const smooth = (start, end, value) => {
      const ratio = Math.max(0, Math.min(1, (value - start) / (end - start)));
      return ratio * ratio * (3 - 2 * ratio);
    };
    return {
      canvas,
      interval: 28,
      draw(points, strength, phase) {
        const [a, b, c] = points;
        const x0 = a.x * 1.25, x1 = b.x * 1.25, x2 = c.x * 1.25;
        const y0 = 1 - a.y, y1 = 1 - b.y, y2 = 1 - c.y;
        const radius = Math.hypot(x0 - x1, y0 - y1);
        const stretch = 1 + Math.min(.6, radius * 2);
        const axisX = radius ? (x0 - x1) / radius : 1;
        const axisY = radius ? (y0 - y1) / radius : 0;

        function drop(x, y, weight) {
          const length = (x * axisX + y * axisY) / stretch;
          const width = x * axisY - y * axisX;
          return weight / (length * length + width * width + .014);
        }
        function height(x, y) {
          const px = x + Math.sin(y * 14 + phase) * .017;
          const py = y + Math.cos(x * 16 - phase) * .017;
          return drop(px - x0, py - y0, .065) + drop(px - x1, py - y1, .038)
            + drop(px - x2, py - y2, .019);
        }

        for (let row = 0; row < canvas.height; row++) {
          const y = 1 - (row + .5) / canvas.height;
          for (let column = 0; column < canvas.width; column++) {
            const x = (column + .5) * 1.25 / canvas.width;
            const offset = (row * canvas.width + column) * 4;
            const h = height(x, y);
            if (h <= .63) {
              pixels[offset + 3] = 0;
              continue;
            }
            const sx = (height(x + .008, y) - h) * -22.5;
            const sy = (height(x, y + .008) - h) * -22.5;
            const light = .5 + .5 * (sx * .76 - sy * .54) / Math.sqrt(sx * sx + sy * sy + 1);
            const fold = Math.sin(light * 7 - h * .55 + .7);
            const shine = light + fold * .17;
            const steel = smooth(.35, .62, shine);
            const band = smooth(.60, .76, shine);
            const rim = smooth(.69, .80, h) * (1 - smooth(.90, 1.20, h)) * .88;
            const tint = smooth(.18, .74, light);
            const ridge = (light - .68 + fold * .07) * 10;
            const white = Math.exp(-ridge * ridge) * .9;
            const blend = (shade, reflected, warm, cool) => {
              const gray = shade + reflected * steel;
              const chrome = gray + (250 - gray) * band;
              const edge = cool + (warm - cool) * tint;
              const colored = chrome + (edge - chrome) * rim;
              return colored + (255 - colored) * white;
            };
            pixels[offset] = blend(5, 72, 255, 54);
            pixels[offset + 1] = blend(6, 91, 178, 102);
            pixels[offset + 2] = blend(14, 121, 84, 245);
            pixels[offset + 3] = 255 * smooth(.63, .83, h) * strength;
          }
        }
        ctx.putImageData(image, 0, 0);
      }
    };
  }

  window.createCardMetal = () => {
    let engine;
    let layer;
    let target;
    let strength = 0;
    let exit = false;
    let frame = 0;
    let last = 0;
    let phase = 0;
    // The reflection stretches as the slower droplets catch up with the pointer.
    const drops = [24, 13, 7].map(speed => ({ x: 0, y: 0, speed }));

    function request() {
      if (!frame) frame = requestAnimationFrame(draw);
    }

    function draw(now) {
      frame = 0;
      if (!layer || !engine) return;
      if (last && now - last < (engine.interval || 0)) {
        request();
        return;
      }
      const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60;
      last = now;
      const trail = drops[2];
      const movement = Math.hypot(trail.x - target.x, trail.y - target.y);
      drops.forEach(drop => {
        const ease = 1 - Math.exp(-dt * drop.speed);
        drop.x += (target.x - drop.x) * ease;
        drop.y += (target.y - drop.y) * ease;
      });
      phase = (phase + dt * Math.min(8, movement * 22)) % (Math.PI * 2);
      strength += ((exit ? 0 : .93) - strength) * (1 - Math.exp(-dt * (exit ? 10 : 15)));
      engine.draw(drops, strength, phase);
      if (exit && strength < .015) {
        engine.canvas.remove();
        layer = undefined;
      } else if (exit || movement > .0005 || strength < .925) {
        request();
      } else {
        last = 0;
      }
    }

    return {
      move(nextLayer, x, y) {
        if (engine === undefined) engine = renderer() || canvasRenderer();
        if (!engine) return false;
        target = { x, y };
        if (layer !== nextLayer) {
          layer = nextLayer;
          layer.append(engine.canvas);
          drops.forEach(drop => Object.assign(drop, target));
          strength = 0;
          last = 0;
        }
        exit = false;
        request();
        return true;
      },
      leave(oldLayer) {
        if (layer !== oldLayer) return;
        exit = true;
        request();
      }
    };
  };
})();
