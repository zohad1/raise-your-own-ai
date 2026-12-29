/** Puts the freshly built eye where the app finds it. It is kept in git, so the app needs no Rust. */
import { copyFileSync } from 'node:fs';

const root = `${import.meta.dirname}/..`;
copyFileSync(
  `${root}/target/wasm32-unknown-unknown/release/eye.wasm`,
  `${root}/packages/eye/files/eye.wasm`,
);
