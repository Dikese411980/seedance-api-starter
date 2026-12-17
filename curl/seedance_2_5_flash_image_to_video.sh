#!/usr/bin/env bash
set -euo pipefail

: "${HOTAPI_API_KEY:?Set HOTAPI_API_KEY first}"
IMAGE_URL="${1:?Usage: ./curl/seedance_2_5_flash_image_to_video.sh <https_image_url>}"
JOB_ID="${JOB_ID:-seedance-flash-i2v-$(date +%s)}"

# Live today on HotAPI (480p / 720p, 4-30s, no draft).
# Seedance 2.6 Flash (API pending) adds 1080p and drops 480p.
MODEL="seedance-2.5-flash-spicy/image-to-video"

echo "Submitting ${MODEL} with Idempotency-Key=${JOB_ID}..."
curl -sS -X POST "https://api.hotapi.ai/v1/${MODEL}" \
  -H "Authorization: Bearer ${HOTAPI_API_KEY}" \
  -H "Idempotency-Key: ${JOB_ID}" \
  -H "Content-Type: application/json" \
  -d "{
    \"prompt\": \"Gentle dolly-in as evening lanterns flicker on and light rain falls\",
    \"image_url\": \"${IMAGE_URL}\",
    \"duration_seconds\": 5,
    \"resolution\": \"720p\",
    \"generate_audio\": true,
    \"output_format\": \"mp4\"
  }"
echo
