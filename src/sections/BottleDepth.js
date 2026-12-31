// Sweep the photographed silhouette into elliptical sections. Keep the original
// front projection at rest and wrap the edge colours around the unseen sides.
function profile(image) {
  const mask = document.createElement('canvas');
  const h = mask.height = 640;
  const w = mask.width = Math.round(h * image.naturalWidth / image.naturalHeight);
  const ctx = mask.getContext('2d');
  ctx.drawImage(image, 0, 0, w, h);
  const pixels = ctx.getImageData(0, 0, w, h).data;
  const vertices = [], indices = [];
  const segments = 96;
  let previous = -1;
  for (let row = 0; row < h; row++) {
    const solid = x => pixels[4 * (row * w + x) + 3] > 125;
    let left = 0, right = w - 1;
    while (left < w && !solid(left)) left++;
    while (right > left && !solid(right)) right--;
    if (right <= left) continue;
    const centre = (right + left) / 2;
    const radius = (right - left) / 2;
    const start = vertices.length / 7;
    for (let i = 0; i <= segments; i++) {
      const angle = i * 2 * Math.PI / segments;
      const s = Math.sin(angle), c = Math.cos(angle);
      const u = s * (c < 0 ? 1 - 0.16 * c * c : 1);
      vertices.push((centre + radius*s - w/2)/h, 0.5-row/h, radius*c*0.84/h,
        (centre + u * Math.max(0,radius-1.5))/w, row/h, s, c);
      if (previous >= 0 && i) {
        const a = previous+i, b = start+i;
        indices.push(a-1,b-1,a, a,b-1,b);
      }
    }
    previous = start;
  }
  return { vertices: new Float32Array(vertices), indices: new Uint32Array(indices) };
}

const vertex = `#version 300 es
layout(location=0) in vec3 point;
layout(location=1) in vec2 tex;
layout(location=2) in vec2 surface;
uniform vec3 pose;
out vec2 uv;
out vec3 normal;
void main(){
  float c=cos(pose.x), s=sin(pose.x), a=cos(pose.y), b=sin(pose.y);
  mat3 turn=mat3(c,0.,-s, 0.,1.,0., s,0.,c);
  mat3 pitch=mat3(1.,0.,0., 0.,a,b, 0.,-b,a);
  vec3 p=pitch*turn*point;
  normal=pitch*turn*vec3(surface.x*.84,0.,surface.y);
  uv=tex;
  gl_Position=vec4(p.xy*1.75,-p.z,1.-p.z*pose.z*.48);
}`;
const fragment = `#version 300 es
precision highp float;
in vec2 uv;
in vec3 normal;
uniform sampler2D photo;
uniform vec3 pose;
out vec4 color;
void main(){
  vec4 base=texture(photo,uv);
  if(base.a<.35) discard;
  vec3 n=normalize(normal);
  float rim=pow(1.-abs(n.z),3.);
  float shine=exp(-120.*pow(abs(n.x-.32+pose.x*.48),2.));
  vec3 lit=base.rgb*(.82-.22*n.x)+vec3(1.,.85,.58)*(.42*shine+.28*rim);
  color=vec4(mix(base.rgb,lit,pose.z),1.);
}`;

export function bottleDepth(image) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', {alpha:true, antialias:true});
  if (!gl) return;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  const {vertices, indices} = profile(image);
  for (const [target, data] of [[gl.ARRAY_BUFFER,vertices],[gl.ELEMENT_ARRAY_BUFFER,indices]]) {
    gl.bindBuffer(target, gl.createBuffer());
    gl.bufferData(target,data,gl.STATIC_DRAW);
  }
  for (const [index,size,offset] of [[0,3,0],[1,2,12],[2,2,20]]) {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index,size,gl.FLOAT,false,28,offset);
  }
  gl.enable(gl.DEPTH_TEST);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  gl.generateMipmap(gl.TEXTURE_2D);
  const pose = gl.getUniformLocation(program,'pose');
  canvas.width = canvas.height = Math.min(1100, Math.round(innerHeight * Math.min(1.5,devicePixelRatio)));
  gl.viewport(0,0,canvas.width,canvas.height);
  canvas.className = 'flight';
  canvas.setAttribute('aria-hidden','true');
  document.body.append(canvas);
  return {
    canvas,
    draw(yaw,pitch,depth) {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(pose,yaw,pitch,depth);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_INT,0);
    },
    dispose() {
      canvas.remove();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  };
}
