"""Model the Security inspection tunnel and export its Blender and GLB files."""

import math
import sys
from itertools import pairwise
from pathlib import Path

DIRECTORY = Path(__file__).resolve().parent
sys.path.insert(0, str(DIRECTORY.parent))

from study import Study


study = Study('Security')


def arch(width, base, spring, rise, segments=20):
    profile = [(-width, base)]
    for index in range(segments + 1):
        angle = math.pi * (1 - index / segments)
        profile.append((width * math.cos(angle), spring + rise * math.sin(angle)))
    profile.append((width, base))
    return profile


def extrude(name, outline, front, rear, material, bevel):
    count = len(outline)
    vertices = [(x, y, z) for y in (front, rear) for x, z in outline]
    faces = [tuple(reversed(range(count))), tuple(range(count, 2 * count))]
    for index in range(count):
        adjacent = (index + 1) % count
        faces.append((index, adjacent, count + adjacent, count + index))
    return study.mesh(name, vertices, faces, material, bevel)


def height_at(profile, x):
    for (left, low), (right, high) in pairwise(profile):
        if left <= x <= right:
            return low + (high - low) * (x - left) / (right - left)
    raise ValueError(f'Outside crown profile at x={x}')


def width_at(profile, z):
    positive = profile[len(profile) // 2:]
    for (inside, high), (outside, low) in pairwise(positive):
        if low <= z <= high:
            return outside + (inside - outside) * (z - low) / (high - low)
    raise ValueError(f'Outside tunnel profile at z={z}')


def slotted_crown(name, x_min, x_max, front, rear, lower, upper, material, bevel):
    samples = [x_min, *(x for x, _ in outer[1:-1] if x_min < x < x_max), x_max]
    top = [(x, height_at(outer[1:-1], x) + upper) for x in samples]
    bottom = [(x, height_at(outer[1:-1], x) + lower) for x in reversed(samples)]
    return extrude(name, top + bottom, front, rear, material, bevel)


def fitted_side_collar(name, sign, y, z, profile, material):
    """Revolve an X-axis collar with a back edge cut to the tunnel cheek."""
    steps = 24
    vertices = []
    for radius, plane in profile:
        for index in range(steps):
            angle = math.tau * index / steps
            height = z + radius * math.sin(angle)
            vertices.append((sign * plane(height), y + radius * math.cos(angle), height))
    faces = []
    for row in range(len(profile)):
        next_row = (row + 1) % len(profile)
        for i in range(steps):
            j = (i + 1) % steps
            face = (row * steps + i, row * steps + j,
                    next_row * steps + j, next_row * steps + i)
            faces.append(face if sign > 0 else face[::-1])
    return study.mesh(name, vertices, faces, material)


for index, (x, y) in enumerate([(-0.88, -0.69), (0.88, -0.69),
                                (-0.88, 0.69), (0.88, 0.69)], start=1):
    study.box(f'FOOT_{index}', (0.54, 0.23, 0.5), (x, y, 0.115), study.dark, 0.052)

study.box('LOWER_CASTING', (2.43, 0.43, 2.10), (0, 0, 0.36), study.teal, 0.12)
study.box('FEED_BED_PEDESTAL', (2.21, 0.56, 1.89), (0, 0, 0.72), study.ivory, 0.11)
study.box('INSTRUMENT_PEDESTAL', (1.69, 0.66, 0.21), (0, -0.83, 0.635), study.ivory, 0.075)
study.display((0, -1.11, 0.642), (1.44, 0.55))

outer = arch(0.94, 0.94, 1.67, 1.35)
inner = arch(0.74, 0.94, 1.52, 1.12)
extrude('TUNNEL_ENAMEL_CASTING', outer + inner[::-1], -0.65, 0.79, study.ivory, 0.042)
# Keep the opening shallow at the front and black behind the scanner.
lip_outer = arch(0.84, 0.98, 1.62, 1.17)
lip_inner = arch(0.726, 0.98, 1.52, 1.08)
extrude('TUNNEL_LIP', lip_outer + lip_inner[::-1], -0.75, -0.63, study.teal, 0.021)
back = arch(0.79, 0.95, 1.58, 1.18)
extrude('TUNNEL_REAR_CASTING', back, 0.70, 0.89, study.dark, 0.04)

study.ports()
for side, sign in [('L', -1), ('R', 1)]:
    cheek = lambda z: width_at(outer, z) - 0.008
    fitted_side_collar(f'TUNNEL_PORT_SADDLE_{side}', sign, 0, 1.955,
                       [(0.484, cheek), (0.472, lambda _: 0.941),
                        (0.304, lambda _: 0.941), (0.304, cheek)], study.teal)
    study.box(f'PORT_{side}_SERVICE_COVER', (0.05, 0.24, 0.59),
              (sign * 0.957, 0, 1.27), study.teal, 0.014)
    study.box(f'PORT_{side}_SERVICE_TAB', (0.021, 0.046, 0.24),
              (sign * 0.985, 0, 1.27), study.steel, 0.007)

study.box('ROLLER_BED', (1.55, 0.27, 1.36), (0, -0.11, 1.18), study.dark, 0.068)
for index in range(7):
    study.cylinder(f'ROLLER_{index + 1}', 0.081, 1.05, (-0.60 + index * 0.20, -0.112, 1.345),
                   study.steel, axis='Y', segments=16, bevel=0.012)
for end, y in [('FRONT', -0.68), ('REAR', 0.47)]:
    study.box(f'{end}_ROLLER_RAIL', (1.48, 0.16, 0.13), (0, y, 1.34), study.teal, 0.035)
    study.box(f'{end}_ROLLER_RAIL_INSERT', (0.94, 0.043, 0.025), (0, y - 0.073, 1.358),
              study.brass, 0.013)

# The upper scan carriage rides two rails anchored in the tunnel side cheeks.
for end, y in [('FRONT', -0.37), ('REAR', 0.27)]:
    study.cylinder(f'{end}_SCAN_RAIL', 0.054, 1.37, (0, y, 2.237),
                   study.steel, axis='X', segments=16)
    for side, sign in [('L', -1), ('R', 1)]:
        cheek = lambda z: width_at(inner, z) + 0.012
        fitted_side_collar(f'{end}_SCAN_RAIL_MOUNT_{side}', sign, y, 2.237,
                           [(0.092, lambda _: 0.479), (0.108, cheek),
                            (0.051, cheek), (0.051, lambda _: 0.479)], study.teal)

scanner = study.empty('PIVOT_SCAN', (0.14, -0.05, 2.237), study.root)
scanner['travel_axis'] = '-X in Blender and Three.js'
scanner['stroke_m'] = 0.32
for end, y in [('FRONT', -0.32), ('REAR', 0.32)]:
    study.cylinder(f'{end}_SCAN_SLEEVE', 0.103, 0.40, (0, y, 0), study.brass,
                   axis='X', segments=20, parent=scanner, bevel=0.019)
study.box('SCAN_CARRIAGE', (0.48, 0.21, 0.76), (0, 0, -0.047), study.teal, 0.048, scanner)
study.box('SCAN_HEAD', (0.33, 0.15, 0.67), (0, 0, -0.187), study.dark, 0.047, scanner)
optic = study.material('MAT_SCANNER_OPTIC', '91C5B7', 0.28)
study.box('OPTICAL_SLIT', (0.13, 0.022, 0.53), (0, 0, -0.267), optic, 0.009, scanner)
study.box('FRONT_OPTIC_WITNESS', (0.105, 0.053, 0.028),
          (0, -0.398, -0.05), optic, 0.012, scanner)

study.cylinder('INSPECTION_CAPSULE', 0.149, 0.53, (0, -0.14, 1.567),
               study.terracotta, axis='X', bevel=0.034)
for index, x in enumerate((-0.206, 0.206), start=1):
    study.cylinder(f'CAPSULE_BAND_{index}', 0.151, 0.082, (x, -0.14, 1.567),
                   study.ivory, axis='X', bevel=0.012)

# The stamped vent follows the same arch profile as the enamel casting.
slotted_crown('CROWN_COOLING_PLATE', -0.545, 0.145, 0.035, 0.545, -0.008, 0.040,
              study.teal, 0.012)
for index in range(3):
    y = 0.152 + index * 0.116
    slotted_crown(f'CROWN_VENT_{index + 1}', -0.462, 0.063, y, y + 0.040,
                  0.035, 0.050, study.dark, 0.005)

# The bracket's underside is cut to the arch while its lens seat is level.
lamp_x, lamp_y, lamp_top = 0.27, -0.32, 3.032
lamp_steps = 24
lamp_vertices = []
for radius, lift in [(0.167, -0.005), (0.164, 0.014), (0.141, None)]:
    for index in range(lamp_steps):
        angle = math.tau * index / lamp_steps
        x = lamp_x + radius * math.cos(angle)
        y = lamp_y + radius * math.sin(angle)
        z = lamp_top if lift is None else height_at(outer[1:-1], x) + lift
        lamp_vertices.append((x, y, z))
lamp_faces = [tuple(reversed(range(lamp_steps)))]
for row in range(2):
    for i in range(lamp_steps):
        j = (i + 1) % lamp_steps
        lamp_faces.append((row * lamp_steps + i, row * lamp_steps + j,
                           (row + 1) * lamp_steps + j, (row + 1) * lamp_steps + i))
lamp_faces.append(tuple(range(2 * lamp_steps, 3 * lamp_steps)))
lamp_seat = study.mesh('LAMP_MOUNT', lamp_vertices, lamp_faces, study.brass)
lamp_seat.data.polygons[-1].use_smooth = False
study.cylinder('STATUS_LAMP', 0.112, 0.151, (lamp_x, lamp_y, lamp_top + 0.071),
               study.lens, bevel=0.022)
study.box('REAR_SERVICE_LID', (0.89, 0.53, 0.12), (0, 0.89, 1.70), study.teal, 0.062)
for index in range(3):
    study.box(f'REAR_VENT_{index + 1}', (0.58, 0.035, 0.034),
              (0, 0.955, 1.58 + index * 0.113), study.dark, 0.010)

study.export(DIRECTORY)
