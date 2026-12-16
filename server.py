import os,sys,subprocess,concurrent.futures as cf, json, math,hashlib,threading,webbrowser
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
limits=[(15,20),(100,180),(55,95),(.5,3),(0,30),(.5,3),(30,90),(26,40),(70,88),(12,84),(1,16),(0,15),(0,12),(-.75,.75),(0,12),(0,1)]
lock=threading.Lock()
def experiment(params):
 if len(params)!=len(limits) or any(type(x) not in (int,float) or not lo<=x<=hi for x,(lo,hi) in zip(params,limits)) or params[0] not in [15,20]:raise ValueError('Check parameter ranges')
 prefix='Run'+hashlib.sha256((str(params)+str(Path('flow.cpp').stat().st_mtime)).encode()).hexdigest()[:16]
 def simulate(pair):
  name,sign=pair
  subprocess.run(['./flow',prefix+name,sign]+list(map(str,params)),check=True)
 with lock:
  if not Path(prefix+'.done').exists():
   with cf.ThreadPoolExecutor(2) as pool:list(pool.map(simulate,[('In','1'),('Out','-1')]))
   Path(prefix+'.done').touch()
 return prefix
class Handler(SimpleHTTPRequestHandler):
 def do_POST(self):
  if self.path!='/run' or self.headers.get('Origin')!='http://127.0.0.1:'+str(self.server.server_port) or self.headers.get('Content-Type')!='application/json':return self.send_error(403)
  try:
   n=int(self.headers['Content-Length'])
   if not 0<n<=512:raise ValueError()
   result=experiment(json.loads(self.rfile.read(n)))
  except Exception as exc:return self.send_error(400,str(exc))
  self.send_response(200);self.end_headers();self.wfile.write(result.encode())
if __name__=='__main__':
 http=ThreadingHTTPServer(('127.0.0.1',0),Handler)
 url='http://127.0.0.1:'+str(http.server_port)
 print(url,flush=True);webbrowser.open(url);http.serve_forever()
