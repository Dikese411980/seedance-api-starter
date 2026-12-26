# Seedance API Starter (`HotAPI`)

**Uncensored / relaxed-moderation Seedance 2.6 & 2.6 Flash Video API** — no arbitrary moderation layer (strict 18+, no-CSAM, and no-NCII red lines only).

Runnable starter templates (Python, TypeScript, cURL, and n8n) for **live Seedance 2.6, 2.6 Flash, 2.5, 2.5 Flash, and 2.0** on [HotAPI](https://hotapi.ai/en), paired with a unit-tested **Seedance Token & Budget Estimator CLI**.

- **Direct model pages:** [`seedance-2.6-spicy`](https://hotapi.ai/en/models/seedance-2.6-spicy) · [`seedance-2.6-flash-spicy`](https://hotapi.ai/en/models/seedance-2.6-flash-spicy) · [`seedance-2.5-spicy`](https://hotapi.ai/en/models/seedance-2.5-spicy) · [`seedance-2.5-flash-spicy`](https://hotapi.ai/en/models/seedance-2.5-flash-spicy) · [`seedance-2.0-spicy`](https://hotapi.ai/en/models/seedance-2.0-spicy)
- **Pay-as-you-go from $10** (`1,000 credits = $1.00`, no subscription)
- **Payment rails:** USDT (0% fee) + Card, Apple Pay, Google Pay
- **100% auto-refund** on failed or rejected tasks
- **Production reliability:** `Idempotency-Key`, HMAC-SHA256 `HotAPI-Signature` webhooks, `24h` upload / `7d` output retention

> **All Seedance 2.6 & 2.6 Flash endpoints are live on HotAPI.** Support covers `text-to-video`, `image-to-video`, `reference-to-video`, `video-to-video`, and `extend-video` (`4–30s` or `-1` auto duration, synced audio, MP4/MOV, optional `return_last_frame`, deterministic `seed`). `1080p` and `4k` on Seedance 2.6 output 10-bit H.265/HEVC.

## Live HotAPI Seedance Pricing (`1,000 credits = $1.00`)

Verified against `https://api.hotapi.ai/v1/models` and `openapi.json`:

| Model | Slug | Resolutions | Duration | Live Rate (USD/s, credits/s) | Min Charge |
| --- | --- | --- | --- | --- | --- |
| **[Seedance 2.6](https://hotapi.ai/en/models/seedance-2.6-spicy)** | `seedance-2.6-spicy` | `720p`, `1080p`, `4k` | `4–30s` / `-1` | `720p` `$0.51` (`510 cr`) · `1080p` `$1.25` (`1,250 cr`) · `4k` `$2.03` (`2,030 cr`) | `$2.04` T2V/I2V/R2V (`$4.08` V2V, `$3.06` extend) |
| **[Seedance 2.6 Flash](https://hotapi.ai/en/models/seedance-2.6-flash-spicy)** | `seedance-2.6-flash-spicy` | `480p`, `720p`, `1080p` | `4–30s` / `-1` | `480p` `$0.08` (`80 cr`) · `720p` `$0.164` (`164 cr`) · `1080p` `$0.33` (`330 cr`) | `$0.32` T2V/I2V/R2V (`$0.64` V2V, `$0.48` extend) |
| **[Seedance 2.5](https://hotapi.ai/en/models/seedance-2.5-spicy)** | `seedance-2.5-spicy` | `480p`, `720p`, `1080p`, `4k` | `4–30s` | `480p` `$0.2056` · `720p` `$0.4624` · `1080p` `$1.1372` · `4k` `$1.8272` | `$0.8224` (`draft-to-video` `$4.5488`) |
| **[Seedance 2.5 Flash](https://hotapi.ai/en/models/seedance-2.5-flash-spicy)** | `seedance-2.5-flash-spicy` | `480p`, `720p` | `4–30s` | `480p` `$0.136` · `720p` `$0.304` | `$0.544` (`$1.088` V2V) |
| **[Seedance 2.0](https://hotapi.ai/en/models/seedance-2.0-spicy)** | `seedance-2.0-spicy` | `480p`, `720p`, `1080p`, `4k` | `4–15s` | `480p` `$0.14` · `720p` `$0.304` · `1080p` `$0.748` · `4k` `$1.556` | `$0.56` |
| **[Seedance 2.0 Fast](https://hotapi.ai/en/models/seedance-2.0-fast-spicy)** | `seedance-2.0-fast-spicy` | `480p`, `720p` | `4–15s` | `480p` `$0.053` · `720p` `$0.113` | `$0.212` |
| **[Seedance 2.0 Mini](https://hotapi.ai/en/models/seedance-2.0-mini-spicy)** | `seedance-2.0-mini-spicy` | `480p`, `720p` | `4–15s` | `480p` `$0.030` · `720p` `$0.060` | `$0.12` |

*Seedance 2.5 and 2.6 reference/video-input routes bill probed reference-video input duration plus output duration. Check live rates anytime via `GET https://api.hotapi.ai/v1/models`.*

## Seedance 2.6 / 2.6 Flash Endpoints

| Endpoint | Required Fields | Notes |
| --- | --- | --- |
| `POST /v1/seedance-2.6-spicy/text-to-video` | `prompt`, `duration_seconds` | `720p`/`1080p`/`4k`, `ratio`, `generate_audio`, `output_format` (`mp4`/`mov`), `return_last_frame`, `seed` |
| `POST /v1/seedance-2.6-spicy/image-to-video` | `image_url`, `duration_seconds` | First frame + optional `last_frame_url` interpolation |
| `POST /v1/seedance-2.6-spicy/reference-to-video` | `duration_seconds` | Up to 30 images, 10 audio clips, 10 video clips (`<=30s` total) |
| `POST /v1/seedance-2.6-spicy/video-to-video` | `reference_video_urls`, `prompt` | Edit 1–10 reference videos (`<=30s` total) |
| `POST /v1/seedance-2.6-spicy/extend-video` | `reference_video_urls`, `prompt`, `duration_seconds` | Extend 1–10 reference videos (`>=2s` each, `<=30s` total) |

Replace `seedance-2.6-spicy` with `seedance-2.6-flash-spicy` for fast `480p`/`720p`/`1080p` generation.

## Quickstart

Export your API key from the [HotAPI dashboard](https://hotapi.ai/en/dashboard):

```bash
export HOTAPI_API_KEY="hk_live_..."
```

### Python (`hotapi`)

```bash
pip install -r python/requirements.txt
python3 python/seedance_2_6_text_to_video.py
python3 python/seedance_2_6_flash_image_to_video.py https://example.com/frame.png
```

### TypeScript (`hotapi-sdk`)

```bash
cd typescript && npm install
node seedance-2-6-text-to-video.ts
node seedance-2-6-flash-image-to-video.ts https://example.com/frame.png
```

### cURL

```bash
bash curl/seedance_2_6_text_to_video.sh
bash curl/seedance_2_6_flash_text_to_video.sh
bash curl/seedance_2_6_extend_video.sh https://example.com/source.mp4
```

## Runnable Templates

| Template | Python (`hotapi`) | TypeScript (`hotapi-sdk`) | cURL |
| --- | --- | --- | --- |
| **Seedance 2.6 text-to-video** | [`python/seedance_2_6_text_to_video.py`](python/seedance_2_6_text_to_video.py) | [`typescript/seedance-2-6-text-to-video.ts`](typescript/seedance-2-6-text-to-video.ts) | [`curl/seedance_2_6_text_to_video.sh`](curl/seedance_2_6_text_to_video.sh) |
| **Seedance 2.6 Flash image-to-video** | [`python/seedance_2_6_flash_image_to_video.py`](python/seedance_2_6_flash_image_to_video.py) | [`typescript/seedance-2-6-flash-image-to-video.ts`](typescript/seedance-2-6-flash-image-to-video.ts) | — |
| **Seedance 2.6 Flash text-to-video** | — | — | [`curl/seedance_2_6_flash_text_to_video.sh`](curl/seedance_2_6_flash_text_to_video.sh) |
| **Seedance 2.6 extend-video** | — | — | [`curl/seedance_2_6_extend_video.sh`](curl/seedance_2_6_extend_video.sh) |
| **Seedance 2.5 text-to-video** | [`python/seedance_2_5_text_to_video.py`](python/seedance_2_5_text_to_video.py) | [`typescript/seedance-2-5-text-to-video.ts`](typescript/seedance-2-5-text-to-video.ts) | [`curl/seedance_2_5_text_to_video.sh`](curl/seedance_2_5_text_to_video.sh) |
| **Seedance 2.5 Flash image-to-video** | [`python/seedance_2_5_flash_image_to_video.py`](python/seedance_2_5_flash_image_to_video.py) | [`typescript/seedance-2-5-flash-image-to-video.ts`](typescript/seedance-2-5-flash-image-to-video.ts) | [`curl/seedance_2_5_flash_image_to_video.sh`](curl/seedance_2_5_flash_image_to_video.sh) |
| **Seedance 2.5 Flash text-to-video** | — | — | [`curl/seedance_2_5_flash_text_to_video.sh`](curl/seedance_2_5_flash_text_to_video.sh) |
| **480p draft -> 1080p finalize (2.5)** | [`python/seedance_2_5_draft_to_1080p.py`](python/seedance_2_5_draft_to_1080p.py) | [`typescript/seedance-2-5-draft-to-1080p.ts`](typescript/seedance-2-5-draft-to-1080p.ts) | [`curl/seedance_2_5_draft_to_1080p.sh`](curl/seedance_2_5_draft_to_1080p.sh) |
| **n8n Submit -> Poll -> Download** | — | — | [`n8n/seedance-2-5-async-webhook-workflow.json`](n8n/seedance-2-5-async-webhook-workflow.json) |

## Token & Budget Estimator CLI

Compare published token math (`tokens = (W * H * 24 * total_duration) / 1024`, plus `+1` metered frame nuance) alongside **live HotAPI PAYG rates** for Seedance 2.6, 2.6 Flash, 2.5, 2.5 Flash, 2.0, 2.0 Fast, and 2.0 Mini:

```bash
# Python (zero API key required)
python3 python/estimator.py --resolution 720p --duration 5
python3 python/estimator.py --resolution 1080p --duration 5 --clips 100 --pipelines

# TypeScript (Bun or Node 22.18+)
bun run typescript/estimator.ts --resolution 720p --duration 5 --json
```

## Webhook Verification (`HotAPI-Signature`)

Submit with `?webhook=https://your-app.example.com/hooks/hotapi`. Every webhook delivery sends:
- `HotAPI-Signature`: `t=<unix_seconds>,v1=<hmac_sha256_hex>`
- `HotAPI-Timestamp`: same Unix-seconds timestamp
- `HotAPI-Event-Id`: idempotency key (deduplicate on it)

Verify `HMAC-SHA256(secret, f"{t}.{raw_body}")` in constant time and reject timestamps older than `300` seconds. Full runnable receivers live in [`hotapi-examples`](https://github.com/Dikese411980/hotapi-examples).

## Tests (zero credits spent)

```bash
# Python unit tests
uv run --with pytest pytest python/tests -v

# TypeScript / Bun unit tests
bun test typescript/estimator.test.ts
```

## Related Resources

- [HotAPI Seedance 2.6](https://hotapi.ai/en/models/seedance-2.6-spicy) · [Seedance 2.6 Flash](https://hotapi.ai/en/models/seedance-2.6-flash-spicy)
- [HotAPI Pricing](https://hotapi.ai/en/pricing) · [API Docs](https://hotapi.ai/en/docs/getting-started) · [All Models](https://hotapi.ai/en/models)
- [`hotapi-examples`](https://github.com/Dikese411980/hotapi-examples) · [`wan-video-api-starter`](https://github.com/Dikese411980/wan-video-api-starter) · [`minimax-h3-api-starter`](https://github.com/Dikese411980/minimax-h3-api-starter)
- [Official Python SDK (`hotapi`)](https://pypi.org/project/hotapi/) · [Official TypeScript SDK (`hotapi-sdk`)](https://www.npmjs.com/package/hotapi-sdk)

## License

[MIT](LICENSE)
