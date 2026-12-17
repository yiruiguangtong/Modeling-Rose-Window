# Project progress

Stage 0 accepted at `94be4b4`. Work proceeds in three batches as described in
[PLAN.md](PLAN.md). The stage selector and URL fragments keep each result accessible.

## Batch 1

### Stage 1 · Primitive gallery

Implemented six 2D constructions, individual inspection, editable dimensions,
symmetry axes, control and sample points, centers, endpoints and construction
circles. The primitives store circular definitions separately from the display
paths. Arcs are sampled at up to 128 intervals per revolution. Joins must agree
within 10⁻⁸ model units. Closed paths reuse their first point. An isolated
arch or partial arc is intentionally open.

- `npm test` passed 17/17 including placement, projection, parameter errors,
  endpoints, closure, winding and symmetry.
- Chrome passed all six selections, guide toggles, maximum arch proportions
  and switching to Stage 0 and back. No console errors.
- The overview omits the large arch construction circles to keep adjacent
  profiles clear. Select **Pointed arch** to see both in full.
- Built-in stage links start with `#stage-0` and `#stage-1`.
