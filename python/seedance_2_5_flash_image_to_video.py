"""Seedance 2.5 Flash image-to-video starter using the official HotAPI Python SDK.

Targets live `seedance-2.5-flash-spicy/image-to-video` today (480p / 720p,
4-30s, no draft mode). When Seedance 2.6 Flash endpoints open on HotAPI, swap
`MODEL` and you can also target `1080p` in the Flash tier.

Usage:
    python seedance_2_5_flash_image_to_video.py <image_path_or_https_url>
"""

from __future__ import annotations

import os
import sys
import uuid
from pathlib import Path

import httpx
from hotapi import HotAPI, HotAPIError, TaskFailedError, TaskTimeoutError

# Live today on HotAPI. Swap this constant once Seedance 2.6 Flash opens.
MODEL = "seedance-2.5-flash-spicy/image-to-video"


def resolve_image_url(client: HotAPI, source: str) -> str:
    if source.startswith("https://"):
        return source
    uploaded = client.uploads.create(source)
    print(f"Uploaded {source} -> {uploaded.url}")
    return uploaded.url


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit("Usage: python seedance_2_5_flash_image_to_video.py <image_path_or_https_url>")

    image_arg = sys.argv[1]
    job_id = os.environ.get("JOB_ID") or f"seedance-flash-i2v-{uuid.uuid4()}"
    print(f"JOB_ID={job_id}")

    with HotAPI() as client:  # reads HOTAPI_API_KEY
        try:
            image_url = resolve_image_url(client, image_arg)
            payload = {
                "prompt": "Gentle dolly-in as evening lanterns flicker on and light rain falls",
                "image_url": image_url,
                "duration_seconds": 5,  # 4-30
                "resolution": "720p",   # 2.5 Flash supports 480p and 720p (2.6 Flash adds 1080p)
                "generate_audio": True,
                "output_format": "mp4",
            }
            task = client.generate(MODEL, payload, idempotency_key=job_id)
            print(f"Task {task.id} {task.status}, estimated credits: {task.estimated_credits_cost}")
            task = client.tasks.wait(task.id, timeout=1800, poll_interval=5)
        except TaskTimeoutError as err:
            sys.exit(f"Task {err.task_id} still running. Rerun with JOB_ID={job_id}")
        except TaskFailedError as err:
            sys.exit(f"Task {err.task.id} {err.task_status}: {err.message}")
        except HotAPIError as err:
            sys.exit(f"{type(err).__name__}: {err.message} (request_id={err.request_id})")

    if not task.url:
        sys.exit(f"Task {task.id} returned no video URL")

    output = Path("seedance_2_5_flash_i2v.mp4")
    with httpx.stream("GET", task.url, follow_redirects=True, timeout=120) as response:
        response.raise_for_status()
        with output.open("wb") as file:
            for chunk in response.iter_bytes():
                file.write(chunk)
    print(f"Saved {output}")


if __name__ == "__main__":
    main()
