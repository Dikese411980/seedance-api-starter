#!/usr/bin/env bash
set -euo pipefail

# Seedance 2.6 extend-video (extends 1-10 reference videos >=2s each, <=30s total)
# Usage: bash curl/seedance_2_6_extend_video.sh https://example.com/source.mp4
: "${HOTAPI_API_KEY:?Export HOTAPI_API_KEY=hk_live_... first}"
VIDEO_URL="${1:?Usage: bash curl/seedance_2_6_extend_video.sh <https_video_url>}"

IDEMPOTENCY_KEY="${JOB_ID:-seedance26-extend-$(date +%s)}"
RESPONSE="$(curl -sS -X POST "https://api.hotapi.ai/v1/seedance-2.6-spicy/extend-video" \
  -H "Authorization: Bearer ${HOTAPI_API_KEY}" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: ${IDEMPOTENCY_KEY}" \
  -d "$(jq -n --arg url "${VIDEO_URL}" '{
    reference_video_urls: [$url],
    prompt: "Continue the smooth tracking shot forward along the boardwalk as waves roll onto the shore",
    duration_seconds: 5,
    resolution: "720p",
    generate_audio: true,
    output_format: "mp4"
  }')")"

echo "${RESPONSE}" | jq .
TASK_ID="$(echo "${RESPONSE}" | jq -r '.id // empty')"
echo "Poll with: curl -sS -H \"Authorization: Bearer \$HOTAPI_API_KEY\" https://api.hotapi.ai/v1/tasks/${TASK_ID} | jq ."
