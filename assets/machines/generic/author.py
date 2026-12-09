"""Model an editable two-port utility pump for Pipeline Viewer."""

import math
import sys
from pathlib import Path

DIRECTORY = Path(__file__).resolve().parent
sys.path.insert(0, str(DIRECTORY.parent))

from study import Study

s = Study('Generic')
center_z = 1.98
volute_profile = [
    (0.737, -0.46), (0.837, -0.36), (0.873, -0.24), (0.873, 0.27),
    (0.822, 0.43), (0.747, 0.57), (0.707, 0.61),
]


def volute_radius(y):
    """Radius of the volute at a Blender Y coordinate."""
    for (left, start), (right, end) in zip(volute_profile, volute_profile[1:]):
        if start <= -y <= end:
            return left + (right - left) * (-y - start) / (end - start)
    raise ValueError(f'No volute face at Y={y}')


def port_boss(side, sign):
    """A curved cast branch ending in the flat plane under a standard socket."""
    segments = 48
    angles = [i * math.tau / segments for i in range(segments)]
    vertices = []
    for radius, plane in [(0.376, None), (0.495, 0.870), (0.506, 0.880),
                          (0.506, 0.886), (0.498, 0.892), (0.279, 0.892),
                          (0.279, 0.846)]:
        for angle in angles:
            y = radius * math.cos(angle)
            z = 1.955 + radius * math.sin(angle)
            # The root follows the casting. Its embedded edge stays behind the visible transition.
            x = math.sqrt(volute_radius(y) ** 2 - (z - center_z) ** 2) - 0.023 if plane is None else plane
            vertices.append((sign * x, y, z))
    rows = len(vertices) // segments
    faces = []
    for row in range(rows):
        next_row = (row + 1) % rows
        for i in range(segments):
            step = (i + 1) % segments
            face = (row * segments + i, row * segments + step,
                    next_row * segments + step, next_row * segments + i)
            faces.append(face if sign > 0 else face[::-1])
    boss = s.mesh(f'PORT_BOSS_{side}', vertices, faces, s.ivory)
    for edge in boss.data.edges:
        left, right = (index // segments for index in edge.vertices)
        edge.use_edge_sharp = left == right and left >= 2


def top_saddle(name, x, y, width, depth, seat):
    """The foot tracks the casting arc while the equipment face stays planar."""
    steps = 8
    xs = [x - width / 2 + i * width / steps for i in range(steps + 1)]
    front, back = y - depth / 2, y + depth / 2
    outline = [(x_local, front) for x_local in xs] + [(x_local, back) for x_local in reversed(xs)]
    bottom = [(px, py, center_z + math.sqrt(volute_radius(py) ** 2 - px ** 2) - 0.022)
              for px, py in outline]
    top = [(px, py, seat) for px, py in outline]
    count = len(outline)
    faces = [tuple(reversed(range(count))), tuple(i + count for i in range(count))]
    faces.extend((i, (i + 1) % count, (i + 1) % count + count, i + count) for i in range(count))
    return s.mesh(name, bottom + top, faces, s.ivory, bevel=0.012)

# A low cast bed supports the pump body and the independent instrument panel.
for side, x in [('L', -0.91), ('R', 0.91)]:
    for end, y in [('FRONT', -0.77), ('REAR', 0.77)]:
        s.box(f'FOOT_{side}_{end}', (0.50, 0.20, 0.48), (x, y, 0.10), s.dark, 0.059)
s.box('PUMP_BED', (2.43, 0.46, 2.15), (0, 0, 0.31), s.teal, 0.11)
s.box('CONTROL_HOUSING', (1.87, 0.78, 1.65), (0, 0, 0.76), s.ivory, 0.15)
s.display((0, -0.96, 0.86), (1.51, 0.59))
for side, x in [('L', -0.58), ('R', 0.58)]:
    s.box(f'PUMP_SADDLE_{side}', (0.33, 0.44, 1.38), (x, 0.03, 1.225), s.dark, 0.074)
    s.cylinder(f'SADDLE_STUD_{side}', 0.045, 0.090, (x, 0.57, 1.45), s.brass,
               segments=12, bevel=0.007)

# The stepped volute is wide through the flange, and the rear motor is visibly bolted to it.
s.ring('VOLUTE_CASTING', volute_profile + [(0.584, 0.61), (0.584, -0.46)],
       (0, 0, center_z), s.ivory, axis='Y', segments=48)
port_boss('L', -1)
port_boss('R', 1)
s.ports()
s.cylinder('MOTOR_BACKPLATE', 0.670, 0.11, (0, 0.44, center_z), s.brass,
           axis='Y', bevel=0.018)
s.cylinder('MOTOR_CASING', 0.568, 0.79, (0, 0.59, center_z), s.teal,
           axis='Y', bevel=0.039)
for i in range(3):
    s.ring(f'MOTOR_COOLING_RING_{i + 1}',
           [(0.567, -0.034), (0.610, -0.025), (0.610, 0.025), (0.567, 0.034),
            (0.551, 0.034), (0.551, -0.034)],
           (0, 0.68 + i * 0.094, center_z), s.teal, axis='Y', segments=24)
s.cylinder('REAR_END_CAP', 0.539, 0.094, (0, 0.994, center_z), s.dark,
           axis='Y', bevel=0.031)
s.cylinder('REAR_AXLE_COVER', 0.190, 0.071, (0, 1.051, center_z), s.teal,
           axis='Y', bevel=0.027)

# The front ring surrounds a recessed cast backplate and exposed, captive rotor.
s.cylinder('IMPELLER_WELL', 0.637, 0.106, (0, -0.527, center_z), s.dark,
           axis='Y', bevel=0.031)
s.ring('IMPELLER_GUARD',
       [(0.716, -0.053), (0.750, -0.015), (0.750, 0.034), (0.707, 0.063),
        (0.640, 0.063), (0.619, 0.037), (0.619, -0.053)],
       (0, -0.605, center_z), s.teal, axis='Y', segments=40)
s.ring('IMPELLER_COLLAR',
       [(0.682, -0.013), (0.691, 0.003), (0.691, 0.032), (0.673, 0.044),
        (0.624, 0.044), (0.624, -0.013)],
       (0, -0.65, center_z), s.brass, axis='Y', segments=40)

rotor = s.empty('PIVOT_FLOW_ROTOR', (0, -0.65, center_z), s.root)
rotor['travel_axis'] = '-Y in Blender, +Z in Three.js'
rotor['angle_min_deg'] = 0
rotor['angle_max_deg'] = 360
s.cylinder('IMPELLER_HUB', 0.178, 0.161, (0, 0.005, 0), s.teal,
           axis='Y', parent=rotor, bevel=0.024)
s.cylinder('IMPELLER_CENTER_CAP', 0.099, 0.076, (0, -0.085, 0), s.brass,
           axis='Y', parent=rotor, bevel=0.026)
s.ring('IMPELLER_RIM',
       [(0.562, -0.047), (0.579, -0.027), (0.579, 0.030), (0.558, 0.047),
        (0.495, 0.047), (0.495, -0.047)], (0, 0, 0),
       s.steel, axis='Y', segments=32, parent=rotor)
for i in range(4):
    angle = math.radians(22.5 + i * 90)
    x, z = 0.322 * math.cos(angle), 0.322 * math.sin(angle)
    bar = s.box(f'IMPELLER_VANE_{i + 1}', (0.421, 0.132, 0.086), (x, 0, z),
                s.steel, 0.023, rotor)
    bar.rotation_euler.y = -angle

# Cast saddles rise from the curved housing to full flat lamp and primer seats.
primer_x, primer_y, primer_seat = 0.24, 0.02, 2.881
top_saddle('PRIMER_CAST_SADDLE', primer_x, primer_y, 0.46, 0.45, primer_seat)
s.cylinder('PRIMER_GASKET', 0.193, 0.037, (primer_x, primer_y, primer_seat + 0.014),
           s.dark, bevel=0.006)
s.cylinder('PRIMER_BODY', 0.165, 0.16, (primer_x, primer_y, 2.988), s.teal, bevel=0.021)
s.cylinder('PRIMER_STEM', 0.061, 0.16, (primer_x, primer_y, 3.110), s.brass,
           segments=16, bevel=0.01)
s.ring('PRIMER_HANDWHEEL',
       [(0.229, -0.04), (0.251, -0.022), (0.251, 0.024), (0.233, 0.04),
        (0.180, 0.04), (0.180, -0.04)],
       (primer_x, primer_y, 3.220), s.terracotta, segments=24)
for axis in range(2):
    spoke = s.box(f'HANDWHEEL_SPOKE_{axis + 1}', (0.394, 0.045, 0.047),
                  (primer_x, primer_y, 3.220), s.terracotta, 0.012)
    spoke.rotation_euler.z = math.pi / 2 * axis
lamp_x, lamp_y, lamp_seat = -0.36, 0.025, 2.870
top_saddle('LAMP_CAST_SADDLE', lamp_x, lamp_y, 0.42, 0.40, lamp_seat)
s.cylinder('LAMP_GASKET', 0.191, 0.032, (lamp_x, lamp_y, lamp_seat + 0.012), s.dark, bevel=0.005)
s.lamp((lamp_x, lamp_y, lamp_seat + 0.027))

s.export(DIRECTORY)
