"""Model an editable pneumatic rocket dispatch tower for Pipeline Viewer."""

import math
import sys
from pathlib import Path

DIRECTORY = Path(__file__).resolve().parent
sys.path.insert(0, str(DIRECTORY.parent))

from study import Study

s = Study('Release')
for x in (-0.78, 0.78):
    s.box(f'FOOT_{x}', (0.40, 0.23, 1.76), (x, 0, 0.115), s.dark, 0.055)
s.box('PLINTH', (2.32, 0.33, 2.00), (0, 0, 0.33), s.teal, 0.09)
s.box('LOWER_CABINET', (1.96, 0.96, 1.75), (0, 0, 0.94), s.ivory, 0.075)
s.box('MANIFOLD_CASE', (1.82, 0.97, 1.64), (0, 0, 1.89), s.teal, 0.06)
s.box('LAUNCH_DECK', (1.82, 0.16, 1.64), (0, 0, 2.40), s.ivory, 0.047)
s.ports()
s.display((0, -0.98, 1.03), (1.53, 0.60))
s.box('LAMP_LEDGE', (0.51, 0.15, 0.42), (0.61, -0.80, 2.22), s.teal, 0.044)
s.lamp((0.61, -0.88, 2.295))
for i in range(3):
    s.box(f'MANIFOLD_VENT_{i}', (0.81, 0.060, 0.055),
          (-0.20, -0.817, 1.76 + 0.11 * i), s.dark, 0.012)

# The offset mast leaves an open ascent path. The brass sleeve primes the tower.
s.box('MAST_FOOT', (0.55, 0.18, 0.52), (0.57, 0.42, 2.54), s.teal, 0.04)
s.box('MAST', (0.29, 1.50, 0.33), (0.58, 0.43, 3.33), s.teal, 0.066)
s.box('MAST_CROWN', (0.42, 0.18, 0.41), (0.58, 0.42, 4.12), s.ivory, 0.05)
for x in (0.48, 0.68):
    s.cylinder(f'PRIMING_GUIDE_{x}', 0.032, 1.38, (x, 0.21, 3.32),
               s.steel, segments=16)
s.box('PRIMING_GUIDE_UPPER', (0.32, 0.14, 0.27), (0.58, 0.25, 3.99), s.dark, 0.024)
s.box('PRIMING_GUIDE_LOWER', (0.32, 0.14, 0.27), (0.58, 0.25, 2.68), s.dark, 0.024)
priming = s.empty('PIVOT_RELEASE_PRIME', (0.58, 0.21, 3.03), s.root)
priming['stroke_m'] = 0.55
priming['travel_axis'] = '+Z in Blender, +Y in Three.js'
s.box('PRIMING_CARRIAGE', (0.31, 0.20, 0.21), (0, 0, 0), s.brass, 0.034, priming)
s.box('PRIMING_WITNESS', (0.14, 0.102, 0.047), (0, -0.11, 0), s.ivory, 0.015, priming)

# The cradle stays on the deck when the rocket leaves.
berth = (-0.23, -0.18)
s.cylinder('BERTH_FLANGE', 0.527, 0.105, (*berth, 2.52), s.teal, bevel=0.026)
s.ring('BRASS_CRADLE', [(0.48, 0), (0.45, 0.09), (0.34, 0.09), (0.30, 0)],
       (*berth, 2.56), s.brass)
s.cylinder('BERTH_WELL', 0.326, 0.055, (*berth, 2.58), s.dark, bevel=0.013)
rocket = s.empty('RELEASE_ROCKET', (*berth, 2.65), s.root)
rocket['launch_travel_m'] = 3.15
s.ring('ROCKET_COLLAR',
       [(0.21, 0), (0.23, 0.035), (0.23, 0.18), (0.27, 0.25), (0.18, 0.25), (0.17, 0)],
       (0, 0, 0), s.dark, parent=rocket)
s.ring('ROCKET_HULL',
       [(0.24, 0.19), (0.28, 0.27), (0.33, 0.52), (0.34, 0.83), (0.30, 1.13), (0.23, 1.40),
        (0.18, 1.40), (0.18, 0.20)], (0, 0, 0), s.ivory, segments=40, parent=rocket)
s.ring('ROCKET_NOSECONE',
       [(0.258, 1.31), (0.256, 1.34), (0.205, 1.50), (0.127, 1.67), (0.052, 1.76),
        (0.012, 1.79), (0.009, 1.76), (0.19, 1.31)],
       (0, 0, 0), s.terracotta, segments=40, parent=rocket)
s.cylinder('PORTHOLE_BEZEL', 0.147, 0.081, (0, -0.313, 0.89), s.brass,
           axis='Y', bevel=0.015, parent=rocket)
s.cylinder('PORTHOLE', 0.106, 0.065, (0, -0.342, 0.89), s.teal,
           axis='Y', bevel=0.019, parent=rocket)

for i in range(3):
    angle = math.radians(30 + 120 * i)
    profile = [(0.207, 0.11), (0.444, 0.11), (0.47, 0.21), (0.321, 0.47), (0.263, 0.59)]
    vertices = [(r * math.cos(angle) - w * math.sin(angle),
                 r * math.sin(angle) + w * math.cos(angle), z)
                for w in (-0.045, 0.045) for r, z in profile]
    faces = [(4, 3, 2, 1, 0), (5, 6, 7, 8, 9)]
    faces.extend((i, (i + 1) % 5, (i + 1) % 5 + 5, i + 5) for i in range(5))
    s.mesh(f'ROCKET_FIN_{i + 1}', vertices, faces, s.terracotta, bevel=0.017, parent=rocket)

s.export(DIRECTORY)
