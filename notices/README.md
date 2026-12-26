# Perfetto UI v59.1 third-party notices

These notices accompany the [Perfetto UI v59.1 distribution](https://github.com/google/perfetto/releases/tag/v59.1). Keep them together with its original license, vendor manifest and embedded notices when redistributing the viewer. The respective copyright holders retain their rights.

| File | Coverage |
| --- | --- |
| [npm.txt](npm.txt) | JavaScript package licenses, copyright statements and notices, including Apache ECharts and its d3 attribution |
| [fonts.txt](fonts.txt) | Roboto Flex and Roboto Mono under the SIL Open Font License 1.1, and Material Symbols Outlined under Apache 2.0 |
| [runtime.txt](runtime.txt) | Catapult trace viewer, WebAssembly runtime, native libraries and related upstream tools |

## Sources and scope

The [upstream build script](https://github.com/google/perfetto/blob/v59.1/ui/build.mjs) assembles the viewer. The package list in npm.txt covers 49 package names and versions identified by pnpm paths in the distributed frontend bundle, plus the declared runtime dependency noice-json-rpc. Each package archive was checked against its integrity value in the [v59.1 lockfile](https://github.com/google/perfetto/blob/v59.1/ui/pnpm-lock.yaml). Where the package did not ship the full text, the corresponding HSLuv tag or syntaqlite source revision supplies it. The zlib port notice also accompanies pako.

The font notices use the copyrights embedded in the three WOFF2 files and license texts from Google Fonts and Material Design Icons. The additional runtime notices include libraries and tools referenced in [Perfetto's build dependencies](https://github.com/google/perfetto/blob/v59.1/tools/install-build-deps), as well as the legacy Catapult viewer. These notices document upstream components and may include optional dependencies. They do not identify every object linked into each WebAssembly binary.

The accompanying source links identify where the license texts came from. Reading these notices or using local copies of the viewer does not require fetching the package archives.
