from pathlib import Path
import base64,json
data={}
for p in ['In','Out','VentIn','VentOut']:
 for ext in ['.bin','.csv']:
  key=p+ext
  data[key]=base64.b64encode(Path(key).read_bytes()).decode()
page=Path('index.html').read_text()
script="""<script>
const files=DATA
async function fetch(name){
 if(!files[name])throw Error('Custom settings need the local server.')
 return {text:()=>atob(files[name]),arrayBuffer:()=>Uint8Array.from(atob(files[name]),c=>c.charCodeAt(0)).buffer}
}
</script>""".replace('DATA',json.dumps(data))
for js in ['scene.js','app.js']:
 page=page.replace('<script src='+js+'></script>','<script>'+Path(js).read_text()+'</script>')
page=page.replace('<script>',script+'<script>',1).replace('New runs use','Open Launch.command for custom runs. New runs use').replace('<button class=main>Run experiment</button>','<button class=main disabled>Custom runs require Launch.command</button>')
Path('Replay.html').write_text(page)
