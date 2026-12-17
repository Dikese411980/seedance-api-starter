# Seedance API Starter (`HotAPI`)

Runnable starter templates (Python, TypeScript, cURL, and n8n) for **live Seedance 2.5 / 2.5 Flash** on [HotAPI](https://hotapi.ai/en), paired with a unit-tested **Seedance 2.5 vs 2.6 / 2.6 Flash Token & Budget Estimator CLI**.

> **Live vs upcoming status:** Seedance 2.6 (`dreamina-seedance-2-6-261215`) and Seedance 2.6 Flash (`dreamina-seedance-2-6-flash-261215`) were announced on December 16, 2026 and **API rollout is still pending**. Seedance 3.0 was announced at a December 16 media briefing for around Spring Festival 2027 (no official specification documents or pricing published yet). All runnable templates in this repository execute against live [`seedance-2.5-spicy`](https://hotapi.ai/en/models/seedance-2.5-spicy) and [`seedance-2.5-flash-spicy`](https://hotapi.ai/en/models/seedance-2.5-flash-spicy) today with swappable model constants.

## Seedance roadmap (`2.5 -> 2.6 / 2.6 Flash -> 3.0`)

| Generation | Status | Resolutions | Duration / FPS | Key changes |
| --- | --- | --- | --- | --- |
| **Seedance 2.5 / 2.5 Flash** | **Live on HotAPI** | `480p`, `720p`, `1080p`, `4k` (`2.5`); `480p`, `720p` (`2.5 Flash`) | `4-30s`, `24fps` | Live HotAPI PAYG (`1000 credits = $1`): `2.5` from `$0.2056/s`, `2.5 Flash` from `$0.136/s`, `480p` draft -> `1080p`/`4k` finalize on `2.5` |
| **Seedance 2.6 / 2.6 Flash** | Announced Dec 16, 2026 (**API pending**) | `720p`, `1080p`, `4k` (`2.6`); `720p`, `1080p` (`2.6 Flash`) | `4-30s`, `24fps` | Drops `480p`; `2.6 Flash` gains `1080p` (~34% lower list rate than `2.6`); adds Video Extension |
| **Seedance 3.0** | Announced Dec 16, 2026 (**TBA**) | TBA | TBA | Planned around Spring Festival 2027 with major changes; no official specs or pricing published yet |

Deep dives: [Seedance 2.6 & 2.6 Flash Pricing vs 2.5](https://hotapi.ai/en/blog/seedance-2-6-api-pricing-vs-2-5) · [Seedance 3.0 API Release Tracker](https://hotapi.ai/en/blog/seedance-3-0-api-release-tracker)

## Token & Budget Estimator CLI

Published Seedance 2.6 simplified token formula:

```text
tokens = (output_width * output_height * 24 * total_duration) / 1024
```

*(Note: Actual metered video frames include `+1` frame, `floor(((total_duration * 24) + 1) * width * height / 1024)`, which is ~0.8% higher on 5-second clips; the estimator reports both values.)*

- **Seedance 2.6 vs 2.6 Flash Published Catalog List (`2.6` vs `2.6 Flash`)**: compares published token list rates (`5s` `16:9` `720p` = `108,000` tokens -> `$1.220` on `2.6`, `$0.799` on `2.6 Flash`; `+5.3%–6.4%` over 2.5 list).
- **Live HotAPI PAYG Budget Estimate**: calculates live HotAPI credit spend (`1000 credits = $1`, including `input_duration + output_duration` billing on `2.5` video-input jobs). HotAPI `2.6` / `2.6 Flash` PAYG credit rates are TBA until live task billing verification.

Run the estimator in Python or TypeScript (zero API key required):

```bash
# Python
python3 python/estimator.py --resolution 720p --duration 5
python3 python/estimator.py --resolution 1080p --duration 5 --clips 100 --pipelines

# TypeScript (Bun or Node 22.18+)
bun run typescript/estimator.ts --resolution 720p --duration 5 --json
```

## Runnable templates (live Seedance 2.5)

Export your API key from the [HotAPI dashboard](https://hotapi.ai/en/dashboard):

```bash
export HOTAPI_API_KEY="hk_live_..."
```

| Template | Python (`hotapi`) | TypeScript (`hotapi-sdk`) | cURL |
| --- | --- | --- | --- |
| **Seedance 2.5 text-to-video** | [`python/seedance_2_5_text_to_video.py`](python/seedance_2_5_text_to_video.py) | [`typescript/seedance-2-5-text-to-video.ts`](typescript/seedance-2-5-text-to-video.ts) | [`curl/seedance_2_5_text_to_video.sh`](curl/seedance_2_5_text_to_video.sh) |
| **Seedance 2.5 Flash image-to-video** | [`python/seedance_2_5_flash_image_to_video.py`](python/seedance_2_5_flash_image_to_video.py) | [`typescript/seedance-2-5-flash-image-to-video.ts`](typescript/seedance-2-5-flash-image-to-video.ts) | [`curl/seedance_2_5_flash_image_to_video.sh`](curl/seedance_2_5_flash_image_to_video.sh) |
| **Seedance 2.5 Flash text-to-video** | — | — | [`curl/seedance_2_5_flash_text_to_video.sh`](curl/seedance_2_5_flash_text_to_video.sh) |
| **480p draft -> 1080p finalize** | [`python/seedance_2_5_draft_to_1080p.py`](python/seedance_2_5_draft_to_1080p.py) | [`typescript/seedance-2-5-draft-to-1080p.ts`](typescript/seedance-2-5-draft-to-1080p.ts) | [`curl/seedance_2_5_draft_to_1080p.sh`](curl/seedance_2_5_draft_to_1080p.sh) |
| **n8n Submit -> Poll -> Download** | — | — | [`n8n/seedance-2-5-async-webhook-workflow.json`](n8n/seedance-2-5-async-webhook-workflow.json) |

## Tests (zero credits spent)

```bash
# Python unit tests
uv run --with pytest pytest python/tests -v

# TypeScript / Bun unit tests
bun test typescript/estimator.test.ts
```

## License

[MIT](LICENSE)
