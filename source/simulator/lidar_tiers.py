"""Measure roof heights and stepped upper tiers for each map.json footprint from USGS 3DEP 2018 LiDAR.
Writes simulator/lidar.json: h[i] = [main, eave, cover] or 0, tiers = [[parent, height, flat polygon], ...]."""
import json, sys
import numpy as np, shapely
from shapely.geometry import Polygon, box
from scipy import ndimage
S, MAP, OUT = sys.argv[1:4]
P = np.load(S + '/points.npy')
P = P[(P[:, 2] > -20) & (P[:, 2] < 200)]
x0, z0 = float(np.floor(P[:, 0].min())), float(np.floor(P[:, 1].min()))
W, H = int(P[:, 0].max() - x0) + 1, int(P[:, 1].max() - z0) + 1
ix = (P[:, 0] - x0).astype(int); iz = (P[:, 1] - z0).astype(int)
# ground model: 8 m blocks, 30th percentile of ground returns, holes filled, bilinear to 1 m
g = P[:, 3] == 2; C = 8; gw, gh = W // C + 2, H // C + 2
k = (iz[g] // C) * gw + ix[g] // C; o = np.argsort(k); ks, zs = k[o], P[g, 2][o]
uk, st = np.unique(ks, return_index=True)
G = np.full(gw * gh, np.nan)
for u, a, e in zip(uk, st, list(st[1:]) + [len(ks)]): G[u] = np.percentile(zs[a:e], 30)
G = G.reshape(gh, gw)
for _ in range(300):
    m = np.isnan(G)
    if not m.any(): break
    p = np.pad(G, 1, constant_values=np.nan)
    with np.errstate(all='ignore'): G[m] = np.nanmean(np.stack([p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]]), 0)[m]
yy, xx = np.mgrid[0:H, 0:W]
fy = np.clip((yy + .5) / C - .5, 0, gh - 2.001); fx = np.clip((xx + .5) / C - .5, 0, gw - 2.001)
a0, b0 = fy.astype(int), fx.astype(int); ty, tx = fy - a0, fx - b0
ground = G[a0, b0] * (1 - tx) * (1 - ty) + G[a0, b0 + 1] * tx * (1 - ty) + G[a0 + 1, b0] * (1 - tx) * ty + G[a0 + 1, b0 + 1] * tx * ty
del yy, xx, fy, fx, a0, b0, ty, tx
# roof surface: highest single-return non-ground point per 1 m cell (multi-return pulses are mostly canopy)
s = (P[:, 3] == 1) & (P[:, 4] == 1)
dsm = np.full(W * H, -np.inf); np.maximum.at(dsm, iz[s] * W + ix[s], P[s, 2]); dsm = dsm.reshape(H, W)
nd = dsm - ground; nd[~np.isfinite(nd)] = 0
# fill isolated empty cells inside roofs (1 m cells with no single return) with neighbourhood max
nd = np.where(nd > 0, nd, ndimage.grey_dilation(nd, size=3) * (ndimage.grey_dilation(nd, size=3) > 2.2))
print('raster', W, H, 'ground', np.nanmin(G), np.nanmax(G), flush=True)

def otsu(v):
    hist, edges = np.histogram(v, bins=np.arange(v.min(), v.max() + .5, .25))
    if len(hist) < 3: return None
    c = (edges[:-1] + edges[1:]) / 2; w = hist.cumsum(); tot = w[-1]; mu = (hist * c).cumsum()
    with np.errstate(all='ignore'):
        sb = (mu[-1] * w / tot - mu) ** 2 / (w * (tot - w))
    sb[~np.isfinite(sb)] = 0
    return c[int(np.argmax(sb))]

def cells_polygon(mask, ox, oz):
    rows = []
    for r in range(mask.shape[0]):
        line = mask[r]; c = 0
        while c < len(line):
            if line[c]:
                e = c
                while e < len(line) and line[e]: e += 1
                rows.append(box(ox + c, oz + r, ox + e, oz + r + 1)); c = e
            else: c += 1
    return shapely.union_all(rows)

def flat(p):
    def ring(r): return [round(t * 4) for pt in r.coords for t in pt]
    return [ring(p.exterior)] + [ring(h) for h in p.interiors if Polygon(h).area > 3]

def split(sub, region, area_min, depth, out, fp, ox, oz):
    """Find a taller zone inside region; append (height, polygon) and recurse once."""
    v = sub[region]
    if len(v) < 40 or np.percentile(v, 85) - np.percentile(v, 20) < 3.4: return
    t = otsu(v)
    if t is None: return
    lo, hi = v[v <= t], v[v > t]
    if len(hi) < 30 or np.median(hi) - np.median(lo) < 2.8: return
    # A 'taller zone' covering most of the roof is the roof itself; the rest is edges or dropouts.
    if len(hi) > .68 * len(v): return
    high = ndimage.binary_opening(region & (sub > t), np.ones((3, 3)))
    lab, n = ndimage.label(high)
    for c in range(1, n + 1):
        comp = lab == c
        if comp.sum() < area_min: continue
        h = float(np.percentile(sub[comp], 60))
        poly = cells_polygon(comp, ox, oz).buffer(.6, join_style='mitre').buffer(-.6, join_style='mitre').simplify(.8)
        poly = poly.intersection(fp.buffer(-.12, join_style='mitre'))
        for part in getattr(poly, 'geoms', [poly]):
            if part.geom_type == 'Polygon' and part.area >= area_min * .7:
                out.append((round(h, 1), part))
        if depth < 1 and comp.sum() > 250: split(sub, comp, max(40, comp.sum() * .08), depth + 1, out, fp, ox, oz)

b = json.load(open(MAP))['b']
heights, tiers = [], []
for i, v in enumerate(b):
    fp = shapely.union_all([Polygon(np.array(q[0]).reshape(-1, 2) / 4, [np.array(h).reshape(-1, 2) / 4 for h in q[1:]]).buffer(0) for q in v['p']])
    inner = fp.buffer(-.8)
    if inner.is_empty or inner.area < 6: inner = fp
    a, c, e, f = inner.bounds
    sx, sz, ex, ez = int(max(0, a - x0)), int(max(0, c - z0)), int(min(W, e - x0 + 1)), int(min(H, f - z0 + 1))
    if ex <= sx or ez <= sz: heights.append(0); continue
    sub = nd[sz:ez, sx:ex]
    gx, gz = np.meshgrid(np.arange(sx, ex) + x0 + .5, np.arange(sz, ez) + z0 + .5)
    region = shapely.contains_xy(inner, gx, gz)
    vals = sub[region]
    if len(vals) < 4: heights.append(0); continue
    built = region & (sub > 2.2)
    cover = built.sum() / region.sum()
    if cover < .5 or built.sum() < 4: heights.append(0); continue
    bv = sub[built]
    found = []
    split(sub, built, max(45, built.sum() * .08), 0, found, fp, sx + x0, sz + z0)
    if found:
        t = min(h for h, _ in found)
        lowv = bv[bv < t - 1.4]
        main = float(np.percentile(lowv, 60)) if len(lowv) > 20 else float(np.percentile(bv, 40))
    else:
        main = float(np.percentile(bv, 60))
    heights.append([round(main, 1), round(float(np.percentile(bv, 15)), 1), round(float(cover), 2)])
    for h, poly in found:
        if h > main + 2.4: tiers.append([i, h, flat(poly)])
json.dump({'source': 'USGS 3DEP USGS_LPC_CA_NoCAL_Wildfires_B5a_2018 (EPT), single-return roof surface minus ground model',
           'h': heights, 'tiers': tiers}, open(OUT, 'w'), separators=(',', ':'))
ok = [x for x in heights if x]
print(len(ok), 'measured of', len(b), len(tiers), 'tiers')
for i, v in enumerate(b[:40]):
    print(v['n'], v['h'], heights[i], [t[1] for t in tiers if t[0] == i])
