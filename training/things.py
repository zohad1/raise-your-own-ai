"""Draws test pictures: things in front of rooms, in different light, held by a hand or not.

Each thing is shown six times. A time is a short moment with four pictures, as from a camera. The
things are emoji from a font on this computer, and the pictures are not part of the repository.

    pip install numpy opencv-python pillow scikit-learn
    python training/things.py            writes .cache/things.rgba
"""

import os
import sys
from concurrent.futures import ProcessPoolExecutor

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from sklearn.datasets import load_sample_images

FONTS = [
    "C:/Windows/Fonts/seguiemj.ttf",
    "/System/Library/Fonts/Apple Color Emoji.ttc",
    "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf",
]
THINGS = (
    "☕🔑👟🍎🚗🐱📖✂🎸🥄🧢🪑🍌⚽🌂🕰🧸🔨🐶🎈🍞🥕🍇🍓🌽🍕🥚🧀🥛🍩🚲🚌🛵🚁🚀⛵🎩👑👓👜🎒👕👖🧦🧤🔔📷📱💡🔦🕯🪣🧹🪥🧼🧻🛏🚪🪞🥁"
    "🎺🎻🎹🎲🪀🪁🌵🌻🐟🐢🦋🐘"
)
MOMENTS, PICTURES, SIDE = 6, 4, 176


def thing(sign):
    font = ImageFont.truetype(next(path for path in FONTS if os.path.exists(path)), 150)
    image = Image.new("RGBA", (220, 220), (0, 0, 0, 0))
    ImageDraw.Draw(image).text((110, 110), sign, font=font, embedded_color=True, anchor="mm")
    return np.asarray(image, np.float32)


def moment(sprite, rooms, dice):
    room = rooms[dice.integers(len(rooms))]
    size = int(dice.integers(90, 400))
    y, x = (dice.integers(0, room.shape[axis] - size) for axis in (0, 1))
    room = cv2.resize(room[y : y + size, x : x + size], (SIDE, SIDE)).astype(np.float32)
    room = cv2.GaussianBlur(room, (0, 0), dice.uniform(0.5, 3))
    light = np.linspace(dice.uniform(0.6, 1.2), dice.uniform(0.6, 1.2), SIDE)[None, :, None]
    light = light * dice.uniform(0.85, 1.12, (1, 1, 3))
    large, turned, hand = dice.uniform(0.85, 1.2) * SIDE, dice.uniform(-30, 30), dice.random() < 0.5
    skin = [dice.uniform(150, 225), dice.uniform(105, 165), dice.uniform(80, 130)]
    for _ in range(PICTURES):
        wide = large * dice.uniform(0.9, 1.1)
        angle = np.radians(turned + dice.uniform(-12, 12))
        corners = np.array([[-1, -1], [1, -1], [1, 1], [-1, 1]]) * wide / 2
        corners = corners * np.array([dice.uniform(0.75, 1), 1])
        corners = corners @ np.array([[np.cos(angle), np.sin(angle)], [-np.sin(angle), np.cos(angle)]])
        corners += dice.normal(0, wide * 0.04, (4, 2)) + SIDE / 2 + dice.normal(0, SIDE * 0.04, 2)
        flat = np.float32([[0, 0], [220, 0], [220, 220], [0, 220]])
        change = cv2.getPerspectiveTransform(flat, np.float32(corners))
        front = cv2.warpPerspective(sprite, change, (SIDE, SIDE), flags=cv2.INTER_AREA)
        cover = front[:, :, 3:] / 255
        picture = room * (1 - cover) + front[:, :, :3] * cover
        if hand:
            middle = (int(SIDE / 2 + dice.normal(0, 12)), SIDE)
            cv2.ellipse(picture, middle, (26, int(dice.uniform(26, 56))), 0, 0, 360, skin, -1)
        picture = cv2.GaussianBlur(np.float32(picture * light), (0, 0), dice.uniform(0.3, 1.2))
        picture = np.clip(picture + dice.normal(0, 5, picture.shape), 0, 255)
        yield cv2.cvtColor(cv2.resize(picture, (160, 160)).astype(np.uint8), cv2.COLOR_RGB2RGBA)


def moments(index):
    cv2.setNumThreads(1)
    dice = np.random.default_rng(1000 + index)
    rooms, sprite = load_sample_images().images, thing(THINGS[index])
    return np.stack([picture for _ in range(MOMENTS) for picture in moment(sprite, rooms, dice)])


if __name__ == "__main__":
    os.makedirs(".cache", exist_ok=True)
    with ProcessPoolExecutor(8) as pool:
        pictures = np.stack(list(pool.map(moments, range(len(THINGS)))))
    pictures.tofile(".cache/things.rgba")
    print(len(THINGS), "things,", pictures.size // (160 * 160 * 4), "pictures", file=sys.stderr)
