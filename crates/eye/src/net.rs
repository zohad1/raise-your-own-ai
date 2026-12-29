//! The first part of a ResNet-34, up to the fourth block of its third stage.

use crate::conv::{Conv, Picture, relu, shrink};

/// Average and spread of the colours that the network was trained with.
const MEAN: [f32; 3] = [0.485, 0.456, 0.406];
const SPREAD: [f32; 3] = [0.229, 0.224, 0.225];
/// Blocks in each stage. Every stage except the first begins with half the size.
const STAGES: [usize; 3] = [3, 4, 4];

struct Block {
    first: Conv,
    second: Conv,
    /// Brings the way around the block to the same size.
    shortcut: Option<Conv>,
}

pub struct Net {
    start: Conv,
    blocks: Vec<Block>,
}

struct Reader<'a>(&'a [u8]);

impl<'a> Reader<'a> {
    fn take(&mut self, count: usize) -> Option<&'a [u8]> {
        let (head, rest) = self.0.split_at_checked(count)?;
        self.0 = rest;
        Some(head)
    }

    fn number(&mut self) -> Option<usize> {
        Some(u32::from_le_bytes(self.take(4)?.try_into().ok()?) as usize)
    }

    fn floats(&mut self, count: usize) -> Option<Vec<f32>> {
        let bytes = self.take(count.checked_mul(4)?)?;
        Some(bytes.as_chunks::<4>().0.iter().map(|&four| f32::from_le_bytes(four)).collect())
    }

    fn conv(&mut self) -> Option<Conv> {
        let shape = (self.number()?, self.number()?, self.number()?, self.number()?);
        let (side, _, before, after) = shape;
        let scale = self.floats(after)?;
        let bias = self.floats(after)?;
        let weights: Vec<i8> =
            self.take(side * side * before * after)?.iter().map(|&byte| byte.cast_signed()).collect();
        Some(Conv::new(shape, &scale, &bias, &weights))
    }
}

impl Net {
    /// Reads the file that `training/export_eye.py` writes. None if it is damaged.
    pub fn read(bytes: &[u8]) -> Option<Self> {
        let mut reader = Reader(bytes);
        if reader.take(4)? != b"EYE1" {
            return None;
        }
        reader.number()?;
        let start = reader.conv()?;
        let mut blocks = Vec::new();
        for (stage, count) in STAGES.into_iter().enumerate() {
            for block in 0..count {
                let first = reader.conv()?;
                let second = reader.conv()?;
                let shortcut = if stage > 0 && block == 0 { Some(reader.conv()?) } else { None };
                blocks.push(Block { first, second, shortcut });
            }
        }
        reader.0.is_empty().then_some(Self { start, blocks })
    }

    /// `pixels` are red, green, blue and one unused byte, as a canvas gives them.
    pub fn run(&self, pixels: &[u8], side: usize) -> Picture {
        let mut picture = Picture::new(side, 3);
        for (out, pixel) in picture.data.chunks_exact_mut(3).zip(pixels.chunks_exact(4)) {
            for colour in 0..3 {
                out[colour] = (f32::from(pixel[colour]) / 255.0 - MEAN[colour]) / SPREAD[colour];
            }
        }
        let mut picture = self.start.run(&picture);
        relu(&mut picture);
        let mut picture = shrink(&picture);
        for block in &self.blocks {
            let mut inner = block.first.run(&picture);
            relu(&mut inner);
            let mut next = block.second.run(&inner);
            let around = block.shortcut.as_ref().map(|shortcut| shortcut.run(&picture));
            for (value, add) in next.data.iter_mut().zip(&around.as_ref().unwrap_or(&picture).data) {
                *value += add;
            }
            relu(&mut next);
            picture = next;
        }
        picture
    }
}
