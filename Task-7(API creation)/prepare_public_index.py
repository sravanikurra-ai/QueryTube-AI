import argparse
from pathlib import Path

import chromadb


COLLECTION_NAME = "youtube_videos"


def prepare_public_index(source_path: Path, output_path: Path) -> int:
    source_client = chromadb.PersistentClient(path=str(source_path))
    source_collection = source_client.get_collection(COLLECTION_NAME)
    source_data = source_collection.get(include=["metadatas", "embeddings"])

    ids = source_data["ids"]
    metadatas = source_data["metadatas"] or []
    embeddings = source_data["embeddings"]
    if not ids or embeddings is None or len(embeddings) != len(ids):
        raise ValueError("Source index must contain video IDs and embeddings.")
    if len(metadatas) != len(ids):
        raise ValueError("Source index is missing video metadata.")

    safe_metadatas = []
    for metadata in metadatas:
        safe_metadata = {
            key: value
            for key, value in metadata.items()
            if key != "transcript"
        }
        safe_metadatas.append(safe_metadata)

    output_path.mkdir(parents=True, exist_ok=True)
    output_client = chromadb.PersistentClient(path=str(output_path))
    output_collection = output_client.get_or_create_collection(
        name=COLLECTION_NAME,
        metadata=source_collection.metadata,
    )

    if output_collection.count():
        raise ValueError(
            f"Output collection at {output_path} is not empty; "
            "choose an empty directory."
        )

    batch_size = 100
    for offset in range(0, len(ids), batch_size):
        end = offset + batch_size
        output_collection.add(
            ids=ids[offset:end],
            metadatas=safe_metadatas[offset:end],
            embeddings=[vector.tolist() for vector in embeddings[offset:end]],
        )

    return output_collection.count()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Build a public search index without transcript text."
    )
    parser.add_argument(
        "--source-path",
        type=Path,
        required=True,
        help="Path to the local ChromaDB source index.",
    )
    parser.add_argument(
        "--output-path",
        type=Path,
        default=Path(__file__).parent / "chroma_db",
        help="Destination directory for the transcript-free index.",
    )
    args = parser.parse_args()

    video_count = prepare_public_index(args.source_path, args.output_path)
    print(f"Prepared {video_count} videos without storing transcript text.")
