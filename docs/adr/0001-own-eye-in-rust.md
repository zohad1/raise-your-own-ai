# 1. An eye of its own, written in Rust

**Status:** accepted, December 2026

## The question

A neural network has to run in the browser of a phone. The usual way is a library that can run every network. This app needs one small network, always the same.

## What was compared

| | Code to load | Numbers to load | One look |
| --- | --- | --- | --- |
| onnxruntime-web | about [12 MB](https://huggingface.co/janitr/experiments/commit/7a66c66d1f65f5895a1fce01b4494e596accf4d8) | the same | not measured |
| **Own code in Rust** | **36 KB** | 5.8 MB | **65 ms** on a laptop, on one core |

The library was not built in and timed. It may well be faster. But its code alone is twice as large as the whole network, for one that has only three kinds of steps: convolution, "nothing below zero", and "largest of nine".

How much of the network is needed was measured too, with the test pictures and 30 words from one look:

| Part of ResNet-34 | Best guess is right | Notices new things |
| --- | --- | --- |
| Third stage, 2 blocks | 87% | 67% |
| **Third stage, 4 blocks** | **93%** | **80%** |
| Third stage, all 6 blocks | 92% | 80% |

## Decision

About 380 lines of Rust without any dependency. The inner loop has fixed sizes, 4 pixels by 8 channels, and the compiler turns it into SIMD. The numbers are stored as 8-bit integers with one scale for each channel.

## Consequences

- The first visit loads about 6 MB instead of 18.
- `cargo test` compares the result with PyTorch. The two are at least 0.999 alike.
- A new kind of layer has to be written by hand.
- The built WebAssembly is in the repository, so the site can be built without Rust. `npm run eye` makes it again.
