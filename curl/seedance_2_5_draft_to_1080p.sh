#!/usr/bin/env bash
set -euo pipefail

: "${HOTAPI_API_KEY:?Set HOTAPI_API_KEY first}"
JOB_ID="${JOB_ID:-seedance-draft-$(date +%s)}"

# Step 1: Submit a 480p draft preview ($0.2056/s on live seedance-2.5-spicy).
echo "Step 1: Submitting 480p draft..."
DRAFT_JSON=$(curl -sS -X POST "https://api.hotapi.ai/v1/seedance-2.5-spicy/text-to-video" \
  -H "Authorization: Bearer ${HOTAPI_API_KEY}" \
  -H "Idempotency-Key: ${JOB_ID}-draft" \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "A vintage courier bike weaves through neon rain puddles, low tracking shot",
    "duration_seconds": 5,
    "resolution": "480p",
    "ratio": "16:9",
    "draft": true,
    "generate_audio": true
  }')
echo "$DRAFT_JSON"

echo
echo "Poll GET https://api.hotapi.ai/v1/tasks/<task_id> until status == succeeded, then finalize once:"
echo "curl -sS -X POST https://api.hotapi.ai/v1/seedance-2.5-spicy/draft-to-video \\"
echo "  -H \"Authorization: Bearer \$HOTAPI_API_KEY\" \\"
echo "  -H \"Idempotency-Key: ${JOB_ID}-final\" \\"
echo "  -H \"Content-Type: application/json\" \\"
echo "  -d '{\"draft_task_id\":\"<task_id>\",\"resolution\":\"1080p\",\"output_format\":\"mp4\"}'"
