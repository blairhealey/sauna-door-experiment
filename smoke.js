// UI logic and actual canvas tests without browser APIs for layout or recording
const fs=require('fs'),vm=require('vm'),assert=require('assert'),{createCanvas}=require('@napi-rs/canvas')
let nodes={stage:createCanvas(1920,1080),plot:createCanvas(1100,310),preset:{value:''},speed:{},mode:{value:'Combined'},view:{value:'Cinema'},heat:{checked:true}}
let env={document:{getElementById:id=>nodes[id]??={}},performance,URL,Blob,atob,console,requestAnimationFrame:()=>{}}
vm.createContext(env)
let run=s=>vm.runInContext(s,env)
async function main(){
let scripts=fs.readFileSync('Replay.html','utf8').split('<script>').slice(1).map(s=>s.split('</script>')[0])
for(let s of scripts)run(s)
await new Promise(r=>setImmediate(r))
assert(run('data[0].last[3]')===6.767933,nodes.status.textContent)
for(let view of ['Cinema','Isometric','Top','Front','Side','Door','Sensor','Orbit'])for(let mode of ['Combined','Timber','Particles','Vectors','Origin','Section','Heatmap']){
 nodes.mode.value=mode;nodes.view.value=view;run('seek(2.35);tick(0)')
}
nodes.step.onclick();assert(run('t')>2.35);nodes.back.onclick()
nodes.preset.value='Vent';await run('load()')
assert(run('data[1].last[3]')===7.070412)
assert(nodes.rows.innerHTML.includes('&gt;60'))
assert(run('sensitivity("invalid")').includes('160'))
console.log('56 camera/display combinations, both caches, results and stepping passed')
}
main()
