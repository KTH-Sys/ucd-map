import json,subprocess,os,concurrent.futures,urllib.parse,sys
root="https://gis.ucdavis.edu/server/rest/services/"
layers={"buildings":"UC_Davis_Building_Footprints/FeatureServer/0","roads":"UC_Davis_Roads_Pathways/FeatureServer/0","trees":"Grounds_Tree_Database/FeatureServer/0","streets":"UCD_Street_Centerlines/FeatureServer/0",**{k:"Base_UC_Davis_Basemap/MapServer/"+str(i) for i,k in enumerate(["boundary","basebuilding","visitor","sports","basepath","water"])}}
def get(k):
 page=0
 while True:
  f=('treepts' if k=='trees' else k)+str(page)+".json"
  params=dict(returnGeometry='true',f='json',geometry='-121.790,38.516,-121.735,38.550',geometryType='esriGeometryEnvelope',inSR=4326,spatialRel='esriSpatialRelIntersects',outSR=4326,geometryPrecision=6,outFields={'trees':'OBJECTID,Height_ft,Status,Genus','buildings':'*'}.get(k,'*'),resultOffset=page*1000,resultRecordCount=1000)
  if not os.path.isfile(f) or 'error' in json.load(open(f)):
   url=root+layers[k]+"/query?"+urllib.parse.urlencode(params)
   subprocess.run(['curl','-fsSL','--retry','2','--max-time','50','--compressed',url,'-o',f],check=True)
  d=json.load(open(f))
  print(f,len(d.get('features',[])),str(d.get("features",[{}])[0].get("attributes"))[:500] if d.get("features") else d.get("error"),flush=True)
  if not d.get('exceededTransferLimit') or page>=24:break
  page+=1
with concurrent.futures.ThreadPoolExecutor(4) as e: list(e.map(get,sys.argv[1:]))
