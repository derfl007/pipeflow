"""Shared scale, materials, fittings, and export settings for Blender studies."""

import math

import bpy
from mathutils import Quaternion


PORT_HEIGHT = 1.955


class Study:
    def __init__(self, name):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene = bpy.context.scene
        scene.unit_settings.system = 'METRIC'
        scene.unit_settings.scale_length = 1.0
        self.name = name
        self.collection = bpy.data.collections.new(f'{name} machine')
        scene.collection.children.link(self.collection)
        self.root = None
        self.root = self.empty('MCH_ROOT')
        self.root['contract'] = 'machine-v1-proposal'
        self.root['prototype'] = name
        self.ivory = self.material('MAT_ENAMEL_IVORY', 'E3D8BF', 0.62, 0.04)
        self.teal = self.material('MAT_ENAMEL_TEAL', '487F7A', 0.56, 0.08)
        self.dark = self.material('MAT_CAST_IRON', '344B4D', 0.67, 0.13)
        self.brass = self.material('MAT_BRASS', 'B88C50', 0.46, 0.35)
        self.steel = self.material('MAT_TOOL_STEEL', '929E97', 0.46, 0.26)
        self.terracotta = self.material('MAT_TERRACOTTA', 'B76D51', 0.67)
        self.rubber = self.material('MAT_GASKET', '202E30', 0.79)
        self.lens = self.material('MAT_STATUS_LENS', 'D9E7D7', 0.33)

    @staticmethod
    def material(name, hex_color, roughness, metallic=0, alpha=1):
        hex_color = hex_color.removeprefix('#')
        channels = [int(hex_color[index:index + 2], 16) / 255 for index in (0, 2, 4)]
        linear = tuple(value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4
                       for value in channels)
        mat = bpy.data.materials.new(name)
        mat.diffuse_color = (*linear, alpha)
        if mat.node_tree is None:
            mat.use_nodes = True
        shader = mat.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Base Color'].default_value = (*linear, 1)
        shader.inputs['Roughness'].default_value = roughness
        shader.inputs['Metallic'].default_value = metallic
        if alpha < 1:
            mat.surface_render_method = 'BLENDED'
            shader.inputs['Alpha'].default_value = alpha
        return mat

    def empty(self, name, position=(0, 0, 0), parent=None, yaw=0):
        obj = bpy.data.objects.new(name, None)
        self.collection.objects.link(obj)
        obj.parent = self.root if parent is None else parent
        obj.location = position
        obj.rotation_euler.z = yaw
        obj.empty_display_size = 0.10
        return obj

    def finish(self, obj, name, mat, parent, bevel):
        if obj.name not in self.collection.objects:
            for owner in list(obj.users_collection):
                owner.objects.unlink(obj)
            self.collection.objects.link(obj)
        obj.name = name
        obj.parent = self.root if parent is None else parent
        obj.data.materials.append(mat)
        for polygon in obj.data.polygons:
            polygon.use_smooth = True
        if bevel:
            edge = obj.modifiers.new('Machined edge radius', 'BEVEL')
            edge.width = bevel
            edge.segments = 3 if bevel >= 0.035 else 2
            edge.harden_normals = True
            normals = obj.modifiers.new('Weighted normals', 'WEIGHTED_NORMAL')
            normals.keep_sharp = True
        return obj

    def box(self, name, size, position, mat, bevel=0.025, parent=None):
        width, height, depth = size
        bpy.ops.mesh.primitive_cube_add(size=1, location=position)
        obj = bpy.context.object
        for vertex in obj.data.vertices:
            vertex.co.x *= width
            vertex.co.y *= depth
            vertex.co.z *= height
        return self.finish(obj, name, mat, parent, bevel)

    def cylinder(self, name, radius, depth, position, mat, axis='Z', segments=24, parent=None, bevel=0.012):
        bpy.ops.mesh.primitive_cylinder_add(vertices=segments, radius=radius, depth=depth, location=position)
        obj = bpy.context.object
        orient(obj, axis)
        return self.finish(obj, name, mat, parent, bevel)

    def mesh(self, name, vertices, faces, mat, bevel=0, parent=None):
        data = bpy.data.meshes.new(name)
        data.from_pydata(vertices, [], faces)
        data.update()
        obj = bpy.data.objects.new(name, data)
        self.collection.objects.link(obj)
        return self.finish(obj, name, mat, parent, bevel)

    def ring(self, name, profile, position, mat, axis='Z', segments=32, parent=None):
        vertices = []
        for radius, height in profile:
            for step in range(segments):
                angle = math.tau * step / segments
                vertices.append((radius * math.cos(angle), radius * math.sin(angle), height))
        faces = []
        for row in range(len(profile)):
            upper = (row + 1) % len(profile)
            for i in range(segments):
                next_i = (i + 1) % segments
                faces.append((row * segments + i, row * segments + next_i,
                              upper * segments + next_i, upper * segments + i))
        obj = self.mesh(name, vertices, faces, mat, parent=parent)
        obj.location = position
        orient(obj, axis)
        for edge in obj.data.edges:
            edge.use_edge_sharp = edge.vertices[0] // segments == edge.vertices[1] // segments
        return obj

    def ports(self):
        for direction, role in [(-1, 'IN'), (1, 'OUT')]:
            self.empty(f'PORT_{role}_01', (direction * 1.05, 0, PORT_HEIGHT), yaw=direction * math.pi / 2)
            # The socket ends at the rear face of the flange. The wider socket
            # bore gives the black liner a shoulder behind the clear opening.
            collar = self.ring(f'PORT_{role}_COLLAR',
                               [(0.482, -0.037), (0.495, -0.026), (0.495, 0.023), (0.482, 0.035),
                                (0.301, 0.035), (0.301, -0.037)],
                               (direction * 0.919, 0, PORT_HEIGHT), self.teal, 'X', segments=40)
            flange = self.ring(f'PORT_{role}_FLANGE',
                               [(0.417, -0.016), (0.430, -0.006), (0.430, 0.067),
                                (0.417, 0.08), (0.28, 0.08), (0.28, -0.016)],
                               (direction * 0.97, 0, PORT_HEIGHT), self.brass, 'X', segments=40)
            if direction < 0:
                collar.rotation_euler.y *= -1
                flange.rotation_euler.y *= -1
            self.cylinder(f'PORT_{role}_BORE_BACK', 0.301, 0.022,
                          (direction * 0.95, 0, PORT_HEIGHT), self.rubber, 'X', segments=40, bevel=0.004)
        self.root['port_bore_diameter_m'] = 0.56

    def display(self, position, size=(1.8, 0.7)):
        x, y, z = position
        width, height = size
        self.box('INSTRUMENT_BEZEL', (width + 0.22, height + 0.16, 0.20),
                 (x, y + 0.132, z), self.teal, 0.026)
        self.box('DISPLAY_BACKING', (width + 0.05, height + 0.05, 0.035),
                 (x, y + 0.021, z), self.rubber, 0.009)
        self.empty('DISPLAY_MAIN', position)
        self.root['display_opening_m'] = size

    def lamp(self, position):
        x, y, z = position
        self.cylinder('LAMP_MOUNT', 0.18, 0.09, (x, y, z + 0.045), self.brass, bevel=0.008)
        self.cylinder('STATUS_LAMP', 0.119, 0.19, (x, y, z + 0.157), self.lens, bevel=0.028)

    def export(self, directory):
        for screen in bpy.data.screens:
            for area in screen.areas:
                if area.type == 'VIEW_3D':
                    space = area.spaces.active
                    space.region_3d.view_distance = 7.8
                    space.region_3d.view_location = (0, 0, 2.0)
                    tilt = Quaternion((1, 0, 0), math.radians(72))
                    yaw = Quaternion((0, 0, 1), math.radians(29))
                    space.region_3d.view_rotation = yaw @ tilt
                    space.shading.color_type = 'MATERIAL'
        bpy.ops.object.select_all(action='DESELECT')
        bpy.context.view_layer.objects.active = None
        bpy.context.preferences.filepaths.save_version = 0
        stem = self.name.lower()
        bpy.ops.wm.save_as_mainfile(filepath=str(directory / f'{stem}.blend'), compress=True)
        bpy.ops.export_scene.gltf(
            filepath=str(directory / f'{stem}.glb'), export_format='GLB', export_yup=True,
            export_apply=True, export_animations=False, export_extras=True,
        )


def orient(obj, axis):
    if axis == 'X':
        obj.rotation_euler.y = math.pi / 2
    elif axis == 'Y':
        obj.rotation_euler.x = math.pi / 2
