import{n as e}from"./rolldown-runtime-CbXtAM7H.js";import{t}from"./jsx-runtime-CznXPbDH.js";import{t as n}from"./react-GitiQ0dt.js";import{r}from"./palette-BGXS18GS.js";import{a as i,i as a,t as o}from"./Mesh-kBcHaTiA.js";import{n as s,t as c}from"./Triangle-giYUKNDs.js";var l=e(n(),1),u=t(),d=`
attribute vec2 position;
attribute vec2 uv;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}
`,f=`
precision highp float;

uniform float iTime;
uniform vec3 iResolution;
uniform vec3 uColor;
uniform float uAmplitude;
uniform float uDistance;
uniform vec2 uMouse;

#define PI 3.1415926538

const int u_line_count = 40;
const float u_line_width = 7.0;
const float u_line_blur = 10.0;

float Perlin2D(vec2 P) {
    vec2 Pi = floor(P);
    vec4 Pf_Pfmin1 = P.xyxy - vec4(Pi, Pi + 1.0);
    vec4 Pt = vec4(Pi.xy, Pi.xy + 1.0);
    Pt = Pt - floor(Pt * (1.0 / 71.0)) * 71.0;
    Pt += vec2(26.0, 161.0).xyxy;
    Pt *= Pt;
    Pt = Pt.xzxz * Pt.yyww;
    vec4 hash_x = fract(Pt * (1.0 / 951.135664));
    vec4 hash_y = fract(Pt * (1.0 / 642.949883));
    vec4 grad_x = hash_x - 0.49999;
    vec4 grad_y = hash_y - 0.49999;
    vec4 grad_results = inversesqrt(grad_x * grad_x + grad_y * grad_y)
        * (grad_x * Pf_Pfmin1.xzxz + grad_y * Pf_Pfmin1.yyww);
    grad_results *= 1.4142135623730950;
    vec2 blend = Pf_Pfmin1.xy * Pf_Pfmin1.xy * Pf_Pfmin1.xy
               * (Pf_Pfmin1.xy * (Pf_Pfmin1.xy * 6.0 - 15.0) + 10.0);
    vec4 blend2 = vec4(blend, vec2(1.0 - blend));
    return dot(grad_results, blend2.zxzx * blend2.wwyy);
}

float pixel(float count, vec2 resolution) {
    return (1.0 / max(resolution.x, resolution.y)) * count;
}

float lineFn(vec2 st, float width, float perc, float offset, vec2 mouse, float time, float amplitude, float distance) {
    float split_offset = (perc * 0.4);
    float split_point = 0.1 + split_offset;

    float amplitude_normal = smoothstep(split_point, 0.7, st.x);
    float amplitude_strength = 0.5;
    float finalAmplitude = amplitude_normal * amplitude_strength
                           * amplitude * (1.0 + (mouse.y - 0.5) * 0.2);

    float time_scaled = time / 10.0 + (mouse.x - 0.5) * 1.0;
    float blur = smoothstep(split_point, split_point + 0.05, st.x) * perc;

    float xnoise = mix(
        Perlin2D(vec2(time_scaled, st.x + perc) * 2.5),
        Perlin2D(vec2(time_scaled, st.x + time_scaled) * 3.5) / 1.5,
        st.x * 0.3
    );

    float y = 0.5 + (perc - 0.5) * distance + xnoise / 2.0 * finalAmplitude;

    float line_start = smoothstep(
        y + (width / 2.0) + (u_line_blur * pixel(1.0, iResolution.xy) * blur),
        y,
        st.y
    );

    float line_end = smoothstep(
        y,
        y - (width / 2.0) - (u_line_blur * pixel(1.0, iResolution.xy) * blur),
        st.y
    );

    return clamp(
        (line_start - line_end) * (1.0 - smoothstep(0.0, 1.0, pow(perc, 0.3))),
        0.0,
        1.0
    );
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = fragCoord / iResolution.xy;

    float line_strength = 1.0;
    for (int i = 0; i < u_line_count; i++) {
        float p = float(i) / float(u_line_count);
        line_strength *= (1.0 - lineFn(
            uv,
            u_line_width * pixel(1.0, iResolution.xy) * (1.0 - p),
            p,
            (PI * 1.0) * p,
            uMouse,
            iTime,
            uAmplitude,
            uDistance
        ));
    }

    float colorVal = 1.0 - line_strength;
    fragColor = vec4(uColor * colorVal, colorVal);
}

void main() {
    mainImage(gl_FragColor, gl_FragCoord.xy);
}
`;function p({color:e=r,amplitude:t=1,distance:n=0,enableMouseInteraction:p=!1,dpr:m,paused:h=!1}){let g=(0,l.useRef)(null),_=(0,l.useRef)(0),v=(0,l.useRef)(h);v.current=h;let y=(0,l.useRef)(null);return(0,l.useEffect)(()=>{let r=g.current;if(!r)return;let l=new a({alpha:!0,premultipliedAlpha:!0,dpr:m}),u=l.gl;u.clearColor(0,0,0,0),u.enable(u.BLEND),u.blendFunc(u.ONE,u.ONE_MINUS_SRC_ALPHA),r.appendChild(u.canvas);let h=new c(u),b=new i(u,{vertex:d,fragment:f,uniforms:{iTime:{value:0},iResolution:{value:new s(u.canvas.width,u.canvas.height,u.canvas.width/u.canvas.height)},uColor:{value:new s(...e)},uAmplitude:{value:t},uDistance:{value:n},uMouse:{value:new Float32Array([.5,.5])}}}),x=new o(u,{geometry:h,program:b});function S(){let{clientWidth:e,clientHeight:t}=r;l.setSize(e,t),b.uniforms.iResolution.value.r=e,b.uniforms.iResolution.value.g=t,b.uniforms.iResolution.value.b=e/t}window.addEventListener(`resize`,S),S();let C=[.5,.5],w=[.5,.5];function T(e){let t=r.getBoundingClientRect();w=[(e.clientX-t.left)/t.width,1-(e.clientY-t.top)/t.height]}function E(){w=[.5,.5]}p&&(r.addEventListener(`mousemove`,T),r.addEventListener(`mouseleave`,E));function D(e){if(!v.current){if(_.current=requestAnimationFrame(D),p){let e=.05;C[0]+=e*(w[0]-C[0]),C[1]+=e*(w[1]-C[1]),b.uniforms.uMouse.value[0]=C[0],b.uniforms.uMouse.value[1]=C[1]}else b.uniforms.uMouse.value[0]=.5,b.uniforms.uMouse.value[1]=.5;b.uniforms.iTime.value=e*.001,l.render({scene:x})}}return y.current=D,v.current||(_.current=requestAnimationFrame(D)),()=>{cancelAnimationFrame(_.current),y.current=null,window.removeEventListener(`resize`,S),p&&(r.removeEventListener(`mousemove`,T),r.removeEventListener(`mouseleave`,E)),r.contains(u.canvas)&&r.removeChild(u.canvas),u.getExtension(`WEBGL_lose_context`)?.loseContext()}},[e,t,n,p,m]),(0,l.useEffect)(()=>{h||!y.current||(cancelAnimationFrame(_.current),_.current=requestAnimationFrame(y.current))},[h]),(0,u.jsx)(`div`,{ref:g,className:`scene-canvas__layer`,style:{width:`100%`,height:`100%`}})}export{p as ThreadsCanvas};