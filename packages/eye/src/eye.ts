/** Width and height of the picture that the eye sees. */
export const SIDE = 160;
/** Numbers that describe a thing. */
export const FEATURE = 256;
/** Places in a row of the map that says what it paid attention to. */
export const PLACES = 10;

export interface Sight {
  feature: Float32Array<ArrayBuffer>;
  /** How much each place of the picture counted, from 0 to 1, row by row. */
  weights: Float32Array<ArrayBuffer>;
}

interface Exports {
  memory: WebAssembly.Memory;
  eye_room_for_file(size: number): number;
  eye_open(): number;
  eye_pixels(): number;
  eye_look(): number;
}

/** The eye, written in Rust. See crates/eye. */
export class Eye {
  readonly #eye: Exports;

  private constructor(eye: Exports) {
    this.#eye = eye;
  }

  static async open(code: BufferSource, file: Uint8Array): Promise<Eye> {
    const { instance } = await WebAssembly.instantiate(code);
    const eye = instance.exports as unknown as Exports;
    const place = eye.eye_room_for_file(file.length);
    new Uint8Array(eye.memory.buffer).set(file, place);
    if (eye.eye_open() !== 1) throw new Error('The file of the eye is damaged.');
    return new Eye(eye);
  }

  /** `pixels` are 160 × 160 times red, green, blue and one unused byte, as a canvas gives them. */
  look(pixels: ArrayLike<number>): Sight {
    if (pixels.length !== SIDE * SIDE * 4) throw new Error('The picture has the wrong size.');
    new Uint8Array(this.#eye.memory.buffer).set(pixels, this.#eye.eye_pixels());
    const place = this.#eye.eye_look();
    const seen = new Float32Array(this.#eye.memory.buffer, place, FEATURE + PLACES * PLACES);
    return { feature: seen.slice(0, FEATURE), weights: seen.slice(FEATURE) };
  }
}
