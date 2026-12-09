"""Model an editable pneumatic dispatch tower for Pipeline Viewer."""

import math
import sys
from pathlib import Path

DIRECTORY = Path(__file__).resolve().parent
sys.path.insert(0, str(DIRECTORY.parent))

from study import Study

s = Study('Deploy')
glass = s.material('MAT_DISPATCH_GLASS', 'A4D9D0', 0.26, alpha=0.25)


def chamber_wall(name, start, end, mat, parent, thickness=0):
    """Make a cylindrical panel around the front or rear of the dispatch berth."""
    radius = 0.667
    bottom, top = 2.54, 3.61
    steps = 20
    angles = [math.radians(start + (end - start) * i / steps) for i in range(steps + 1)]
    layers = [(radius, bottom), (radius, top)]
    if thickness:
        layers.extend([(radius - thickness, top), (radius - thickness, bottom)])
    vertices = [(r * math.cos(angle), r * math.sin(angle), z)
                for r, z in layers for angle in angles]
    stride = steps + 1
    faces = []
    for row in range(len(layers) if thickness else 1):
        next_row = (row + 1) % len(layers)
        faces.extend((row * stride + i, row * stride + i + 1,
                      next_row * stride + i + 1, next_row * stride + i)
                     for i in range(steps))
    if thickness:
        faces.append(tuple(row * stride for row in range(len(layers))))
        faces.append(tuple(row * stride + steps for row in reversed(range(len(layers)))))
    return s.mesh(name, vertices, faces, mat, parent=parent)


# The cabinet and manifold register on separate, flat gasket faces.
for side, x in [('L', -0.84), ('R', 0.84)]:
    for end, y in [('FRONT', -0.73), ('REAR', 0.73)]:
        s.box(f'FOOT_{side}_{end}', (0.50, 0.23, 0.48), (x, y, 0.115), s.dark, 0.06)
s.box('PLINTH', (2.38, 0.36, 2.10), (0, 0, 0.31), s.teal, 0.10)
s.box('CABINET_FOOT_GASKET', (1.72, 0.06, 1.60), (0, 0.02, 0.515), s.dark, 0.012)
s.box('DISPATCH_CABINET', (1.80, 0.88, 1.71), (0, 0.02, 0.965), s.ivory, 0.054)
s.box('CABINET_HEEL', (1.64, 0.30, 0.12), (0, 0.89, 0.73), s.teal, 0.036)
for i in range(3):
    s.box(f'CABINET_REAR_VENT_{i + 1}', (0.86, 0.055, 0.055),
          (0, 0.943, 0.65 + i * 0.074), s.dark, 0.011)
s.box('MANIFOLD_GASKET', (1.75, 0.058, 1.57), (0, 0.025, 1.416), s.dark, 0.012)
s.box('MANIFOLD_CASE', (1.80, 1.055, 1.64), (0, 0.03, 1.9575), s.teal, 0.021)
for side, sign in [('L', -1), ('R', 1)]:
    s.cylinder(f'PORT_LANDING_{side}', 0.503, 0.027, (sign * 0.896, 0, 1.955),
               s.dark, axis='X', segments=40, bevel=0.005)
s.box('FRONT_SERVICE_PLATE', (1.12, 0.46, 0.093), (0, -0.80, 1.89), s.dark, 0.037)
s.box('FRONT_SERVICE_HANDLE', (0.45, 0.08, 0.11), (0, -0.864, 1.89), s.steel, 0.028)
s.ports()
s.display((0, -0.98, 1.02), (1.45, 0.59))

# The lamp stands on a cantilever with its full foot supported by the flat ledge.
bracket_profile = [(-0.769, 2.244), (-1.185, 2.411), (-1.185, 2.475), (-0.769, 2.475)]
bracket_vertices = [(x, y, z) for x in (-0.834, -0.386) for y, z in bracket_profile]
bracket_faces = [(0, 1, 2, 3), (7, 6, 5, 4)]
bracket_faces.extend((i, i + 4, (i + 1) % 4 + 4, (i + 1) % 4) for i in range(4))
s.mesh('LAMP_CANTILEVER', bracket_vertices, bracket_faces, s.dark, bevel=0.009)
s.lamp((-0.61, -0.980, 2.475))

# The transparent chamber is captured between a tapered manifold seat and a cap.
chamber = s.empty('CHAMBER_ASSEMBLY', (0, 0, 0.12), s.root)
s.cylinder('CHAMBER_PEDESTAL', 0.752, 0.058, (0, 0, 2.50), s.dark, bevel=0.009)
s.ring('CHAMBER_LOWER_COLLAR',
       [(0.737, 2.40), (0.747, 2.45), (0.692, 2.56), (0.590, 2.56), (0.590, 2.40)],
       (0, 0, 0), s.brass, parent=chamber)
s.cylinder('CHAMBER_FLOOR', 0.596, 0.105, (0, 0, 2.535), s.teal, parent=chamber, bevel=0.02)
chamber_wall('CHAMBER_REAR_SHROUD', -12, 192, s.teal, chamber, thickness=0.065)
chamber_wall('CHAMBER_FRONT_SIGHT_GLASS', 192, 348, glass, chamber)
for side, x in [('L', -0.640), ('R', 0.640)]:
    s.cylinder(f'GLASS_EDGE_POST_{side}', 0.047, 1.19, (x, -0.130, 3.077),
               s.dark, segments=16, parent=chamber)
    s.cylinder(f'CHAMBER_GUIDE_{side}', 0.035, 1.05, (x * 0.62, 0.20, 3.07),
               s.steel, segments=16, parent=chamber)

# The airlock shuttle can lift without reaching the roof or passing through the glass.
s.cylinder('SHUTTLE_GUIDE', 0.112, 0.94, (0, 0.10, 3.05), s.dark, segments=20, parent=chamber)
pivot = s.empty('PIVOT_DISPATCH_LIFT', (0, 0, 2.61), chamber)
pivot['stroke_m'] = 0.28
pivot['travel_axis'] = '+Z in Blender, +Y in Three.js'
s.box('SHUTTLE_CARRIAGE', (0.78, 0.115, 0.44), (0, 0.075, 0.084), s.dark, 0.033, pivot)
s.cylinder('SHUTTLE_CRADLE', 0.271, 0.109, (0, -0.10, 0.155), s.brass,
           parent=pivot, bevel=0.029)
s.cylinder('DISPATCH_CAPSULE_BODY', 0.213, 0.337, (0, -0.10, 0.350), s.ivory,
           parent=pivot, bevel=0.04)
s.ring('DISPATCH_CAPSULE_GRIP',
       [(0.219, -0.054), (0.229, -0.039), (0.229, 0.039), (0.219, 0.054),
        (0.203, 0.054), (0.203, -0.054)],
       (0, -0.10, 0.349), s.terracotta, segments=24, parent=pivot)
s.cylinder('DISPATCH_CAPSULE_CAP', 0.190, 0.078, (0, -0.10, 0.544), s.teal,
           parent=pivot, bevel=0.022)

s.ring('CHAMBER_UPPER_COLLAR',
       [(0.689, 3.58), (0.739, 3.61), (0.739, 3.70), (0.689, 3.74),
        (0.538, 3.74), (0.538, 3.58)], (0, 0, 0), s.brass, parent=chamber)
s.cylinder('UPPER_RETAINER', 0.61, 0.17, (0, 0, 3.72), s.dark, parent=chamber, bevel=0.04)
s.ring('DOME_SHELL',
       [(0.643, 3.69), (0.654, 3.73), (0.628, 3.82), (0.558, 3.91),
        (0.459, 3.964), (0.324, 4.00), (0.278, 4.00), (0.278, 3.69)],
       (0, 0, 0), s.ivory, parent=chamber)
s.cylinder('DOME_CROWN', 0.325, 0.075, (0, 0, 3.982), s.ivory, parent=chamber, bevel=0.027)

# The aerial rests on an isolated swivel above the chamber cap.
s.cylinder('AERIAL_SEAT', 0.160, 0.110, (0, 0, 4.048), s.teal, parent=chamber, bevel=0.024)
s.cylinder('AERIAL_SWIVEL', 0.124, 0.115, (0, 0, 4.142), s.brass, parent=chamber, bevel=0.016)
dish = s.empty('AERIAL_BRACKET', (0, 0, 4.186), chamber, yaw=-0.38)
dish.rotation_euler.x = 0.59
s.cylinder('DISH_BASE', 0.092, 0.132, (0, 0, 0.067), s.dark,
           parent=dish, bevel=0.016)
s.ring('DISH_REFLECTOR',
       [(0.052, 0.102), (0.172, 0.125), (0.261, 0.179), (0.346, 0.268),
        (0.349, 0.293), (0.323, 0.293), (0.245, 0.207), (0.155, 0.155),
        (0.052, 0.130)], (0, 0, 0), s.ivory, parent=dish)
s.cylinder('DISH_FEED_POST', 0.033, 0.275, (0, 0, 0.254), s.brass,
           parent=dish, segments=16, bevel=0.007)
s.cylinder('DISH_FEED_CAP', 0.062, 0.079, (0, 0, 0.413), s.terracotta,
           parent=dish, segments=16, bevel=0.023)

s.export(DIRECTORY)
