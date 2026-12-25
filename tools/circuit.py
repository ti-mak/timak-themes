# Timak Tree's circuit tree: grows it on a 12 px grid in an 860 by 800 box and writes it into the mod.
# python3 tools/circuit.py plugins/timak-themes/hooks/tree-art.ts (from the repository root; SEED=<n> grows another tree)
# Writes tree-art.ts (the drawing) and the LIMBS table in tree-shader.ts (the paths light climbs).
import json, os, random, sys
random.seed(int(os.environ.get('SEED', 11)))
S, PER = 12, 20
D = {'N': (0, -1), 'NE': (1, -1), 'E': (1, 0), 'SE': (1, 1), 'S': (0, 1), 'SW': (-1, 1), 'W': (-1, 0), 'NW': (-1, -1)}
RING = list(D)
C = [('#3FCBE6', '#A5F0FB'), ('#4FA8FF', '#B3DAFF'), ('#6C8BFF', '#C3CFFF'), ('#FF8B76', '#FFCBBF'), ('#3FDDC0', '#AEF7E6'), ('#A78BFF', '#DACEFF')]
FOOT = 63
# column, the row it leaves the trunk at, then its runs. Two limbs a colour, nested so none cross.
LIMBS = [
    (30, 47, 'NW10 W6 NW5 W4'), (31, 44, 'NW12 W3 NW6 W4'), (32, 41, 'NW10 N4 NW7 W4'), (33, 38, 'NW8 N8 NW6 N3'),
    (34, 36, 'NW5 N12 NW4 N6'), (35, 22, 'NW3 N12'), (36, 20, 'NE3 N11'), (37, 35, 'NE5 N11 NE4 N6'),
    (38, 39, 'NE8 N10 NE5 N4'), (39, 42, 'NE11 N5 NE6 E3'), (40, 45, 'NE12 E3 NE6 E1'), (41, 48, 'NE10 E7 NE3 E2'),
]
used, cuts = set(), set()
def free(a, d):
    b = (a[0] + D[d][0], a[1] + D[d][1])
    if b in used: return None
    if D[d][0] and D[d][1] and frozenset([(a[0], b[1]), (b[0], a[1])]) in cuts: return None
    return b
def lay(a, b): used.update((a, b)); cuts.add(frozenset([a, b]))
def inside(p, k=1.0): return ((p[0] - 35.5) / 33) ** 2 + ((p[1] - 26) / 23) ** 2 < k and p[1] < 45 and p[0] < 63
def corners(cells):
    o = [cells[0]]
    for a, b, c in zip(cells, cells[1:], cells[2:]):
        if (b[0]-a[0], b[1]-a[1]) != (c[0]-b[0], c[1]-b[1]): o.append(b)
    return o + [cells[-1]]
paths, limbs = [], []   # (colour, level, cells)
for i, (col, row, runs) in enumerate(LIMBS):
    cells = [(col, r) for r in range(FOOT, row - 1, -1)]
    for run in runs.split():
        d = run.rstrip('0123456789')
        for _ in range(int(run[len(d):])): cells.append((cells[-1][0] + D[d][0], cells[-1][1] + D[d][1]))
    for a, b in zip(cells, cells[1:]):
        assert b not in used, (i, b)
        lay(a, b)
    paths.append((i // 2, 0, cells)); limbs.append(corners(cells))
def grow(level, tries, lo, hi):
    made = 0
    seeds = [p for p in paths if p[1] == level - 1]
    for _ in range(tries):
        g, _l, src = random.choice(seeds)
        k = random.randrange(1, len(src) - 1) if len(src) > 2 else 0
        a = src[k]
        if a[1] > 41 or not k: continue
        h = (src[k][0] - src[k-1][0], src[k][1] - src[k-1][1]); r = RING.index(next(n for n in D if D[n] == h))
        d = RING[(r + random.choice((-1, 1))) % 8]
        if d.startswith('S') and random.random() < .8: continue
        cells, n, turn = [a], random.randint(lo, hi), random.randint(2, 4)
        for s in range(n):
            if s == turn: d = RING[(RING.index(d) + random.choice((-1, 1))) % 8]; turn += random.randint(3, 5)
            b = free(cells[-1], d)
            if b is None or not inside(b): break
            # keep a clear cell in front, so an end's node touches nothing
            if any((b[0]+x, b[1]+y) in used and (b[0]+x, b[1]+y) not in cells[-2:] for x, y in ((0,1),(0,-1),(1,0),(-1,0))) and s: break
            cells.append(b)
        if len(cells) < 3: continue
        for a, b in zip(cells, cells[1:]): lay(a, b)
        paths.append((g, level, cells)); made += 1
    return made
print('twigs', grow(1, 700, 4, 11), grow(2, 900, 2, 6))
# Faint traces over the whole scene, behind the tree: long runs that turn now and then and keep a cell clear of it.
near = {(x + i, y + j) for x, y in used for i in (-1, 0, 1) for j in (-1, 0, 1)}
back = []
def scene(p): return -4 <= p[0] <= 112 and -13 <= p[1] <= 64
def lane(start, d, n):
    cells, turn, home = [start], random.randint(4, 12), d
    for s in range(n):
        if s == turn:
            d = home if d != home else RING[(RING.index(home) + random.choice((-1, 1))) % 8]
            turn += random.randint(2, 5) if d != home else random.randint(5, 14)
        b = free(cells[-1], d)
        if b is None or b in near or not scene(b): break
        cells.append(b)
    return cells
for want, tries in ((9, 1500), (4, 1500)):
    for _ in range(tries):
        a = (random.randint(-4, 112), random.randint(-13, 64))
        if a in used or a in near: continue
        c = lane(a, random.choice(('E', 'W', 'E', 'W', 'N', 'S', 'NE', 'SW')), random.randint(want, want * 4))
        if len(c) < want: continue
        for a, b in zip(c, c[1:]): lay(a, b)
        back.append(c)
print('background', len(back))
W = {0: 3.4, 1: 2.2, 2: 1.6}
def d_of(cells):
    c = corners(cells); o = f'M{c[0][0]*S} {c[0][1]*S}'
    for a, b in zip(c, c[1:]):
        x, y = (b[0]-a[0])*S, (b[1]-a[1])*S
        o += f'v{y}' if not x else f'h{x}' if not y else f'l{x} {y}'
    return o
back_d = ''.join(d_of(c) for c in back)
ends = [(e[0]*S, e[1]*S) for c in back for e in (c[0], c[-1])]
via = ''.join(f'M{x} {y}h0' for x, y in ends)
backdrop = (f'<g stroke="#122A45"><path d="{back_d}" stroke-width="1.6"/><path d="{via}" stroke-width="8"/>'
            f'<path d="{via}" stroke="#050E1D" stroke-width="4"/></g>')
body = ''
for g in range(6):
    main, pale = C[g]; body += f'<g stroke="{main}">'
    for lv in (2, 1, 0):
        d = ''.join(d_of(c) for q, l, c in paths if q == g and l == lv)
        body += f'<path d="{d}" stroke-width="{W[lv]}"' + (' opacity=".75"' if lv == 2 else '') + '/>'
    rings = dots = squares = holes = big = ''
    for q, l, c in paths:
        if q != g: continue
        x, y = c[-1][0]*S, c[-1][1]*S
        if l == 0: big += f'M{x} {y}h0'; continue
        k = random.random()
        if k < .42: rings += f'M{x} {y}h0'
        elif k < .72: dots += f'M{x} {y}h0'
        else: squares += f'M{x-4} {y-4}h8v8h-8z'
    body += f'<path d="{rings}" stroke-width="11"/><path d="{rings}" stroke="#050E1D" stroke-width="6.4"/>'
    body += f'<path d="{dots}" stroke="{pale}" stroke-width="7"/><path d="{squares}" fill="{main}" stroke="none"/>'
    body += f'<path d="{big}" stroke-width="22"/><path d="{big}" stroke="#050E1D" stroke-width="15.4"/><path d="{big}" stroke="#fff" stroke-width="7"/></g>'
# The points light climbs: every corner is one of them, the rest shared out by length.
def pts(c):
    L = [max(abs(b[0]-a[0]), abs(b[1]-a[1])) * (1.414 if a[0] != b[0] and a[1] != b[1] else 1) for a, b in zip(c, c[1:])]
    n = [1] * len(L)
    while sum(n) < PER - 1: i = max(range(len(L)), key=lambda i: L[i] / n[i]); n[i] += 1
    o = [c[0]]
    for a, b, k in zip(c, c[1:], n): o += [(a[0] + (b[0]-a[0]) * j / k, a[1] + (b[1]-a[1]) * j / k) for j in range(1, k + 1)]
    return [(round(x * S, 1), round(y * S, 1)) for x, y in o]
pl = [p for c in limbs for p in pts(c)]
p = os.path.expanduser(sys.argv[1])
open(p, 'w').write("// Timak Tree's circuit tree, grown on a grid by tools/circuit.py.\n"
    "// Drawn in an 860 by 800 box. It holds no animation: tree-shader.ts moves it.\n"
    f'export const TREE_BODY = {json.dumps(body)}\n'
    '// The faint traces behind it, in the same box but reaching past it on every side.\n'
    f'export const TREE_BACK = {json.dumps(backdrop)}\n')
q = p.replace('tree-art.ts', 'tree-shader.ts'); s = open(q).read(); a, b = '// <limbs>\n', '// </limbs>'
s = s[:s.index(a) + len(a)] + 'const LIMBS = table([\n' + ''.join('  ' + ', '.join(f'[{x:g}, {y:g}]' for x, y in pl[k:k+10]) + ',\n' for k in range(0, len(pl), 10)) + '])\n' + s[s.index(b):]
open(q, 'w').write(s); print(len(body), '+', len(backdrop), 'characters', len(pl), 'points')
