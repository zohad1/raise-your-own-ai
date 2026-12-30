# Raise Your Own AI

**A small creature lives in your phone and knows nothing.** Show it a cup, say "cup" in your own language, and next time it says the word itself, in a small copy of your voice.

[![CI](https://github.com/zohad1/raise-your-own-ai/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/zohad1/raise-your-own-ai/actions/workflows/ci.yml)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-0d5f57)](LICENSE)

**Try it: [raise-your-own-ai.vercel.app](https://raise-your-own-ai.vercel.app)**

![An egg hatches. The creature is shown a cup and a duck, is told their names, and then says "Duck!" by itself](docs/images/demo.webp)

## Why

Every AI that people meet today already knows everything, and lives far away on somebody else's computer. This one is the other way round. It knows only what you taught it, and it stays with you.

That makes it a toy for children, a way to collect the words of a language that no big AI speaks, and a place to see for yourself what "learning" means for a machine.

## What it does

- **Learns from one look.** One moment in front of the camera is enough to begin. A second look, in another place, makes it surer.
- **Says when it does not know.** It asks "Is that a cup?" or "What is that?" instead of making something up.
- **Speaks any language.** It repeats the sound that you made, so it does not need to know the language.
- **Grows.** It gets feet, horns and arms with more words, and takes the colours of the things it has seen.
- **Shows you the inside of its head.** Things that look alike to it are close together, and it says what it could mix up.
- **Learns from friends.** Two creatures exchange a file, and each one knows what the other one knew.

| It recognises a thing | Inside its head | On a phone |
| --- | --- | --- |
| ![The creature with a sock in its eye says "Sock!"](docs/images/home.webp) | ![A map with a cup, a duck, a book and a sock](docs/images/head.webp) | <img src="docs/images/phone.webp" alt="The creature on a phone" width="200"> |

No account, no cost, no server. The pictures and the voice never leave the phone, and it works without the internet.

## How well does it learn?

Tested with 72 drawn things in front of photos, in changing light, sometimes held by a hand. It is always shown a new place and never the same picture twice.

| It knows | Looks at each | Best guess is right | Wrong when it says a word aloud |
| --- | --- | --- | --- |
| 5 things | 1 | 98.2% | 0.0% |
| 30 things | 1 | 92.5% | 0.8% |
| 30 things | 2 | 97.8% | 0.2% |
| 30 things | 3 | 98.7% | 0.2% |

When it sees something new, it says a wrong word in 0.2% to 3.1% of cases. `npm run measure` repeats the test. These are drawings, so real things in a real kitchen will be harder. [What it cannot do](docs/how-it-works.md#what-it-cannot-do) is written down.

## How it works

The eye is the first part of a known neural network, written again in Rust. It runs in the browser as **36 KB of WebAssembly**, with 5.8 MB of numbers that are loaded once.

- [How it learns](docs/how-it-works.md)
- [Architecture](docs/architecture.md)
- [Why the eye is written in Rust](docs/adr/0001-own-eye-in-rust.md), and [why it learns without training](docs/adr/0002-learn-without-training.md)
- [Design notes and references](docs/design.md)

## Run it

You need Node 22.18 or newer. The WebAssembly is already built, so Rust is not needed.

```bash
git clone https://github.com/zohad1/raise-your-own-ai.git
cd raise-your-own-ai
npm install
npm run dev        # http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm test` | Tests the mind and the eye |
| `cargo test --release` | Compares the eye with the original network in PyTorch |
| `npm run eye` | Builds the WebAssembly again. Needs Rust with `wasm32-unknown-unknown` |
| `python training/things.py`, then `npm run measure` | Draws the test pictures, and prints the table above |
| `npm run build && npm run test:e2e` | Raises a creature in Chrome, with a camera and a microphone that play a test signal |

## Deploy

One project on Vercel in the free plan, with `vercel.json` as it is. It has only files: no server, no keys, no database. Phones only open the camera on a page with `https`, which Vercel gives to every project.

## Licence

[MIT](LICENSE). The numbers of the eye come from the ResNet-34 of [torchvision](https://github.com/pytorch/vision), trained on ImageNet and published under the BSD licence.
