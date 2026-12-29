"""Makes eye.bin: the first part of a ResNet-34, as small numbers that the Rust code can read.

The network was trained by others on ImageNet (torchvision, BSD licence). Only the part up to the
fourth block of the third stage is used. What comes after it knows the 1,000 names of ImageNet,
and this creature should learn its names from its owner.

    python training/export_eye.py resnet34.safetensors packages/eye/files/eye.bin
"""

import struct
import sys

import numpy as np
from safetensors.numpy import load_file

BLOCKS = {1: 3, 2: 4, 3: 4}


def folded(weights, conv, norm):
    """Puts the normalisation that follows a convolution into its weights."""
    scale = weights[f"{norm}.weight"] / np.sqrt(weights[f"{norm}.running_var"] + 1e-5)
    kernel = weights[f"{conv}.weight"] * scale[:, None, None, None]
    return kernel, weights[f"{norm}.bias"] - weights[f"{norm}.running_mean"] * scale


def layers():
    yield "conv1", "bn1", 2
    for stage, blocks in BLOCKS.items():
        for block in range(blocks):
            name = f"layer{stage}.{block}"
            stride = 2 if stage > 1 and block == 0 else 1
            yield f"{name}.conv1", f"{name}.bn1", stride
            yield f"{name}.conv2", f"{name}.bn2", 1
            if stride == 2:
                yield f"{name}.downsample.0", f"{name}.downsample.1", 2


def export(source, target):
    weights = load_file(source)
    names = list(layers())
    with open(target, "wb") as out:
        out.write(b"EYE1" + struct.pack("<I", len(names)))
        for conv, norm, stride in names:
            kernel, bias = folded(weights, conv, norm)
            size = np.abs(kernel).max(axis=(1, 2, 3)) / 127
            small = np.round(kernel / size[:, None, None, None]).astype(np.int8)
            many, before, side, _ = kernel.shape
            out.write(struct.pack("<4I", side, stride, before, many))
            out.write(size.astype("<f4").tobytes() + bias.astype("<f4").tobytes())
            # Height, width, channel: the order in which the pictures lie in memory.
            out.write(small.transpose(0, 2, 3, 1).tobytes())


if __name__ == "__main__":
    export(*sys.argv[1:3])
