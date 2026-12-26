# n8n Starter Workflow

Import [`seedance-2-5-async-webhook-workflow.json`](seedance-2-5-async-webhook-workflow.json) into n8n for an out-of-the-box **Submit -> Wait 5s -> Poll -> Download MP4** workflow:

1. Create an **HTTP Header Auth** credential with header name `Authorization` and value `Bearer hk_live_...` (or install the official [`n8n-nodes-hotapi`](https://www.npmjs.com/package/n8n-nodes-hotapi) community node for native `seedance-2.5-spicy`, `seedance-2.5-flash-spicy`, and 4K upscaling UI fields).
2. Attach that credential to **Submit Seedance 2.5 Task** and **Poll Task Status** (leave **Download Output MP4** unauthenticated because output CDN URLs are pre-signed). The polling loop waits 5s per cycle up to 360 attempts (30 minutes / `1800s`, matching the Python and TypeScript templates for long 4K/30s renders) and raises an error on `failed`, `cancelled`, `expired`, or timeout.
3. The included workflow defaults to `seedance-2.5-spicy/text-to-video`. To target live **Seedance 2.6** or **Seedance 2.6 Flash**, set `model` in **Set Seedance Config** to `seedance-2.6-spicy/text-to-video` (`720p`, `1080p`, or `4k`) or `seedance-2.6-flash-spicy/text-to-video` (`480p`, `720p`, or `1080p`).

## Optional: Production Webhook Verification (`HotAPI-Signature`)

For high-volume queues, pass `?webhook=<url-encoded-webhook-url>` on submission and verify incoming deliveries in a separate Webhook trigger flow:

1. Enable **Raw Body** (`options.rawBody = true`) on the n8n **Webhook** trigger node so signatures are computed over exact received bytes.
2. Parse `HotAPI-Signature` (`t=<unix_seconds>,v1=<hex_hmac>`):
   - Reject timestamps older than **300 seconds** (`Math.abs(nowSeconds - Number(t)) > 300`) to prevent replay attacks.
   - Compute `HMAC-SHA256(secret, `${t}.${rawBody}`)` using n8n's built-in **Crypto** node (or a **Code** node if `NODE_FUNCTION_ALLOW_BUILTIN=crypto` is enabled in your n8n instance) and compare in constant time against `v1`.
3. Deduplicate on `HotAPI-Event-Id` (or `event.id`) and return `200 OK` within 10 seconds before downloading assets asynchronously.
