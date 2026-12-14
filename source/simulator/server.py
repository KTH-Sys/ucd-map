"""Companion for public traffic reports and an optional authorized vehicle feed.
Runs loopback-only by default; when a PORT environment variable is set (Render and similar hosts) it serves publicly."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os, sys, time, threading, webbrowser, subprocess, json, shutil
from xml.etree import ElementTree as ET
from functools import lru_cache
from urllib.parse import urlsplit
root=Path(__file__).resolve().parents[2]
weather='https://api.open-meteo.com/v1/forecast?latitude=38.54&longitude=-121.754&current=temperature_2m,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,precipitation&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=America%2FLos_Angeles'
traffic='https://quickmap.dot.ca.gov/data/chp-only.kml'
swift='https://api.goswift.ly/real-time/unitrans/gtfs-rt-vehicle-positions'
auth=os.environ.get('SWIFTLY_AUTHORIZATION','')
hosted='PORT' in os.environ
pages={'/':'UC Davis Live.html','/map':'UC Davis Campus Map.html'}
curl=shutil.which('curl') or '/usr/bin/curl'
def fetch(url,token=''):
    cmd=[curl,'-q','--fail','--silent','--max-time','10','--compressed']
    if token:
        if '\r' in token or '\n' in token: raise ValueError()
        cmd+=['--header','@-']
    return subprocess.run(cmd+[url],input=('Authorization: '+token+'\n').encode() if token else b'',stdout=subprocess.PIPE,check=True).stdout
def incidents(xml):
    items=[]
    for point in ET.fromstring(xml).findall('.//{*}Point/{*}coordinates'):
        try:
            lon,lat=map(float,point.text.split(',')[:2])
            x,z=round((lon+121.754)*87150),round((38.54-lat)*111000)
            if -2250<x<1540 and -1290<z<1710:items.append([x,z])
        except (TypeError,ValueError,AttributeError):continue
    return items
@lru_cache(maxsize=12)
def cached(path,interval):
    if path=='/incidents':return json.dumps(incidents(fetch(traffic))).encode()
    if path=='/weather':return fetch(weather)
    if path=='/vehicles' and auth:return fetch(swift,auth)
    return b''
class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if not hosted and self.headers.get('Host')!=self.server.name:return self.send_error(403)
        mime='application/json';cache='no-store'
        path=urlsplit(self.path).path.rstrip('/') or '/'
        if path in pages:
            body=(root/pages[path]).read_bytes()
            mime='text/html; charset=utf-8'
            if hosted:cache='public, max-age=600'
        elif path=='/healthz':body=b'ok';mime='text/plain'
        elif path=='/favicon.ico':body=b''
        elif path in ('/incidents','/weather','/vehicles'):
            ttl={'/incidents':150,'/weather':600,'/vehicles':30}[path]
            try:body=cached(path,int(time.time()/ttl))
            except Exception:return self.send_error(503)
            if path=='/vehicles':mime='application/octet-stream'
        else:return self.send_error(404)
        self.send_response(200 if body else 204)
        self.send_header('Content-Type',mime);self.send_header('Cache-Control',cache)
        self.send_header('Content-Length',str(len(body)));self.send_header('Cross-Origin-Resource-Policy','same-origin')
        self.end_headers();self.wfile.write(body)
if __name__=='__main__':
    if hosted:
        httpd=ThreadingHTTPServer(('0.0.0.0',int(os.environ['PORT'])),Handler)
        httpd.name='0.0.0.0:'+str(httpd.server_port)
        print('UC Davis Live serving publicly on port '+str(httpd.server_port),flush=True)
    else:
        httpd=ThreadingHTTPServer(('127.0.0.1',0),Handler)
        httpd.name='127.0.0.1:'+str(httpd.server_port)
        url='http://'+httpd.name+'/'
        print('UC Davis Live   '+url+'\nKeep this window open for traffic reports. Press Control-C to stop.',flush=True)
        if '--test' not in sys.argv:webbrowser.open(url)
    try:httpd.serve_forever()
    except KeyboardInterrupt:pass
    finally:httpd.server_close()
