#!/usr/bin/env bash
set -euo pipefail

# Seedance 2.6 Flash text-to-video (480p/720p/1080p, 4-30s or -1 auto)
# Live endpoint: POST https://api.hotapi.ai/v1/seedance-2.6-flash-spicy/text-to-video
: "${HOTAPI_API_KEY:?Export HOTAPI_API_KEY=hk_live_... first}"

IDEMPOTENCY_KEY="${JOB_ID:-seedance26-flash-t2v-$(date +%s)}"
WEBHOOK_QS=""
if [[ -n "${HOTAPI_WEBHOOK_URL:-}" ]]; then
  ENCODED_URL="$(python3 -c 'import sys, urllib.parse; print(urllib.parse.quote(sys.argv[1], safe=""))' "${HOTAPI_WEBHOOK_URL}")"
  WEBHOOK_QS="?webhook=${ENCODED_URL}"
fi

RESPONSE="$(curl -sS -X POST "https://api.hotapi.ai/v1/seedance-2.6-flash-spicy/text-to-video${WEBHOOK_QS}" \
  -H "Authorization: Bearer ${HOTAPI_API_KEY}" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: ${IDEMPOTENCY_KEY}" \
  -d '{
    "prompt": "Gentle camera orbit around a ceramic vase in morning window light, soft dust motes drifting",
    "duration_seconds": 5,
    "resolution": "720p",
    "ratio": "16:9",
    "generate_audio": true,
    "output_format": "mp4"
  }')"

echo "${RESPONSE}" | jq .
TASK_ID="$(echo "${RESPONSE}" | jq -r '.id // empty')"
echo "Poll with: curl -sS -H \"Authorization: Bearer \$HOTAPI_API_KEY\" https://api.hotapi.ai/v1/tasks/${TASK_ID} | jq ."
