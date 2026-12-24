# Generates the diagrams on semantics/coordinates.adoc:
#   python3 site/diagrams/coordinates.py site/modules/ROOT/images
import math, sys
out = sys.argv[1]
F = 'font-family="Helvetica, Arial, sans-serif"'
INK, GRID, BLUE, TINT, GREY, RED = '#222', '#5d7a9c', '#1f5fa8', '#eef4fb', '#666', '#c9302c'

def svg(w, h, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" {F} font-size="13">\n'
            f'<rect width="100%" height="100%" fill="#fff"/>\n' + '\n'.join(body) + '\n</svg>\n')
def line(a, b, c=GRID, w=1.2, extra=''):
    return f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="{c}" stroke-width="{w}" {extra}/>'
def text(p, s, c=INK, anchor='middle', size=13, extra=''):
    return f'<text x="{p[0]:.1f}" y="{p[1]:.1f}" fill="{c}" text-anchor="{anchor}" font-size="{size}" {extra}>{s}</text>'
def poly(pts, fill='none', stroke=GRID, w=1.2, extra=''):
    return f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in pts)}" fill="{fill}" stroke="{stroke}" stroke-width="{w}" {extra}/>'
def arrow(a, b, c=INK):
    ang = math.atan2(b[1]-a[1], b[0]-a[0]); s = 8
    p1 = (b[0]-s*math.cos(ang-0.4), b[1]-s*math.sin(ang-0.4)); p2 = (b[0]-s*math.cos(ang+0.4), b[1]-s*math.sin(ang+0.4))
    return line(a, b, c, 1.4) + '\n' + poly([b, p1, p2], c, c, 1)

# ---------------------------------------------------------------- hypercube
# Longitude (X, east) and latitude (Y, north) span the horizontal plane, time
# (T) is vertical: X-Y-up is right-handed. True perspective, seen from the
# south-west and above, so that cells shrink with distance.
NX, NY, NT = 5, 3, 4
TH = 0.75                                    # height of one time step
AZ, EL, DIST, SCALE = math.radians(22), math.radians(30), 18.0, 860
CX, CY = 370, 215                            # screen position of the box centre
_c = (NX/2, NY/2, NT*TH/2)                   # box centre in world units
_cam = (_c[0] - DIST*math.sin(AZ)*math.cos(EL), _c[1] - DIST*math.cos(AZ)*math.cos(EL), _c[2] + DIST*math.sin(EL))
def _sub(a, b): return (a[0]-b[0], a[1]-b[1], a[2]-b[2])
def _dot(a, b): return a[0]*b[0] + a[1]*b[1] + a[2]*b[2]
def _cross(a, b): return (a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0])
def _unit(a): n = math.sqrt(_dot(a, a)); return (a[0]/n, a[1]/n, a[2]/n)
_f = _unit(_sub(_c, _cam)); _r = _unit(_cross(_f, (0, 0, 1))); _u = _cross(_r, _f)
def P(i, j, k):
    # world: x = longitude index (east), y = latitude index (north), z = time (up)
    v = _sub((i, j, k*TH), _cam)
    d = _dot(v, _f)
    return (CX + SCALE*_dot(v, _r)/d, CY - SCALE*_dot(v, _u)/d)
b = []
face = lambda pts, fill: b.append(poly(pts, fill))
face([P(0,0,0), P(NX,0,0), P(NX,0,NT), P(0,0,NT)], '#fafcff')            # south face
face([P(0,0,0), P(0,NY,0), P(0,NY,NT), P(0,0,NT)], '#edf1f6')            # west face
face([P(0,0,NT), P(NX,0,NT), P(NX,NY,NT), P(0,NY,NT)], '#f3f6fa')        # top face
for i in range(NX+1):
    b.append(line(P(i,0,0), P(i,0,NT))); b.append(line(P(i,0,NT), P(i,NY,NT)))
for j in range(NY+1):
    b.append(line(P(0,j,0), P(0,j,NT))); b.append(line(P(0,j,NT), P(NX,j,NT)))
for k in range(NT+1):
    b.append(line(P(0,0,k), P(NX,0,k))); b.append(line(P(0,0,k), P(0,NY,k)))
# highlighted value: index (3, 1, 1), on the top layer
b.append(poly([P(1,1,NT), P(2,1,NT), P(2,2,NT), P(1,2,NT)], TINT, BLUE, 2.2))
hc = P(1.5, 1.5, NT)
b.append(f'<circle cx="{hc[0]:.1f}" cy="{hc[1]:.1f}" r="4" fill="{RED}"/>')
# longitude along the south-bottom edge
lons = ['10.5', '11.5', '12.5', '13.5', '14.5']
for i in range(NX):
    p = P(i+0.5, 0, 0)
    b.append(text((p[0], p[1]+20), str(i), GREY, size=11))
    b.append(text((p[0], p[1]+38), lons[i], BLUE))
p0, p1 = P(0, 0, 0), P(NX, 0, 0)
b.append(text((p1[0]+14, p1[1]+20), 'index', GREY, 'start', 11))
b.append(text((p1[0]+14, p1[1]+38), 'longitude', BLUE, 'start'))
b.append(arrow((p0[0], p0[1]+58), (p1[0], p1[1]+58)))
b.append(text((p1[0]+14, p1[1]+63), 'axis X: longitude (°E), size 5', INK, 'start', 13, 'font-weight="600"'))
# latitude along the west-bottom edge, receding to the back
lats = ['40.5', '41.5', '42.5']
for j in range(NY):
    p = P(0, j+0.5, 0)
    b.append(text((p[0]-10, p[1]+16), str(j), GREY, 'end', 11))
    b.append(text((p[0]-28, p[1]+16), lats[j], BLUE, 'end'))
q0, q1 = P(0, 0, 0), P(0, NY, 0)
b.append(arrow((q0[0]-74, q0[1]+30), (q1[0]-74, q1[1]+30)))
b.append(text((q0[0]-74, q0[1]+50), 'axis Y: latitude (°N), size 3', INK, 'middle', 13, 'font-weight="600"'))
# time up the south-east vertical edge
times = ['1 Jan 12:00', '2 Jan 12:00', '3 Jan 12:00', '4 Jan 12:00']
for k in range(NT):
    p = P(NX, 0, k+0.5)
    b.append(text((p[0]+10, p[1]+4), str(k), GREY, 'start', 11))
    b.append(text((p[0]+24, p[1]+4), times[k], BLUE, 'start'))
r0, r1 = P(NX, 0, 0), P(NX, 0, NT)
b.append(arrow((r0[0]+130, r0[1]), (r1[0]+130, r1[1])))
b.append(text((r1[0]+130, r1[1]-14), 'axis T: time, size 4', INK, 'middle', 13, 'font-weight="600"'))
# callout for the highlighted value
top = min(P(i, j, NT)[1] for i in (0, NX) for j in (0, NY))
b.append(line((hc[0]+3, hc[1]-4), (hc[0]+40, top-34), INK, 0.8))
b.append(text((hc[0]+44, top-38), 'one data value: index (3, 1, 1)', INK, 'start', 12))
b.append(text((hc[0]+44, top-22), 'coordinate tuple (4 Jan 12:00, 41.5 °N, 11.5 °E)', BLUE, 'start', 12))
b.append(text((24, 456), 'Shape (4, 3, 5): 60 values. Each axis has a size; the coordinates locate each position along it.', GREY, 'start', 12))
open(f'{out}/coordinates-hypercube.svg', 'w').write(svg(780, 470, b))

# ---------------------------------------------------------------- curvilinear
b = []
X0, Y0, W, H = 70, 40, 440, 260
# graticule: straight lines of latitude and longitude
for n in range(6):
    x = X0 + n*W/5
    b.append(line((x, Y0), (x, Y0+H), '#bbb', 1, 'stroke-dasharray="3 3"'))
    b.append(text((x, Y0+H+18), f'{8+2*n} °E', GREY, size=11))
for n in range(5):
    y = Y0 + H - n*H/4
    b.append(line((X0, y), (X0+W, y), '#bbb', 1, 'stroke-dasharray="3 3"'))
    b.append(text((X0-8, y+4), f'{38+2*n} °N', GREY, 'end', 11))
# model grid: rotated and curved, 5 x 3 cells
def G(i, j):
    u, v = i/5, j/3
    x = X0 + 70 + u*300 + v*60 + 18*math.sin(math.pi*v)
    y = Y0 + H - 40 - v*170 - u*50 + 14*math.sin(math.pi*u)
    return (x, y)
def path(pts, stroke=BLUE, w=1.6, fill='none'):
    d = 'M ' + ' L '.join(f'{x:.1f},{y:.1f}' for x, y in pts)
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{w}"/>'
cell = [G(1+t/10,1) for t in range(11)] + [G(2,1+t/10) for t in range(11)] + \
       [G(2-t/10,2) for t in range(11)] + [G(1,2-t/10) for t in range(11)]
b.append(path(cell, BLUE, 2.2, TINT))
for i in range(6): b.append(path([G(i, t/20) for t in range(61)]))
for j in range(4): b.append(path([G(t/20, j) for t in range(101)]))
c = G(1.5, 1.5)
b.append(f'<circle cx="{c[0]:.1f}" cy="{c[1]:.1f}" r="4" fill="{RED}"/>')
b.append(text((G(2.5,0)[0], G(2.5,0)[1]+28), 'axis X, size 5', INK, size=13, extra='font-weight="600"'))
b.append(text((G(0,1.5)[0]-14, G(0,1.5)[1]), 'axis Y, size 3', INK, 'end', 13, 'font-weight="600"'))
tx = X0 + W + 24
for n, (s, col) in enumerate([
        ('The axes follow the model grid,', INK), ('not the lines of latitude and', INK), ('longitude.', INK), ('', INK),
        ('Latitude and longitude vary', BLUE), ('along both axes: they are', BLUE), ('auxiliary coordinates.', BLUE), ('', INK),
        ('The axes may have their own', INK), ('dimension coordinates, e.g.', INK), ('projection x and y.', INK)]):
    b.append(text((tx, Y0+20+n*18), s, col, 'start', 13))
open(f'{out}/coordinates-curvilinear.svg', 'w').write(svg(780, 340, b))

# ---------------------------------------------------------------- one cell
b = []
# horizontal cell with neighbours (dashed)
L, T, S = 150, 40, 110
def Q(i, j): return (L + i*S, T + 2*S - j*S)
for i in range(-1, 2):
    for j in range(-1, 2):
        if i == 0 and j == 0: continue
        b.append(poly([Q(i,j), Q(i+1,j), Q(i+1,j+1), Q(i,j+1)], 'none', '#bbb', 1, 'stroke-dasharray="4 4"'))
b.append(poly([Q(0,0), Q(1,0), Q(1,1), Q(0,1)], TINT, BLUE, 2.4))
cx, cy = (Q(0,0)[0]+Q(1,1)[0])/2, (Q(0,0)[1]+Q(1,1)[1])/2
b.append(f'<circle cx="{cx}" cy="{cy}" r="5" fill="{RED}"/>')
b.append(text((cx, cy-12), 'coordinates', RED, size=12))
b.append(text((cx, cy+22), '(11.5 °E, 41.5 °N)', RED, size=12))
for (i, j), lab, dxy in [((0,0), '(11 °E, 41 °N)', (-6, 18)), ((1,0), '(12 °E, 41 °N)', (6, 18)),
                          ((1,1), '(12 °E, 42 °N)', (6, -10)), ((0,1), '(11 °E, 42 °N)', (-6, -10))]:
    p = Q(i, j)
    b.append(f'<circle cx="{p[0]}" cy="{p[1]}" r="4.5" fill="{BLUE}"/>')
    b.append(text((p[0]+dxy[0], p[1]+dxy[1]), lab, BLUE, 'end' if dxy[0] < 0 else 'start', 12))
b.append(text((Q(0,-1)[0]+S/2, Q(0,-1)[1]+30), 'Horizontal cell: four vertices', INK, size=13, extra='font-weight="600"'))
# 1-D time cell
TX, TY, TW = 470, 200, 270
b.append(line((TX-20, TY), (TX+TW+20, TY), GREY, 1.4))
b.append(f'<rect x="{TX}" y="{TY-14}" width="{TW}" height="28" fill="{TINT}" stroke="{BLUE}" stroke-width="2"/>')
for x, lab in [(TX, '4 Jan 00:00'), (TX+TW, '5 Jan 00:00')]:
    b.append(line((x, TY-22), (x, TY+22), BLUE, 3))
    b.append(text((x, TY+40), lab, BLUE, size=12))
b.append(f'<circle cx="{TX+TW/2}" cy="{TY}" r="5" fill="{RED}"/>')
b.append(text((TX+TW/2, TY-24), 'coordinate 4 Jan 12:00', RED, size=12))
b.append(text((TX+TW/2, TY+76), 'Cell along the time axis: two vertices', INK, size=13, extra='font-weight="600"'))
b.append(text((TX+TW/2, TY+94), '(the bounds of a daily mean)', GREY, size=12))
# legend
b.append(f'<circle cx="470" cy="60" r="5" fill="{RED}"/>'); b.append(text((484, 64), 'coordinate values: the location of the value', INK, 'start', 12))
b.append(f'<circle cx="470" cy="84" r="4.5" fill="{BLUE}"/>'); b.append(text((484, 88), 'bounds: the vertices of the cell', INK, 'start', 12))
b.append(line((462, 108), (478, 108), '#bbb', 1, 'stroke-dasharray="4 4"')); b.append(text((484, 112), 'neighbouring cells', INK, 'start', 12))
open(f'{out}/coordinates-cell.svg', 'w').write(svg(780, 420, b))
