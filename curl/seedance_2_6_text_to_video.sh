#!/usr/bin/env bash
set -euo pipefail

# Seedance 2.6 text-to-video (720p/1080p/4k, 4-30s or -1 auto)
# Live endpoint: POST https://api.hotapi.ai/v1/seedance-2.6-spicy/text-to-video
: "${HOTAPI_API_KEY:?Export HOTAPI_API_KEY=hk_live_... first}"

IDEMPOTENCY_KEY="${JOB_ID:-seedance26-t2v-$(date +%s)}"
WEBHOOK_QS=""
if [[ -n "${HOTAPI_WEBHOOK_URL:-}" ]]; then
  ENCODED_URL="$(python3 -c 'import sys, urllib.parse; print(urllib.parse.quote(sys.argv[1], safe=""))' "${HOTAPI_WEBHOOK_URL}")"
  WEBHOOK_QS="?webhook=${ENCODED_URL}"
fi

RESPONSE="$(curl -sS -X POST "https://api.hotapi.ai/v1/seedance-2.6-spicy/text-to-video${WEBHOOK_QS}" \
  -H "Authorization: Bearer ${HOTAPI_API_KEY}" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: ${IDEMPOTENCY_KEY}" \
  -d '{
    "prompt": "Slow tracking shot across a sunlit coastal boardwalk at dusk, ocean mist catching warm streetlights",
    "duration_seconds": 5,
    "resolution": "720p",
    "ratio": "16:9",
    "generate_audio": true,
    "output_format": "mp4"
  }')"

echo "${RESPONSE}" | jq .
TASK_ID="$(echo "${RESPONSE}" | jq -r '.id // empty')"
echo "Poll with: curl -sS -H \"Authorization: Bearer \$HOTAPI_API_KEY\" https://api.hotapi.ai/v1/tasks/${TASK_ID} | jq ."
