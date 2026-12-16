"""Compute the full two-direction factorial study, with resume support."""
import csv,itertools,sys,subprocess,concurrent.futures as cf
from pathlib import Path
vent='--vent' in sys.argv
name='Sensitivity-B' if vent else 'Sensitivity-A'
def one(task):
 speed,hold,angle,direction=task
 stem='_'+name+'-'+str(speed)+'-'+str(hold)+'-'+str(angle)+'-'+direction
 args=[speed,hold,speed,angle,32,80,60,6,6,3 if vent else 0,.15 if vent else 0,6,.5 if vent else 0]
 path=Path(stem+'.csv')
 if not Path(stem+'.done').exists():
  subprocess.run(['./flow',stem,'1' if direction=='In' else '-1','15','150','72',*map(str,args)],check=True)
  Path(stem+'.done').touch()
 with path.open() as f:r=list(csv.DictReader(f))[-1]
 assert abs(float(r['seconds'])-2*speed-hold-60)<1e-4
 return [*task,r['max_drop_F'],r['replaced_pct'],r['net_Btu']]
tasks=list(itertools.product([.5,1,2,3],[1,3,5,10,30],[30,45,60,90],['In','Out']))
if __name__=='__main__':
 with cf.ThreadPoolExecutor(3) as pool,open(name+'.csv','w') as f:
  w=csv.writer(f);w.writerow(['seconds_per_swing','hold_s','angle','direction','drop_F','replacement_pct','loss_Btu'])
  for i,result in enumerate(pool.map(one,tasks)):
   w.writerow(result);f.flush();print(i+1,'of',len(tasks),flush=True)
