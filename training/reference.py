"""Asks the original network about one drawn picture, for the test in crates/eye.

    pip install torch torchvision safetensors
    python training/reference.py resnet34.safetensors crates/eye/tests/reference.bin
"""

import sys

import numpy as np
import torch
import torchvision
from safetensors.torch import load_file

SIDE = 160


def picture():
    y, x = np.mgrid[0:SIDE, 0:SIDE]
    inside = (y - 80) ** 2 + (x - 84) ** 2 < 1600
    thing = np.stack([np.full_like(y, 220), 40 + y, np.full_like(y, 30)], -1)
    room = np.stack([90 + (x // 8 % 2) * 30, np.full_like(y, 130), 60 + y // 2], -1)
    return np.where(inside[..., None], thing, room).astype(np.float32) / 255


def look(cells):
    """The same steps as crates/eye/src/attention.rs."""
    side = cells.shape[-1]
    flat = torch.nn.functional.normalize(cells, dim=0).flatten(1)
    edge = torch.ones(side, side, dtype=bool)
    edge[1:-1, 1:-1] = False
    unlike = 1 - (flat.T @ flat[:, edge.flatten()]).topk(3, dim=1).values.mean(1)
    line = torch.linspace(-1, 1, side)
    near = torch.exp(-(line[:, None] ** 2 + line[None] ** 2) / 0.5).flatten()
    weights = torch.sigmoid((unlike / unlike.max() - 0.8) * 12) * near
    return torch.nn.functional.normalize((cells.flatten(1) * weights).sum(1), dim=0)


net = torchvision.models.resnet34(weights=None)
net.load_state_dict(load_file(sys.argv[1]), strict=False)
net.eval()
colours = (picture() - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
x = torch.tensor(colours.transpose(2, 0, 1)[None], dtype=torch.float32)
with torch.no_grad():
    x = net.maxpool(net.relu(net.bn1(net.conv1(x))))
    x = net.layer3[:4](net.layer2(net.layer1(x)))
look(x[0]).numpy().astype("<f4").tofile(sys.argv[2])
