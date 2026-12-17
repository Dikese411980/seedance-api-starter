#!/usr/bin/env bash
set -euo pipefail

: "${HOTAPI_API_KEY:?Set HOTAPI_API_KEY first}"
JOB_ID="${JOB_ID:-seedance-t2v-$(date +%s)}"

# Live today on HotAPI. Swap endpoint slug once Seedance 2.6 rollout opens.
MODEL="seedance-2.5-spicy/text-to-video"
WEBHOOK_QUERY=""
if [[ -n "${HOTAPI_WEBHOOK_URL:-}" ]]; then
  ENCODED_WEBHOOK=$(python3 -c 'import sys, urllib.parse; print(urllib.parse.quote(sys.argv[1], safe=""))' "$HOTAPI_WEBHOOK_URL")
  WEBHOOK_QUERY="?webhook=${ENCODED_WEBHOOK}"
fi

echo "Submitting ${MODEL} with Idempotency-Key=${JOB_ID}..."
curl -sS -X POST "https://api.hotapi.ai/v1/${MODEL}${WEBHOOK_QUERY}" \
  -H "Authorization: Bearer ${HOTAPI_API_KEY}" \
  -H "Idempotency-Key: ${JOB_ID}" \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Slow tracking shot across a sunlit coastal boardwalk at dusk, ocean mist catching warm streetlights",
    "duration_seconds": 5,
    "resolution": "720p",
    "ratio": "16:9",
    "generate_audio": true,
    "output_format": "mp4"
  }'
echo
