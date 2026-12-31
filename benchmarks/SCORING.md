# Tazino translation benchmark

## What it measures

The fixed corpus contains 11 paired cases across five categories: everyday conversation, fiction/dialogue, idioms/irony, technical/formal writing, and long multi-paragraph text. Each model receives both directions for every case: 20 translations per model.

The references are review guides, not the only valid translations. They are hand-authored starter references and should be checked by a bilingual reviewer before publishing numeric claims.

## Run it

1. Install and open Ollama.
2. Install the models you want to compare and note their exact names from `ollama list`.
3. From the repository root, run:

   `node benchmarks/run.mjs --models "Hy-MT3-1.8B-Q8_0:latest,qwen2.5:3b"`

4. The runner uses only `127.0.0.1` or `localhost`; it rejects remote and cloud endpoints, never pulls models, warms each model once, then runs the same 20 cases sequentially.
5. The result is saved to `benchmarks/results.json`. Use `--output` to choose another path. Result files are ignored by Git so private source text is not committed accidentally.

The runner loads Tazino's production translation prompts and production text chunker. It sends each chunk as a separate, sequential request, preserves the source separators between returned parts, and records per-part character counts, durations, and completion reasons. Earlier parts are not passed as hidden memory to later requests. The `long-03-cross-chunk-continuity` case deliberately exceeds the default part limit in both translation directions and repeats names, identifiers, terminology, dates, and measurements to expose cross-part consistency failures. All models use the same context, output and temperature settings; Hy-MT3 retains its model-specific sampling options.

## Human review

When practical, hide model names while reviewing outputs. Score each result from 1 to 5 on:

| Dimension | 1 | 3 | 5 |
|---|---|---|---|
| Meaning | Major meaning errors | Main idea is right, nuance partly lost | Meaning and implications preserved |
| Completeness | Important material missing or invented | Minor omission/addition | No meaningful omission or invention |
| Fluency | Unnatural or hard to read | Understandable but awkward | Natural target-language writing |
| Tone and register | Tone is wrong | Broad tone preserved | Voice, register, humor and subtext preserved |
| Terminology and structure | Names, numbers or layout damaged | Some inconsistencies | Terms, names, figures and structure preserved |

Also mark critical, major and minor errors separately. A reversal of meaning, wrong negation/person, or materially wrong number/date is critical. A lost sentence, invented claim, mistranslated idiom or broken dialogue relation is major. Minor awkwardness or harmless style variation is minor.

Report score distributions and severe errors, not only a single average. Compare the same corpus, model versions, quantization and settings. Record Ollama version, hardware and repeat runs. Keep quality separate from speed. Repeat at least twice where outputs vary.

## Limitations

This starter corpus is not a certified gold dataset. Human bilingual review remains necessary; no live model is run by CI and no quality score is fabricated automatically.
