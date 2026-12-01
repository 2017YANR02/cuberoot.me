# /// script
# requires-python = "==3.12.*"
# dependencies = ["coremltools==9.0", "onnx==1.19.1", "onnxsim==0.8.1", "onnxruntime==1.32.0"]
# ///
"""Convert a pinned review model. Usage: uv run convert-review-pose.py source.onnx target.mlpackage"""
import hashlib
from pathlib import Path
import sys

import numpy as np
import onnx
import coremltools as ct
from coremltools.converters.mil.mil import Builder as mb
from onnx import helper, numpy_helper

source, target = map(Path, sys.argv[1:])
digest = hashlib.sha256(source.read_bytes()).hexdigest()
model = onnx.load(source)
if digest == 'eb8735b0c9b90b6eb2c8612681ad005bbdcc003b0f8c2a2f35d632e7eef17382':
    from onnxsim import simplify
    size = 640
    model, verified = simplify(model, overwrite_input_shapes={'images': [1, 3, size, size]})
    if not verified:
        raise ValueError('Could not simplify the acquisition model')
elif digest == '1a86b6967d44313662a8d4dc784fd638634f0949c724dc9fdc4830cff06d91aa':
    size = 256
else:
    raise ValueError('Unexpected detector revision')
graph = model.graph
values = {t.name: numpy_helper.to_array(t) for t in graph.initializer}

@mb.program(input_specs=[mb.TensorSpec(shape=(1, 3, size, size))], opset_version=ct.target.iOS16)
def pose(images):
    values[graph.input[0].name] = images
    for i, n in enumerate(graph.node):
        a = {p.name: helper.get_attribute_value(p) for p in n.attribute}
        ins = [values[name] for name in n.input if name]
        if n.op_type == 'Constant':
            values[n.output[0]] = numpy_helper.to_array(a['value'])
            continue
        x = ins[0]
        op = n.op_type
        args = {'name': 'op_' + str(i)}
        if op in ('Conv', 'MaxPool'):
            top, left, bottom, right = a['pads']
            args.update(strides=a['strides'], pad_type='custom', pad=[top, bottom, left, right])
        if op == 'Conv':
            y = mb.conv(x=x, weight=ins[1], bias=ins[2] if len(ins) > 2 else None, dilations=a['dilations'], groups=a['group'], **args)
        elif op == 'MaxPool':
            y = mb.max_pool(x=x, kernel_sizes=a['kernel_shape'], **args)
        elif op == 'Sigmoid':
            y = mb.sigmoid(x=x, **args)
        elif op in ('Add','Sub','Mul','Div','MatMul'):
            fn = {'Add':mb.add, 'Sub':mb.sub, 'Mul':mb.mul, 'Div':mb.real_div, 'MatMul':mb.matmul}[op]
            y = fn(x=x, y=ins[1], **args)
        elif op == 'Split':
            y = mb.split(x=x, split_sizes=ins[1].astype(np.int32), axis=a['axis'], **args)
        elif op == 'Concat':
            y = mb.concat(values=ins, axis=a['axis'], **args)
        elif op == 'Reshape':
            y = mb.reshape(x=x, shape=ins[1].astype(np.int32), **args)
        elif op == 'Transpose':
            y = mb.transpose(x=x, perm=a['perm'], **args)
        elif op == 'Softmax':
            y = mb.softmax(x=x, axis=a['axis'], **args)
        elif op == 'Resize':
            assert a['mode'] == b'nearest' and a['nearest_mode'] == b'floor' and a['coordinate_transformation_mode'] == b'asymmetric'
            sy,sx = ins[-1][2:]
            y = mb.upsample_nearest_neighbor(x=x, scale_factor_height=float(sy), scale_factor_width=float(sx), **args)
        elif op == 'Slice':
            begin, end = [0]*x.rank, list(x.shape)
            for axis, lo, hi in zip(ins[3],ins[1],ins[2]):
                begin[axis], end[axis] = int(lo), min(int(hi),end[axis])
            y = mb.slice_by_index(x=x, begin=begin, end=end, **args)
        else:
            raise ValueError(op)
        values.update(zip(n.output, y if isinstance(y,(list,tuple)) else [y], strict=True))
    return mb.identity(x=values[graph.output[0].name], name='output0')

model = ct.convert(pose, convert_to='mlprogram', compute_precision=ct.precision.FLOAT16 if size == 256 else ct.precision.FLOAT32, minimum_deployment_target=ct.target.iOS16, skip_model_load=True)
model.user_defined_metadata['onnx_sha256'] = digest
model.save(str(target))
