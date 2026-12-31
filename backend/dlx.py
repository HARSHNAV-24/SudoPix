"""Sudoku as exact cover, solved by Knuth's Algorithm X with Dancing Links.
324 columns (cell, row-digit, column-digit, box-digit), 729 candidate rows of 4 nodes."""

class Node:
    def __init__(self, col=None, row=None):
        self.L = self.R = self.U = self.D = self
        self.col, self.row, self.size = col or self, row, 0

def _build():
    root = Node()
    cols = [Node() for _ in range(324)]
    for c in cols:                       # link headers into a circular list
        c.L, c.R = root.L, root
        root.L.R = root.L = c
    rows = {}
    for r in range(9):
        for c in range(9):
            for d in range(9):
                box = r // 3 * 3 + c // 3
                nodes = []
                for i in (r*9+c, 81+r*9+d, 162+c*9+d, 243+box*9+d):
                    n = Node(cols[i], (r, c, d+1))
                    n.U, n.D = cols[i].U, cols[i]
                    cols[i].U.D = cols[i].U = n
                    cols[i].size += 1
                    nodes.append(n)
                for i, n in enumerate(nodes):
                    n.L, n.R = nodes[i-1], nodes[(i+1) % 4]
                rows[r, c, d+1] = nodes[0]
    return root, rows

def _cover(c):
    c.R.L, c.L.R = c.L, c.R
    i = c.D
    while i is not c:
        j = i.R
        while j is not i:
            j.D.U, j.U.D = j.U, j.D
            j.col.size -= 1
            j = j.R
        i = i.D

def _uncover(c):                          # exact reverse order of _cover
    i = c.U
    while i is not c:
        j = i.L
        while j is not i:
            j.col.size += 1
            j.D.U = j.U.D = j
            j = j.L
        i = i.U
    c.R.L = c.L.R = c

def _search(root, chosen, found, limit):
    if root.R is root:
        found.append(list(chosen))
        return
    best, c = root.R, root.R.R            # minimum-column heuristic
    while c is not root:
        if c.size < best.size:
            best = c
        c = c.R
    if best.size == 0:
        return
    _cover(best)
    row = best.D
    while row is not best and len(found) < limit:
        chosen.append(row.row)
        j = row.R
        while j is not row:
            _cover(j.col)
            j = j.R
        _search(root, chosen, found, limit)
        j = row.L
        while j is not row:
            _uncover(j.col)
            j = j.L
        chosen.pop()
        row = row.D
    _uncover(best)

def conflicts(grid):
    """Cells whose given digit repeats in a row, column or box."""
    given = [(r, c, grid[r][c]) for r in range(9) for c in range(9) if grid[r][c]]
    return sorted({(r, c) for r, c, v in given for s, t, w in given
                   if (r, c) != (s, t) and v == w and (r == s or c == t or (r//3, c//3) == (s//3, t//3))})

def solve(grid, limit=2):
    """Return up to `limit` solutions: [] none, 1 unique, 2 multiple. Givens are never changed."""
    if conflicts(grid):
        return []
    root, rows = _build()
    given = []
    for r in range(9):
        for c in range(9):
            if grid[r][c]:
                n = rows[r, c, grid[r][c]]
                for _ in range(4):
                    _cover(n.col)
                    n = n.R
                given.append((r, c, grid[r][c]))
    found = []
    _search(root, [], found, limit)
    out = []
    for sol in found:
        g = [[0]*9 for _ in range(9)]
        for r, c, v in given + sol:
            g[r][c] = v
        out.append(g)
    return out
