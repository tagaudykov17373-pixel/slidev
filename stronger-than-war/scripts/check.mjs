import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {scenes,sources} from '../data.mjs'
assert.equal(scenes.length,14)
for(const [i,s] of scenes.entries()){assert.ok(s.title&&s.sub&&s.chapter&&s.kind);assert.ok(s.duration>=8);for(const n of s.refs)assert.ok(sources[n]?.[1].startsWith('https://'));if(['diagram','modern','count','principles'].includes(s.kind))assert.ok(s.items.length);if(s.kind==='archive')assert.ok(s.photo&&s.credit)}
assert.equal(scenes.find(s=>s.kind==='principles').items.length,7)
assert.equal(scenes.find(s=>s.kind==='count').items.length,4)
const md=await readFile(new URL('../slides.md',import.meta.url),'utf8')
assert.equal([...md.matchAll(/<CinematicScene :index="(\d+)"\s*\/>/g)].length,scenes.length)
for(let i=0;i<scenes.length;i++)assert.ok(md.includes(':index="'+i+'"'))
console.log('PASS: 14 scenes, references, durations, index mapping, 7 principles, 4 conventions')
