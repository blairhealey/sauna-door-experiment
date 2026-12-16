import subprocess,concurrent.futures as cf,time
def run(a):
 t=time.time()
 subprocess.run(['./flow']+a.split(),check=True)
 print(a,time.time()-t,flush=True)
with cf.ThreadPoolExecutor(4) as pool:
 list(pool.map(run,[p+s+' '+d+' '+n+v for p,n,v in [('','15',''),('Vent','15',' 150 72 1 3 1 90 32 80 60 6 6 3 .15 6 .5'),('_Fine','20',''),('_Equal','15',' 72 72 1 3 1 90 32 80 60 6 0 0 0 0')] for s,d in [('In','1'),('Out','-1')]]+['_Closed 0','_Still 0 15 72 72 1 3 1 90 32 80 60 6 0 0 0 0','_VentClosed 0 15 150 72 1 3 1 90 32 80 60 6 6 3 .15 6 .5']))
