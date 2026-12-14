"""Regenerate the scene's public campus lamp positions and visual dimensions."""
import json, subprocess, urllib.parse, re
url='https://gis.ucdavis.edu/server/rest/services/Portal_Facilities_Lighting/FeatureServer/0/query?'
def read():
    points=[]
    while True:
        params=dict(where='1=1',outFields='LAYER,POLE,HEIGHT,LIGHT,TYPE',outSR=4326,
                    orderByFields='OBJECTID',resultOffset=len(points),resultRecordCount=2000,f='json')
        page=json.loads(subprocess.check_output(['curl','-fsSL','--max-time','30','--retry','2',url+urllib.parse.urlencode(params)]))
        points.extend(page['features'])
        if not page.get('exceededTransferLimit'):break
    return points

def export(points):
    data=[]
    for p in points:
        g=p.get('geometry')
        if not g:continue
        x,z=round((g['x']+121.754)*87150,2),round((38.54-g['y'])*111000,2)
        if not -2260<x<1550 or not -1300<z<1720:continue
        attr=p['attributes']
        pole=(attr['POLE'] or '').upper()
        if 'CALL BOX' in pole or 'WALL' in pole or attr['TYPE']=='STEPLIGHT':continue
        count={'LIGHT-DOUBLE':2,'LIGHT-TRIPLE':3,'LIGHT-QUAD':4,'LIGHT-QUINT':5}.get(attr['LAYER'],1)
        kind=4 if 'VINE' in pole else 3 if 'BOLLARD' in pole else 2 if 'COBRA' in pole else 1 if 'GLOBE' in pole or 'LOLLIPOP' in pole or 'POST TOP' in pole else 0
        feet=re.match(r" *([0-9]+)",attr['HEIGHT'] or '')
        h=round(int(feet.group(1))*.3048,2) if feet else 0
        if not .3<h<25:h=[4.8,3.66,6.1,1,4.88][kind]
        data.append([x,z,h,kind,count])
    print('Mapped lamp records',len(data))
    with open('fixtures.json','w') as out:json.dump(data,out,separators=(',',':'))
if __name__=='__main__':
    export(read())
