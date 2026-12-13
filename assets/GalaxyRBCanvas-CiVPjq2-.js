import{n as e}from"./rolldown-runtime-CbXtAM7H.js";import{t}from"./jsx-runtime-CznXPbDH.js";import{t as n}from"./react-GitiQ0dt.js";import{t as r}from"./palette-BGXS18GS.js";import{a as i,i as a,t as o}from"./Mesh-kBcHaTiA.js";import{n as s,t as c}from"./Triangle-giYUKNDs.js";var l=e(n(),1),u=t(),d=`
attribute vec2 uv;
attribute vec2 position;

varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position, 0, 1);
}
`,f=`
precision highp float;

uniform float uTime;
uniform vec3 uResolution;
uniform vec2 uFocal;
uniform vec2 uRotation;
uniform float uStarSpeed;
uniform float uDensity;
uniform float uHueShift;
uniform float uSpeed;
uniform vec2 uMouse;
uniform float uGlowIntensity;
uniform float uSaturation;
uniform bool uMouseRepulsion;
uniform float uTwinkleIntensity;
uniform float uRotationSpeed;
uniform float uRepulsionStrength;
uniform float uMouseActiveFactor;
uniform float uAutoCenterRepulsion;
uniform bool uTransparent;

varying vec2 vUv;

#define NUM_LAYER 4.0
#define STAR_COLOR_CUTOFF 0.2
#define MAT45 mat2(0.7071, -0.7071, 0.7071, 0.7071)
#define PERIOD 3.0

float Hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float tri(float x) {
  return abs(fract(x) * 2.0 - 1.0);
}

float tris(float x) {
  float t = fract(x);
  return 1.0 - smoothstep(0.0, 1.0, abs(2.0 * t - 1.0));
}

float trisn(float x) {
  float t = fract(x);
  return 2.0 * (1.0 - smoothstep(0.0, 1.0, abs(2.0 * t - 1.0))) - 1.0;
}

vec3 hsv2rgb(vec3 c) {
  vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}

float Star(vec2 uv, float flare) {
  float d = length(uv);
  float m = (0.05 * uGlowIntensity) / d;
  float rays = smoothstep(0.0, 1.0, 1.0 - abs(uv.x * uv.y * 1000.0));
  m += rays * flare * uGlowIntensity;
  uv *= MAT45;
  rays = smoothstep(0.0, 1.0, 1.0 - abs(uv.x * uv.y * 1000.0));
  m += rays * 0.3 * flare * uGlowIntensity;
  m *= smoothstep(1.0, 0.2, d);
  return m;
}

vec3 StarLayer(vec2 uv) {
  vec3 col = vec3(0.0);

  vec2 gv = fract(uv) - 0.5;
  vec2 id = floor(uv);

  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 offset = vec2(float(x), float(y));
      vec2 si = id + vec2(float(x), float(y));
      float seed = Hash21(si);
      float size = fract(seed * 345.32);
      float glossLocal = tri(uStarSpeed / (PERIOD * seed + 1.0));
      float flareSize = smoothstep(0.9, 1.0, size) * glossLocal;

      float red = smoothstep(STAR_COLOR_CUTOFF, 1.0, Hash21(si + 1.0)) + STAR_COLOR_CUTOFF;
      float blu = smoothstep(STAR_COLOR_CUTOFF, 1.0, Hash21(si + 3.0)) + STAR_COLOR_CUTOFF;
      float grn = min(red, blu) * seed;
      vec3 base = vec3(red, grn, blu);

      float hue = atan(base.g - base.r, base.b - base.r) / (2.0 * 3.14159) + 0.5;
      hue = fract(hue + uHueShift / 360.0);
      float sat = length(base - vec3(dot(base, vec3(0.299, 0.587, 0.114)))) * uSaturation;
      float val = max(max(base.r, base.g), base.b);
      base = hsv2rgb(vec3(hue, sat, val));

      vec2 pad = vec2(tris(seed * 34.0 + uTime * uSpeed / 10.0), tris(seed * 38.0 + uTime * uSpeed / 30.0)) - 0.5;

      float star = Star(gv - offset - pad, flareSize);
      vec3 color = base;

      float twinkle = trisn(uTime * uSpeed + seed * 6.2831) * 0.5 + 1.0;
      twinkle = mix(1.0, twinkle, uTwinkleIntensity);
      star *= twinkle;

      col += star * size * color;
    }
  }

  return col;
}

void main() {
  vec2 focalPx = uFocal * uResolution.xy;
  vec2 uv = (vUv * uResolution.xy - focalPx) / uResolution.y;

  vec2 mouseNorm = uMouse - vec2(0.5);

  if (uAutoCenterRepulsion > 0.0) {
    vec2 centerUV = vec2(0.0, 0.0); // Center in UV space
    float centerDist = length(uv - centerUV);
    vec2 repulsion = normalize(uv - centerUV) * (uAutoCenterRepulsion / (centerDist + 0.1));
    uv += repulsion * 0.05;
  } else if (uMouseRepulsion) {
    vec2 mousePosUV = (uMouse * uResolution.xy - focalPx) / uResolution.y;
    float mouseDist = length(uv - mousePosUV);
    vec2 repulsion = normalize(uv - mousePosUV) * (uRepulsionStrength / (mouseDist + 0.1));
    uv += repulsion * 0.05 * uMouseActiveFactor;
  } else {
    vec2 mouseOffset = mouseNorm * 0.1 * uMouseActiveFactor;
    uv += mouseOffset;
  }

  float autoRotAngle = uTime * uRotationSpeed;
  mat2 autoRot = mat2(cos(autoRotAngle), -sin(autoRotAngle), sin(autoRotAngle), cos(autoRotAngle));
  uv = autoRot * uv;

  uv = mat2(uRotation.x, -uRotation.y, uRotation.y, uRotation.x) * uv;

  vec3 col = vec3(0.0);

  for (float i = 0.0; i < 1.0; i += 1.0 / NUM_LAYER) {
    float depth = fract(i + uStarSpeed * uSpeed);
    float scale = mix(20.0 * uDensity, 0.5 * uDensity, depth);
    float fade = depth * smoothstep(1.0, 0.9, depth);
    col += StarLayer(uv * scale + i * 453.32) * fade;
  }

  if (uTransparent) {
    float alpha = length(col);
    alpha = smoothstep(0.0, 0.3, alpha); // Enhance contrast
    alpha = min(alpha, 1.0); // Clamp to maximum 1.0
    gl_FragColor = vec4(col, alpha);
  } else {
    gl_FragColor = vec4(col, 1.0);
  }
}
`,p=[.5,.5],m=[1,0];function h({focal:e=p,rotation:t=m,starSpeed:n=.5,density:h=r.density,hueShift:g=r.hueShift,disableAnimation:_=!1,speed:v=r.speed,mouseInteraction:y=!1,glowIntensity:b=r.glowIntensity,saturation:x=r.saturation,mouseRepulsion:S=!1,repulsionStrength:C=2,twinkleIntensity:w=r.twinkleIntensity,rotationSpeed:T=r.rotationSpeed,autoCenterRepulsion:E=0,transparent:D=!0,dpr:O,paused:k=!1}){let A=(0,l.useRef)(null),j=(0,l.useRef)({x:.5,y:.5}),M=(0,l.useRef)({x:.5,y:.5}),N=(0,l.useRef)(0),P=(0,l.useRef)(0),F=(0,l.useRef)(k);F.current=k;let I=(0,l.useRef)(null),L=(0,l.useRef)(0);return(0,l.useEffect)(()=>{let r=A.current;if(!r)return;let l=new a({alpha:D,premultipliedAlpha:!1,dpr:O}),u=l.gl;D?(u.enable(u.BLEND),u.blendFunc(u.SRC_ALPHA,u.ONE_MINUS_SRC_ALPHA),u.clearColor(0,0,0,0)):u.clearColor(0,0,0,1);let p;function m(){l.setSize(r.offsetWidth,r.offsetHeight),p&&(p.uniforms.uResolution.value=new s(u.canvas.width,u.canvas.height,u.canvas.width/u.canvas.height))}window.addEventListener(`resize`,m,!1),m();let k=new c(u);p=new i(u,{vertex:d,fragment:f,uniforms:{uTime:{value:0},uResolution:{value:new s(u.canvas.width,u.canvas.height,u.canvas.width/u.canvas.height)},uFocal:{value:new Float32Array(e)},uRotation:{value:new Float32Array(t)},uStarSpeed:{value:n},uDensity:{value:h},uHueShift:{value:g},uSpeed:{value:v},uMouse:{value:new Float32Array([M.current.x,M.current.y])},uGlowIntensity:{value:b},uSaturation:{value:x},uMouseRepulsion:{value:S},uTwinkleIntensity:{value:w},uRotationSpeed:{value:T},uRepulsionStrength:{value:C},uMouseActiveFactor:{value:0},uAutoCenterRepulsion:{value:E},uTransparent:{value:D}}});let R=new o(u,{geometry:k,program:p});function z(e){if(F.current)return;L.current=requestAnimationFrame(z),_||(p.uniforms.uTime.value=e*.001,p.uniforms.uStarSpeed.value=e*.001*n/10);let t=.05;M.current.x+=(j.current.x-M.current.x)*t,M.current.y+=(j.current.y-M.current.y)*t,P.current+=(N.current-P.current)*t,p.uniforms.uMouse.value[0]=M.current.x,p.uniforms.uMouse.value[1]=M.current.y,p.uniforms.uMouseActiveFactor.value=P.current,l.render({scene:R})}I.current=z,r.appendChild(u.canvas),F.current||(L.current=requestAnimationFrame(z));function B(e){let t=r.getBoundingClientRect(),n=(e.clientX-t.left)/t.width,i=1-(e.clientY-t.top)/t.height;j.current={x:n,y:i},N.current=1}function V(){N.current=0}return y&&(r.addEventListener(`mousemove`,B),r.addEventListener(`mouseleave`,V)),()=>{cancelAnimationFrame(L.current),I.current=null,window.removeEventListener(`resize`,m),y&&(r.removeEventListener(`mousemove`,B),r.removeEventListener(`mouseleave`,V)),r.contains(u.canvas)&&r.removeChild(u.canvas),u.getExtension(`WEBGL_lose_context`)?.loseContext()}},[e,t,n,h,g,_,v,y,b,x,S,w,T,C,E,D,O]),(0,l.useEffect)(()=>{k||!I.current||(cancelAnimationFrame(L.current),L.current=requestAnimationFrame(I.current))},[k]),(0,u.jsx)(`div`,{ref:A,className:`scene-canvas__layer`,style:{width:`100%`,height:`100%`}})}export{h as GalaxyRBCanvas};