Text reader used by Upload Paint, copied unchanged (apart from removed source map links) from npm so that scanning works offline:

- `tesseract.js` 5.1.1: `tesseract.min.js`, `worker.min.js`
- `tesseract.js-core` 5.1.1: `tesseract-core-lstm.wasm.js`, `tesseract-core-simd-lstm.wasm.js`
- `@tesseract.js-data/eng` 1.0.0 (`4.0.0_best_int`): `eng.traineddata.gz`

When you replace these files, also change `SCANNER_CACHE` in `sw.js`.
