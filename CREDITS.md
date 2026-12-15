# Credits

AdCamp Video System (AVS) was built by Chris Serra for AdCamp members. These people and projects made it possible.

## Methods and code

- **AI Video Editor by Ryan Musselman** (skool.com/aice). Much of how AVS works was learned from his course: cutting
  only in the pauses, timing every word, keeping the voice clean and even, checking every cut, and how the cards and the
  stage look. AVS's code for all of it was written from scratch. If you want to go deeper on AI video editing, his
  course is where this started.
- **Shortify by Claude Code Club** (claudecodeclub.ai, a free guide and video). Ideas for proof shots, the post kit,
  holding the hook on screen, punch captions, music that dips under your voice, and the light paper backgrounds.
  AVS's versions were written in its own code.
- **Chris Serra**: the vertical engine itself, the last-take selector, the base builds and the four starter
  looks (Clean Talk, Big Energy, Soft Story, Show and Tell), paid ad mode, the companion pack, words behind you, the film grade, cutting outdoor footage, and in 2.0 saved
  styles built from reels you like, the Picker, the eight caption styles, carousels and cards, beat versions
  and joining clips.

## Software (downloaded by the installer, each under its own license)

| What | Used for | License |
|---|---|---|
| Remotion | renders the video | Remotion License: free for individuals and companies with up to 3 employees, company license otherwise (remotion.pro) |
| WhisperX | word-level timing | BSD-2-Clause |
| faster-whisper / CTranslate2 | speech to text | MIT |
| PyTorch, torchaudio | runs the speech models | BSD-style |
| wav2vec2 (via torchaudio) | word alignment model | MIT (fairseq) |
| Whisper speech models, base and small (Systran's faster-whisper conversions of OpenAI Whisper) | speech to text | MIT |
| Voice activity model (pyannote segmentation, bundled with WhisperX, its usage reporting turned off) | finds where you're speaking | MIT |
| MediaPipe (Google) and its selfie segmentation model | cuts you out for "words behind you" | Apache-2.0 |
| FFmpeg (static build by Martin Riedl, downloaded by the installer, not shipped in AVS) | video and audio processing | GPL (this build includes x264) |
| Node.js | runs the renderer | MIT |
| Lucide icons (lucide-react) | the icons in Icon Strike | ISC |
| uv | installs Python privately | MIT / Apache-2.0 |
| yt-dlp | On Windows it is installed from its Python package under the Unlicense. It brings in reels you like, to study their look. When a download fails, it updates itself from its official GitHub releases and tries again, so it keeps working when sites change | Unlicense source. The macOS app the installer downloads bundles GPLv3+ code, so that download is GPLv3+ |
| Chrome Headless Shell (Google, from Chromium) | draws every frame of your video | BSD-style (Chromium) |
| The renderer's other packages (React and the libraries Remotion depends on, installed by npm) | building the video | each under its own license, listed in `engine/node_modules` |
| Hanken Grotesk, Inter, Montserrat, DM Sans, Poppins, Playfair Display, Instrument Serif, DM Serif Display, Fraunces, Anton, Bebas Neue, Oswald, Archivo, Inter Tight, Barlow Condensed, Caveat | caption, card, note and carousel fonts (Google Fonts) | SIL Open Font License 1.1 |

Sound effects: `engine/sounds/sfx/` (whoosh, land, click, impact, pop, ding, riser) are synthesized from scratch by `engine/scripts/make_sounds.py`.
No samples or recordings. Use them anywhere.

Ideas, not code: the storyboard with notes, the needs pass, and lining a sound's loudest moment up on its event were
learned from Reel Kit by Justyn Berkovits (MIT, justyn.ai). AVS's versions were written from scratch.

The Picker's preview clips are AVS rendering its own sample video. The screenshot effects show a capture of AVS's
own GitHub page.

Music is never included in AVS. When you ask for music by vibe, AVS searches Openverse (openverse.org, a free
library of openly licensed media) for tracks licensed CC0 or CC BY, or marked public domain by the uploader. CC0 and CC BY allow commercial use, ads
included. Almost every track found this way is CC BY and needs the credit line.
You choose each one. The license details come from Openverse and the track's uploader, not from AVS, so each kept
track is recorded in `engine/sounds/music/LICENSES.md` with its creator, source link and license for you to check.
A CC BY track's credit line is added to your caption draft: keep it wherever you post that video. Platforms can
still flag music in any video or ad. You can also add music you hold a license for.

## Package license index

The following groups use the installed package metadata, license files, Python requirement sets and renderer lockfile. The original notices in each installed distribution apply, including separate terms for bundled components. The Windows launcher downloads the Gyan FFmpeg essentials build separately. The preview ZIP contains no FFmpeg binaries.

### Speech and video tools

- **Apache-2.0** — absl-py, aiosignal, flatbuffers, frozenlist, googleapis-common-protos, grpcio, hf-xet, huggingface_hub, hyperpyyaml, jax, jaxlib, lightning, lightning-utilities, mediapipe, ml_dtypes, multidict, nltk, opencv-contrib-python, opentelemetry-api, opentelemetry-exporter-http-transport, opentelemetry-exporter-otlp, opentelemetry-exporter-otlp-common, opentelemetry-exporter-otlp-proto-common, opentelemetry-exporter-otlp-proto-grpc, opentelemetry-exporter-otlp-proto-http, opentelemetry-proto, opentelemetry-sdk, opentelemetry-semantic-conventions, propcache, pytorch-lightning, requests, safetensors, sentencepiece, sortedcontainers, speechbrain, tokenizers, torchmetrics, transformers, tzdata, yarl
- **Apache-2.0 AND CNRI-Python** — regex
- **Apache-2.0 AND MIT** — aiohttp
- **Apache-2.0 OR BSD-2-Clause** — packaging
- **BSD** — antlr4-python3-runtime, contourpy, cycler, Jinja2, kiwisolver, mpmath, numpy, omegaconf, pandas, protobuf, scipy, semver, soundfile, sympy, torchaudio, torchcodec, torchvision
- **BSD-2-Clause** — Pygments, whisperx
- **BSD-3-Clause** — av, click, cloudpickle, fsspec, idna, joblib, MarkupSafe, networkx, pycparser, python-dateutil, scikit-learn, threadpoolctl, torch
- **Dual License** — python-dateutil
- **ISC License** — shellingham
- **MIT** — alembic, annotated-doc, asteroid-filterbanks, attrs, charset-normalizer, coloredlogs, colorlog, ctranslate2, docopt, einops, faster-whisper, filelock, fonttools, humanfriendly, julius, Mako, markdown-it-py, mdurl, narwhals, onnxruntime, opt_einsum, optuna, pip, primePy, pyannote-audio, pyannote-core, pyannote-database, pyannote-metrics, pyannote-pipeline, pyannoteai-sdk, pyparsing, pytorch-metric-learning, pytz, PyYAML, rich, ruamel-yaml, ruamel-yaml-clib, setuptools, six, sounddevice, SQLAlchemy, tabulate, tensorboardx, torch-audiomentations, torch_pitch_shift, typer, urllib3
- **MIT-0** — cffi
- **MIT-CMU** — pillow
- **MPL-2.0** — certifi
- **MPL-2.0 AND MIT** — tqdm
- **Matplotlib license** — matplotlib
- **PSF-2.0** — aiohappyeyeballs, typing_extensions
- **PSFL** — defusedxml

### Renderer packages

- **0BSD** — tslib
- **Apache-2.0** — @webassemblyjs/leb128, @xtuc/long, baseline-browser-mapping, human-signals, typescript
- **BSD-2-Clause** — dotenv, eslint-scope, esprima, esrecurse, estraverse, extract-zip, glob-to-regexp, terser, uri-js, webidl-conversions
- **BSD-3-Clause** — @xtuc/ieee754, fast-uri, source-map, source-map-js
- **CC-BY-4.0** — caniuse-lite
- **ISC** — electron-to-chromium, graceful-fs, icss-utils, isexe, lru-cache, lucide-react, once, picocolors, postcss-modules-extract-imports, postcss-modules-scope, postcss-modules-values, semver, signal-exit, which, wrappy, yallist
- **MIT** — @babel/parser, @esbuild/aix-ppc64, @esbuild/android-arm, @esbuild/android-arm64, @esbuild/android-x64, @esbuild/darwin-arm64, @esbuild/darwin-x64, @esbuild/freebsd-arm64, @esbuild/freebsd-x64, @esbuild/linux-arm, @esbuild/linux-arm64, @esbuild/linux-ia32, @esbuild/linux-loong64, @esbuild/linux-mips64el, @esbuild/linux-ppc64, @esbuild/linux-riscv64, @esbuild/linux-s390x, @esbuild/linux-x64, @esbuild/netbsd-arm64, @esbuild/netbsd-x64, @esbuild/openbsd-arm64, @esbuild/openbsd-x64, @esbuild/sunos-x64, @esbuild/win32-arm64, @esbuild/win32-ia32, @esbuild/win32-x64, @jridgewell/gen-mapping, @jridgewell/resolve-uri, @jridgewell/source-map, @jridgewell/sourcemap-codec, @jridgewell/trace-mapping, @remotion/media-utils, @remotion/streaming, @remotion/studio, @remotion/studio-server, @remotion/studio-shared, @remotion/zod-types, @types/eslint, @types/eslint-scope, @types/estree, @types/json-schema, @types/node, @types/prop-types, @types/react, @types/yauzl, @webassemblyjs/ast, @webassemblyjs/floating-point-hex-parser, @webassemblyjs/helper-api-error, @webassemblyjs/helper-buffer, @webassemblyjs/helper-numbers, @webassemblyjs/helper-wasm-bytecode, @webassemblyjs/helper-wasm-section, @webassemblyjs/ieee754, @webassemblyjs/utf8, @webassemblyjs/wasm-edit, @webassemblyjs/wasm-gen, @webassemblyjs/wasm-opt, @webassemblyjs/wasm-parser, @webassemblyjs/wast-printer, acorn, ajv, ajv-formats, ajv-keywords, ast-types, big.js, browserslist, buffer-crc32, buffer-from, chrome-trace-event, commander, cross-spawn, css-loader, cssesc, csstype, debug, define-lazy-prop, emojis-list, end-of-stream, enhanced-resolve, es-module-lexer, esbuild, escalade, events, execa, fast-deep-equal, fast-json-stable-stringify, fd-slicer, get-stream, has-flag, is-docker, is-stream, is-wsl, jest-worker, js-tokens, json-parse-even-better-errors, json-schema-traverse, json5, kleur, loader-runner, loader-utils, lodash.sortby, loose-envify, merge-stream, mime-db, mime-types, mimic-fn, minimist, ms, nanoid, neo-async, node-releases, npm-run-path, onetime, open, path-key, pend, postcss, postcss-modules-local-by-default, postcss-selector-parser, postcss-value-parser, prompts, pump, punycode, react, react-dom, react-refresh, recast, require-from-string, scheduler, schema-utils, shebang-command, shebang-regex, sisteransi, source-map-support, strip-final-newline, style-loader, supports-color, tapable, terser-webpack-plugin, tiny-invariant, tr46, undici-types, update-browserslist-db, util-deprecate, watchpack, webpack, webpack-sources, whatwg-url, ws, yauzl, zod
- **Remotion License** — @remotion/bundler, @remotion/cli, @remotion/compositor-darwin-arm64, @remotion/compositor-darwin-x64, @remotion/compositor-linux-arm64-gnu, @remotion/compositor-linux-arm64-musl, @remotion/compositor-linux-x64-gnu, @remotion/compositor-linux-x64-musl, @remotion/compositor-win32-x64-msvc, @remotion/google-fonts, @remotion/media-parser, @remotion/player, @remotion/renderer, remotion
- **Unlicense** — fs-monkey, memfs
