//! Convolutions on pictures that lie in memory as height, width, channel.

/// Pixels and output channels that are worked on together. Eight sums fit into the registers.
const PIXELS: usize = 4;
const LANES: usize = 8;

#[derive(Clone, Default)]
pub struct Picture {
    pub side: usize,
    pub channels: usize,
    pub data: Vec<f32>,
}

impl Picture {
    pub fn new(side: usize, channels: usize) -> Self {
        Self { side, channels, data: vec![0.0; side * side * channels] }
    }
}

pub struct Conv {
    side: usize,
    stride: usize,
    before: usize,
    after: usize,
    /// Output channels in groups of eight, so that one step of the sum uses neighbours in memory.
    panels: Vec<[f32; LANES]>,
    bias: Vec<f32>,
}

impl Conv {
    /// `weights` are sorted by output channel, height, width, input channel.
    pub fn new(
        (side, stride, before, after): (usize, usize, usize, usize),
        scale: &[f32],
        bias: &[f32],
        weights: &[i8],
    ) -> Self {
        let depth = side * side * before;
        let mut panels = vec![[0.0; LANES]; after.div_ceil(LANES) * depth];
        for (channel, weights) in weights.chunks_exact(depth).enumerate() {
            let panel = &mut panels[channel / LANES * depth..][..depth];
            for (row, &weight) in panel.iter_mut().zip(weights) {
                row[channel % LANES] = f32::from(weight) * scale[channel];
            }
        }
        Self { side, stride, before, after, panels, bias: bias.to_vec() }
    }

    pub fn run(&self, input: &Picture) -> Picture {
        debug_assert_eq!(input.channels, self.before);
        let pad = self.side / 2;
        let side = (input.side + 2 * pad - self.side) / self.stride + 1;
        let depth = self.side * self.side * self.before;
        let mut output = Picture::new(side, self.after);
        let mut patches = vec![[0.0; PIXELS]; depth];
        let places = side * side;
        for first in (0..places).step_by(PIXELS) {
            let count = PIXELS.min(places - first);
            for lane in 0..PIXELS {
                // The last group repeats its last pixel. That costs nothing and needs no other code.
                let place = first + lane.min(count - 1);
                self.gather(input, (place / side, place % side), pad, lane, &mut patches);
            }
            for (index, panel) in self.panels.chunks_exact(depth).enumerate() {
                let sums = multiply(&patches, panel);
                let channel = index * LANES;
                let width = LANES.min(self.after - channel);
                for (lane, sums) in sums.iter().enumerate().take(count) {
                    let start = (first + lane) * self.after + channel;
                    let bias = &self.bias[channel..channel + width];
                    for ((out, sum), bias) in output.data[start..].iter_mut().zip(sums).zip(bias) {
                        *out = sum + bias;
                    }
                }
            }
        }
        output
    }

    /// Copies what one output pixel sees. Outside of the picture everything is zero.
    fn gather(
        &self,
        input: &Picture,
        (row, column): (usize, usize),
        pad: usize,
        lane: usize,
        patches: &mut [[f32; PIXELS]],
    ) {
        let mut patches = patches.chunks_exact_mut(self.before);
        for y in 0..self.side {
            for x in 0..self.side {
                let Some(patch) = patches.next() else { return };
                let (y, x) = (row * self.stride + y, column * self.stride + x);
                let inside = |at: usize| at >= pad && at - pad < input.side;
                if inside(y) && inside(x) {
                    let start = ((y - pad) * input.side + x - pad) * self.before;
                    for (to, &from) in patch.iter_mut().zip(&input.data[start..]) {
                        to[lane] = from;
                    }
                } else {
                    for to in patch {
                        to[lane] = 0.0;
                    }
                }
            }
        }
    }
}

/// The inner loop. Written with fixed sizes, so that the compiler turns it into SIMD by itself.
#[inline(always)]
fn multiply(patches: &[[f32; PIXELS]], panel: &[[f32; LANES]]) -> [[f32; LANES]; PIXELS] {
    let mut sums = [[0.0; LANES]; PIXELS];
    for (pixels, weights) in patches.iter().zip(panel) {
        for (sum, &pixel) in sums.iter_mut().zip(pixels) {
            for (sum, &weight) in sum.iter_mut().zip(weights) {
                *sum += pixel * weight;
            }
        }
    }
    sums
}

pub fn relu(picture: &mut Picture) {
    for value in &mut picture.data {
        *value = value.max(0.0);
    }
}

/// The largest value of every 3 by 3 pixels, at half the size.
pub fn shrink(input: &Picture) -> Picture {
    let mut output = Picture::new(input.side / 2, input.channels);
    let last = input.side - 1;
    for (place, out) in output.data.chunks_exact_mut(input.channels).enumerate() {
        let (row, column) = (place / (input.side / 2) * 2, place % (input.side / 2) * 2);
        out.fill(f32::NEG_INFINITY);
        for y in row.saturating_sub(1)..=(row + 1).min(last) {
            for x in column.saturating_sub(1)..=(column + 1).min(last) {
                let start = (y * input.side + x) * input.channels;
                for (out, &value) in out.iter_mut().zip(&input.data[start..]) {
                    *out = out.max(value);
                }
            }
        }
    }
    output
}
