<script setup>
import { ref, computed, watch, onBeforeUnmount, nextTick } from 'vue'
import { useIsSlideActive } from '@slidev/client'
import gsap from 'gsap'
import * as THREE from 'three'
import { scenes, sources } from '../data.mjs'
const props = defineProps({index:{type:Number,required:true}})
const s = computed(()=>scenes[props.index])
const active = useIsSlideActive()
const root = ref(null), field = ref(null), missing = ref(false)
const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
let renderer, scene, camera, material, particles, raf, anim, resize, start, generation=0
const pad = n=>String(n).padStart(2,'0')
const titleSize = computed(()=>{const n=Math.max(...s.value.title.split('\n').map(l=>l.length)); const w=s.value.kind==='hero'?850:s.value.kind==='final'?910:660;const max=s.value.kind==='hero'?140:s.value.kind==='final'?106:s.value.kind==='date'?112:70;return Math.min(max,Math.floor(w/(Math.max(1,n)*.65)))+'px'})
const photo = computed(()=>s.value.photo ? import.meta.env.BASE_URL+'archive/'+s.value.photo+'.jpg' : '')
function stop(){
  generation++; cancelAnimationFrame(raf); anim?.kill(); anim=null
  if(resize) window.removeEventListener('resize',resize)
  if(scene) scene.traverse(o=>{o.geometry?.dispose(); if(o.material) o.material.dispose()})
  renderer?.dispose(); renderer?.forceContextLoss(); renderer?.domElement.remove()
  renderer=null; scene=null; camera=null; material=null; particles=null; resize=null
}
function graphics(){
  if(!field.value || reduce) return
  try {
    renderer=new THREE.WebGLRenderer({alpha:true,antialias:false,powerPreference:'low-power'})
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,1.35))
    field.value.appendChild(renderer.domElement)
    scene=new THREE.Scene(); camera=new THREE.PerspectiveCamera(42,1,.1,80); camera.position.z=12
    material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:{value:0},uPhase:{value:props.index*.61},uReveal:{value:0}},vertexShader:`varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`varying vec2 vUv; uniform float uTime,uPhase,uReveal; float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} void main(){vec2 p=vUv-.5; p.x*=1.77; float r=length(p); float a=atan(p.y,p.x); float wave=sin(a*5.+r*13.-uTime*.28+uPhase); float ring=exp(-abs(r-.52-.05*wave)*11.); float glow=exp(-r*4.); float grit=hash(floor(vUv*700.)); float edge=smoothstep(.15,.7,r); vec3 c=vec3(.31,.035,.038)*(ring*.39+glow*.23)+vec3(.035)*grit; gl_FragColor=vec4(c,(1.-edge*.45)*uReveal);}`})
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material); plane.frustumCulled=false; plane.renderOrder=-2; scene.add(plane)
    const coords=new Float32Array(750*3)
    for(let i=0;i<750;i++){const a=i*2.399963, r=1+Math.sqrt(i/750)*12;coords[i*3]=Math.cos(a)*r;coords[i*3+1]=Math.sin(a)*r*.65;coords[i*3+2]=Math.sin(i*12.98)*7}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(coords,3))
    particles=new THREE.Points(g,new THREE.PointsMaterial({color:0xd85448,size:.025,transparent:true,opacity:.37,depthWrite:false}));scene.add(particles)
    resize=()=>{if(!field.value || !renderer)return;const w=field.value.clientWidth,h=field.value.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
    resize();window.addEventListener('resize',resize)
    start=performance.now()
    const frame=now=>{if(!renderer||!active.value)return;let t=(now-start)/1000;material.uniforms.uTime.value=t;material.uniforms.uReveal.value=Math.min(t*1.6,1);particles.rotation.z=t*.014;camera.position.z=12+Math.sin(t*.17)*.35;renderer.render(scene,camera);raf=requestAnimationFrame(frame)}
    raf=requestAnimationFrame(frame)
  } catch(e){stop();console.info('WebGL unavailable; CSS background retained',e)}
}
async function play(){
  stop();const token=generation; await nextTick();if(token!==generation||!active.value||!root.value)return
  graphics()
  if(reduce)return
  const el=root.value;const q=sel=>el.querySelectorAll(sel)
  anim=gsap.timeline({defaults:{ease:'power3.out'}})
  anim.fromTo(q('.headline'),{opacity:0,y:48,filter:'blur(11px)',clipPath:'inset(0 0 100% 0)'},{opacity:1,y:0,filter:'blur(0px)',clipPath:'inset(0 0 0% 0)',duration:1.05,stagger:.10},.07)
  .fromTo(q('.reveal'),{opacity:0,y:22},{opacity:1,y:0,duration:.72,stagger:.095},.38)
  .fromTo(q('.visual'),{opacity:0,scale:1.14,filter:'blur(9px)'},{opacity:1,scale:1,filter:'blur(0px)',duration:1.45},0)
  .fromTo(q('.progress-fill'),{scaleX:0},{scaleX:1,duration:s.value.duration,ease:'none'},0)
}
watch(active,v=>v?play():stop(),{immediate:true,flush:'post'})
onBeforeUnmount(stop)
function tilt(e){if(reduce||!active.value)return;const r=root.value.getBoundingClientRect();root.value.style.setProperty('--mx',((e.clientX-r.left)/r.width-.5)*12+'px');root.value.style.setProperty('--my',((e.clientY-r.top)/r.height-.5)*9+'px')}
function reset(){root.value?.style.setProperty('--mx','0px');root.value?.style.setProperty('--my','0px')}
</script>
<template>
  <article ref="root" class="cinema" :class="'kind-'+s.kind" @pointermove="tilt" @pointerleave="reset">
    <div ref="field" class="field" aria-hidden="true"></div><div class="grain" aria-hidden="true"></div>
    <div class="topline"><span>СИЛЬНЕЕ ВОЙНЫ <i></i> ДОКУМЕНТАЛЬНЫЙ ПРОЕКТ</span><span>{{pad(index+1)}} / {{pad(scenes.length)}}</span></div>
    <div v-if="s.kind==='archive'" class="visual photo-panel">
      <img v-if="!missing" :src="photo" :alt="s.credit" @error="missing=true"/>
      <div v-else class="archive-fallback">АРХИВ / 1855 <small>Фото доступно по ссылке в источниках</small></div>
      <span class="credit">{{s.credit}}</span>
    </div>
    <div v-else-if="s.kind==='portrait'" class="visual silhouette" aria-hidden="true"><div class="halo"></div><svg viewBox="0 0 300 380"><path fill="#b9afa1" d="M75 332Q78 245 116 214Q67 168 86 103Q110 47 153 38Q206 48 222 108Q241 172 192 219Q235 254 247 332Z"/><path fill="#211e20" d="M97 332Q102 260 153 242Q204 263 222 332Z"/><path fill="#e1d7c6" d="M86 111Q96 36 153 30Q212 38 223 111L192 88Q153 63 117 88Z"/><path d="M120 144Q153 161 185 144" fill="none" stroke="#766960" stroke-width="1"/></svg><small>УСЛОВНЫЙ ОБРАЗ / НЕ ПОРТРЕТ</small></div>
    <div v-else-if="['hero','orbit','type','final','date'].includes(s.kind)" class="visual orbit" aria-hidden="true"><div class="ring r1"></div><div class="ring r2"></div><div class="ring r3"></div><span class="orbit-core">{{s.year || '✦'}}</span><span class="coordinate">ПАМЯТЬ / ЧЕЛОВЕК / ДЕЙСТВИЕ</span></div>
    <div v-else-if="s.kind==='document'" class="visual document" aria-hidden="true"><span>GENÈVE</span><b>1864</b><i v-for="n in 9" :key="n"></i><div class="seal">24<br/>AOÛT</div><small>УСЛОВНАЯ ГРАФИКА</small></div>
    <div v-else-if="['diagram','modern','count','principles'].includes(s.kind)" class="visual item-panel"><div v-for="(item,i) in s.items" :key="item" class="reveal item"><b>{{pad(i+1)}}</b><span>{{item}}</span><i></i></div></div>
    <main class="copy">
      <div class="reveal chapter"><i></i>{{s.chapter}} <span v-if="s.year && !['hero','final'].includes(s.kind)"> / {{s.year}}</span></div>
      <h1 :style="{fontSize:titleSize}"><span v-for="(line,i) in s.title.split('\n')" :key="i" class="headline">{{line}}</span></h1>
      <p class="reveal sub">{{s.sub}}</p>
      <div v-if="s.tag" class="reveal tag">{{s.tag}}</div>
      <div v-if="s.note" class="reveal note">{{s.note}}</div>
      <div v-if="s.kind==='sources'" class="source-grid"><a v-for="i in s.refs" :key="i" :href="sources[i][1]" target="_blank" rel="noopener noreferrer">{{pad(i+1)}} · {{sources[i][0]}}</a></div>
    </main>
    <div class="bottomline"><span v-if="s.refs.length && s.kind!=='sources'"><a v-for="i in s.refs" :key="i" :href="sources[i][1]" target="_blank" rel="noopener noreferrer">[{{i+1}}]</a></span><span v-else>ИСТОРИЯ ГУМАННОСТИ</span><span class="progress"><i class="progress-fill"></i></span><span>← / →</span></div>
  </article>
</template>
<style scoped>
.cinema{position:absolute;inset:0;overflow:hidden;background:radial-gradient(ellipse at 70% 45%,#291518,#100f12 50%,#09090b);color:#f3eee6;font:18px/1.35 Arial,Helvetica,sans-serif;--mx:0px;--my:0px;isolation:isolate}
.field,.grain{position:absolute;inset:0;pointer-events:none;z-index:-1}.field :deep(canvas){width:100%;height:100%;display:block}.grain{opacity:.13;background-image:repeating-linear-gradient(0deg,transparent 0 3px,#171318 4px 5px)}
.topline,.bottomline{position:absolute;left:62px;right:62px;display:flex;align-items:center;justify-content:space-between;font:11px/1.2 Arial,sans-serif;letter-spacing:2px;color:#b1a6a0;z-index:4}.topline{top:32px}.bottomline{bottom:30px}.topline i,.chapter i{display:inline-block;width:6px;height:6px;background:#d44f48;vertical-align:middle;margin:0 10px 0 0}.topline i{margin:0 9px}.bottomline a{color:#b4a39a;text-decoration:none;margin-right:8px}.progress{width:190px;height:2px;background:#3e3030;overflow:hidden}.progress-fill{display:block;width:100%;height:100%;background:#df6258;transform-origin:left}
.copy{position:absolute;left:70px;top:50%;transform:translateY(-50%);width:660px;z-index:3}.chapter{color:#e16a61;font-size:13px;font-weight:700;letter-spacing:3px;margin-bottom:23px}.copy h1{font-size:70px;line-height:.99;font-weight:800;letter-spacing:-3.8px;margin:0 0 24px;color:inherit}.headline{display:block}.sub{color:#ded6cf;font-size:23px;max-width:570px;line-height:1.48;margin:0}.tag{display:inline-block;border-top:1px solid #c85c54;padding:12px 0 0;color:#d9a09a;font-size:12px;letter-spacing:2px;margin-top:27px}.note{font-size:12px;color:#b2a49e;margin-top:20px;max-width:450px}
.visual{position:absolute;right:60px;top:100px;width:505px;height:510px;transform-origin:center;z-index:1}.visual>*{translate:var(--mx) var(--my);transition:translate .5s ease-out}.photo-panel{right:0;top:0;width:650px;height:100%;overflow:hidden;background:#27201c}.photo-panel img{width:100%;height:100%;object-fit:cover;filter:sepia(.26) saturate(.5) brightness(.77)}.photo-panel:after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,#100f12 0%,transparent 55%),linear-gradient(0deg,#100f12 0%,transparent 26%)}.credit{position:absolute;bottom:78px;right:38px;z-index:2;max-width:360px;text-align:right;font-size:11px;color:#ddd0c2}.archive-fallback{height:100%;display:grid;place-content:center;color:#ab9a8b;font-size:30px;text-align:center;background:repeating-linear-gradient(135deg,#261f20 0 2px,#302626 2px 4px)}.archive-fallback small{font-size:13px;display:block;margin-top:18px}
.orbit{display:grid;place-items:center;right:70px;top:100px}.ring{position:absolute;inset:5%;border:1px solid #7e3435;border-radius:50%;box-shadow:0 0 40px #7f27231c,inset 0 0 30px #742c2c14}.r2{inset:15%;border-style:dashed;transform:rotate(-25deg)}.r3{inset:25%;border-color:#d3605650}.orbit-core{font-size:108px;letter-spacing:-8px;font-weight:800;color:#d46b5f;text-shadow:1px 1px #74332e,2px 2px #74332e,3px 3px #74332e,4px 4px #74332e,5px 5px #74332e,0 12px 42px #9e3f36a0}.coordinate{position:absolute;bottom:22px;font-size:10px;letter-spacing:4px;color:#b58d83}.kind-hero .copy{width:850px}.kind-hero h1{font-size:140px;letter-spacing:-9px;line-height:.86}.kind-hero .orbit{opacity:.6;right:10px}.kind-final .copy{width:910px}.kind-final h1{font-size:106px;letter-spacing:-6px}.kind-final .orbit{opacity:.35}.kind-date h1{font-size:112px}.kind-type .copy{width:720px}.kind-type .orbit{opacity:.55}
.silhouette{display:grid;place-items:center;right:100px}.silhouette svg{height:420px;z-index:1}.halo{position:absolute;width:420px;height:420px;border-radius:50%;background:radial-gradient(circle,#9c554250,transparent 68%);border:1px solid #674139}.silhouette small{position:absolute;bottom:0;color:#b7a89c;font-size:11px;letter-spacing:2px}
.document{right:130px;top:100px;width:340px;height:490px;padding:35px;background:#dfd3b9;color:#463831;transform:rotate(5deg);box-shadow:15px 25px 45px #0008;font-family:Georgia,serif}.document span{font-size:18px;letter-spacing:7px}.document b{font-size:75px;display:block;margin-bottom:25px}.document i{display:block;width:100%;height:1px;background:#6c584657;margin:15px 0}.seal{width:75px;height:75px;display:grid;place-content:center;text-align:center;border:3px double #9b4138;border-radius:50%;font-size:16px;color:#963d35;position:absolute;right:20px;bottom:30px;background:#e0c3a9}.document small{position:absolute;bottom:15px;font:9px Arial;color:#66594f}
.item-panel{display:flex;flex-direction:column;justify-content:center;gap:12px;right:60px;width:480px}.item{display:flex;align-items:center;gap:18px;min-height:50px;border-bottom:1px solid #82504b65;padding:10px 8px;position:relative;background:linear-gradient(90deg,#49242250,transparent)}.item b{font-size:28px;color:#d96a60;letter-spacing:-1px}.item span{font-size:20px;line-height:1.25;color:#efe5dc}.item i{width:5px;height:5px;border-radius:50%;background:#d85e54;margin-left:auto;flex-shrink:0}.kind-principles .item-panel{gap:4px}.kind-principles .item{min-height:42px;padding:6px 10px}.kind-principles .item span{font-size:19px}.kind-count .item{min-height:78px}.kind-modern{background:radial-gradient(ellipse at 75% 40%,#5a2926,#1c181b 55%,#111013)}
.kind-sources .copy{top:100px;transform:none;width:1130px}.kind-sources h1{font-size:60px}.kind-sources .sub{font-size:18px;max-width:850px}.source-grid{display:grid;grid-template-columns:1fr 1fr;gap:11px 26px;margin-top:26px}.source-grid a{color:#e6d3c7;font-size:15px;text-decoration:none;border-bottom:1px solid #7e49454f;padding-bottom:7px}
@media(prefers-reduced-motion:reduce){.visual>*{transition:none}.progress-fill{transform:scaleX(1)}}
</style>