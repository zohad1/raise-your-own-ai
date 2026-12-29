//! The eye of the creature. JavaScript writes a picture into the memory, calls `eye_look`, and reads
//! the result. There is no generated code in between.

pub mod attention;
pub mod conv;
pub mod net;

use std::cell::RefCell;

use attention::Sight;
use net::Net;

/// Width and height of the picture that the eye sees.
pub const SIDE: usize = 160;

#[derive(Default)]
struct Eye {
    file: Vec<u8>,
    pixels: Vec<u8>,
    net: Option<Net>,
    /// The feature, then the weights, then the contrast.
    seen: Vec<f32>,
}

thread_local! {
    static EYE: RefCell<Eye> = RefCell::default();
}

/// Makes room for a file of this size, and says where to put it.
#[unsafe(no_mangle)]
pub extern "C" fn eye_room_for_file(size: usize) -> *mut u8 {
    EYE.with_borrow_mut(|eye| {
        eye.file = vec![0; size];
        eye.file.as_mut_ptr()
    })
}

/// Reads the file. Gives 1 if it was fine. After that the file is not needed any more.
#[unsafe(no_mangle)]
pub extern "C" fn eye_open() -> u32 {
    EYE.with_borrow_mut(|eye| {
        eye.net = Net::read(&std::mem::take(&mut eye.file));
        eye.pixels = vec![0; SIDE * SIDE * 4];
        u32::from(eye.net.is_some())
    })
}

/// Where the picture goes, as 160 × 160 pixels of four bytes.
#[unsafe(no_mangle)]
pub extern "C" fn eye_pixels() -> *mut u8 {
    EYE.with_borrow_mut(|eye| eye.pixels.as_mut_ptr())
}

/// Looks at the picture, and says where the result is.
#[unsafe(no_mangle)]
pub extern "C" fn eye_look() -> *const f32 {
    EYE.with_borrow_mut(|eye| {
        if let Some(net) = &eye.net {
            let Sight { feature, weights, contrast } = attention::look(&net.run(&eye.pixels, SIDE));
            eye.seen = [feature, weights, vec![contrast]].concat();
        }
        eye.seen.as_ptr()
    })
}
