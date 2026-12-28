"""Retire a complete modeled branch, keeping its editable hierarchy."""


def archive_branch(root, archive):
    # Signs can have separate children for their backing, trim and lettering.
    # A hidden collection alone does not disable Blender's selection export.
    for obj in (root, *root.children_recursive):
        for collection in list(obj.users_collection):
            if collection != archive:
                collection.objects.unlink(obj)
        if obj.name not in archive.objects:
            archive.objects.link(obj)
        if obj.get('spaceId'):
            obj['archivedSpaceId'] = obj['spaceId']
            del obj['spaceId']
        obj['space_export'] = False
        obj.hide_render = True


def check_export_tree(scene):
    for obj in scene.objects:
        if obj.get('space_export') and obj.parent and not obj.parent.get('space_export'):
            raise RuntimeError(f'Exportable {obj.name} has a retired parent {obj.parent.name}')
