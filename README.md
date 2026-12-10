# QueryTube AI — YouTube Semantic Search

QueryTube searches YouTube videos by meaning rather than exact title keywords. It combines a FastAPI search API, a persistent Chroma vector index, and a React interface with inline YouTube previews.

## What works

- Searches a transcript-derived, 384-dimensional vector index of 615 videos across multiple channels.
- Returns the five highest-ranked matches by default, with titles, channel, date, and video links.
- Displays a short matching transcript excerpt when transcript text is available locally.
- Plays video previews inline using YouTube's privacy-enhanced embed host.
- Provides API health and interactive documentation at `/health` and `/docs`.
- Includes a transcript-free public index: vectors and basic metadata are kept, but transcript text is not published.

Transcript-dependent summaries are available only when the API is connected to an index that contains transcripts. The public index intentionally omits them, and Render disables the summary controls with `REACT_APP_SUMMARIES_ENABLED=false`. Local builds leave this setting enabled by default.

## Run locally on Windows

From the repository root, install the API dependencies once:

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r "Task-7(API creation)\requirements.txt"
```

Then start the API and React interface in separate terminals:

```powershell
.\RUN_API.bat
.\START_UI.bat
```

Open [http://localhost:3000](http://localhost:3000). The API is at [http://127.0.0.1:8000](http://127.0.0.1:8000), with interactive docs at [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs).

To run the React checks and production build:

```powershell
cd "Youtube_semantic_searchtube_UI\youtube_semantic_searchtube_UI"
npm test -- --watchAll=false
npm run build
```

## Index and data handling

The committed index under `Task-7(API creation)\chroma_db` contains embeddings and basic video metadata, not transcript text. To recreate it from a local transcript-rich Chroma index:

```powershell
.\.venv\Scripts\python.exe "Task-7(API creation)\prepare_public_index.py" --source-path "PATH\TO\LOCAL\chroma_db"
```

The API uses `CHROMA_DB_PATH` when set. Without it, it searches the repository's known ChromaDB locations and selects a populated collection. Never commit API keys, `.env` files, or a transcript-rich database unless you have permission to publish that content.

The optional cross-encoder reranker is disabled by default and is not included in the deployment dependencies, avoiding unnecessary model downloads. Set `ENABLE_RERANKING=true` only in an environment where `sentence-transformers` and the model are installed.

## Reproduce the data pipeline

The metadata collector reads credentials only from environment variables. Set the API key and channel ID in the current PowerShell session (replace the placeholders), then:

```powershell
$env:YOUTUBE_API_KEY = "<your YouTube Data API key>"
$env:YOUTUBE_CHANNEL_ID = "<target channel ID>"
$env:PYTHONUTF8 = "1"
.\.venv\Scripts\python.exe "data_pipeline\fetch_video_metadata.py" --limit 250 --output "data_pipeline\videos.csv"
.\.venv\Scripts\python.exe "data_pipeline\analyze_metadata.py" --input "data_pipeline\videos.csv"
.\.venv\Scripts\python.exe "Task-2(Transcript)\transcript_fetcher (2).py" --input "data_pipeline\videos.csv"
```

The transcript script asks for confirmation before making transcript requests and records failed extractions in its output summary. Keep API keys in the environment; do not paste them into source files.

## Deploy to Render

The root [`render.yaml`](./render.yaml) defines a free FastAPI web service and React static site. Connect this repository to Render as a Blueprint. The static site builds with `npm ci`; the API serves the committed transcript-free index. Free web instances may sleep while idle and have a cold start. After creation, verify the `REACT_APP_API_URL` and `CORS_ORIGINS` values match the service URLs assigned by Render.

The Render demo searches the shared vectors and metadata. It does not expose transcript text or provide transcript-based summaries.
