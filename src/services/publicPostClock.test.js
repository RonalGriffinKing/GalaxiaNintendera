import {it,expect,vi} from 'vitest'
import {createPublicPostClock} from './publicPostClock'
it('uses server time even when the visitor clock is years ahead, then advances monotonically',async()=>{
 let elapsed=100
 const clock=createPublicPostClock({fetchImpl:vi.fn(async()=>new Response(null,{headers:{date:'Thu, 17 Dec 2026 16:00:00 GMT'}})),monotonic:()=>elapsed,localNow:()=>Date.UTC(2035,0,1)})
 expect(await clock.sync()).toBe(true)
 expect(clock.now()).toBe(Date.UTC(2026,11,17,15,59,59))
 elapsed+=5000
 expect(clock.now()).toBe(Date.UTC(2026,11,17,16,0,4))
})
it('retains a conservative fallback if headers or connectivity are unavailable',async()=>{
 for(const fetchImpl of [async()=>new Response(null),async()=>{throw Error('offline')}]){
  const clock=createPublicPostClock({fetchImpl,localNow:()=>100000})
  expect(await clock.sync()).toBe(false);expect(clock.now()).toBe(40000)
 }
})
