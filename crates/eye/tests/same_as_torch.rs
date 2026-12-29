//! The Rust code has to see the same as the network that it was copied from.

use eye::{SIDE, attention, net::Net};

fn file() -> Vec<u8> {
    std::fs::read(concat!(env!("CARGO_MANIFEST_DIR"), "/../../packages/eye/files/eye.bin")).unwrap()
}

/// Stripes with a round thing in the middle. `training/reference.py` draws the same.
fn picture() -> Vec<u8> {
    let mut pixels = Vec::with_capacity(SIDE * SIDE * 4);
    for y in 0..SIDE {
        for x in 0..SIDE {
            let (dy, dx) = (y.abs_diff(80), x.abs_diff(84));
            if dy * dy + dx * dx < 1600 {
                pixels.extend([220, (40 + y) as u8, 30, 255]);
            } else {
                pixels.extend([(90 + (x / 8 % 2) * 30) as u8, 130, (60 + y / 2) as u8, 255]);
            }
        }
    }
    pixels
}

#[test]
fn sees_the_same_as_torch() {
    let expected: Vec<f32> = include_bytes!("reference.bin")
        .as_chunks::<4>()
        .0
        .iter()
        .map(|&four| f32::from_le_bytes(four))
        .collect();
    let net = Net::read(&file()).unwrap();
    let sight = attention::look(&net.run(&picture(), SIDE));
    let alike: f32 = sight.feature.iter().zip(&expected).map(|(a, b)| a * b).sum();
    assert!(alike > 0.999, "only {alike} alike");
    let best = sight.weights.iter().enumerate().max_by(|a, b| a.1.total_cmp(b.1)).unwrap().0;
    assert!((3..=6).contains(&(best / 10)) && (3..=6).contains(&(best % 10)), "looked at {best}");
}

#[test]
fn refuses_a_damaged_file() {
    let file = file();
    assert!(Net::read(&file[..file.len() - 1]).is_none());
    assert!(Net::read(&[file.as_slice(), &[0]].concat()).is_none());
    assert!(Net::read(b"something else").is_none());
}
