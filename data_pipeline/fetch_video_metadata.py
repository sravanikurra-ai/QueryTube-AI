import argparse
import csv
import os
from pathlib import Path

import requests


SEARCH_URL = "https://www.googleapis.com/youtube/v3/search"


def fetch_channel_videos(api_key: str, channel_id: str, limit: int = 250):
    if not api_key.strip():
        raise ValueError("Set the YOUTUBE_API_KEY environment variable.")
    if not channel_id.strip():
        raise ValueError("Set the YOUTUBE_CHANNEL_ID environment variable.")
    if not 1 <= limit <= 350:
        raise ValueError("The video limit must be between 1 and 350.")

    videos = []
    seen_ids = set()
    page_token = None

    while len(videos) < limit:
        params = {
            "key": api_key,
            "channelId": channel_id,
            "part": "snippet,id",
            "type": "video",
            "order": "date",
            "maxResults": min(50, limit - len(videos)),
        }
        if page_token:
            params["pageToken"] = page_token

        try:
            response = requests.get(SEARCH_URL, params=params, timeout=30)
        except requests.RequestException as error:
            raise RuntimeError(
                f"YouTube API request failed: {type(error).__name__}"
            ) from None

        if not response.ok:
            try:
                message = response.json().get("error", {}).get("message", "request failed")
            except ValueError:
                message = "request failed"
            raise RuntimeError(
                f"YouTube API returned HTTP {response.status_code}: {message}"
            )

        payload = response.json()
        for item in payload.get("items", []):
            video_id = item.get("id", {}).get("videoId")
            snippet = item.get("snippet", {})
            if not video_id or video_id in seen_ids:
                continue
            seen_ids.add(video_id)
            videos.append({
                "video_id": video_id,
                "published_at": snippet.get("publishedAt", ""),
                "title": snippet.get("title", ""),
                "channel_id": snippet.get("channelId", channel_id),
                "channel_title": snippet.get("channelTitle", ""),
            })
            if len(videos) == limit:
                break

        page_token = payload.get("nextPageToken")
        if not page_token or not payload.get("items"):
            break

    return videos


def save_videos(videos, output_path: Path):
    output_path.parent.mkdir(parents=True, exist_ok=True)
    fieldnames = [
        "video_id",
        "published_at",
        "title",
        "channel_id",
        "channel_title",
    ]
    with output_path.open("w", newline="", encoding="utf-8-sig") as output_file:
        writer = csv.DictWriter(output_file, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(videos)


def main():
    parser = argparse.ArgumentParser(
        description="Collect a channel's latest YouTube video metadata."
    )
    parser.add_argument("--limit", type=int, default=250)
    parser.add_argument("--output", type=Path, default=Path("videos.csv"))
    args = parser.parse_args()

    videos = fetch_channel_videos(
        api_key=os.getenv("YOUTUBE_API_KEY", ""),
        channel_id=os.getenv("YOUTUBE_CHANNEL_ID", ""),
        limit=args.limit,
    )
    save_videos(videos, args.output)
    print(f"Saved {len(videos)} video records to {args.output}.")


if __name__ == "__main__":
    main()
