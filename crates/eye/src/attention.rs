//! Decides which part of the picture is the thing.
//!
//! People hold a thing into the middle of the picture. So whatever looks like the edge of the
//! picture is the room, the table, or the arm, and does not count.

use crate::conv::Picture;

/// How unlike the edge a place has to be, compared with the most unlike one.
const LIMIT: f32 = 0.8;
const SHARPNESS: f32 = 12.0;

pub struct Sight {
    /// What the thing looks like. The length of this list of numbers as a vector is 1.
    pub feature: Vec<f32>,
    /// How much each place counted, from 0 to 1, row by row.
    pub weights: Vec<f32>,
    /// How unlike the edge the thing is. Close to 0 if there is nothing but room.
    pub contrast: f32,
}

fn normal(values: &[f32]) -> Vec<f32> {
    let length = values.iter().map(|value| value * value).sum::<f32>().sqrt().max(1e-6);
    values.iter().map(|value| value / length).collect()
}

pub fn look(map: &Picture) -> Sight {
    let side = map.side;
    let places: Vec<Vec<f32>> = map.data.chunks_exact(map.channels).map(normal).collect();
    let edge: Vec<&Vec<f32>> = places
        .iter()
        .enumerate()
        .filter(|(i, _)| {
            let (row, column) = (i / side, i % side);
            row == 0 || column == 0 || row == side - 1 || column == side - 1
        })
        .map(|(_, place)| place)
        .collect();

    let unlike: Vec<f32> = places
        .iter()
        .map(|place| {
            let mut best = [f32::NEG_INFINITY; 3];
            for other in &edge {
                let like: f32 = place.iter().zip(*other).map(|(a, b)| a * b).sum();
                if like > best[2] {
                    best[2] = like;
                    best.sort_by(|a, b| b.total_cmp(a));
                }
            }
            1.0 - best.iter().sum::<f32>() / 3.0
        })
        .collect();
    let most = unlike.iter().copied().fold(1e-6, f32::max);

    let middle = |at: usize| 2.0 * at as f32 / (side - 1) as f32 - 1.0;
    let weights: Vec<f32> = unlike
        .iter()
        .enumerate()
        .map(|(i, unlike)| {
            let (y, x) = (middle(i / side), middle(i % side));
            let near = (-(x * x + y * y) / 0.5).exp();
            near / (1.0 + (-SHARPNESS * (unlike / most - LIMIT)).exp())
        })
        .collect();

    let mut feature = vec![0.0; map.channels];
    for (place, &weight) in map.data.chunks_exact(map.channels).zip(&weights) {
        for (sum, value) in feature.iter_mut().zip(place) {
            *sum += weight * value;
        }
    }
    Sight { feature: normal(&feature), weights, contrast: most }
}
