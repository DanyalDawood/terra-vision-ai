# ============================================================
# FILE: backend/S3.py
# ============================================================
# MODIFIED: Replaced AWS S3 with LOCAL file storage
# Original used AWS S3 - we now save images locally

import os
import shutil
import uuid
import requests
import constant
from urllib.parse import urlparse

# Create local storage folder if it doesn't exist
LOCAL_PATH = constant.LOCAL_STORAGE_PATH
os.makedirs(LOCAL_PATH, exist_ok=True)
os.makedirs(os.path.join(LOCAL_PATH, 'images'), exist_ok=True)
os.makedirs(os.path.join(LOCAL_PATH, 'presetimages'), exist_ok=True)
os.makedirs(os.path.join(LOCAL_PATH, 'designstyles'), exist_ok=True)


class S3:
    def __init__(self, bucket_name):
        self.bucket_name = bucket_name  # kept for compatibility, not used

    def get_image_links(self, directory, use_accelerate=False):
        """Return list of URLs for files in a local directory."""
        try:
            dir_path = os.path.join(LOCAL_PATH, directory)
            os.makedirs(dir_path, exist_ok=True)
            files = os.listdir(dir_path)
            links = []
            for f in files:
                if f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp')):
                    # Return as a local URL path served by FastAPI
                    links.append(f"http://localhost:8000/static/{directory}/{f}")
            return links
        except Exception as e:
            print(f"Error listing local files: {e}")
            return []

    def upload_to_s3(self, file_path, directory_name, use_accelerate=False):
        """Copy file to local storage and return a URL."""
        try:
            file_name = os.path.basename(file_path)
            dest_dir = os.path.join(LOCAL_PATH, directory_name)
            os.makedirs(dest_dir, exist_ok=True)
            dest_path = os.path.join(dest_dir, file_name)
            shutil.copy2(file_path, dest_path)
            url = f"http://localhost:8000/static/{directory_name}/{file_name}"
            print(f"File saved locally at {dest_path}, URL: {url}")
            return url
        except Exception as e:
            print(f"Error saving file locally: {e}")
            return None

    def download_image(self, url, save_dir):
        """Download image from URL (works for local static URLs too)."""
        try:
            response = requests.get(url)
            if response.status_code == 200:
                unique_identifier = str(uuid.uuid4())
                filename = os.path.basename(url.split('?')[0])
                unique_filename = f"{unique_identifier}_{filename}"
                save_path = os.path.join(save_dir, unique_filename)
                with open(save_path, 'wb') as f:
                    f.write(response.content)
                return unique_filename
            else:
                print(f"Failed to download image from {url}. HTTP status code: {response.status_code}")
                return None
        except Exception as e:
            print(f"Error downloading image from {url}: {e}")
            return None

    def download_recent_object(self, directory_name, download_dir):
        """Get the most recently modified file from a local directory."""
        try:
            dir_path = os.path.join(LOCAL_PATH, directory_name)
            files = [os.path.join(dir_path, f) for f in os.listdir(dir_path)]
            if not files:
                return None, None
            latest = max(files, key=os.path.getmtime)
            file_name = os.path.basename(latest)
            dest = os.path.join(download_dir, file_name)
            shutil.copy2(latest, dest)
            return f"./{file_name}", file_name
        except Exception as e:
            print(f"Error: {e}")
            return None, None
