"""Download USGS 3DEP 2018 EPT LiDAR nodes covering the UC Davis map buildings and save x,z,y,class arrays in local meters."""
import json, math, sys, os, concurrent.futures as cf
import numpy as np, laspy, requests
S = sys.argv[1]  # working folder for the download cache and points.npy
MAP = sys.argv[2]
DEPTH = int(sys.argv[3]) if len(sys.argv) > 3 else 10
U = 'https://s3-us-west-2.amazonaws.com/usgs-lidar-public/USGS_LPC_CA_NoCAL_Wildfires_B5a_2018'
R = 6378137.0
def merc(lon, lat):
    return R * math.radians(lon), R * math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))
b = json.load(open(MAP))['b']
xs = [c / 4 for v in b for part in v['p'] for c in part[0][0::2]]
zs = [c / 4 for v in b for part in v['p'] for c in part[0][1::2]]
pad = 40
x0, x1, z0, z1 = min(xs) - pad, max(xs) + pad, min(zs) - pad, max(zs) + pad
lon0, lon1 = x0 / 87150 - 121.754, x1 / 87150 - 121.754
lat1, lat0 = 38.54 - z0 / 111000, 38.54 - z1 / 111000
mx0, my0 = merc(lon0, lat0); mx1, my1 = merc(lon1, lat1)
print('local bbox', x0, x1, z0, z1, 'merc', mx0, my0, mx1, my1)
ept = json.load(open(os.path.join(S, 'dl', 'ept.json')))
B = ept['bounds']
ses = requests.Session()
def bounds(key):
    d, x, y, z = map(int, key.split('-'))
    s = (B[3] - B[0]) / 2 ** d
    return B[0] + x * s, B[1] + y * s, B[0] + (x + 1) * s, B[1] + (y + 1) * s
def hits(key):
    a, c, e, f = bounds(key)
    return not (e < mx0 or a > mx1 or f < my0 or c > my1)
def hier(key):
    return ses.get(f'{U}/ept-hierarchy/{key}.json', timeout=60).json()
nodes = []
todo = ['0-0-0-0']
seen = set()
while todo:
    h = hier(todo.pop())
    for k, n in h.items():
        if k in seen: continue
        seen.add(k)
        d = int(k.split('-')[0])
        if d > DEPTH or not hits(k): continue
        if n == -1: todo.append(k)
        elif n > 0: nodes.append((k, n))
print(len(nodes), 'nodes', sum(n for _, n in nodes), 'points')
out = os.path.join(S, 'dl', 'laz'); os.makedirs(out, exist_ok=True)
def get(k):
    p = os.path.join(out, k + '.laz')
    if not os.path.exists(p):
        r = ses.get(f'{U}/ept-data/{k}.laz', timeout=120); r.raise_for_status()
        open(p, 'wb').write(r.content)
    las = laspy.read(p)
    X = np.asarray(las.x); Y = np.asarray(las.y); Z = np.asarray(las.z)
    lon = np.degrees(X / R); lat = np.degrees(2 * np.arctan(np.exp(Y / R)) - np.pi / 2)
    lx = (lon + 121.754) * 87150; lz = (38.54 - lat) * 111000
    m = (lx > x0) & (lx < x1) & (lz > z0) & (lz < z1)
    return np.stack([lx[m], lz[m], Z[m], np.asarray(las.classification)[m], np.asarray(las.number_of_returns)[m]], 1).astype(np.float32)
parts = []
with cf.ThreadPoolExecutor(16) as ex:
    for i, a in enumerate(ex.map(get, [k for k, _ in nodes])):
        parts.append(a)
        if i % 50 == 0: print(i, flush=True)
P = np.concatenate(parts)
np.save(os.path.join(S, 'points.npy'), P)
print(P.shape, 'classes', np.unique(P[:, 3], return_counts=True), 'z range', P[:, 2].min(), P[:, 2].max())
