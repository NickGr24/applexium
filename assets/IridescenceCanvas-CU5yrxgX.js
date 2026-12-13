import{n as e}from"./rolldown-runtime-CbXtAM7H.js";import{t}from"./jsx-runtime-CznXPbDH.js";import{t as n}from"./react-GitiQ0dt.js";import{a as r,i,t as a}from"./Mesh-kBcHaTiA.js";import{n as o,t as s}from"./Triangle-giYUKNDs.js";var c=e(n(),1),l=t(),u=`
attribute vec2 uv;
attribute vec2 position;

varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position, 0, 1);
}
`,d=`
precision highp float;

uniform float uTime;
uniform vec3 uColor;
uniform vec3 uBase;
uniform float uBlend;
uniform float uChroma;
uniform vec3 uResolution;
uniform vec2 uMouse;
uniform float uAmplitude;
uniform float uSpeed;

varying vec2 vUv;

void main() {
  float mr = min(uResolution.x, uResolution.y);
  vec2 uv = (vUv.xy * 2.0 - 1.0) * uResolution.xy / mr;

  uv += (uMouse - vec2(0.5)) * uAmplitude;

  float d = -uTime * 0.5 * uSpeed;
  float a = 0.0;
  for (float i = 0.0; i < 8.0; ++i) {
    a += cos(i - d - a * uv.x);
    d += sin(uv.y * i + a);
  }
  d += uTime * 0.5 * uSpeed;
  vec3 col = vec3(cos(uv * vec2(d, a)) * 0.6 + 0.4, cos(a + d) * 0.5 + 0.5);
  col = cos(col * cos(vec3(d, a, 2.5)) * 0.5 + 0.5);
  // uChroma < 1 pulls the rainbow toward its own luminance, so the tint
  // (uColor) decides the hue instead of the interference pattern.
  col = mix(vec3(dot(col, vec3(0.299, 0.587, 0.114))), col, uChroma) * uColor;
  col = mix(uBase, col, uBlend);
  gl_FragColor = vec4(col, 1.0);
}
`,f=[1,1,1];function p({color:e=f,base:t=f,blend:n=1,chroma:p=1,speed:m=1,scale:h=.6,timeOffset:g=0}){let _=(0,c.useRef)(null);return(0,c.useEffect)(()=>{let c=_.current;if(!c)return;let l=new i,f=l.gl;f.clearColor(0,0,0,1);let v;function y(){l.setSize(Math.max(1,c.offsetWidth*h),Math.max(1,c.offsetHeight*h)),f.canvas.style.width=`100%`,f.canvas.style.height=`100%`,v&&(v.uniforms.uResolution.value=new o(f.canvas.width,f.canvas.height,f.canvas.width/f.canvas.height))}window.addEventListener(`resize`,y,!1),y();let b=new s(f);v=new r(f,{vertex:u,fragment:d,uniforms:{uTime:{value:0},uColor:{value:new o(...e)},uBase:{value:new o(...t)},uBlend:{value:n},uChroma:{value:p},uResolution:{value:new o(f.canvas.width,f.canvas.height,f.canvas.width/f.canvas.height)},uMouse:{value:new Float32Array([.5,.5])},uAmplitude:{value:0},uSpeed:{value:m}}});let x=new a(f,{geometry:b,program:v}),S=0;function C(e){S=requestAnimationFrame(C),v.uniforms.uTime.value=e*.001+g,l.render({scene:x})}return S=requestAnimationFrame(C),c.appendChild(f.canvas),()=>{cancelAnimationFrame(S),window.removeEventListener(`resize`,y),c.contains(f.canvas)&&c.removeChild(f.canvas),f.getExtension(`WEBGL_lose_context`)?.loseContext()}},[e,t,n,p,m,h,g]),(0,l.jsx)(`div`,{ref:_,className:`scene-canvas__layer`})}export{p as IridescenceCanvas};