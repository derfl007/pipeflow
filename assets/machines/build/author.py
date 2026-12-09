"""Rebuild the editable Build press and its uncompressed glTF export."""

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from study import Study


DIRECTORY = Path(__file__).resolve().parent
RAM_STROKE = 0.55
study = Study('Build')
root = study.root
box, cylinder, empty, ring = study.box, study.cylinder, study.empty, study.ring
ivory, teal, dark, brass = study.ivory, study.teal, study.dark, study.brass
steel, terracotta = study.steel, study.terracotta


def extruded_outline(name, outline, front, rear, mat, bevel):
    size = len(outline)
    vertices = [(x, y, z) for y in (front, rear) for x, z in outline]
    faces = [tuple(reversed(range(size))), tuple(range(size, size * 2))]
    faces.extend((i, (i + 1) % size, size + (i + 1) % size, size + i) for i in range(size))
    return study.mesh(name, vertices, faces, mat, bevel)


def arch(width, base, top, radius):
    half = width / 2
    points = [(-half, base)]
    for cx, start in [(-half + radius, 180), (half - radius, 90)]:
        for step in range(7):
            angle = math.radians(start - step * 15)
            points.append((cx + radius * math.cos(angle), top - radius + radius * math.sin(angle)))
    points.append((half, base))
    return points


# Four feet leave a visible gap between the casting and the scene's stone pad.
for x in (-0.89, 0.89):
    for y in (-0.77, 0.77):
        corner = f'{"L" if x < 0 else "R"}_{"FRONT" if y < 0 else "REAR"}'
        box(f'FOOT_{corner}', (0.50, 0.24, 0.51), (x, y, 0.12), dark, 0.055)
box('LOWER_CASTING', (2.43, 0.44, 2.15), (0, 0, 0.35), teal, 0.11)
box('BED_CASTING', (2.19, 0.21, 1.97), (0, 0, 0.60), ivory, 0.06)
box('SERVICE_DRAWER', (1.11, 0.24, 0.09), (0, -1.06, 0.36), dark, 0.045)
box('SERVICE_DRAWER_PULL', (0.50, 0.08, 0.09), (0, -1.12, 0.37), steel, 0.025)

# The side cheeks and roof make one open-front casting with a nested bay lip.
housing_width, housing_base, housing_top, housing_radius = (1.84, 0.66, 2.99, 0.39)
outer = arch(housing_width, housing_base, housing_top, housing_radius)
inner = arch(1.35, 0.66, 2.68, 0.20)
extruded_outline('OPEN_PRESS_HOUSING', outer + inner[::-1], -0.75, 0.79, ivory, 0.057)
lip_outer = arch(1.53, 0.69, 2.76, 0.31)
lip_inner = arch(1.36, 0.69, 2.64, 0.22)
extruded_outline('BAY_LIP', lip_outer + lip_inner[::-1], -0.80, -0.72, teal, 0.021)
# Offset the casting profile so the rear cover shares both corner centers.
rear_inset = 0.08
rear_outline = arch(housing_width - 2 * rear_inset, housing_base + rear_inset,
                    housing_top - rear_inset, housing_radius - rear_inset)
extruded_outline('REAR_BULKHEAD', rear_outline, 0.585, 0.895, teal, 0.028)
box('REAR_ACCESS_PANEL', (1.19, 1.36, 0.09), (0, 0.91, 1.70), dark, 0.065)
for step in range(4):
    box(f'REAR_VENT_{step + 1}', (0.68, 0.062, 0.038), (0, 0.97, 1.80 + 0.13 * step), steel, 0.018)

# The tooling stays behind the bay opening throughout the ram stroke.
box('TOOL_BED', (1.31, 0.18, 1.17), (0, -0.22, 0.77), dark, 0.045)
box('ANVIL', (0.93, 0.10, 0.78), (0, -0.23, 0.89), steel, 0.024)
box('WORKPIECE', (0.47, 0.12, 0.38), (0, -0.23, 1.0), terracotta, 0.032)
cylinder('ACTUATOR_BARREL', 0.34, 0.54, (0, -0.23, 2.54), teal)
cylinder('ACTUATOR_BUSHING', 0.235, 0.10, (0, -0.23, 2.25), brass)
ram_y = -0.23
guide_y = 0.11
guide_radius = 0.054
ram_head_z = -0.49
ram = empty('PIVOT_RAM', (0, ram_y, 2.25), root)
ram['stroke_m'] = RAM_STROKE
ram['travel_axis'] = '-Z in Blender, -Y in Three.js'
cylinder('RAM_SHAFT', 0.122, 1.13, (0, 0, 0.085), steel, parent=ram)
box('RAM_HEAD', (0.85, 0.18, 0.64), (0, 0, ram_head_z), teal, 0.05, ram)
box('RAM_DIE', (0.58, 0.06, 0.45), (0, 0, -0.606), brass, 0.02, ram)
box('UPPER_GUIDE_SUPPORT', (1.29, 0.19, 0.26), (0, guide_y, 2.52), teal, 0.041)
box('RAM_CROSSHEAD', (0.944, 0.16, 0.20), (0, guide_y - ram_y, ram_head_z), teal, 0.034, ram)

for x in (-0.54, 0.54):
    side = 'L' if x < 0 else 'R'
    cylinder(f'GUIDE_RAIL_{side}', guide_radius, 1.66, (x, guide_y, 1.718), steel, segments=20)
    cylinder(f'GUIDE_LOWER_MOUNT_{side}', 0.106, 0.16, (x, guide_y, 0.925), dark, segments=20)
    cylinder(f'GUIDE_UPPER_MOUNT_{side}', 0.098, 0.11, (x, guide_y, 2.432), dark, segments=20)
    bore = guide_radius + 0.003
    ring(f'RAM_GUIDE_SLEEVE_{side}',
         [(0.088, -0.114), (0.108, -0.094), (0.108, 0.094), (0.088, 0.114),
          (bore, 0.114), (bore, -0.114)],
         (x, guide_y - ram_y, ram_head_z), brass, segments=20, parent=ram)

study.ports()
for direction, port_name in [(-1, 'IN'), (1, 'OUT')]:
    box(f'SIDE_{port_name}_INSPECTION_COVER', (0.06, 0.35, 0.80),
        (direction * 0.918, 0, 1.14), teal, 0.029)
    for step in range(2):
        box(f'SIDE_{port_name}_VENT_{step + 1}', (0.018, 0.049, 0.56),
            (direction * 0.949, 0, 1.10 + step * 0.093), dark, 0.008)

# Two mounting feet carry a cast saddle under the instrument head.
for side, y in [('FRONT', -0.43), ('REAR', 0.43)]:
    box(f'HEAD_MOUNT_FOOT_{side}', (1.23, 0.12, 0.30), (0, y, 3.0), dark, 0.028)
    for x, corner in [(-0.704, 'L'), (0.704, 'R')]:
        cylinder(f'HEAD_MOUNT_PIN_{side}_{corner}', 0.028, 0.036,
                 (x, y, 3.072), brass, 'X', segments=12, bevel=0.005)
box('HEAD_MOUNT_SADDLE', (1.42, 0.125, 1.26), (0, 0.02, 3.095), teal, 0.03)

box('INSTRUMENT_HOUSING', (2.12, 0.93, 1.56), (0, -0.035, 3.565), ivory, 0.15)
study.display((0, -0.972, 3.58))
box('MOTOR_COWL', (0.96, 0.21, 0.68), (-0.29, 0.22, 4.07), teal, 0.085)
for step in range(3):
    box(f'COWL_VENT_{step + 1}', (0.53, 0.045, 0.045),
        (-0.29, 0.06 + step * 0.15, 4.174), dark, 0.016)
study.lamp((0.67, -0.49, 4.0))
study.export(DIRECTORY)
