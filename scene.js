const gold='#ffbc77',ice='#71dafa',white='#f6f5f2',grey='#acbfcc',stops=[72,85,95,110,130,150,165],colors=['#175fff','#31e0ff','#45e689','#ffdf42','#ff882a','#ff4022','#fff4de']
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x)),mix=(a,b,u)=>a+(b-a)*u
const palette=Array.from({length:256},(_,v)=>{let i=0;while(i<5&&stops[i+1]<v)i++;return 'rgb('+[1,3,5].map(j=>Math.round(mix(...[i,i+1].map(k=>parseInt(colors[k].slice(j,j+2),16)),clamp((v-stops[i])/(stops[i+1]-stops[i]))))).join(',')+')'})
function parse(csv,buf,n=15){let rows=csv.trim().split('\n').slice(1).map(s=>s.split(',').map(Number)),m=Math.round(.8*n),size=96000+n*m*(2*n-Math.floor(n/2));if(buf.byteLength!==size*rows.length)throw Error('Incomplete cache');return {rows,n,m,buf,size,last:rows.at(-1)}}
function sample(d,t){let i=d.rows.findIndex(r=>r[0]>=t);if(i<0)i=d.rows.length-1;let j=Math.max(0,i-1),a=d.rows[j],b=d.rows[i],u=i===j?0:clamp((t-a[0])/(b[0]-a[0]));return {r:a.map((v,k)=>mix(v,b[k],u)),a:new Float32Array(d.buf,j*d.size,24000),b:new Float32Array(d.buf,i*d.size,24000),field:new Uint8Array(d.buf,(u<.5?j:i)*d.size+96000),u}}
function story(s,d,o){let e=d.last[0]-60,a=o.open||1,b=e-(o.close||1);return s<3?s*a/3:s<6?0:s<12?(s-6)*a/6:s<17?mix(a,b,(s-12)/5):s<21?mix(b,e,(s-17)/4):e+60*clamp((s-21)/4)}
function draw(g,ds,t,o={},s=-1){
let film=s>=0,end=ds[0].last[0]-60,reveal=s>=25,mode=o.mode||'Combined',view=o.view||'Cinema'
let txt=(v,x,y,size,col=white,w=600)=>{g.fillStyle=col;g.font=w+' '+size+'px "Helvetica Neue", Arial, sans-serif';g.textAlign='center';g.fillText(v,x,y)}
function path(p,c,w=1,fill=false){g.beginPath();g.moveTo(...p[0]);for(let j=1;j<p.length;j++)g.lineTo(...p[j]);if(fill){g.fillStyle=c;g.fill()}else{g.strokeStyle=c;g.lineWidth=w;g.stroke()}}
function grad(x,y,X,Y,a,b){let c=g.createLinearGradient(x,y,X,Y);c.addColorStop(0,a);c.addColorStop(1,b);return c}
g.fillStyle=grad(0,0,0,1080,'#15202b','#070c11');g.fillRect(0,0,1920,1080)
let z=film?s:t/end*21,side=ease((z-11)/1.8)-ease((z-16)/1.8),wide=film?1-ease((z-2.7)/2.9):0
let [yaw,pitch,zoom,focus]=({Top:[0,1.57,1,0],Front:[0,0,1,0],Side:[1.57,0,1,0],Door:[.61,.34,1.7,1],Sensor:[.33,.23,2.35,1],Orbit:o.orbit,Isometric:[.56,.46,1,0]})[view]||[.56+side*.91,.45+.67*(ease((z-7)/2.7)-ease((z-10)/2.6))-.29*side,1+wide*.88+.1*side,wide]
let title=film?(s<3?'WHICH WAY SHOULD YOU OPEN A SAUNA DOOR?':s<6?(o.start||150)+'°F AT THE SENSOR    /    '+(o.ambient||72)+'°F OUTSIDE':s<12?'THE DOORS SWING OPEN':s<17?(o.custom?'AIR EXCHANGE':'HOT AIR OUT. COOL AIR IN.'):s<21?'THE DOORS SWING SHUT':s<25?'60 SECONDS OF RECOVERY':o.custom?'HOW MUCH HEAT ESCAPED?':'TOO CLOSE TO CALL'):'THE SAUNA DOOR EXPERIMENT'
txt(title,960,73,film?54:43);path([[960,115],[960,928]],'#344452')
for(let k=0;k<2;k++){
let d=ds[k],{r,a,b,u,field}=sample(d,t),cx=480+960*k,color=k?ice:gold
g.save();g.beginPath();g.rect(cx-476,170,952,605);g.clip()
let ca=Math.cos(yaw),sa=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),scale=zoom*Math.min(217,820/(3.05*(Math.abs(ca)+Math.abs(sa))),570/(2.44*cp+3.05*(Math.abs(ca)+Math.abs(sa))*sp))
function P(x,y,h){x-=mix(1.52,view==='Sensor'?1.37:.88,focus);y-=mix(1.36,0,focus);h-=mix(1.12,view==='Sensor'?1.5:1.04,focus);return [cx+scale*(ca*x+sa*y),472+scale*(sp*(sa*x-ca*y)-cp*h)]}
let line=(a,b,c,w=1)=>path([P(...a),P(...b)],c,w),poly=(ps,c)=>path(ps.map(a=>P(...a)),c,1,true)
let xy=(x,y,h,w,l,c)=>poly([[x,y,h],[x+w,y,h],[x+w,y+l,h],[x,y+l,h]],c)
let xz=(x,y,h,w,l,c)=>poly([[x,y,h],[x+w,y,h],[x+w,y,h+l],[x,y,h+l]],c)
let yz=(x,y,h,w,l,c)=>poly([[x,y,h],[x,y+w,h],[x,y+w,h+l],[x,y,h+l]],c)
let wood=v=>'rgb('+[1,.742,.51].map(k=>Math.round(v*k))+')'
for(let i=-6;i<11;i++){line([i*.6,-3,-.05],[i*.6,6,-.05],'#22303a');line([-3,i*.6,-.05],[6,i*.6,-.05],'#22303a')}
xy(-.08,-.08,-.05,3.23,3.23,'#06090b');xz(0,3.05,0,3.05,2.44,'#422e21');yz(0,0,0,3.05,2.44,'#422e21')
for(let i=0;i<20;i++){
 let h=i*.122,v=138+44*i/20+9*Math.sin(i*89)
 xz(0,3.048,h,3.05,.116,wood(v));yz(0,0,h,3.05,.116,wood(v*.78));xy(i*.1524,0,0,.149,3.048,wood(v*.67))
 for(let j=0;j<5;j++){let z=h+.02*j+.01;line([0,3.047,z],[3.04,3.047,z+.007*Math.sin(i*j)],'#45220d28',.8);line([0,0,z],[0,3.04,z+.008],'#ffdeb31f',.8)}
}
for(let x of [.18,1.14,2.1]){xz(x,3.02,1.06,.78,1.08,'#51362a');xz(x+.025,3,1.09,.73,1.02,'#201e20');for(let j=1;j<13;j++)line([x+j*.06,2.99,1.12],[x+j*.06,2.99,2.08],'#894130',2)}
for(let h of [.46,.92]){
 let y=h===.46?1.96:2.46
 for(let j=0;j<3;j++){xz(.12+j*.84,y+.05,0,.07,h,wood(109));yz(y+.05,.1+j*.83,0,.07,h,wood(110))}
 xz(0,y,h-.105,y,.097,wood(146));yz(y,0,h-.105,y,.097,wood(128))
 for(let j=0;j<6;j++){xy(0,y+j*.09,h,y,.082,wood(214+j*3));xy(y+j*.09,0,h,.082,y+.54,wood(198+j*3))}
}
let W=(o.width||32)*.0254,H=(o.height||80)*.0254,L=.4064,R=L+W,ang=r[1]*Math.PI/180
let door=(q,h)=>[L+q*Math.cos(ang),q*Math.sin(ang),h]
g.globalAlpha=mode==='Timber'?.5:.14
xz(0,0,0,L,H,wood(219));xz(R,0,0,3.048-R,H,wood(219));xz(0,0,H,3.048,2.44-H,wood(200));yz(3.048,0,0,3.048,2.44,wood(195));xy(0,0,2.44,3.048,3.048,wood(194))
g.globalAlpha=1
for(let x of [0,L,R,3.048])line([x,0,0],[x,0,x===L||x===R?H:2.44],'#f8d4abbd',4)
line([L,0,H],[R,0,H],'#ffdab3',4);line([0,0,2.44],[3.048,0,2.44],'#ffe3ba88',4);line([3.048,0,2.44],[3.048,3.048,2.44],'#ffe3ba88',4)
let sheet=[door(0,0),door(W,0),door(W,H),door(0,H)]
poly(sheet,grad(cx-210,300,cx,610,'#c9faff75','#75d5fa21'))
if(mode==='Heatmap'||mode==='Section'){
 let h=3.048/d.n,j0=Math.floor(d.n/2),q=0;g.globalAlpha=.86
 for(let iz=0;iz<d.m;iz++)for(let j=j0;j<2*d.n;j++)for(let i=0;i<d.n;i++){
 let v=field[q++];if(!v)continue
 if(mode==='Section'&&i===Math.floor(.8/h))yz(.8,(j-d.n)*h,iz*h,h,h,palette[v])
 if(mode==='Heatmap'&&iz===Math.floor((o.sz||60)*.0254/h))xy(i*h,(j-d.n)*h,iz*h,h,h,palette[v])
 }g.globalAlpha=1
}else if(mode!=='Timber'){
 let vector=mode==='Vectors';g.globalAlpha=mode==='Combined'?.85:.96
 for(let i=0;i<a.length;i+=vector?56:8){
 let at=j=>mix(a[i+j],b[i+j],u),x=at(0),y=at(1),h=at(2)
 if(y<-.86||Math.hypot(a[i]-b[i],a[i+1]-b[i+1],a[i+2]-b[i+2])>1.5)continue
 let c=mode==='Origin'?(at(4)>.5?gold:ice):palette[Math.max(0,Math.min(255,Math.round(at(3))))],p=P(x,y,h),l=vector?.18:.075,q=P(x-at(5)*l,y-at(6)*l,h-at(7)*l)
 if(Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1])>1.2)path([q,p],c,vector?2.6:1.8)
 g.fillStyle=c;let rad=vector?2.6:(y<1.3?2.12:1.38);g.fillRect(p[0]-rad,p[1]-rad,2*rad,2*rad)
 }g.globalAlpha=1
}
path([...sheet,sheet[0]].map(v=>P(...v)),'#e0ffff',3)
line(door(W-.1,.74),door(W-.1,1.34),'#4e2813',10);line(door(W-.1,.74),door(W-.1,1.34),'#f2c185',6)
let p=P(R+(o.offset||6)*.0254,0,(o.sz||60)*.0254)
g.fillStyle='#0b1821';g.beginPath();g.arc(...p,9,0,7);g.fill();g.strokeStyle=ice;g.lineWidth=3;g.stroke()
if(view==='Sensor'||(s>=3&&s<6)){path([p,[p[0]+43,p[1]-44],[p[0]+190,p[1]-44]],ice,2);g.fillRect(p[0]+42,p[1]-84,170,39);txt(r[6].toFixed(1)+'°F',p[0]+125,p[1]-54,28)}
g.restore()
txt(k?'OPENS OUT':'OPENS IN',cx,144,37,color,700)
if(s>=21){
g.fillStyle='#09111bf5';g.fillRect(cx-476,170,952,605)
if(reveal){txt(r[3].toFixed(2)+'°F',cx,408,148,color,700);txt('MAXIMUM MEAN DROP',cx,478,29);txt(r[4].toFixed(2)+'%  air replaced',cx,605,52);txt(r[10].toFixed(1)+' BTU  net heat lost',cx,679,36,grey)}
else{txt('MEAN AIR TEMPERATURE  /  °F',cx,265,26,grey);let min=Math.floor(Math.min(...ds.flatMap(d=>d.rows.map(v=>v[2])))),max=Math.ceil(Math.max(...ds.flatMap(d=>d.rows.map(v=>v[2]))))
for(let i=0;i<=4;i++){let y=660-80*i;txt(mix(min,max,i/4).toFixed(1),cx-355,y+7,21);path([[cx-300,y],[cx+380,y]],'#334252')}
let points=d.rows.filter(v=>v[0]<=t).map(v=>[cx-300+680*v[0]/d.last[0],660-320*(v[2]-min)/(max-min||1)]);path(points,color,6);txt('0 s',cx-300,709,23);txt(d.last[0]+' s',cx+360,709,23)}
}
;if(reveal){txt('Thermostat drop   '+r[7].toFixed(2)+'°F',cx,858,44,color)}else [r[2].toFixed(1)+'°F',r[3].toFixed(2)+'°F',r[4].toFixed(2)+'%'].forEach((str,j)=>{let x=cx+(j-1)*289;txt(str,x,855,61,j===1?color:white);txt(['MEAN AIR','MAX DROP','AIR REPLACED'][j],x,901,23,grey)})
}
if(reveal)txt(o.custom?'Model comparison  •  Grid sensitivity untested':'The gap is smaller than the grid uncertainty.',960,985,34)
else{
txt(t.toFixed(2)+' s',215,984,33)
if(mode==='Origin')txt('AMBER   Sauna air       /       BLUE   Room air',960,982,26)
else{let bar=g.createLinearGradient(575,0,1345,0);stops.forEach((v,i)=>bar.addColorStop((v-72)/93,colors[i]));g.fillStyle=bar;g.fillRect(575,950,770,9);stops.forEach(v=>txt(v+'°',575+(v-72)*770/93,992,22))}
txt(t>=end?'RECOVERY':t<(o.open||1)?'OPENING':t>=end-(o.close||1)?'CLOSING':'OPEN',1700,984,25,grey)
}
txt('Physics-based simulation  •  Estimated sauna geometry',960,1051,23,grey,400)
}
if(typeof module!=='undefined')module.exports={draw,parse,story}
