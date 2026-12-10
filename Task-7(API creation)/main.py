# main.py
from fastapi import FastAPI, HTTPException, status, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import chromadb
from datetime import datetime
import uvicorn
import os
import sys
import traceback
import re

# Import the video summarizer
try:
    # If video_summarizer.py is in the same directory
    from video_summarizer import WorkingVideoSummarizer, quick_run
except ImportError:
    # Try relative import
    try:
        from .video_summarizer import WorkingVideoSummarizer, quick_run
    except ImportError:
        print("⚠️  Could not import video_summarizer module")
        WorkingVideoSummarizer = None
        quick_run = None

app = FastAPI(
    title="YouTube Video VectorDB API with Summarizer",
    description="API for ingesting, managing and summarizing YouTube video data in ChromaDB",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

def get_allowed_origins():
    configured_origins = os.getenv("CORS_ORIGINS")
    if configured_origins:
        return [
            origin.strip().rstrip("/")
            for origin in configured_origins.split(",")
            if origin.strip()
        ]

    return [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_allowed_origins(),
    allow_credentials=True,
    allow_methods=["*"],  # Allow all methods (GET, POST, PUT, DELETE, etc.)
    allow_headers=["*"],  # Allow all headers
    expose_headers=["*"],  # Expose all headers
)

# ChromaDB configuration with fallback paths
def get_chroma_db_path():
    """Get ChromaDB path with fallback options"""
    collection_name = "youtube_videos"
    configured_path = os.getenv("CHROMA_DB_PATH")
    if configured_path:
        return os.path.abspath(configured_path)

    possible_paths = [
        # Most likely populated DB
        os.path.join(os.path.dirname(__file__), "..", "fetch_transcript", "Youtube_db", "chroma_db"),
        os.path.join(os.path.dirname(__file__), "..", "fetch_transcript", "chroma_db"),
        os.path.join(os.path.dirname(__file__), "..", "..", "fetch_transcript", "chroma_db"),
        # Local API folder paths
        os.path.join(os.path.dirname(__file__), "chroma_db"),
        os.path.join(os.getcwd(), "chroma_db"),
    ]

    existing_paths = [os.path.abspath(path) for path in possible_paths if os.path.exists(path)]

    # Prefer a path with a non-empty collection
    for path in existing_paths:
        try:
            client = chromadb.PersistentClient(path=path)
            collection = client.get_collection(name=collection_name)
            if collection.count() > 0:
                return path
        except Exception:
            continue

    # Fall back to the first existing path
    if existing_paths:
        return existing_paths[0]

    # If none exist, create in current directory
    default_path = os.path.join(os.getcwd(), "chroma_db")
    os.makedirs(default_path, exist_ok=True)
    return default_path

CHROMA_DB_PATH = get_chroma_db_path()
COLLECTION_NAME = "youtube_videos"

# Initialize ChromaDB
print(f"🔍 Initializing ChromaDB at: {CHROMA_DB_PATH}")

try:
    # Ensure path exists
    os.makedirs(CHROMA_DB_PATH, exist_ok=True)
    
    # Initialize client
    client = chromadb.PersistentClient(path=CHROMA_DB_PATH)
    
    # Get or create collection
    try:
        collection = client.get_collection(COLLECTION_NAME)
        video_count = collection.count()
        print(f"✅ Connected to existing collection '{COLLECTION_NAME}' with {video_count} videos")
        
        # Debug: Print first few video IDs
        sample = collection.get(limit=3)
        print(f"📊 Sample video IDs: {sample['ids']}")
        
    except:
        print(f"⚠️  Collection '{COLLECTION_NAME}' not found, creating new one")
        collection = client.create_collection(
            name=COLLECTION_NAME,
            metadata={"description": "YouTube videos with embeddings"}
        )
        print(f"✅ Created new collection '{COLLECTION_NAME}'")
    
except Exception as e:
    print(f"❌ Error initializing ChromaDB: {e}")
    traceback.print_exc()
    raise

# Load the optional reranker only when explicitly enabled.
RERANKER_MODEL_NAME = "cross-encoder/ms-marco-MiniLM-L-6-v2"
cross_encoder = None
if os.getenv("ENABLE_RERANKING", "").strip().lower() in {"1", "true", "yes"}:
    from sentence_transformers import CrossEncoder

    print(f"🔧 Loading cross-encoder reranker: {RERANKER_MODEL_NAME}")
    cross_encoder = CrossEncoder(RERANKER_MODEL_NAME)
    print("✅ Cross-encoder loaded successfully")

# Pydantic models with updated syntax
class VideoData(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "video_id": "dQw4w9WgXcQ",
                "title": "Amazing Science Facts",
                "description": "Learn amazing science facts",
                "transcript": "In this video we explore...",
                "channel_title": "Science Channel",
                "view_count": 15000.0,
                "duration": "PT15M30S",
                "tags": "science, education",
                "published_at": "2023-10-01",
                "embeddings": [0.1, 0.2, 0.3]  # Example embedding
            }
        }
    )
    
    video_id: str = Field(..., description="Unique YouTube video ID")
    title: str = Field(..., description="Video title")
    description: str = Field(..., description="Video description")
    transcript: str = Field(..., description="Video transcript or content")
    channel_title: str = Field(..., description="Channel name")
    view_count: float = Field(..., description="Number of views")
    duration: str = Field(..., description="Video duration")
    tags: Optional[str] = Field(None, description="Video tags")
    published_at: Optional[str] = Field(None, description="Publication date")
    embeddings: Optional[List[float]] = Field(None, description="Pre-computed embeddings")

class VideoBatch(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "videos": [
                    {
                        "video_id": "video_001",
                        "title": "Test Video 1",
                        "description": "Description 1",
                        "transcript": "Transcript 1",
                        "channel_title": "Test Channel",
                        "view_count": 1000,
                        "duration": "PT10M",
                        "tags": "test",
                        "published_at": "2023-10-01"
                    },
                    {
                        "video_id": "video_002",
                        "title": "Test Video 2",
                        "description": "Description 2",
                        "transcript": "Transcript 2",
                        "channel_title": "Test Channel",
                        "view_count": 2000,
                        "duration": "PT15M",
                        "tags": "test",
                        "published_at": "2023-10-02"
                    }
                ]
            }
        }
    )
    
    videos: List[VideoData] = Field(..., description="List of videos to ingest")

class SearchQuery(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "query": "science mysteries",
                "n_results": 5,
                "filter_channel": "BRIGHT SIDE"
            }
        }
    )
    
    query: str = Field(..., description="Search query text")
    n_results: int = Field(5, description="Number of results to return")
    filter_channel: Optional[str] = Field(None, description="Filter by channel name")

# NEW: Summary Request Model
class SummaryRequest(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "video_id": "t8txtQkhMcY",
                "use_ai": True,
                "save_to_file": False
            }
        }
    )
    
    video_id: str = Field(..., description="YouTube Video ID to summarize")
    use_ai: bool = Field(True, description="Use AI for summarization (if available)")
    save_to_file: bool = Field(False, description="Save summary to JSON file")

# NEW: Batch Summary Request Model
class BatchSummaryRequest(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "video_ids": ["t8txtQkhMcY", "mmIidOoHCfs"],
                "use_ai": True,
                "save_to_file": False
            }
        }
    )
    
    video_ids: List[str] = Field(..., description="List of YouTube Video IDs to summarize")
    use_ai: bool = Field(True, description="Use AI for summarization (if available)")
    save_to_file: bool = Field(False, description="Save summaries to JSON files")

def distance_to_similarity(distance):
    if distance is None:
        return 0
    return round(1 / (1 + max(float(distance), 0)), 4)

# Initialize Video Summarizer
def initialize_summarizer():
    """Initialize the video summarizer"""
    try:
        if WorkingVideoSummarizer is None:
            print("⚠️  WorkingVideoSummarizer class not available")
            return None
            
        summarizer = WorkingVideoSummarizer(
            collection_name=COLLECTION_NAME,
            db_path=CHROMA_DB_PATH
        )
        if summarizer.collection:
            video_count = summarizer.collection.count()
            print(f"✅ Video summarizer initialized with {video_count} videos")
            return summarizer
        else:
            print("⚠️  Video summarizer database not available")
            return None
    except Exception as e:
        print(f"❌ Failed to initialize video summarizer: {e}")
        traceback.print_exc()
        return None

# Create global summarizer instance
video_summarizer = initialize_summarizer()

# Root endpoint - Updated with summary endpoint
@app.get("/")
async def root():
    video_count = collection.count()
    summarizer_status = "available" if video_summarizer and video_summarizer.collection else "unavailable"
    
    return {
        "message": "YouTube Video VectorDB API with Summarizer",
        "status": "running",
        "version": "1.0.0",
        "timestamp": datetime.now().isoformat(),
        "database_path": CHROMA_DB_PATH,
        "collection": COLLECTION_NAME,
        "total_videos": video_count,
        "summarizer_status": summarizer_status,
        "cors_enabled": True,
        "allowed_origins": ["http://localhost:3000", "http://127.0.0.1:3000"],
        "endpoints": {
            "docs": "/docs",
            "health": "/health",
            "stats": "/stats",
            "search": "/search/",
            "add_video": "/videos/",
            "list_videos": "/videos/",
            "get_video": "/videos/{video_id}",
            # NEW SUMMARY ENDPOINTS
            "summarize": "/summarize/",
            "summarize_batch": "/summarize/batch/",
            "test_summary": "/test/summary/{video_id}",
            "summarizer_status": "/summarizer/status",
            # DEBUG ENDPOINTS
            "debug_db": "/debug/db",
            "test_react": "/test/react"
        }
    }

# NEW: Summarizer Status Endpoint
# NEW: Debug summarizer endpoint
@app.get("/debug/summarizer")
async def debug_summarizer():
    """Debug endpoint to check summarizer methods"""
    if not video_summarizer:
        return {
            "status": "not_initialized",
            "message": "Video summarizer is None"
        }
    
    # Get all methods of the summarizer
    methods = [method for method in dir(video_summarizer) if not method.startswith('_')]
    
    # Check for specific methods
    has_create_summary = hasattr(video_summarizer, 'create_summary')
    has_collection = hasattr(video_summarizer, 'collection')
    
    return {
        "status": "available" if video_summarizer else "unavailable",
        "type": type(video_summarizer).__name__,
        "has_create_summary": has_create_summary,
        "has_collection": has_collection,
        "collection_count": video_summarizer.collection.count() if hasattr(video_summarizer, 'collection') and video_summarizer.collection else 0,
        "all_methods": methods,
        "use_ai": video_summarizer.use_ai if hasattr(video_summarizer, 'use_ai') else False,
        "ai_available": video_summarizer.use_ai if hasattr(video_summarizer, 'use_ai') else False
    }
@app.get("/summarizer/status")
async def summarizer_status():
    """Check summarizer status and capabilities"""
    if not video_summarizer:
        return {
            "status": "not_available",
            "message": "Video summarizer failed to initialize",
            "ai_available": False,
            "database_connected": False
        }
    
    return {
        "status": "available" if video_summarizer.collection else "unavailable",
        "ai_available": video_summarizer.use_ai if hasattr(video_summarizer, 'use_ai') else False,
        "database_connected": video_summarizer.collection is not None,
        "video_count": video_summarizer.collection.count() if video_summarizer.collection else 0,
        "model": "llama3.2" if hasattr(video_summarizer, 'use_ai') and video_summarizer.use_ai else "basic_extractive"
    }

# NEW: Summarize Single Video Endpoint
@app.post("/summarize/")
async def summarize_video(request: SummaryRequest):
    """Generate a summary for a single video"""
    if not video_summarizer or not video_summarizer.collection:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Video summarizer is not available. Please check initialization."
        )
    
    try:
        # Temporarily disable AI if requested
        original_ai_status = video_summarizer.use_ai if hasattr(video_summarizer, 'use_ai') else False
        if not request.use_ai and hasattr(video_summarizer, 'use_ai'):
            video_summarizer.use_ai = False
        
        # Generate summary
        print(f"📹 Generating summary for: {request.video_id}")
        result = video_summarizer.create_summary(request.video_id)
        
        # Restore AI status
        if hasattr(video_summarizer, 'use_ai'):
            video_summarizer.use_ai = original_ai_status
        
        if not result:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Could not generate summary for video '{request.video_id}'. Video may not exist or has no transcript."
            )
        
        # Save to file if requested
        saved_file = None
        if request.save_to_file:
            saved_file = video_summarizer.save_summary(result)
        
        # Return formatted response
        response_data = {
            "video_id": result['video_id'],
            "title": result['title'],
            "channel": result['channel'],
            "duration": result['duration'],
            "views": result['views'],
            "summary": result['summary'],
            "used_ai": result['used_ai'],
            "transcript_excerpt": result['transcript_excerpt'],
            "created_at": result['created_at']
        }
        
        if saved_file:
            response_data["saved_file"] = saved_file
        
        return response_data
        
    except HTTPException:
        raise
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to summarize video: {str(e)}"
        )

# NEW: Summarize Multiple Videos Endpoint
@app.post("/summarize/batch/")
async def summarize_videos_batch(request: BatchSummaryRequest):
    """Generate summaries for multiple videos"""
    if not video_summarizer or not video_summarizer.collection:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Video summarizer is not available."
        )
    
    if len(request.video_ids) > 10:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Maximum 10 videos per batch request"
        )
    
    results = []
    errors = []
    saved_files = []
    
    # Temporarily disable AI if requested
    original_ai_status = video_summarizer.use_ai if hasattr(video_summarizer, 'use_ai') else False
    if not request.use_ai and hasattr(video_summarizer, 'use_ai'):
        video_summarizer.use_ai = False
    
    for video_id in request.video_ids:
        try:
            print(f"📹 Processing: {video_id}")
            result = video_summarizer.create_summary(video_id)
            
            if result:
                # Save to file if requested
                saved_file = None
                if request.save_to_file:
                    saved_file = video_summarizer.save_summary(result)
                    if saved_file:
                        saved_files.append(saved_file)
                
                results.append({
                    "video_id": result['video_id'],
                    "title": result['title'],
                    "channel": result['channel'],
                    "summary": result['summary'],
                    "used_ai": result['used_ai'],
                    "success": True
                })
            else:
                errors.append({
                    "video_id": video_id,
                    "error": "Could not generate summary"
                })
                
        except Exception as e:
            errors.append({
                "video_id": video_id,
                "error": str(e)
            })
    
    # Restore AI status
    if hasattr(video_summarizer, 'use_ai'):
        video_summarizer.use_ai = original_ai_status
    
    return {
        "total_requested": len(request.video_ids),
        "successful": len(results),
        "failed": len(errors),
        "saved_files": saved_files if saved_files else None,
        "results": results,
        "errors": errors if errors else None
    }

# NEW: Test Summary Endpoint
@app.get("/test/summary/{video_id}")
async def test_summary(video_id: str, use_ai: bool = Query(True, description="Use AI for summarization")):
    """Test endpoint to summarize a video"""
    if not video_summarizer or not video_summarizer.collection:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Video summarizer is not available."
        )
    
    try:
        # Check if video exists
        video_data = collection.get(ids=[video_id])
        if not video_data['metadatas']:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Video '{video_id}' not found in database"
            )
        
        # Generate summary
        original_ai_status = video_summarizer.use_ai if hasattr(video_summarizer, 'use_ai') else False
        if not use_ai and hasattr(video_summarizer, 'use_ai'):
            video_summarizer.use_ai = False
        
        result = video_summarizer.create_summary(video_id)
        
        # Restore AI status
        if hasattr(video_summarizer, 'use_ai'):
            video_summarizer.use_ai = original_ai_status
        
        if not result:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to generate summary"
            )
        
        # Return formatted display
        return {
            "test": True,
            "video_id": video_id,
            "video_title": video_data['metadatas'][0]['title'],
            "summary_method": "AI" if result['used_ai'] else "Basic",
            "summary": result['summary'],
            "transcript_preview": result['transcript_excerpt'],
            "full_metadata": {
                "title": result['title'],
                "channel": result['channel'],
                "duration": result['duration'],
                "views": result['views'],
                "created_at": result['created_at']
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Test failed: {str(e)}"
        )

# NEW: Search with Summary Endpoint (FIXED)
@app.post("/search/with_summary/")
async def search_with_summary(
    search_query: SearchQuery,
    include_summary: bool = Query(False, description="Include AI summary in results"),
    max_summary_length: int = Query(300, description="Maximum summary length")
):
    """Search videos and optionally include summaries"""
    try:
        # Perform regular search first
        where_filter = None
        if search_query.filter_channel:
            where_filter = {"channel_title": {"$eq": search_query.filter_channel}}
        
        if search_query.n_results < 1 or search_query.n_results > 50:
            search_query.n_results = min(max(search_query.n_results, 1), 50)
        
        # Log the request
        print(f"🔍 Search request: query='{search_query.query}', n_results={search_query.n_results}, include_summary={include_summary}")
        
        results = collection.query(
            query_texts=[search_query.query],
            n_results=search_query.n_results,
            where=where_filter,
            include=['metadatas', 'distances', 'documents']
        )
        
        # Fix: Check if results are valid
        if not results or 'ids' not in results or not results['ids'] or not results['ids'][0]:
            print(f"⚠️ No results found for query: '{search_query.query}'")
            return {
                "query": search_query.query,
                "filter_channel": search_query.filter_channel,
                "include_summary": include_summary,
                "n_results": search_query.n_results,
                "results_count": 0,
                "results": []
            }
        
        # Format results
        formatted_results = []
        metadatas = results.get('metadatas', [[]])[0] or []
        distances = results.get('distances', [[]])[0] or []
        documents = results.get('documents', [[]])[0] or []
        
        for i in range(len(results['ids'][0])):
            metadata = metadatas[i] if i < len(metadatas) else {}
            distance = distances[i] if i < len(distances) else 0
            document = documents[i] if i < len(documents) else ""
            
            similarity_score = distance_to_similarity(distance)
            
            # Safe content preview
            content_preview = ""
            if document and isinstance(document, str):
                content_preview = (document[:200] + "...") if len(document) > 200 else document
            elif metadata.get('transcript'):
                transcript = metadata.get('transcript', '')
                content_preview = (transcript[:200] + "...") if len(transcript) > 200 else transcript
            elif metadata.get('description'):
                description = metadata.get('description', '')
                content_preview = (description[:200] + "...") if len(description) > 200 else description
            
            video_id = results['ids'][0][i]
            # Fix invalid video IDs
            if video_id == '#NAME?':
                video_id = f"video_{i}"
            
            result_item = {
                "rank": i + 1,
                "video_id": video_id,
                "title": metadata.get('title', 'Unknown Title'),
                "channel": metadata.get('channel_title', 'Unknown Channel'),
                "views": metadata.get('view_count', 0),
                "similarity_score": similarity_score,
                "content_preview": content_preview,
                "duration": metadata.get('duration', 'Unknown'),
                "published_at": metadata.get('published_at', ''),
                "tags": metadata.get('tags', ''),
                "has_transcript": bool(metadata.get('transcript'))
            }
            
            # Add summary if requested and summarizer is available
            if (
                include_summary
                and metadata.get('transcript')
                and video_summarizer
                and video_summarizer.collection
                and video_id
                and video_id != f"video_{i}"
            ):
                try:
                    print(f"📝 Generating summary for video: {video_id}")
                    summary_result = video_summarizer.create_summary(video_id)
                    if summary_result:
                        result_item["summary"] = summary_result['summary'][:max_summary_length]
                        result_item["summary_method"] = "AI" if summary_result['used_ai'] else "Basic"
                        print(f"✅ Summary generated for {video_id}")
                    else:
                        result_item["summary_error"] = "Could not generate summary"
                        print(f"❌ No summary for {video_id}")
                except Exception as summary_error:
                    result_item["summary_error"] = str(summary_error)
                    print(f"❌ Summary error for {video_id}: {summary_error}")
            
            formatted_results.append(result_item)
        
        print(f"✅ Search completed: Found {len(formatted_results)} results")
        return {
            "query": search_query.query,
            "filter_channel": search_query.filter_channel,
            "include_summary": include_summary,
            "n_results": search_query.n_results,
            "results_count": len(formatted_results),
            "results": formatted_results
        }
        
    except Exception as e:
        print(f"❌ Search with summary error: {str(e)}")
        print(f"❌ Error type: {type(e)}")
        traceback.print_exc()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Search failed: {str(e)}"
        )

# Health check endpoint - Updated with summarizer status
@app.get("/health")
async def health_check():
    """Health check endpoint"""
    try:
        video_count = collection.count()
        summarizer_available = video_summarizer and video_summarizer.collection
        
        return {
            "status": "healthy",
            "database": "connected",
            "collection": COLLECTION_NAME,
            "total_videos": video_count,
            "summarizer": "available" if summarizer_available else "unavailable",
            "ai_capability": video_summarizer.use_ai if summarizer_available and hasattr(video_summarizer, 'use_ai') else False,
            "timestamp": datetime.now().isoformat(),
            "cors_enabled": True
        }
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Database connection failed: {str(e)}"
        )

def extract_relevant_snippet(query: str, text: Optional[str], max_chars: int = 200) -> str:
    if not text:
        return ""

    words = text.split()
    if not words:
        return ""
    if len(" ".join(words)) <= max_chars:
        return " ".join(words)

    query_terms = set(re.findall(r"\w+", query.casefold()))
    window_size = max(1, max_chars // 6)
    best_start = 0
    best_score = -1

    for start in range(max(1, len(words) - window_size + 1)):
        window = words[start:start + window_size]
        score = len(query_terms.intersection(
            word.casefold().strip(".,!?;:()[]{}\"'")
            for word in window
        ))
        if score > best_score:
            best_score = score
            best_start = start

    snippet = " ".join(words[best_start:best_start + window_size])
    return snippet[:max_chars - 3].rstrip() + "..."

# Search videos endpoint
@app.post("/search/")
async def search_videos(search_query: SearchQuery):
    """Search videos by text query"""
    try:
        # Build filter if channel specified
        where_filter = None
        if search_query.filter_channel:
            where_filter = {"channel_title": {"$eq": search_query.filter_channel}}
        
        # Validate n_results
        if search_query.n_results < 1 or search_query.n_results > 50:
            search_query.n_results = min(max(search_query.n_results, 1), 50)
        
        print(f"🔍 Simple search: query='{search_query.query}', n_results={search_query.n_results}")
        
        # Perform search
        try:
            results = collection.query(
                query_texts=[search_query.query],
                n_results=search_query.n_results,
                where=where_filter,
                include=['metadatas', 'distances', 'documents']
            )
        except Exception as query_error:
            # Fallback to simpler query if complex one fails
            print(f"⚠️ Query error, using fallback: {query_error}")
            results = collection.query(
                query_texts=[search_query.query],
                n_results=search_query.n_results,
                include=['metadatas', 'distances', 'documents']
            )
        
        # Check if results are valid
        if not results or 'ids' not in results or not results['ids'] or not results['ids'][0]:
            print(f"⚠️ No results found for query: '{search_query.query}'")
            return {
                "query": search_query.query,
                "filter_channel": search_query.filter_channel,
                "n_results": search_query.n_results,
                "results_count": 0,
                "results": []
            }
        
        # Format results - FIXED: Handle None documents
        formatted_results = []
        metadatas = results.get('metadatas', [[]])[0] or []
        distances = results.get('distances', [[]])[0] or []
        documents = results.get('documents', [[]])[0] or []

        # Prepare candidate texts for optional reranking
        candidate_texts = []
        ids_list = results['ids'][0]
        for i in range(len(ids_list)):
            metadata = metadatas[i] if i < len(metadatas) else {}
            document = documents[i] if i < len(documents) else ""
            candidate_texts.append(
                metadata.get('transcript')
                or document
                or metadata.get('description')
                or metadata.get('title', '')
            )

        # Rerank candidates with local cross-encoder if available
        rerank_order = list(range(len(candidate_texts)))
        if cross_encoder is not None and candidate_texts:
            pairs = [[search_query.query, text] for text in candidate_texts]
            scores = cross_encoder.predict(pairs)
            rerank_order = sorted(
                range(len(scores)),
                key=lambda index: scores[index],
                reverse=True,
            )
            print(f"🔁 Reranked top-{len(scores)} candidates using cross-encoder")

        # Build formatted results in reranked order
        for rank_idx, idx in enumerate(rerank_order):
            metadata = metadatas[idx] if idx < len(metadatas) else {}
            distance = distances[idx] if idx < len(distances) else 0
            document = documents[idx] if idx < len(documents) else ""

            similarity_score = distance_to_similarity(distance)

            # Safe content preview
            content_preview = ""
            if document and isinstance(document, str):
                content_preview = (document[:200] + "...") if len(document) > 200 else document
            elif metadata.get('transcript'):
                transcript = metadata.get('transcript', '')
                content_preview = (transcript[:200] + "...") if len(transcript) > 200 else transcript
            elif metadata.get('description'):
                description = metadata.get('description', '')
                content_preview = (description[:200] + "...") if len(description) > 200 else description

            video_id = ids_list[idx]
            if video_id == '#NAME?':
                video_id = f"video_{idx}"

            transcript = metadata.get('transcript', '')
            snippet_text = extract_relevant_snippet(
                search_query.query,
                transcript or document or metadata.get('description', ''),
            )

            formatted_results.append({
                "rank": rank_idx + 1,
                "video_id": video_id,
                "title": metadata.get('title', 'Unknown Title'),
                "channel": metadata.get('channel_title', 'Unknown Channel'),
                "views": metadata.get('view_count', 0),
                "similarity_score": similarity_score,
                "content_preview": content_preview,
                "duration": metadata.get('duration', 'Unknown'),
                "published_at": metadata.get('published_at', ''),
                "tags": metadata.get('tags', ''),
                "has_transcript": bool(transcript),
                "snippet": snippet_text,
                "snippet_start": None,
                "jump_url": None
            })
        
        print(f"✅ Simple search completed: Found {len(formatted_results)} results")
        return {
            "query": search_query.query,
            "filter_channel": search_query.filter_channel,
            "n_results": search_query.n_results,
            "results_count": len(formatted_results),
            "results": formatted_results
        }
        
    except Exception as e:
        print(f"❌ Search error details: {str(e)}")
        traceback.print_exc()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Search failed: {str(e)}"
        )

# Get specific video endpoint - Updated to optionally include summary
@app.get("/videos/{video_id}")
async def get_video(
    video_id: str,
    include_summary: bool = Query(False, description="Include AI-generated summary")
):
    """Get a specific video by ID"""
    try:
        results = collection.get(ids=[video_id])
        if not results['metadatas']:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Video '{video_id}' not found"
            )
        
        response = {
            "video_id": video_id,
            "metadata": results['metadatas'][0],
            "document": results['documents'][0] if results['documents'] else ""
        }
        
        # Add summary if requested
        if include_summary and video_summarizer and video_summarizer.collection:
            try:
                summary_result = video_summarizer.create_summary(video_id)
                if summary_result:
                    response["summary"] = {
                        "text": summary_result['summary'],
                        "generated_at": summary_result['created_at'],
                        "method": "AI" if summary_result['used_ai'] else "Basic"
                    }
            except Exception as summary_error:
                response["summary_error"] = str(summary_error)
        
        return response
        
    except HTTPException:
        raise
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to get video: {str(e)}"
        )

# List videos endpoint
@app.get("/videos/")
async def list_videos(limit: int = 10, offset: int = 0):
    """List all videos with pagination"""
    try:
        # Get all results (might be slow for large collections)
        all_results = collection.get()
        total_count = len(all_results['ids'])
        
        # Apply pagination
        start_idx = offset
        end_idx = min(offset + limit, total_count)
        
        videos = []
        for i in range(start_idx, end_idx):
            videos.append({
                "video_id": all_results['ids'][i],
                "title": all_results['metadatas'][i]['title'],
                "channel": all_results['metadatas'][i]['channel_title'],
                "views": all_results['metadatas'][i]['view_count'],
                "duration": all_results['metadatas'][i].get('duration', 'Unknown'),
                "published_at": all_results['metadatas'][i].get('published_at', ''),
                "tags": all_results['metadatas'][i].get('tags', '')
            })
        
        return {
            "total_videos": total_count,
            "limit": limit,
            "offset": offset,
            "returned": len(videos),
            "videos": videos
        }
        
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to list videos: {str(e)}"
        )

# Add single video endpoint
@app.post("/videos/", status_code=status.HTTP_201_CREATED)
async def add_video(video: VideoData):
    """Add a single video to the vector database"""
    try:
        # Prepare document text for vector search
        document_text = f"Title: {video.title}\nDescription: {video.description}\nTranscript: {video.transcript}"
        
        # Prepare metadata
        metadata = {
            "video_id": video.video_id,
            "title": video.title,
            "description": video.description,
            "channel_title": video.channel_title,
            "view_count": video.view_count,
            "duration": video.duration,
            "tags": video.tags or "",
            "published_at": video.published_at or "",
            "transcript": video.transcript,
            "ingested_at": datetime.now().isoformat()
        }
        
        # Check if video already exists
        existing = collection.get(ids=[video.video_id])
        if existing['ids']:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Video with ID '{video.video_id}' already exists"
            )
        
        # Add to collection
        if video.embeddings:
            collection.add(
                documents=[document_text],
                metadatas=[metadata],
                ids=[video.video_id],
                embeddings=[video.embeddings]
            )
            embedding_type = "custom"
        else:
            collection.add(
                documents=[document_text],
                metadatas=[metadata],
                ids=[video.video_id]
            )
            embedding_type = "auto-generated"
        
        return {
            "message": "Video added successfully",
            "video_id": video.video_id,
            "title": video.title,
            "embedding_type": embedding_type,
            "status": "created"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to add video: {str(e)}"
        )

# Add batch videos endpoint
@app.post("/videos/batch/", status_code=status.HTTP_201_CREATED)
async def add_videos_batch(video_batch: VideoBatch):
    """Add multiple videos in batch"""
    try:
        documents = []
        metadatas = []
        ids = []
        embeddings = []
        
        # Check for duplicate IDs
        existing_ids = set()
        new_video_ids = [v.video_id for v in video_batch.videos]
        existing_videos = collection.get(ids=new_video_ids)
        existing_ids = set(existing_videos['ids'])
        
        if existing_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Some videos already exist: {list(existing_ids)}"
            )
        
        # Prepare data for each video
        has_custom_embeddings = False
        for video in video_batch.videos:
            document_text = f"Title: {video.title}\nDescription: {video.description}\nTranscript: {video.transcript}"
            
            metadata = {
                "video_id": video.video_id,
                "title": video.title,
                "description": video.description,
                "channel_title": video.channel_title,
                "view_count": video.view_count,
                "duration": video.duration,
                "tags": video.tags or "",
                "published_at": video.published_at or "",
                "transcript": video.transcript,
                "ingested_at": datetime.now().isoformat()
            }
            
            documents.append(document_text)
            metadatas.append(metadata)
            ids.append(video.video_id)
            
            if video.embeddings:
                embeddings.append(video.embeddings)
                has_custom_embeddings = True
        
        # Add to collection
        if has_custom_embeddings and len(embeddings) == len(video_batch.videos):
            collection.add(
                documents=documents,
                metadatas=metadatas,
                ids=ids,
                embeddings=embeddings
            )
            embedding_type = "custom"
        else:
            collection.add(
                documents=documents,
                metadatas=metadatas,
                ids=ids
            )
            embedding_type = "auto-generated"
        
        return {
            "message": f"Successfully added {len(video_batch.videos)} videos",
            "count": len(video_batch.videos),
            "embedding_type": embedding_type,
            "status": "batch_created"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to add videos: {str(e)}"
        )

# Delete video endpoint
@app.delete("/videos/{video_id}")
async def delete_video(video_id: str):
    """Delete a video by ID"""
    try:
        # Check if video exists
        results = collection.get(ids=[video_id])
        if not results['metadatas']:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Video '{video_id}' not found"
            )
        
        # Delete video
        collection.delete(ids=[video_id])
        
        return {
            "message": "Video deleted successfully",
            "video_id": video_id
        }
        
    except HTTPException:
        raise
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to delete video: {str(e)}"
        )

# Get statistics endpoint
@app.get("/stats/")
async def get_stats():
    """Get database statistics"""
    try:
        total_videos = collection.count()
        all_metadatas = collection.get()['metadatas']
        
        # Calculate statistics
        channels = {}
        total_views = 0
        for metadata in all_metadatas:
            channel = metadata['channel_title']
            views = metadata.get('view_count', 0)
            
            channels[channel] = channels.get(channel, 0) + 1
            total_views += views
        
        # Get top 5 channels
        top_channels = dict(sorted(channels.items(), key=lambda x: x[1], reverse=True)[:5])
        
        return {
            "total_videos": total_videos,
            "total_views": total_views,
            "average_views": round(total_views / total_videos, 2) if total_videos > 0 else 0,
            "unique_channels": len(channels),
            "top_channels": top_channels,
            "database_path": CHROMA_DB_PATH,
            "collection": COLLECTION_NAME
        }
        
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to get statistics: {str(e)}"
        )

# Test endpoint for your specific videos
@app.get("/test/videos")
async def test_videos():
    """Test endpoint with your actual video IDs"""
    test_video_ids = ["t8txtQkhMcY", "mmIidOoHCfs", "QBHjeGGtIKE"]
    results = []
    
    for video_id in test_video_ids:
        try:
            video_data = collection.get(ids=[video_id])
            if video_data['metadatas']:
                results.append({
                    "video_id": video_id,
                    "found": True,
                    "title": video_data['metadatas'][0]['title'],
                    "channel": video_data['metadatas'][0]['channel_title'],
                    "views": video_data['metadatas'][0]['view_count'],
                    "duration": video_data['metadatas'][0].get('duration', 'Unknown')
                })
            else:
                results.append({
                    "video_id": video_id,
                    "found": False
                })
        except:
            results.append({
                "video_id": video_id,
                "found": False,
                "error": "Not found"
            })
    
    return {
        "message": "Test results for known video IDs",
        "results": results,
        "database_path": CHROMA_DB_PATH
    }

# Add a simple test endpoint for React UI
@app.get("/test/react")
async def test_react():
    """Simple test endpoint for React UI"""
    return {
        "message": "FastAPI backend is working!",
        "timestamp": datetime.now().isoformat(),
        "cors": "enabled",
        "react_ui": "compatible",
        "database_videos": collection.count()
    }

# Debug endpoint to check database
@app.get("/debug/db")
async def debug_db():
    """Debug endpoint to check database contents"""
    try:
        total = collection.count()
        sample = collection.get(limit=5)
        
        return {
            "total_videos": total,
            "sample_ids": sample['ids'],
            "sample_titles": [m.get('title', 'No title') for m in sample['metadatas']],
            "has_embeddings": len(sample.get('embeddings', [])) > 0,
            "has_documents": len(sample.get('documents', [])) > 0
        }
    except Exception as e:
        traceback.print_exc()
        return {"error": str(e)}

if __name__ == "__main__":
    print("🚀 Starting FastAPI server with Video Summarizer...")
    print(f"📚 API Documentation: http://localhost:8000/docs")
    print(f"🔍 Health Check: http://localhost:8000/health")
    print(f"💾 Database Path: {CHROMA_DB_PATH}")
    print(f"🤖 Summarizer Status: {'Available' if video_summarizer and video_summarizer.collection else 'Unavailable'}")
    print(f"🌐 CORS Enabled for: http://localhost:3000, http://127.0.0.1:3000")
    
    if video_summarizer and video_summarizer.collection:
        print(f"   - AI Capability: {'Enabled' if hasattr(video_summarizer, 'use_ai') and video_summarizer.use_ai else 'Disabled'}")
        print(f"   - Videos in DB: {video_summarizer.collection.count()}")
    
    uvicorn.run(app, host="0.0.0.0", port=8000, log_level="info")