'use strict';
// Live room shader for browsers without SVG backdrop displacement. One
// drawing surface shares the room's exact viewport. No window captures,
// stretched cut-outs, or low-resolution "drag" variants of the material.
function roomGlass(loss,restore){
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:true,depth:false,stencil:false,antialias:false,
  premultipliedAlpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
 if(!gl)return null;
 canvas.id='refraction';canvas.setAttribute('aria-hidden','true');canvas.hidden=true;
 const vs=`#version 300 es
 precision highp float;
 void main(){
  vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  gl_Position=vec4(p,0,1);
 }`;
 const fs=`#version 300 es
 precision highp float;
 out vec4 fragColor;
 uniform sampler2D scene;
 uniform vec2 resolution;
 uniform vec4 pane;
 uniform vec2 scale;
 uniform vec3 base,header;
 uniform float radius,band,power,sigma,level,saturation,alpha;
 // Signed distance in the window's local coordinate system. Transforming
 // the optical normals back to viewport pixels keeps nonuniform stretches
 // and fractional zoom from translating the area behind the lens.
 vec3 source(vec2 p,float level){
  if(p.y<0.)return header;
  if(p.x<0.||p.x>resolution.x||p.y>resolution.y)return base;
  vec4 a=textureLod(scene,p/resolution,level);
  return a.rgb+base*(1.-a.a);
 }
 // Four trilinear taps give a smooth kernel between adjacent levels,
 // with a constant one-to-one output grid throughout a slider gesture.
 vec3 film(vec2 p,float blur){
  if(blur<.025)return source(p,0.);
  // At a large radius the trilinear footprint already covers many
  // pixels. Blend the kernels by radius, independently of input state.
  if(blur>=8.)return source(p,level+.42);
  vec2 a=vec2(.66*blur), b=vec2(a.x,-a.y);
  vec3 fine=.25*(source(p-a,level)+source(p+a,level)+source(p-b,level)+source(p+b,level));
  if(blur<=5.)return fine;
  return mix(fine,source(p,level+.42),smoothstep(5.,8.,blur));
 }
 vec3 saturateColor(vec3 c){
  return mix(vec3(dot(c,vec3(.213,.715,.072))),c,saturation);
 }
 void main(){
  vec2 p=vec2(gl_FragCoord.x,resolution.y-gl_FragCoord.y);
  vec2 v=(p-pane.xy)/scale;
  vec2 nearest=clamp(v,vec2(radius),pane.zw-vec2(radius));
  vec2 r=nearest-v;
  float len=length(r),inside=radius-len;
  if(inside<=-.5)discard;
  if(inside>=band){
   // A clear interior is already present at this exact pixel.
   if(sigma<.025)discard;
   vec3 color=film(p,sigma);
   fragColor=vec4(saturateColor(color)*alpha,alpha);return;
  }
  float q=clamp(1.-inside/band,0.,1.);
  float mag=q*q*q*q;
  float bridge=.96*mag*(.5+.5*q)+.04*q*q*q*(q*(6.*q-15.)+10.);
  vec2 delta=(r/max(.0001,len))*bridge*power*band*scale;
  vec3 rgb=film(p+delta,sigma);
  if(q>.34){
   float slope=.96*q*q*q*(2.+2.5*q)+1.2*q*q*(1.-q)*(1.-q);
   float footprint=max(0.,power*slope-1.);
   if(footprint>1.&&sigma<1.4){
    vec2 stepper=normalize(delta)*footprint*.31;
    rgb=rgb*.40+.30*(source(p+delta-stepper,0.)+source(p+delta+stepper,0.));
   }
   vec3 reflection=film(p-delta*.53,sigma);
   rgb=mix(rgb,reflection,.34*mag*clamp(1.+dot(reflection-rgb,vec3(.4,.8,.4)),0.,1.));
  }
  float a=alpha*smoothstep(-.5,.5,inside);
  fragColor=vec4(saturateColor(rgb)*a,a);
 }`;
 function shader(type,src){
  const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));
  return sh
 }
 const program=gl.createProgram();
 const v=shader(gl.VERTEX_SHADER,vs),f=shader(gl.FRAGMENT_SHADER,fs);
 gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);
 gl.deleteShader(v);gl.deleteShader(f);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const U={};
 for(const name of ['resolution','pane','scale','radius','band','power','base','header','sigma','level','saturation','alpha'])U[name]=gl.getUniformLocation(program,name);
 const tex=gl.createTexture();
 gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 const source=document.createElement('canvas'),mix=source.getContext('2d');
 let revision=-1,dirty=false;
 const tags=$('badges');
 tags.after(canvas);
 gl.enable(gl.SCISSOR_TEST);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();canvas.hidden=true;loss()});
 canvas.addEventListener('webglcontextrestored',()=>{canvas.remove();restore()},{once:true});
 function paint(frame,surfaces,base,header,power,saturation){
  if(gl.isContextLost())return;
  if(!surfaces.length){if(!canvas.hidden)canvas.hidden=true;return}
  const w=cv.width,h=cv.height;
  if(canvas.hidden)canvas.hidden=false;
  if(canvas.width!==w||canvas.height!==h){
   canvas.width=source.width=w;canvas.height=source.height=h;
   gl.viewport(0,0,w,h);gl.uniform2f(U.resolution,w,h);revision=-1
  }
  // The 3-D geometry and its independently animated track badges are the
  // two live drawing planes. Combine and upload once per scene revision.
  if(revision!==frame){
   mix.globalCompositeOperation='copy';mix.drawImage(cv,0,0);
   mix.globalCompositeOperation='source-over';
   if(tags.width&&tags.height)mix.drawImage(tags,0,0);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
   revision=frame;dirty=true
  }
  if(dirty&&surfaces.some(L=>L.sigma>0)){gl.generateMipmap(gl.TEXTURE_2D);dirty=false}
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,dirty?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR);
  gl.scissor(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform3fv(U.base,base);gl.uniform3fv(U.header,header);gl.uniform1f(U.power,power);gl.uniform1f(U.saturation,saturation);
  for(const {x,y,sw,sh,width,height,rim,r,sigma,alpha} of surfaces){
   const l=Math.max(0,Math.floor(x)),t=Math.max(0,Math.floor(y));
   const W=Math.min(w,Math.ceil(x+sw))-l,H=Math.min(h,Math.ceil(y+sh))-t;
   if(W<=0||H<=0)continue;
   gl.scissor(l,h-t-H,W,H);
   gl.uniform4f(U.pane,x,y,width,height);
   gl.uniform2f(U.scale,sw/width,sh/height);
   gl.uniform1f(U.radius,r);gl.uniform1f(U.band,rim);
   gl.uniform1f(U.level,Math.log2(Math.max(1,sigma*1.5)));
   gl.uniform1f(U.sigma,sigma);gl.uniform1f(U.alpha,alpha);
   gl.drawArrays(gl.TRIANGLES,0,3)
  }
  gl.flush()
 }
 return {paint,canvas}
}
