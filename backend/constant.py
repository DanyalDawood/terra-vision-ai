import os
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
BUCKET_NAME = os.getenv("BUCKET_NAME", "local")
USE_LOCAL_STORAGE = os.getenv("USE_LOCAL_STORAGE", "True") == "True"
LOCAL_STORAGE_PATH = os.getenv("LOCAL_STORAGE_PATH", "./stored_images")