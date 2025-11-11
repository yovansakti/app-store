from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Form, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import FileResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt
import shutil

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()
SECRET_KEY = os.environ.get("JWT_SECRET_KEY", "your-secret-key-change-in-production")
ALGORITHM = "HS256"

# Upload directory
UPLOAD_DIR = Path("/app/uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

# Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    role: str  # admin or guest
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    role: str = "guest"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User

class App(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    icon_url: Optional[str] = None
    version: str
    category: str
    rating: float = 0.0
    developer_info: str
    screenshots: List[str] = []
    file_url: str
    file_name: str
    file_size: int
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AppResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    description: str
    icon_url: Optional[str] = None
    version: str
    category: str
    rating: float
    developer_info: str
    screenshots: List[str]
    file_name: str
    file_size: int
    created_at: str
    updated_at: str

# Helper functions
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=7)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_admin_user(current_user: dict = Depends(get_current_user)) -> dict:
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

# Routes
@api_router.get("/")
async def root():
    return {"message": "Apple App Store Clone API"}

@api_router.post("/auth/register", response_model=Token)
async def register(user_data: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Validate role
    if user_data.role not in ["admin", "guest"]:
        raise HTTPException(status_code=400, detail="Role must be 'admin' or 'guest'")
    
    # Create user
    user = User(email=user_data.email, role=user_data.role)
    user_dict = user.model_dump()
    user_dict["password_hash"] = hash_password(user_data.password)
    user_dict["created_at"] = user_dict["created_at"].isoformat()
    
    await db.users.insert_one(user_dict)
    
    # Create token
    access_token = create_access_token({"sub": user.id, "email": user.email, "role": user.role})
    
    return Token(access_token=access_token, token_type="bearer", user=user)

@api_router.post("/auth/login", response_model=Token)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    user_obj = User(**{k: v for k, v in user.items() if k != "password_hash" and k != "_id"})
    access_token = create_access_token({"sub": user_obj.id, "email": user_obj.email, "role": user_obj.role})
    
    return Token(access_token=access_token, token_type="bearer", user=user_obj)

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: dict = Depends(get_current_user)):
    return User(**current_user)

@api_router.post("/apps/upload")
async def upload_app(
    name: str = Form(...),
    description: str = Form(...),
    version: str = Form(...),
    category: str = Form(...),
    developer_info: str = Form(...),
    rating: float = Form(0.0),
    file: UploadFile = File(...),
    icon: Optional[UploadFile] = File(None),
    current_user: dict = Depends(get_admin_user)
):
    try:
        # Save app file
        app_id = str(uuid.uuid4())
        file_ext = Path(file.filename).suffix
        file_name = f"{app_id}{file_ext}"
        file_path = UPLOAD_DIR / file_name
        
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        file_size = file_path.stat().st_size
        
        # Save icon if provided
        icon_url = None
        if icon:
            icon_ext = Path(icon.filename).suffix
            icon_name = f"{app_id}_icon{icon_ext}"
            icon_path = UPLOAD_DIR / icon_name
            with open(icon_path, "wb") as buffer:
                shutil.copyfileobj(icon.file, buffer)
            icon_url = f"/uploads/{icon_name}"
        
        # Create app document
        app = App(
            id=app_id,
            name=name,
            description=description,
            icon_url=icon_url,
            version=version,
            category=category,
            rating=rating,
            developer_info=developer_info,
            file_url=f"/uploads/{file_name}",
            file_name=file.filename,
            file_size=file_size
        )
        
        app_dict = app.model_dump()
        app_dict["created_at"] = app_dict["created_at"].isoformat()
        app_dict["updated_at"] = app_dict["updated_at"].isoformat()
        
        await db.apps.insert_one(app_dict)
        
        return {"message": "App uploaded successfully", "app_id": app_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/apps", response_model=List[AppResponse])
async def get_apps(category: Optional[str] = None, search: Optional[str] = None):
    query = {}
    if category:
        query["category"] = category
    if search:
        query["name"] = {"$regex": search, "$options": "i"}
    
    apps = await db.apps.find(query, {"_id": 0}).to_list(1000)
    return apps

@api_router.get("/apps/{app_id}", response_model=AppResponse)
async def get_app(app_id: str):
    app = await db.apps.find_one({"id": app_id}, {"_id": 0})
    if not app:
        raise HTTPException(status_code=404, detail="App not found")
    return app

@api_router.get("/apps/download/{app_id}")
async def download_app(app_id: str, current_user: dict = Depends(get_current_user)):
    app = await db.apps.find_one({"id": app_id}, {"_id": 0})
    if not app:
        raise HTTPException(status_code=404, detail="App not found")
    
    file_path = UPLOAD_DIR / Path(app["file_url"]).name
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    
    return FileResponse(path=file_path, filename=app["file_name"], media_type="application/octet-stream")

@api_router.delete("/apps/{app_id}")
async def delete_app(app_id: str, current_user: dict = Depends(get_admin_user)):
    app = await db.apps.find_one({"id": app_id})
    if not app:
        raise HTTPException(status_code=404, detail="App not found")
    
    # Delete files
    file_path = UPLOAD_DIR / Path(app["file_url"]).name
    if file_path.exists():
        file_path.unlink()
    
    if app.get("icon_url"):
        icon_path = UPLOAD_DIR / Path(app["icon_url"]).name
        if icon_path.exists():
            icon_path.unlink()
    
    await db.apps.delete_one({"id": app_id})
    return {"message": "App deleted successfully"}

@api_router.get("/categories")
async def get_categories():
    categories = await db.apps.distinct("category")
    return {"categories": categories}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()