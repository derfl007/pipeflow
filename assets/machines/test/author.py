"""Model the Test observatory and export its Blender and GLB files."""

import math
import sys
from itertools import pairwise
from pathlib import Path

DIRECTORY = Path(__file__).resolve().parent
sys.path.insert(0, str(DIRECTORY.parent))

from study import Study


study = Study('Test')


def revolved_body(name, profile, material, segments=48):
    """Make a solid with a custom turned silhouette and flat end faces."""
    vertices = []
    for radius, height in profile:
        for index in range(segments):
            angle = math.tau * index / segments
            vertices.append((radius * math.cos(angle), radius * math.sin(angle), height))

    faces = [tuple(reversed(range(segments)))]
    for layer in range(len(profile) - 1):
        row = layer * segments
        upper = row + segments
        for index in range(segments):
            adjacent = (index + 1) % segments
            faces.append((row + index, row + adjacent, upper + adjacent, upper + index))
    faces.append(tuple(range(len(vertices) - segments, len(vertices))))
    piece = study.mesh(name, vertices, faces, material)
    piece.data.polygons[0].use_smooth = False
    piece.data.polygons[-1].use_smooth = False
    return piece


def chamber_wall(name, start, end, outer, inner, floor, ceiling, material, segments):
    """Build a bounded arc so the chamber can use one clear viewing panel."""
    vertices = []
    for index in range(segments + 1):
        angle = math.radians(start + (end - start) * index / segments)
        cos, sin = math.cos(angle), math.sin(angle)
        vertices.extend((radius * cos, radius * sin, height)
                        for radius, height in [(outer, floor), (outer, ceiling),
                                               (inner, ceiling), (inner, floor)])
    faces = [(3, 0, 1, 2)]
    for index in range(segments):
        left, right = 4 * index, 4 * (index + 1)
        for side in range(4):
            adjacent = (side + 1) % 4
            faces.append((left + side, right + side, right + adjacent, left + adjacent))
    last = segments * 4
    faces.append((last + 2, last + 1, last, last + 3))
    return study.mesh(name, vertices, faces, material)


def chamber_port_seat(side, sign):
    """Seat the flat port collar on the curved cast chamber wall."""
    steps = 24
    vertices = []
    for radius, outer_face in [(0.484, False), (0.471, True), (0.304, True), (0.304, False)]:
        for index in range(steps):
            angle = math.tau * index / steps
            y = radius * math.cos(angle)
            x = 0.941 if outer_face else math.sqrt(chamber_radius ** 2 - y ** 2) - 0.008
            vertices.append((sign * x, y, 1.955 + radius * math.sin(angle)))
    faces = []
    for row in range(4):
        next_row = (row + 1) % 4
        for i in range(steps):
            j = (i + 1) % steps
            face = (row * steps + i, row * steps + j,
                    next_row * steps + j, next_row * steps + i)
            faces.append(face if sign > 0 else face[::-1])
    return study.mesh(f'CHAMBER_PORT_SADDLE_{side}', vertices, faces, study.teal)


glass = study.material('MAT_GLASS', 'A4DBD8', 0.28, alpha=0.16)
sage = study.material('MAT_TEST_SAMPLE_SAGE', '87A79A', 0.66)
honey = study.material('MAT_TEST_SAMPLE_HONEY', 'DFC58D', 0.62)
optic = study.material('MAT_TEST_OPTIC', '98C1B3', 0.31)

for index, (x, y) in enumerate([(-0.74, -0.63), (0.74, -0.63),
                                (-0.74, 0.63), (0.74, 0.63)], start=1):
    foot = study.box(f'FOOT_{index}', (0.52, 0.24, 0.51), (x, y, 0.12), study.dark, 0.07)
    foot.rotation_euler.z = math.copysign(math.radians(14), x * y)

revolved_body('BASE_CASTING',
              [(0.92, 0.15), (1.01, 0.17), (1.08, 0.21), (1.11, 0.28), (1.09, 0.38),
               (1.03, 0.45), (0.99, 0.47)], study.teal)
revolved_body('LOWER_ENAMEL_CABINET',
              [(0.99, 0.35), (1.00, 0.49), (0.99, 0.57), (0.95, 0.74), (0.93, 1.13),
               (0.91, 1.21)], study.ivory)
study.box('INSTRUMENT_PEDESTAL', (1.74, 0.79, 0.48), (0, -0.65, 0.80), study.ivory, 0.10)
study.display((0, -1.03, 0.81), (1.53, 0.58))
study.box('REAR_SERVICE_LID', (0.82, 0.36, 0.13), (0, 0.93, 0.80), study.teal, 0.065)
for index in range(3):
    study.box(f'BASE_VENT_{index + 1}', (0.51, 0.037, 0.027),
              (0, 1.001, 0.72 + index * 0.08), study.dark, 0.009)

revolved_body('CHAMBER_SADDLE',
              [(0.90, 1.12), (0.97, 1.14), (1.01, 1.18), (1.02, 1.25), (1.00, 1.34),
               (0.92, 1.40), (0.92, 1.45)], study.teal)
study.cylinder('CHAMBER_BED', 0.84, 0.15, (0, 0, 1.47), study.dark, segments=40, bevel=0.022)
chamber_radius = 0.93
chamber_wall('CHAMBER_REAR_CASTING', -39, 219, chamber_radius, 0.80, 1.35, 3.19, study.teal, 36)
# A single thin pane avoids doubled transparency on the front of the chamber.
glass_vertices = []
for index in range(25):
    angle = math.radians(-141 + index * 102 / 24)
    for height in (1.41, 3.19):
        glass_vertices.append((0.901 * math.cos(angle), 0.901 * math.sin(angle), height))
glass_faces = [(index, index + 2, index + 3, index + 1) for index in range(0, 48, 2)]
study.mesh('CHAMBER_VIEW_GLASS', glass_vertices, glass_faces, glass)

for side, sign in [('L', -1), ('R', 1)]:
    study.cylinder(f'WINDOW_POST_{side}', 0.078, 1.75,
                   (sign * 0.700, -0.571, 2.265), study.ivory, segments=16)
    study.cylinder(f'WINDOW_POST_FOOT_{side}', 0.111, 0.09,
                   (sign * 0.700, -0.571, 1.42), study.brass, segments=16)
    chamber_port_seat(side, sign)

study.ports()
study.cylinder('CAROUSEL_BEARING', 0.31, 0.15, (0, 0, 1.55), study.brass)
carousel = study.empty('PIVOT_SAMPLE_TRAY', (0, 0, 1.61), study.root)
carousel['travel_axis'] = '+Z in Blender, +Y in Three.js'
carousel['travel_angle_degrees'] = 360.0
study.cylinder('CAROUSEL_PLATTER', 0.675, 0.16, (0, 0, 0.07),
               study.dark, segments=40, parent=carousel, bevel=0.028)
study.ring('CAROUSEL_EDGE', [(0.658, -0.023), (0.676, -0.013), (0.676, 0.013),
                            (0.658, 0.023), (0.644, 0.023), (0.644, -0.023)],
           (0, 0, 0.108), study.brass, segments=40, parent=carousel)
for index, (angle, color) in enumerate([(-90, sage), (30, honey), (150, study.terracotta)], start=1):
    x, y = (0.43 * trig(math.radians(angle)) for trig in (math.cos, math.sin))
    study.cylinder(f'SAMPLE_SOCKET_{index}', 0.196, 0.075, (x, y, 0.172),
                   study.steel, segments=20, parent=carousel)
    study.cylinder(f'SECTIONED_SAMPLE_{index}', 0.156, 0.24, (x, y, 0.316),
                   color, segments=20, parent=carousel, bevel=0.018)
    study.cylinder(f'SAMPLE_LID_{index}', 0.173, 0.075, (x, y, 0.452),
                   study.ivory, segments=20, parent=carousel, bevel=0.018)

study.cylinder('PROBE_CEILING_COLLAR', 0.24, 0.17, (0, -0.43, 3.08), study.dark)
study.cylinder('PROBE_SUPPORT_STEM', 0.09, 0.33, (0, -0.43, 2.91), study.steel)
study.cylinder('PROBE_OPTICAL_HEAD', 0.19, 0.20, (0, -0.43, 2.69), study.teal, bevel=0.028)
study.cylinder('PROBE_LENS_RING', 0.134, 0.06, (0, -0.43, 2.567), study.brass)
study.cylinder('PROBE_LENS', 0.095, 0.025, (0, -0.43, 2.529), optic, bevel=0.006)

revolved_body('DOME_CLAMP',
              [(0.92, 3.08), (0.98, 3.09), (1.00, 3.126), (1.00, 3.167),
               (0.956, 3.203)], study.teal)
dome_profile = [(0.947, 3.148), (0.972, 3.204), (0.968, 3.295), (0.946, 3.383),
                (0.901, 3.467), (0.831, 3.563), (0.737, 3.654), (0.621, 3.729),
                (0.489, 3.785), (0.342, 3.817), (0.235, 3.828)]
revolved_body('OBSERVATORY_DOME', dome_profile, study.ivory)
study.cylinder('TOP_RELIEF_COLLAR', 0.255, 0.085, (0, 0, 3.845), study.brass, bevel=0.016)
study.cylinder('TOP_RELIEF_CAP', 0.177, 0.156, (0, 0, 3.944), study.teal, bevel=0.034)


def dome_height(x, y):
    radius = math.hypot(x, y)
    for (outer_radius, lower), (inner_radius, upper) in pairwise(dome_profile[1:]):
        if inner_radius <= radius <= outer_radius:
            return upper + (lower - upper) * (radius - inner_radius) / (outer_radius - inner_radius)
    raise ValueError(f'Outside dome shoulder at radius={radius}')


# The bracket's bottom follows the compound curve, with a flat seat for the lens.
lamp_x, lamp_y, lamp_top = 0.475, -0.252, 3.838
lamp_steps = 24
lamp_vertices = []
for radius, lift in [(0.177, -0.005), (0.174, 0.014), (0.144, None)]:
    for index in range(lamp_steps):
        angle = math.tau * index / lamp_steps
        x = lamp_x + radius * math.cos(angle)
        y = lamp_y + radius * math.sin(angle)
        z = lamp_top if lift is None else dome_height(x, y) + lift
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
study.cylinder('STATUS_LAMP', 0.115, 0.151, (lamp_x, lamp_y, lamp_top + 0.071),
               study.lens, bevel=0.022)
study.export(DIRECTORY)
