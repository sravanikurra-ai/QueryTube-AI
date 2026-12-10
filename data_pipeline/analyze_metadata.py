import argparse
import csv
from collections import Counter
from pathlib import Path


def analyze_metadata(input_path: Path):
    with input_path.open(newline="", encoding="utf-8-sig") as input_file:
        reader = csv.DictReader(input_file)
        if not reader.fieldnames:
            raise ValueError(f"{input_path} has no CSV header.")
        rows = list(reader)

    if not rows:
        raise ValueError(f"{input_path} contains no video records.")

    missing = Counter()
    for row in rows:
        for field in reader.fieldnames:
            if not (row.get(field) or "").strip():
                missing[field] += 1

    video_ids = [row.get("video_id", "").strip() for row in rows]
    nonempty_video_ids = [video_id for video_id in video_ids if video_id]
    titles = [row.get("title", "").strip() for row in rows]
    publish_months = Counter(
        (row.get("published_at", "") or "")[:7]
        for row in rows
        if len((row.get("published_at", "") or "")) >= 7
    )
    channel_counts = Counter(
        (row.get("channel_title", "") or "").strip()
        for row in rows
        if (row.get("channel_title", "") or "").strip()
    )
    title_lengths = Counter(
        "0-39" if len(title) < 40 else
        "40-79" if len(title) < 80 else
        "80+" for title in titles
    )

    return {
        "rows": len(rows),
        "columns": reader.fieldnames,
        "unique_video_ids": len(set(nonempty_video_ids)),
        "duplicate_video_ids": len(nonempty_video_ids) - len(set(nonempty_video_ids)),
        "unique_titles": len(set(titles) - {""}),
        "missing_values": missing,
        "publish_months": publish_months,
        "channels": channel_counts,
        "title_length_buckets": title_lengths,
    }


def main():
    parser = argparse.ArgumentParser(description="Summarize YouTube metadata CSVs.")
    parser.add_argument("--input", type=Path, default=Path("videos.csv"))
    args = parser.parse_args()

    report = analyze_metadata(args.input)
    print(f"Rows: {report['rows']}")
    print(f"Columns: {', '.join(report['columns'])}")
    print(
        "Unique video IDs: "
        f"{report['unique_video_ids']} "
        f"(duplicates: {report['duplicate_video_ids']})"
    )
    print(f"Unique titles: {report['unique_titles']}")
    print(f"Missing values by column: {dict(report['missing_values'])}")
    print(f"Title length buckets: {dict(report['title_length_buckets'])}")
    print(f"Videos by publish month: {dict(sorted(report['publish_months'].items()))}")
    print(f"Videos by channel: {dict(report['channels'].most_common())}")


if __name__ == "__main__":
    main()
