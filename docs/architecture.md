# Architecture

```
crates/eye        Rust. Convolutions, the network, and finding the thing. No dependencies
packages/eye      The built WebAssembly, the numbers, and 50 lines to use them
packages/mind     TypeScript. Memory, recognition, voice, growth, the map, the shared file
apps/web          React. Camera, microphone, screens, storage
training          Python and TypeScript. Export of the numbers, test pictures, measuring
```

`crates/eye` and `packages/mind` know nothing about browsers. That is why they can be tested and measured without one.

## What happens four times a second

```
camera ──> 160 × 160 pixels ──> worker: eye.wasm ──> 256 numbers + 10 × 10 attention
                                                          │
                             pupil <── dims the rest <────┤
                                                          v
                                    Gaze: is it still the same thing?
                                                          v
                                    Mind: likeness to every word
                                                          v
                                    says it, asks, or stays silent
```

- The eye works in a **worker**, so the creature keeps moving while it looks.
- JavaScript writes the picture into the memory of the WebAssembly and reads the numbers from it. No generated code is between them.
- A `Mind` never changes. Teaching makes a new one from the words. So every screen always shows the same state.

## Storage

One creature, as one entry in IndexedDB. If the browser does not allow that, for example in a private window, the creature lives until the page is closed.

## The file for friends

One line of text to recognise it, a description as JSON, then all numbers and sounds without gaps. Files come from other people, so nothing in them is trusted: sizes are checked, numbers must be numbers, and pictures may only be inside of the file. A damaged file is refused as a whole.

## Safety

- There is no server. The rules in `vercel.json` do not let the page contact any other address.
- The camera is only used on the main screen, and it closes when you leave it. The microphone is only open while you record, for three seconds at most.
