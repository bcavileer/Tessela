# Lean experiments

This isolated Lean 4.36 project uses Mathlib for small exact geometry proofs.
It is not part of the browser or Worker runtime.

## First experiment

`TessellaProofs/P3Area.lean` models the acute-triangle branch of the P3
Robinson-triangle subdivision in `client/src/lib/tilings/penrose.ts`.
For arbitrary real vertices and any real interpolation parameter, it proves
that the sum of the children's signed areas equals the parent's signed area.
The parameter is symbolic, so the identity applies to the ideal exact-real
golden-ratio parameter as well as other interpolation values.

This proves an identity about the Lean model only. It does not verify the
TypeScript implementation, the triangle's golden-ratio shape, the other
subdivision branch, matching rules, or coverage of the plane.

## Build

From this directory, run:

```sh
lake build
```
