"""Model the Package carton sealer and export its Blender and GLB files."""

import math
import sys
from pathlib import Path

DIRECTORY = Path(__file__).resolve().parent
sys.path.insert(0, str(DIRECTORY.parent))

from study import PORT_HEIGHT, Study


study = Study('Package')
kraft = study.material('MAT_PACKAGE_KRAFT', 'C78E58', 0.86)
tape = study.material('MAT_PACKAGE_TAPE', 'DEC599', 0.68)
carton_seam = study.material('MAT_PACKAGE_SCORE', '9D663C', 0.86)

# Low cabinet and apron put the carton and sealing drive above the display.
for side, sign in [('L', -1), ('R', 1)]:
    study.box(f'BASE_RUNNER_{side}', (0.32, 0.20, 1.72),
              (sign * 0.96, 0, 0.10), study.dark, 0.06)
study.box('LOWER_ENAMEL_CABINET', (2.43, 0.84, 2.02), (0, 0, 0.55), study.teal, 0.13)
study.box('INSTRUMENT_APRON', (1.91, 0.73, 0.20), (0, -0.91, 0.57), study.ivory, 0.10)
study.display((0, -1.11, 0.57), (1.56, 0.59))
study.box('ROLLER_BED_SADDLE', (2.13, 0.22, 1.84), (0, 0, 1.01), study.ivory, 0.073)

for side, sign in [('L', -1), ('R', 1)]:
    study.box(f'PORT_END_CASTING_{side}', (0.28, 1.10, 1.65),
              (sign * 0.79, 0, PORT_HEIGHT), study.ivory, 0.041)
    study.box(f'PORT_END_FOOT_{side}', (0.29, 0.292, 1.65),
              (sign * 0.79, 0, 1.26), study.teal, 0.026)
study.ports()
study.box('REAR_SERVICE_WALL', (1.39, 1.40, 0.29), (0, 0.67, 1.81), study.teal, 0.033)
study.box('REAR_SERVICE_PANEL', (0.98, 0.69, 0.054), (0, 0.824, 1.84), study.dark, 0.027)
for index in range(3):
    study.box(f'REAR_SERVICE_VENT_{index + 1}', (0.66, 0.051, 0.037),
              (0, 0.851, 1.70 + index * 0.135), study.steel, 0.013)

# The roller ends seat into the bed rails. The carton rests across three rollers.
study.box('CONVEYOR_TRAY', (1.47, 0.115, 1.22), (0, -0.11, 1.17), study.dark, 0.039)
for name, y in [('FRONT', -0.71), ('REAR', 0.49)]:
    study.box(f'CONVEYOR_{name}_RAIL', (1.45, 0.145, 0.10),
              (0, y, 1.225), study.teal, 0.028)
for index in range(7):
    x = (index - 3) * 0.198
    study.cylinder(f'ROLLER_{index + 1}', 0.074, 1.17, (x, -0.11, 1.25),
                   study.steel, axis='Y', segments=16, bevel=0.01)

carton_x, carton_y = -0.165, -0.255
study.box('KRAFT_CARTON', (0.74, 0.48, 0.60), (carton_x, carton_y, 1.563),
          kraft, 0.025)
study.box('CARTON_FLAP_SCORE', (0.019, 0.395, 0.014), (carton_x - 0.22, -0.559, 1.56),
          carton_seam, 0.004)
study.box('CARTON_TAPE_TOP', (0.103, 0.009, 0.59), (carton_x + 0.075, carton_y, 1.805),
          tape, 0.003)
study.box('CARTON_TAPE_FOLD', (0.103, 0.135, 0.012), (carton_x + 0.075, -0.553, 1.736),
          tape, 0.004)

# A shallow bridge lands on both end castings and carries the sealing arm.
study.box('SEALER_MOUNTING_BRIDGE', (1.81, 0.112, 1.54), (0, 0.01, 2.555), study.dark, 0.024)
study.box('SEALER_ENAMEL_HOOD', (1.88, 0.30, 1.56), (0, 0.01, 2.758), study.ivory, 0.087)
study.lamp((0.63, -0.34, 2.906))
study.box('APPLICATOR_BEARING_BLOCK', (0.29, 0.324, 0.39),
          (0.12, -0.25, 2.349), study.teal, 0.031)
arm = study.box('APPLICATOR_ARM', (0.135, 0.48, 0.17), (0.015, -0.26, 2.088),
                study.teal, 0.039)
arm.rotation_euler.y = math.radians(26)
study.cylinder('CARTON_PRESSURE_WHEEL', 0.095, 0.179, (-0.09, -0.26, 1.906),
               study.dark, axis='Y', segments=20, bevel=0.02)
study.cylinder('PRESSURE_WHEEL_HUB', 0.040, 0.204, (-0.09, -0.26, 1.906),
               study.brass, axis='Y', segments=16, bevel=0.007)

# Two rails guide the complete reel carriage across the hood.
for name, y in [('FRONT', -0.168), ('REAR', 0.328)]:
    study.box(f'REEL_{name}_RAIL', (1.22, 0.09, 0.116), (-0.30, y, 2.938),
              study.dark, 0.015)
    for side, x in [('L', -0.875), ('R', 0.275)]:
        study.box(f'REEL_{name}_{side}_STOP', (0.083, 0.13, 0.152), (x, y, 2.963),
                  study.brass, 0.014)

spool = study.empty('PIVOT_TAPE_ROLL', (-0.56, 0.07, 3.287), study.root)
spool['travel_axis'] = '+X in Blender and Three.js'
spool['stroke_m'] = 0.52
study.box('TAPE_ROLL_CARRIAGE', (0.46, 0.060, 0.59), (0, 0.01, -0.279),
          study.teal, 0.018, spool)
for name, y in [('FRONT', -0.168), ('REAR', 0.328)]:
    study.box(f'TAPE_ROLL_{name}_BEARING', (0.29, 0.31, 0.082), (0, y - 0.07, -0.11),
              study.teal, 0.035, spool)
    for side, sign in [('L', -1), ('R', 1)]:
        study.cylinder(f'TAPE_ROLL_{name}_{side}_FASTENER', 0.027, 0.019,
                       (sign * 0.18, y - 0.07, -0.241), study.brass,
                       segments=14, parent=spool, bevel=0.004)
study.cylinder('TAPE_ROLL_AXLE', 0.054, 0.66, (0, 0, 0),
               study.steel, axis='Y', segments=16, parent=spool, bevel=0.009)
study.ring('KRAFT_TAPE_REEL', [(0.235, -0.163), (0.257, -0.142), (0.257, 0.142),
                               (0.235, 0.163), (0.104, 0.163), (0.104, -0.163)],
           (0, 0, 0), tape, axis='Y', segments=32, parent=spool)
for name, y in [('FRONT', -0.17), ('REAR', 0.17)]:
    study.ring(f'TAPE_REEL_{name}_FLANGE', [(0.261, -0.018), (0.269, -0.008),
                                         (0.269, 0.008), (0.261, 0.018),
                                         (0.098, 0.018), (0.098, -0.018)],
               (0, y, 0), study.brass, axis='Y', segments=32, parent=spool)
study.cylinder('TAPE_REEL_HUB', 0.12, 0.42, (0, 0, 0), study.dark,
               axis='Y', segments=24, parent=spool)
study.export(DIRECTORY)
