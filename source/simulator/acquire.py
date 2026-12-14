import subprocess as sp, os,json,concurrent.futures,sys
def curl(url,path):
 if not os.path.exists(path):sp.run(['curl','-fLsS','--retry','1','--max-time','40','-A','DavisCampusViewer/1.0 LocalProject',url,'-o',path],check=True)
def fetch(a):
 k,m=a.split(':')
 info='/private/tmp/davis-'+k+'.json';curl('https://api.polyhaven.com/files/'+k,info)
 f=json.load(open(info))
 if m=='tex':
  url=f['Diffuse']['1k']['jpg']['url'];curl(url,'assets/'+k+'.jpg')
 elif m=='sky':
  url=f.get('tonemapped',{}).get('url')
  if not url:print(k, f.keys(),str(f.get('tonemapped',''))[:280]);return
  curl(url,'assets/'+k+'.jpg')
 else:print(k,f.keys(),str(f.get('gltf',{}).get('1k',{}))[:900]);return
 print(k,os.path.getsize('assets/'+k+'.jpg'),flush=True)
with concurrent.futures.ThreadPoolExecutor(4) as e:list(e.map(fetch,sys.argv[1:]))
