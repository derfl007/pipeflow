"""Model the Publish distribution cabinet and export its Blender and GLB files."""

import math
import sys
from pathlib import Path

DIRECTORY = Path(__file__).resolve().parent
sys.path.insert(0, str(DIRECTORY.parent))

from study import Study


study = Study('Publish')
sage = study.material('MAT_PUBLISH_SAGE_CAPSULE', '70948B', 0.52, 0.09)
ochre = study.material('MAT_PUBLISH_OCHRE_CAPSULE', 'BE9B60', 0.54, 0.08)
shadow_teal = study.material('MAT_PUBLISH_SHELF_LINER', '3A6862', 0.72)


def distribution_housing():
    """Make one closed casting around the open shelf area and stepped back."""
    xs = (-0.932, -0.894, -0.767, -0.017, 0.767, 0.894, 0.932)
    ys = (-0.705, -0.10, 0.828)
    zs = (1.120, 1.61, 2.526, 3.151, 3.706)
    cells = {(x, y, 0) for x in range(6) for y in range(2)}
    cells.update((x, 1, 1) for x in range(6))
    cells.update((x, 0, 1) for x in (0, 1, 4, 5))
    cells.update((x, 1, 2) for x in range(1, 5))
    cells.update((x, 1, 3) for x in (1, 2))
    sides = [
        ((-1, 0, 0), ((0, 0, 0), (0, 0, 1), (0, 1, 1), (0, 1, 0))),
        ((1, 0, 0), ((1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1))),
        ((0, -1, 0), ((0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1))),
        ((0, 1, 0), ((0, 1, 0), (0, 1, 1), (1, 1, 1), (1, 1, 0))),
        ((0, 0, -1), ((0, 0, 0), (0, 1, 0), (1, 1, 0), (1, 0, 0))),
        ((0, 0, 1), ((0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1))),
    ]
    vertices = {}
    faces = []
    for x, y, z in sorted(cells):
        for (dx, dy, dz), corners in sides:
            if (x + dx, y + dy, z + dz) in cells:
                continue
            faces.append(tuple(vertices.setdefault((xs[x + i], ys[y + j], zs[z + k]), len(vertices))
                               for i, j, k in corners))
    study.mesh('DISTRIBUTION_HOUSING', list(vertices), faces, study.teal, 0.027)


# The low instrument console and its runners anchor the asymmetric magazine.
study.box('LOWER_SKID', (2.31, 0.20, 1.94), (0, 0, 0.10), study.dark, 0.084)
study.box('CONSOLE_CASTING', (2.21, 0.92, 1.89), (0, 0, 0.59), study.ivory, 0.117)
study.box('CONSOLE_FRONT_APRON', (1.84, 0.79, 0.27), (0, -0.886, 0.59), study.teal, 0.09)
study.display((0, -1.13, 0.59), (1.57, 0.60))
study.box('CONSOLE_TOP_FLANGE', (2.24, 0.145, 1.84), (0, 0, 1.05), study.teal, 0.031)

# Both pneumatic ports seat against the same casting behind the front selector.
distribution_housing()
study.ports()
study.box('DIVERTER_PANEL', (1.52, 0.40, 0.044), (0, -0.717, 1.36), shadow_teal, 0.029)
study.cylinder('DIVERTER_BEARING', 0.207, 0.092, (0, -0.748, 1.36), study.dark,
               axis='Y', segments=28, bevel=0.024)
selector = study.empty('PIVOT_DIVERTER', (0, -0.807, 1.36), study.root)
selector['travel_axis'] = '-Y in Blender, +Z in Three.js'
selector['travel_angle_degrees'] = 120.0
study.cylinder('DIVERTER_HUB', 0.085, 0.101, (0, -0.005, 0), study.steel,
               axis='Y', segments=20, parent=selector)
study.ring('DIVERTER_HANDWHEEL', [(0.157, -0.021), (0.176, -0.012), (0.176, 0.012),
                                 (0.157, 0.021), (0.121, 0.021), (0.121, -0.021)],
           (0, -0.026, 0), study.brass, axis='Y', segments=28, parent=selector)
for index in range(3):
    angle = math.tau * index / 3
    spoke = study.box(f'DIVERTER_SPOKE_{index + 1}', (0.043, 0.072, 0.034),
                      (math.sin(angle) * 0.105, -0.027, math.cos(angle) * 0.105),
                      study.brass, 0.011, selector)
    spoke.rotation_euler.y = angle

# Five open shelves sit in two columns. Each cap seats in a contrasting trim
# collar and the shelves fasten into the cream posts and the teal back.
study.box('RACK_OUTER_POST_L', (0.14, 2.102, 0.665), (-0.817, -0.382, 2.657),
          study.ivory, 0.027)
study.box('RACK_CENTRAL_POST', (0.15, 2.102, 0.665), (0, -0.382, 2.657),
          study.ivory, 0.027)
study.box('RACK_OUTER_POST_R', (0.14, 1.547, 0.665), (0.817, -0.382, 2.3795),
          study.ivory, 0.027)

for label, x, top in [('TALL', -0.438, 3.706), ('SHORT', 0.438, 3.151)]:
    study.box(f'{label}_MAGAZINE_CAP_SEAT', (1.04, 0.088, 1.45), (x, 0.10, top + 0.040),
              study.teal, 0.026)
    study.box(f'{label}_MAGAZINE_CAP', (1.03, 0.24, 1.43), (x, 0.10, top + 0.202),
              study.ivory, 0.068)
    for pair, sign in [('L', -1), ('R', 1)]:
        study.cylinder(f'{label}_CAP_FASTENER_{pair}', 0.028, 0.023,
                       (x + sign * 0.331, -0.627, top + 0.040), study.brass, axis='Y',
                       segments=14, bevel=0.007)
study.lamp((0.55, -0.37, 3.47))

shelves = [
    ('TALL_LOWER', -0.43, 1.682, sage),
    ('TALL_MIDDLE', -0.43, 2.338, study.terracotta),
    ('TALL_UPPER', -0.43, 2.994, ochre),
    ('SHORT_LOWER', 0.43, 1.682, None),
    ('SHORT_UPPER', 0.43, 2.338, sage),
]
for name, x, height, capsule_material in shelves:
    study.box(f'{name}_SHELF', (0.77, 0.146, 0.64), (x, -0.39, height), study.dark, 0.027)
    study.box(f'{name}_LIP', (0.67, 0.064, 0.042), (x, -0.72, height + 0.034),
              study.teal, 0.010)
    study.box(f'{name}_CRADLE', (0.58, 0.057, 0.31), (x, -0.406, height + 0.093),
              study.steel, 0.024)
    if capsule_material is None:
        continue
    capsule_z = height + 0.257
    study.cylinder(f'{name}_CAPSULE', 0.14, 0.51, (x, -0.422, capsule_z),
                   capsule_material, axis='X', segments=24, bevel=0.038)
    for side, sign in [('L', -1), ('R', 1)]:
        study.cylinder(f'{name}_CAPSULE_END_{side}', 0.134, 0.073,
                       (x + sign * 0.225, -0.422, capsule_z), study.ivory,
                       axis='X', segments=20, bevel=0.019)
    study.box(f'{name}_CAPSULE_CLIP', (0.126, 0.053, 0.056),
              (x, -0.554, capsule_z), study.brass, 0.019)

study.box('REAR_TECHNICIAN_DOOR', (0.92, 0.98, 0.097), (0, 0.866, 1.64),
          study.dark, 0.071)
study.box('REAR_TECHNICIAN_PULL', (0.39, 0.065, 0.077), (0, 0.936, 1.63),
          study.steel, 0.024)
study.export(DIRECTORY)
