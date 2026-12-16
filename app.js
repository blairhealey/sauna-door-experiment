const el=id=>document.getElementById(id),stage=el('stage'),ctx=stage.getContext('2d')
let data,opts={},t=0,playing=false,busy=false,prev=0,drag=null,link,dirty=true
const spec=[
['grid','Grid across room',15,15,20,5],['start','Sensor °F',150,100,180],['ambient','Ambient °F',72,55,95],['open','Open · s',1,.5,3,.1],['hold','Hold · s',3,0,30,.1],['close','Close · s',1,.5,3,.1],['angle','Swing °',90,30,90],['width','Width · in',32,26,40],['height','Height · in',80,70,88],['sz','Sensor height · in',60,12,84],['offset','Offset · in',6,1,16],['power','Heater · kW',6,0,15,.1],['ach','Ventilation · ACH',0,0,12,.1],['draft','Crossflow · m/s',0,-.75,.75,.01],['slope','Gradient · °F/m',6,0,12,.1],['gap','Gap · in',0,0,1,.05]]
el('inputs').innerHTML=spec.map(([id,name,v,min,max,step])=>'<label>'+name+'<input required type=number id="p'+id+'" value="'+v+'" min="'+min+'" max="'+max+'" step="'+(step||1)+'"></label>').join('')
function choices(id,vs){el(id).innerHTML=vs.map(v=>'<option value="'+v+'">'+v+(id==='speed'?'×':'')+'</option>').join('')}
choices('speed',[.1,.25,.5,1,2,5,10]);el('speed').value='1'
choices('view',['Cinema','Isometric','Top','Side','Front','Door','Sensor','Orbit'])
choices('mode',['Combined','Timber','Particles','Vectors','Origin','Section','Heatmap'])
function play(on){playing=on;el('play').textContent=on?'Pause':'Play';prev=performance.now()}
function seek(v){if(!data)return;t=Math.min(data[0].last[0],Math.max(0,v));el('time').value=t;dirty=true;if(t>=data[0].last[0])play(false)}
el('play').onclick=()=>{if(t>=+el('time').max)seek(0);play(!playing)}
el('restart').onclick=()=>{seek(0);play(true)}
for(let [id,dir] of [['step',1],['back',-1]])el(id).onclick=()=>{play(false);seek(t+dir/30)}
el('time').oninput=e=>{play(false);seek(+e.target.value)}
el('full').onclick=()=>stage.requestFullscreen()
el('mode').onchange=el('view').onchange=()=>dirty=true
stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
stage.onpointerup=stage.onpointercancel=()=>drag=null
stage.onpointermove=e=>{if(!drag)return;el('view').value='Orbit';let a=opts.orbit;a[0]+=(e.clientX-drag[0])*.008;a[1]=Math.max(0,Math.min(1.57,a[1]+(e.clientY-drag[1])*.007));drag=[e.clientX,e.clientY];dirty=true}
stage.onwheel=e=>{if(el('view').value==='Orbit'){e.preventDefault();let a=opts.orbit;a[2]=Math.min(3,Math.max(.5,a[2]*Math.exp(-e.deltaY*.002)));dirty=true}}
function metrics(d){
let r=d.last,e=r[0]-60,first=d.rows[0][2],at=v=>sample(d,e+v).r,rec=d.rows.find(a=>a[0]>=e&&a[2]>=first-1)
return [first,first-r[3],r[3],at(0)[2],at(0)[4],r[4],r[7],Math.min(...d.rows.map(a=>a[5])),r[8],r[9],r[10],r[15],r[16],r[17],r[18],r[19],r[11],...at(0).slice(12,15),at(15)[2],at(30)[2],r[2],rec?rec[0]-e:null]
}
function report(){
let [a,b]=data.map(metrics),names=['Starting mean °F','Minimum mean °F','Maximum drop °F','Mean at closure °F','Replaced at closure %','Replaced at end %','Peak sensor drop °F','Minimum local air °F','Gross in ft³','Gross out ft³','Net doorway loss BTU','Outgoing BTU','Returning BTU','Heater input BTU','Surfaces to air BTU','Ventilation to air BTU','Peak component ft/s','Upper head at closure °F','Lower head at closure °F','Foot at closure °F','Mean +15 s °F','Mean +30 s °F','Mean +60 s °F','First recovery within 1°F · s']
function less(i){return Math.abs(a[i]-b[i])<.005?'Tie':a[i]<b[i]?'Inward':'Outward'}
el('summary').textContent='Lower net heat loss — '+less(10)+'. Less gross exchange — '+less(8)+'. Smaller sensor drop — '+less(6)+'. '+(opts.custom?'Custom results are unvalidated. Repeat at the other grid size before interpreting differences.':'Neither ventilation setting establishes a reliable winner. Grid refinement shifts the isolated drops by 0.55–0.58°F, well above the directional gap. The simulated sensor understates peak mean cooling.')
el('rows').innerHTML=names.map((name,i)=>'<tr><td>'+name+'</td>'+[a[i],b[i]].map(v=>'<td>'+(v===null?'&gt;60':v.toFixed(2))+'</td>').join('')+'<td>'+(a[i]===null||b[i]===null?'—':(a[i]-b[i]).toFixed(3))+'</td><td>'+(!b[i]||a[i]===null||[0,1,3,7,17,18,19,20,21,22].includes(i)?'—':((a[i]-b[i])*100/b[i]).toFixed(2)+'%')+'</td></tr>').join('')
}
function plot(){
let g=el('plot').getContext('2d'),values=data.flatMap(d=>d.rows.map(r=>r[2])),lo=Math.floor(Math.min(...values)),hi=Math.max(lo+1,Math.ceil(Math.max(...values))),x=v=>72+990*v/data[0].last[0],y=v=>262-230*(v-lo)/(hi-lo)
g.clearRect(0,0,1100,310);g.font='17px Arial';g.fillStyle=grey
for(let j=0;j<=4;j++){let v=mix(lo,hi,j/4);g.fillText(v.toFixed(1),6,y(v)+5);g.fillRect(72,y(v),990,.4);g.fillText((data[0].last[0]*j/4).toFixed(1)+'s',62+990*j/4,295)}
data.forEach((d,i)=>{g.strokeStyle=i?ice:gold;g.lineWidth=3;g.beginPath();d.rows.forEach(r=>g.lineTo(x(r[0]),y(r[2])));g.stroke()});g.fillStyle=white;g.fillRect(x(t),20,1.5,248)
}
function tick(now){
if(data&&playing)seek(t+Math.min(.1,(now-prev)/1000)*+el('speed').value)
prev=now
if(data&&dirty){
 draw(ctx,data,t,{...opts,mode:el('mode').value,view:el('view').value});plot()
 el('live').textContent='In / out · '+['Local air','Thermostat','Upper','Lower','Feet'].map((name,j)=>name+' '+data.map(d=>sample(d,t).r[[5,6,12,13,14][j]].toFixed(1)).join(' / ')+'°F').join('   ·   ')
 dirty=false
}
requestAnimationFrame(tick)
}
async function load(custom=false){
if(busy)return;busy=true;play(false);el('status').textContent=custom?'Computing both directions…':'Loading fields…'
try{
let prefix=el('preset').value
if(!custom){spec.forEach(([id,,v])=>el('p'+id).value=prefix?({ach:3,draft:.15,gap:.5}[id]??v):v);el('heat').checked=true}
let params=spec.map(([id])=>id==='power'&&!el('heat').checked?0:+el('p'+id).value)
if(custom){let response=await fetch('/run',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(params)});if(!response.ok)throw Error('Calculation failed. Check Terminal.');prefix=await response.text()}
let csvs=[],pair=await Promise.all(['In','Out'].map(async(s,i)=>{let path=prefix+s;let [csv,bin]=await Promise.all([fetch(path+'.csv').then(r=>r.text()),fetch(path+'.bin').then(r=>r.arrayBuffer())]);csvs[i]=csv;return parse(csv,bin,params[0])}))
opts={...Object.fromEntries(spec.map(([id],i)=>[id,params[i]])),custom,orbit:[.56,.46,1,0]};data=pair
if(custom){el('preset').selectedIndex=-1}
el('time').max=data[0].last[0];seek(0);report()
if(link)URL.revokeObjectURL(link)
let body='direction,'+csvs[0].split('\n')[0]+'\n'+csvs.map((s,i)=>s.trim().split('\n').slice(1).map(l=>(i?'Out,':'In,')+l).join('\n')).join('\n')
el('csv').href=link=URL.createObjectURL(new Blob([body],{type:'text/csv'}));el('csv').download=(prefix||'Isolated')+'.csv'
el('status').textContent=custom?'Custom run ready · '+params[0]+' cells across':''
}catch(e){el('status').textContent=e.message+' Open via Launch.command.'}finally{busy=false}
}
el('preset').onchange=()=>load()
el('form').onsubmit=e=>{e.preventDefault();load(true)}
el('record').onclick=async()=>{
if(!data||busy)return
let button=el('record'),c=document.createElement('canvas');c.width=1920;c.height=1080
let pair=data,settings=opts,parts=[],g=c.getContext('2d');play(false)
try{
let mimeType=['video/mp4;codecs=avc1.420028','video/mp4','video/webm;codecs=vp9','video/webm'].find(m=>MediaRecorder.isTypeSupported(m))
let rec=new MediaRecorder(c.captureStream(30),{mimeType,videoBitsPerSecond:12000000})
rec.ondataavailable=e=>parts.push(e.data)
rec.onstop=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(parts,{type:mimeType}));a.download='Experiment.'+(mimeType.includes('mp4')?'mp4':'webm');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);button.disabled=false;button.textContent='Export 30 s film'}
button.disabled=true
let start=performance.now();rec.start()
function frame(now){let s=Math.max(0,(now-start)/1000);draw(g,pair,story(s,pair[0],settings),settings,s);button.textContent='Recording '+Math.floor(s)+' s';if(s<30)requestAnimationFrame(frame);else rec.stop()}
frame(start)
}catch(e){button.disabled=false;el('status').textContent=e.message}
}
requestAnimationFrame(tick);load()
function sensitivity(str){
 let rows=str.trim().split(/\r?\n/).slice(1).map(s=>s.split(',').map((x,i)=>i===3?x:+x)),levels=[[.5,1,2,3],[1,3,5,10,30],[30,45,60,90],['In','Out']],labels=['Swing duration (s)','Hold (s)','Angle (°)','Direction']
 if(rows.length!==160||new Set(rows.map(r=>r.slice(0,4).join())).size!==160||rows.some(r=>r.length!==7||levels.some((vs,i)=>!vs.includes(r[i]))||r.slice(4).some(v=>!Number.isFinite(v))))return 'Load one complete batch with 160 unique rows.'
 let avg=(rs,m)=>rs.reduce((s,r)=>s+r[m],0)/rs.length,html=''
 for(let m of [6,4,5]){
 let top=Math.max(.001,...rows.map(r=>r[m])),effects=[]
 html+='<h2>'+({4:'Maximum drop °F',5:'Air replaced %',6:'Heat loss BTU'})[m]+'</h2><p>Means over the other settings</p>'
 levels.forEach((vs,i)=>{
 let vals=vs.map(v=>avg(rows.filter(r=>r[i]===v),m));effects.push(Math.max(...vals)-Math.min(...vals))
 html+='<h3>'+labels[i]+'</h3>'+vals.map((v,j)=>'<div style="background:linear-gradient(90deg,#28536c '+100*v/top+'%,transparent 0);padding:5px;margin:2px">'+vs[j]+' &nbsp; · &nbsp; '+v.toFixed(2)+'</div>').join('')
 })
 html+='<p>Largest range of means across tested levels — '+labels[effects.indexOf(Math.max(...effects))]+'</p>'
 for(let dr of levels[3])html+='<b>'+dr+' · averaged across angles</b><table><tr><th>Swing / hold</th>'+levels[1].map(h=>'<th>'+h+' s</th>').join('')+'</tr>'+levels[0].map(s=>'<tr><td>'+s+' s</td>'+levels[1].map(h=>{let v=avg(rows.filter(r=>r[0]===s&&r[1]===h&&r[3]===dr),m);return '<td style="color:white;background:rgba(226,100,29,'+v/top+')">'+v.toFixed(2)+'</td>'}).join('')+'</tr>').join('')+'</table>'
 }
 return html
}
el('batch').onchange=async e=>el('charts').innerHTML=sensitivity(await e.target.files[0].text())
