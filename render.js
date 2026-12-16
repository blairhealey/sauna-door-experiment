const fs=require('fs'),{draw,parse,story}=require('./scene'),c=require('@napi-rs/canvas').createCanvas(1920,1080),g=c.getContext('2d'),opt=JSON.parse(process.argv[2]||'{}'),ds=['In','Out'].map(s=>{let p=(opt.prefix||'')+s;return parse(fs.readFileSync(p+'.csv','utf8'),fs.readFileSync(p+'.bin').buffer,opt.grid||15)})
for(let i=0;i<900;i++){
 let s=i/30;draw(g,ds,story(s,ds[0],opt),opt,s)
 if(process.env.STILLS){fs.writeFileSync('../test'+i+'.png',c.toBuffer('image/png'));i+=119}
 else {let b=c.data(),j=0;while(j<b.length)j+=fs.writeSync(1,b,j,b.length-j)}
}
