import os
import requests
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import List, Optional
from dotenv import load_dotenv

# Load environment variables from .env file (if it exists)
load_dotenv()

# Initialize the FastAPI application
app = FastAPI(title="GitHub Dev Card Generator API")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # For production, you can restrict this to your specific domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Define what a "Generate Request" looks like
class GenerateRequest(BaseModel):
    username: str

# Define what our "Card" data looks like
class CardData(BaseModel):
    username: str
    name: Optional[str]
    bio: Optional[str]
    followers: int
    public_repos: int
    avatar_url: str
    skills: List[str]

def get_github_data(username: str):
    """
    Fetches real data from the GitHub Public API.
    Uses GITHUB_TOKEN environment variable for higher rate limits if available.
    """
    token = os.getenv("GITHUB_TOKEN")
    headers = {"Authorization": f"token {token}"} if token else {}

    # 1. Fetch basic profile data
    user_url = f"https://api.github.com/users/{username}"
    user_response = requests.get(user_url, headers=headers)
    
    if user_response.status_code == 404:
        raise HTTPException(status_code=404, detail="GitHub user not found")
    elif user_response.status_code != 200:
        raise HTTPException(status_code=500, detail="Error fetching data from GitHub")
    
    user_data = user_response.json()

    # 2. Fetch user repositories to determine "top languages"
    repos_url = user_data.get("repos_url")
    repos_response = requests.get(repos_url, headers=headers)
    
    languages = set()
    if repos_response.status_code == 200:
        repos = repos_response.json()
        for repo in repos:
            lang = repo.get("language")
            if lang:
                languages.add(lang)

    return {
        "username": user_data.get("login"),
        "name": user_data.get("name"),
        "bio": user_data.get("bio") or "This developer hasn't set a bio yet.",
        "followers": user_data.get("followers", 0),
        "public_repos": user_data.get("public_repos", 0),
        "avatar_url": user_data.get("avatar_url"),
        "skills": list(languages)[:5]
    }

@app.post("/generate", response_model=CardData)
async def generate_card(request: GenerateRequest):
    """
    POST route that receives a username and returns REAL GitHub data.
    """
    username = request.username.strip()
    if not username:
        raise HTTPException(status_code=400, detail="Username cannot be empty")
    return get_github_data(username)

# --- DEPLOYMENT LOGIC: SERVE FRONTEND TOGETHER ---

# Path to the frontend directory
frontend_path = os.path.join(os.path.dirname(__file__), "..", "frontend")

@app.get("/")
async def serve_index():
    """Serve the index.html at the root URL"""
    index_file = os.path.join(frontend_path, "index.html")
    if os.path.exists(index_file):
        return FileResponse(index_file)
    return {"message": "Welcome! Frontend not found. Please ensure /frontend exists."}

# Mount the rest of the frontend directory (CSS, JS) at the root
# This MUST be after other routes so it doesn't override them
if os.path.exists(frontend_path):
    app.mount("/", StaticFiles(directory=frontend_path), name="frontend")

if __name__ == "__main__":
    import uvicorn
    # Respect Render's PORT environment variable
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run(app, host="0.0.0.0", port=port)
