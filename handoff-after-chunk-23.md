# RP Engineering Studio — Handoff after Chunk 23 (branch prediction & speculative execution)

Status: implemented, tested, awaiting user inspection/approval. Chunk 24 NOT started.

## What exists
- `src/cpu/predict/`: `config.ts` (PredictorConfig, kinds, validation, validated import), `btb.ts` (direct-mapped tagged BTB), `direction.ts` (static NT/T/BTFNT, one-bit, two-bit), `predictor.ts` (BranchPredictor: predict/resolve/recordRecovery/stats/inspect/reset/export/import, bounded logs), `compare.ts` (all predictors vs sequential reference), `examples.ts` (10 programs).
- Engine (`pipeline/engine.ts`): IF predicts via BTB (only PC used), prediction record attached to IfId/IdEx entries, EX compares predicted vs actual NEXT PC (redirect only on mismatch), recovery record built from the flushes, predictor trained once at commit. Inactive (predictor = null) when kind = 'none'.
- `PipelineConfig.prediction` (default kind 'none'); document format 21; `sanitizeCpu` imports the predictor block separately.
- UI: `src/components/PredictionPanels.tsx` (config fields, summary, accuracy, branch history, BTB, recovery, timeline, comparison); wired in CpuView/PipelinePanels/useCpu.
- README section "Chunk 23" documents everything; tests: predict-units 31, predict-integration 28, predict-examples 14, predict-persistence 4 (+ tests/predictHelpers.ts).

## Key facts
- ISA has absolute branch targets, IF has no decode → predictor is BTB-driven; first execution of any branch is a BTB miss (sequential fallback). BTFNT = target ≤ PC.
- BTB trained with every resolved branch/jump; direction tables trained for conditional branches only; wrong-path branches train nothing (squashed counter).
- Recovery iff predicted next PC ≠ actual next PC; direction accuracy is separate (target = PC+1 gives wrong direction without recovery).
- Wrong-path stores are safe because at EX-resolution only ID/IF hold younger instructions (tested on every recovery).
- cycles = completed + 4 + stalls + recoveryCycles (default config); predictionsMade = btbHits + invalid + squashed + inFlight (every cycle).
- Measured cycles (none/ANT/AT/BTFNT/1b/2b): mixed 50/44/50/44/44/46; loop 46/46/36/36/36/36; repeated 86/86/54/72/54/54; alternating 109/109/93/91/103/103; combined 72/72/68/68/68/68.

## Not implemented / limits
OoO, renaming, ROB, superscalar, RAS, tournament/perceptron, set-associative BTB, predictor with `stall` policy, saved results/logs; cold predictor each reset; Firefox/Safari untested.

## Suggested next (needs approval)
Chunk 24 candidates: a cache / memory-hierarchy model (I-cache feeding IF, variable-latency MEM — exercises the isolated `accessMemory`), or ISA v2 (subroutines/stack, shifts, `.data`) which would also enable a return-address stack. Not started.
