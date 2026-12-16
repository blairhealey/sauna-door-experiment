import csv,glob,math
from pathlib import Path
names=['In','Out','VentIn','VentOut','_FineIn','_FineOut','_Closed','_VentClosed','_EqualIn','_EqualOut','_Still','_Open']
with open('Results.csv','w') as f:
 w=csv.writer(f)
 for k,name in enumerate(names):
  with open(name+'.csv') as stream:
   reader=csv.reader(stream);header=next(reader)
   if k==0:w.writerow(['run']+header)
   rows=[list(map(float,r)) for r in reader]
  assert len(rows)==221
  if name=='_Open':rows=rows[:101]
  for r in rows:
   assert all(map(math.isfinite,r)) and r[22]<1 and abs(r[8]-r[9])<1e-4 and abs(r[20])+abs(r[21])<1e-4
   w.writerow([name]+r)
  if name in ['_Closed','_Still','_VentClosed']:assert rows[-1][8]==0
  if name=='_Still':assert rows[-1][11]==0
  if name.startswith('_Equal'):assert rows[-1][8]>0 and rows[-1][3]==0
  if name=='_Open':
   q=(rows[80][8]-rows[40][8])/2/35.3147
   theory=.65*.8128*2.032/3*math.sqrt(9.81*2.032*(78/1.8)/(273.15+79/1.8))
   print('Open flow',q,'theory',theory)
  r=rows[-1]
  print(name,'closure',rows[100][2], 'recovery',next((a[0]-5 for a in rows[100:] if a[2]>=rows[0][2]-1),None),'drop',r[3],'peak CFL',r[22])
