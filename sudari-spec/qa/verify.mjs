// Node.js 18+  |  No packages, network or file writes.
// Optional adapter module exports isWinningBoard(mission, [L,C,R,U,D]) -> boolean.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const read = file => JSON.parse(readFileSync(new URL('../data/' + file, import.meta.url),'utf8'))
const data=read('missions.json'), notes=read('teaching.json')
const adapter=process.argv[2] ? (await import(pathToFileURL(process.argv[2]))).isWinningBoard : null
if(process.argv[2]) assert.equal(typeof adapter,'function')
const counts=[1,2,3,4,4,2,3,4,6,9,24,3]
const expectedCenters=[[3],[3,5],[3,4,5],[3,4,5],[3,4,5],[2],[3,4],[2,3,4],[4],[3,6,9,12],[6,12],[3,6]]
assert.deepEqual(data.exampleOrder,['left','center','right','up','down'])
assert.equal(data.missions.length,12)
assert.equal(Object.keys(notes).length,12)
function* arrange(pool, chosen=[]) {
  if(chosen.length===5){yield chosen;return}
  for(const n of pool) yield* arrange(pool.filter(x=>x!==n),chosen.concat(n))
}
function fits(rule,a,b,c){
  assert.match(rule,/^(?:[AM]|[SDB][1-9][0-9]*)$/)
  const n=Number(rule.slice(1))
  switch(rule[0]){
    case 'A':return c-b===a
    case 'M':return a*b===c
    case 'D':return a===b-n && c===b+n
    case 'B':return [a,b,c].every(x=>x%n===0)
    case 'S':return n-b===a+c
  }
}
let total=0,flags=0,wins=0
for(const [i,m] of data.missions.entries()){
 const {id,tiles,lockedCenter,horizontal:h,vertical:v,qa}=m
 assert.equal(id,String(i+1).padStart(2,'0'))
 assert.equal(lockedCenter,i===0?3:null)
 assert.equal(new Set(tiles).size,tiles.length)
 assert(tiles.every(x=>Number.isInteger(x)&&x>0))
 for(const field of ['hint1','hint2','teacherNote'])assert(notes[id][field].trim())
 const {qa:ignored,...publicMission}=m
 let good=new Set(), unique=new Set(),centers=new Set()
 for(const [l,c,r,u,d] of arrange(tiles)){
   total++
   const board=[l,c,r,u,d]
   const ok=(lockedCenter===null || c===lockedCenter) && fits(h,l,c,r) && fits(v,u,c,d)
   if(adapter)assert.equal(adapter(structuredClone(publicMission),[...board]),ok,id+' '+board)
   if(!ok)continue
   good.add(board.join(','));centers.add(c)
   if(/^S|^B/.test(h)&&l>r)[board[0],board[2]]=[r,l]
   if(/^S|^B/.test(v)&&u>d)[board[3],board[4]]=[d,u]
   unique.add(board.join(','))
 }
 if(adapter)for(const bad of [[null,null,null,null,null],[1,1,1,1,1],[1,3,5,2,999],[1,3,5,2],[1,3,5,2,'4']]){
   assert.equal(adapter(structuredClone(publicMission),bad),false,'invalid board '+id)
 }
 const sorted=[...centers].sort((a,b)=>a-b)
 assert.deepEqual(sorted,expectedCenters[i]);assert.deepEqual(qa.centers,sorted)
 assert.equal(unique.size,counts[i]);assert.equal(qa.uniqueSolutions,unique.size)
 assert.equal(m.allowNewCenter,centers.size>1)
 assert.deepEqual(qa.examples.map(x=>x[1]),sorted)
 for(const ex of qa.examples)assert(good.has(ex.join(',')))
 if(id==='04'){
   for(const x of ['3,4,5,2,6','5,4,3,2,6','2,3,7,1,5','1,5,6,3,7'])assert(good.has(x))
   assert(!good.has('3,4,5,2,7'))
 }
 flags+=Number(m.allowNewCenter);wins+=good.size
 console.log(id,m.title,'유효 배치',good.size,'대표 해',unique.size,'가운데',sorted.join('/'))
}
assert.equal(total,26040);assert.equal(flags,9)
console.log('PASS',adapter?'앱 판정 함수 대조':'입력 자료 검증만 실행',{total,wins,flags})
