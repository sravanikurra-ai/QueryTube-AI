# test_api.py
import requests
import json

BASE_URL = "http://localhost:8000"

def test_endpoints():
    print("🧪 TESTING FASTAPI ENDPOINTS")
    print("=" * 60)
    
    # 1. Root endpoint
    print("1. Testing root endpoint...")
    try:
        response = requests.get(f"{BASE_URL}/")
        print(f"   ✅ Status: {response.status_code}")
        data = response.json()
        print(f"   📊 Total videos: {data['total_videos']}")
        print(f"   📍 Database: {data['database_path']}")
    except Exception as e:
        print(f"   ❌ Failed: {e}")
        return
    
    # 2. Health check
    print("2. Testing health endpoint...")
    try:
        response = requests.get(f"{BASE_URL}/health")
        print(f"   ✅ Status: {response.status_code}")
        print(f"   💚 Health: {response.json()['status']}")
    except Exception as e:
        print(f"   ❌ Failed: {e}")
    
    # 3. Stats
    print("3. Testing stats endpoint...")
    try:
        response = requests.get(f"{BASE_URL}/stats")
        stats = response.json()
        print(f"   ✅ Status: {response.status_code}")
        print(f"   📈 Stats: {stats['total_videos']} videos, {stats['unique_channels']} channels")
    except Exception as e:
        print(f"   ❌ Failed: {e}")
    
    # 4. Search
    print("4. Testing search endpoint...")
    try:
        search_data = {
            "query": "science mystery",
            "n_results": 3
        }
        response = requests.post(f"{BASE_URL}/search/", json=search_data)
        results = response.json()
        print(f"   ✅ Status: {response.status_code}")
        print(f"   🔍 Found {results['results_count']} results")
        if results['results']:
            for result in results['results'][:2]:  # Show first 2
                print(f"      - {result['title']} (Score: {result['similarity_score']})")
    except Exception as e:
        print(f"   ❌ Failed: {e}")
    
    # 5. Test specific videos
    print("5. Testing known video IDs...")
    try:
        response = requests.get(f"{BASE_URL}/test/videos")
        test_results = response.json()
        print(f"   ✅ Status: {response.status_code}")
        for result in test_results['results']:
            status = "✅ Found" if result['found'] else "❌ Not found"
            title = result.get('title', '')
            print(f"      {status} {result['video_id']} {title}")
    except Exception as e:
        print(f"   ❌ Failed: {e}")
    
    print("\n🎉 API Testing Complete!")
    print(f"📚 Open: http://localhost:8000/docs for full documentation")
    print(f"🔍 Try these endpoints in Postman or curl:")
    print(f"   GET  {BASE_URL}/health")
    print(f"   POST {BASE_URL}/search/")
    print(f"   GET  {BASE_URL}/videos/t8txtQkhMcY")

if __name__ == "__main__":
    test_endpoints()