<script setup>
import { ref, watch, onBeforeUnmount } from 'vue'
import { useNav } from '@slidev/client'
import { scenes } from './data.mjs'
const nav=useNav(), auto=ref(false), sound=ref(false);let timer,ctx,master,nodes=[]
function schedule(){clearTimeout(timer);if(!auto.value)return;const i=nav.currentPage.value-1;if(i>=scenes.length-1){auto.value=false;return}timer=setTimeout(()=>nav.next(),scenes[i].duration*1000)}
watch(()=>nav.currentPage.value,()=>{schedule();if(sound.value)cue()})
watch(auto,schedule)
function cue(){if(!ctx||ctx.state!=='running')return;const t=ctx.currentTime;[110,164.81,220].forEach((f,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.035/(i+1),t+.16);g.gain.exponentialRampToValueAtTime(.0001,t+1.5);o.connect(g);g.connect(master);o.start(t);o.stop(t+1.6);nodes.push(o);o.onended=()=>{o.disconnect();g.disconnect();nodes=nodes.filter(n=>n!==o)}})}
async function toggleSound(){if(sound.value){sound.value=false;await ctx?.suspend();return}try{if(!ctx){ctx=new AudioContext();master=ctx.createGain();master.gain.value=.45;master.connect(ctx.destination)}await ctx.resume();sound.value=true;cue()}catch(e){sound.value=false}}
onBeforeUnmount(()=>{clearTimeout(timer);ctx?.close()})
</script>
<template><RenderWhen context="slide"><div class="cinema-controls" @click.stop><button :aria-pressed="auto" @click="auto=!auto">{{auto?'Ⅱ Авто':'▷ Авто'}}</button><button :aria-pressed="sound" @click="toggleSound">{{sound?'Звук вкл.':'Звук выкл.'}}</button></div></RenderWhen></template>
<style scoped>.cinema-controls{position:absolute;bottom:52px;right:55px;display:flex;gap:8px;z-index:50;pointer-events:auto}.cinema-controls button{border:1px solid #a0524c77;background:#160e12cc;color:#e5d6cc;border-radius:3px;font:12px Arial;padding:7px 12px;cursor:pointer}.cinema-controls button:focus-visible{outline:2px solid white}.cinema-controls button[aria-pressed=true]{background:#803f3b}</style>