/* One lazily allocated WebGL surface for the exercise sheet. Reuse its buffers
   across exercises. The 2D layer composites the result with labels and guides. */
/** A projected vertex: screen x, y and depth, then diffuse light and specular (0-255). */
export type ShadedPoint = ArrayLike<number>;
export interface StudioSurface {
  start(width: number, height: number): void;
  tri(a: ShadedPoint, b: ShadedPoint, c: ShadedPoint, color: number): void;
  finish(ctx: CanvasRenderingContext2D): void;
  gl: WebGLRenderingContext;
}
export const studioGPU = ((): (() => StudioSurface | null) => {
  let shared: StudioSurface | null | undefined;
  function create(): StudioSurface | null {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl', {antialias: true, alpha: true, depth: true});
    if (!context) return null;
    const gl = context;
    canvas.addEventListener('webglcontextlost', (event) => event.preventDefault());
    canvas.addEventListener('webglcontextrestored', () => {
      shared = undefined;
    });
    const program = gl.createProgram();
    function shader(type: number, source: string) {
      const stage = gl.createShader(type);
      if (!stage) return;
      gl.shaderSource(stage, source);
      gl.compileShader(stage);
      gl.attachShader(program, stage);
      gl.deleteShader(stage);
    }
    shader(
      gl.VERTEX_SHADER,
      `
    attribute vec3 position, surface;
    uniform vec2 scale;
    varying vec3 color;
    void main(){
      color=surface;
      gl_Position=vec4(position.xy*scale+vec2(-1.,1.),(5000.-position.z)/5000.,1.);
    }`,
    );
    shader(
      gl.FRAGMENT_SHADER,
      `
    precision mediump float;
    varying vec3 color;
    void main(){gl_FragColor=vec4(color,1.);}
`,
    );
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    const scale = gl.getUniformLocation(program, 'scale');
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const stride = 6;
    for (const [name, length, offset] of [
      ['position', 3, 0],
      ['surface', 3, 3],
    ] as const) {
      const id = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(id);
      gl.vertexAttribPointer(id, length, gl.FLOAT, false, 4 * stride, 4 * offset);
    }
    let data = new Float32Array(stride * 98304),
      offset = 0;
    function start(w: number, h: number) {
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(scale, 2 / w, -2 / h);

      offset = 0;
    }
    function vertex(p: ShadedPoint, x: number, y: number, z: number) {
      data[offset++] = p[0];
      data[offset++] = p[1];
      data[offset++] = p[2];
      data[offset++] = x;
      data[offset++] = y;
      data[offset++] = z;
    }
    function painted(p: ShadedPoint, r: number, g: number, b: number) {
      const light = p[3] / 255,
        spec = p[4] / 255;
      vertex(p, r * light + spec, g * light + spec * 1.04, b * light + spec * 1.25);
    }
    function tri(a: ShadedPoint, b: ShadedPoint, c: ShadedPoint, color: number) {
      if (offset + 3 * stride > data.length) {
        const next = new Float32Array(data.length * 2);
        next.set(data);
        data = next;
      }
      const r = color >> 16,
        g = (color >> 8) & 255,
        blue = color & 255;
      painted(a, r, g, blue);
      painted(b, r, g, blue);
      painted(c, r, g, blue);
    }
    function finish(ctx: CanvasRenderingContext2D) {
      gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, offset), gl.STREAM_DRAW);
      gl.drawArrays(gl.TRIANGLES, 0, offset / stride);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(canvas, 0, 0);
    }
    return {start, tri, finish, gl};
  }
  return () => {
    if (shared === undefined) {
      try {
        shared = create();
      } catch {
        shared = null;
      }
    }
    return shared && !shared.gl.isContextLost() ? shared : null;
  };
})();
