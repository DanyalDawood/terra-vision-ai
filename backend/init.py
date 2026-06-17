# ============================================================
# FILE: backend/init.py
# ============================================================

from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI, File, UploadFile, HTTPException, Depends
from fastapi.staticfiles import StaticFiles
from starlette.staticfiles import StaticFiles as StarletteStaticFiles
from starlette.types import Scope, Receive, Send
from pydantic import BaseModel, EmailStr, Field
from models.helper import Helper
from database import Users, UserImages, DesignStyles
import uvicorn
from crud import *
from S3 import *
from model import *
import os
import uuid
import base64
import glob
from typing import Optional, Literal
from imagemodel import ImageProcessing
from accuracy import compute_accuracy
import constant
import auth as auth_lib

app = FastAPI(title="Terra Vision - Landscape AI Studio")
port = 8000

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

os.makedirs(constant.LOCAL_STORAGE_PATH, exist_ok=True)

# CORSStaticFiles: adds CORS headers to static file responses
# FastAPI's default StaticFiles bypasses middleware so CORS headers
# are not added automatically — this wrapper fixes download/useAsInput
class CORSStaticFiles(StarletteStaticFiles):
    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        async def send_with_cors(message):
            if message["type"] == "http.response.start":
                headers = dict(message.get("headers", []))
                headers[b"access-control-allow-origin"] = b"*"
                headers[b"access-control-allow-methods"] = b"GET, OPTIONS"
                headers[b"access-control-allow-headers"] = b"*"
                message["headers"] = list(headers.items())
            await send(message)
        await super().__call__(scope, receive, send_with_cors)

app.mount("/static", CORSStaticFiles(directory=constant.LOCAL_STORAGE_PATH), name="static")


@app.on_event("startup")
def startup_event():
    try:
        Helper.db_inital()
        print("Database tables created/verified.")
    except Exception as e:
        print(f"DB startup warning: {e}")
    # Clean up ALL leftover temp files from previous sessions
    cleaned = 0
    for pattern in ["_src_*.png", "_mask_*.png", "upscaled_0_src_*.png",
                    "_canvas_*.png", "pipeline.png", "upscaled_0_canvas_*.png"]:
        for f in glob.glob(pattern):
            try:
                os.remove(f)
                cleaned += 1
            except: pass
    if cleaned > 0:
        print(f"Cleaned {cleaned} leftover temp files")


@app.get("/")
def root():
    return {"message": "Terra Vision API running!", "docs": "/docs"}


# ================================================================
# AUTH
# ================================================================

class SignupRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=60)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=72)

class LoginRequest(BaseModel):
    email: EmailStr
    password: str


@app.post("/auth/signup")
def signup(payload: SignupRequest):
    db = Helper.get_db()
    try:
        existing = db.query(Users).filter_by(email=payload.email.lower()).first()
        if existing:
            raise HTTPException(status_code=400, detail="Email already registered.")
        user = Users(
            name=payload.name.strip(),
            email=payload.email.lower(),
            password_hash=auth_lib.hash_password(payload.password),
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        token = auth_lib.create_token(user.user_id, user.email)
        return {"token": token, "user": {"id": str(user.user_id), "name": user.name, "email": user.email}}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        db.close()


@app.post("/auth/login")
def login(payload: LoginRequest):
    db = Helper.get_db()
    try:
        user = db.query(Users).filter_by(email=payload.email.lower()).first()
        if not user or not auth_lib.verify_password(payload.password, user.password_hash):
            raise HTTPException(status_code=401, detail="Invalid email or password.")
        token = auth_lib.create_token(user.user_id, user.email)
        return {"token": token, "user": {"id": str(user.user_id), "name": user.name, "email": user.email}}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        db.close()


@app.get("/auth/me")
def me(current_user: dict = Depends(auth_lib.get_current_user)):
    db = Helper.get_db()
    try:
        user = db.query(Users).filter_by(user_id=current_user["user_id"]).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found.")
        return {"id": str(user.user_id), "name": user.name, "email": user.email}
    finally:
        db.close()


# ================================================================
# LEGACY ENDPOINTS
# ================================================================

@app.get("/Get_Preset_Input_Images")
def get_preset_image():
    return get_preset_images(db=Helper.get_db())

@app.get("/Get_Design_Styles")
def get_design_styles():
    return get_all_design_images_with_names(db=Helper.get_db())


# ================================================================
# INTERNAL HELPERS
# ================================================================

def _strip_data_url(b64_str: str) -> bytes:
    if not b64_str:
        raise ValueError("Empty image data")
    if "," in b64_str and b64_str.startswith("data:"):
        b64_str = b64_str.split(",", 1)[1]
    return base64.b64decode(b64_str)


def _save_user_image(db, user_id: int, image_url: str, prompt: str, kind: str) -> int:
    rec = UserImages(user_id=user_id, image_url=image_url,
                     prompt=(prompt or "")[:1000], type=kind)
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return rec.id


def _cleanup_temp_files(*paths):
    """Delete temp files and any leftover pattern matches"""
    for p in paths:
        try:
            if p and os.path.exists(p):
                os.remove(p)
        except: pass
    for pattern in ["_src_*.png", "_mask_*.png", "upscaled_0_src_*.png",
                    "_canvas_*.png", "pipeline.png", "upscaled_0_canvas_*.png"]:
        for f in glob.glob(pattern):
            try: os.remove(f)
            except: pass


# ================================================================
# GENERATE
# ================================================================

class GenerateRequest(BaseModel):
    prompt: str
    negative_prompt: Optional[str] = None
    steps: int = 30
    guidance: float = 7.5
    seed: Optional[int] = None
    aspect: Literal["square", "landscape", "portrait"] = "landscape"


@app.post("/api/generate")
def api_generate(
    payload: GenerateRequest,
    current_user: dict = Depends(auth_lib.get_current_user),
):
    db = Helper.get_db()
    try:
        import cv2
        import numpy as np

        if not payload.prompt or len(payload.prompt.strip()) < 3:
            raise HTTPException(status_code=400, detail="Prompt is required.")

        blank     = np.full((512, 512, 3), 128, dtype=np.uint8)
        full_mask = np.full((512, 512, 3), 255, dtype=np.uint8)
        tmp_id    = uuid.uuid4().hex
        canvas_path = f"_canvas_{tmp_id}.png"
        mask_path   = f"_mask_{tmp_id}.png"
        cv2.imwrite(canvas_path, blank)
        cv2.imwrite(mask_path,   full_mask)

        final_prompt = payload.prompt.strip()
        model_obj = ImageProcessing(style_prompt=final_prompt)
        model_obj.process_image(canvas_path)
        model_obj.process_mask(mask_path)
        model_obj.process_prompt()
        model_obj.send_request(canvas_path, mask_path, cfg=payload.guidance, number_of_images=1)

        output_filename = f"upscaled_0{os.path.basename(canvas_path)}"
        if not os.path.exists(output_filename):
            raise HTTPException(status_code=500, detail="Model produced no output image.")

        accuracy_data = compute_accuracy(canvas_path, output_filename, final_prompt)
        print(f"Accuracy: {accuracy_data['overall_accuracy']}% ({accuracy_data['grade']})")

        s3_obj    = S3(constant.BUCKET_NAME)
        image_url = s3_obj.upload_to_s3(output_filename, "images")
        rec_id    = _save_user_image(db, current_user["user_id"], image_url, final_prompt, "generate")

        _cleanup_temp_files(canvas_path, mask_path, output_filename)

        return {
            "id":        str(rec_id),
            "image_url": image_url,
            "prompt":    final_prompt,
            "accuracy":  accuracy_data,
        }

    except HTTPException:
        raise
    except Exception as e:
        import traceback; traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        db.close()


# ================================================================
# INPAINT
# ================================================================

class InpaintRequest(BaseModel):
    prompt: str
    negative_prompt: Optional[str] = None
    source_image: str
    mask_image:   str
    steps:    int   = 30
    guidance: float = 7.5
    seed: Optional[int] = None


@app.post("/api/inpaint")
def api_inpaint(
    payload: InpaintRequest,
    current_user: dict = Depends(auth_lib.get_current_user),
):
    db = Helper.get_db()
    try:
        if not payload.prompt or len(payload.prompt.strip()) < 3:
            raise HTTPException(status_code=400, detail="Prompt is required.")

        tmp_id      = uuid.uuid4().hex
        source_path = f"_src_{tmp_id}.png"
        mask_path   = f"_mask_{tmp_id}.png"

        with open(source_path, "wb") as f:
            f.write(_strip_data_url(payload.source_image))
        with open(mask_path, "wb") as f:
            f.write(_strip_data_url(payload.mask_image))

        final_prompt = payload.prompt.strip()
        model_obj = ImageProcessing(style_prompt=final_prompt)
        model_obj.process_image(source_path)
        model_obj.process_mask(mask_path)
        model_obj.process_prompt()
        model_obj.send_request(source_path, mask_path, cfg=payload.guidance, number_of_images=1)

        output_filename = f"upscaled_0{os.path.basename(source_path)}"
        if not os.path.exists(output_filename):
            raise HTTPException(status_code=500, detail="Model produced no output image.")

        accuracy_data = compute_accuracy(source_path, output_filename, final_prompt)
        print(f"Accuracy: {accuracy_data['overall_accuracy']}% ({accuracy_data['grade']})")

        s3_obj    = S3(constant.BUCKET_NAME)
        image_url = s3_obj.upload_to_s3(output_filename, "images")
        rec_id    = _save_user_image(db, current_user["user_id"], image_url, final_prompt, "inpaint")

        _cleanup_temp_files(source_path, mask_path, output_filename)

        return {
            "id":        str(rec_id),
            "image_url": image_url,
            "prompt":    final_prompt,
            "accuracy":  accuracy_data,
        }

    except HTTPException:
        raise
    except Exception as e:
        import traceback; traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        db.close()


# ================================================================
# USER GALLERY
# ================================================================

@app.get("/api/my-images")
def my_images(current_user: dict = Depends(auth_lib.get_current_user)):
    db = Helper.get_db()
    try:
        rows = (db.query(UserImages)
                .filter_by(user_id=current_user["user_id"])
                .order_by(UserImages.created_at.desc()).all())
        return [
            {"id": str(r.id), "image_url": r.image_url, "prompt": r.prompt or "",
             "type": r.type or "generate", "feedback": r.feedback,
             "created_at": r.created_at.isoformat() if r.created_at else None}
            for r in rows
        ]
    finally:
        db.close()


@app.delete("/api/my-images/{image_id}")
def delete_my_image(image_id: int, current_user: dict = Depends(auth_lib.get_current_user)):
    db = Helper.get_db()
    try:
        row = db.query(UserImages).filter_by(id=image_id, user_id=current_user["user_id"]).first()
        if not row:
            raise HTTPException(status_code=404, detail="Image not found.")
        # Also delete the physical file from storage
        if row.image_url:
            try:
                file_name = row.image_url.split("/static/")[-1]
                file_path = os.path.join(constant.LOCAL_STORAGE_PATH, file_name)
                if os.path.exists(file_path):
                    os.remove(file_path)
            except: pass
        db.delete(row)
        db.commit()
        return {"ok": True}
    finally:
        db.close()


class FeedbackRequest(BaseModel):
    image_id:  Optional[str] = None
    image_url: str
    feedback:  Optional[Literal["like", "dislike"]] = None


@app.post("/api/feedback")
def post_feedback(payload: FeedbackRequest, current_user: dict = Depends(auth_lib.get_current_user)):
    db = Helper.get_db()
    try:
        row = None
        if payload.image_id:
            try:
                row = db.query(UserImages).filter_by(
                    id=int(payload.image_id), user_id=current_user["user_id"]).first()
            except ValueError:
                pass
        if not row:
            row = db.query(UserImages).filter_by(
                image_url=payload.image_url, user_id=current_user["user_id"]).first()
        if not row:
            raise HTTPException(status_code=404, detail="Image not found in your gallery.")
        row.feedback = payload.feedback
        db.commit()
        return {"ok": True, "feedback": payload.feedback}
    finally:
        db.close()


@app.get("/api/feedback-map")
def feedback_map(current_user: dict = Depends(auth_lib.get_current_user)):
    db = Helper.get_db()
    try:
        rows = (db.query(UserImages)
                .filter_by(user_id=current_user["user_id"])
                .filter(UserImages.feedback.isnot(None)).all())
        return {r.image_url: r.feedback for r in rows}
    finally:
        db.close()


# ================================================================
# LEGACY multipart (kept for /docs)
# ================================================================

@app.post("/Generate_Output_Designs")
def generate_output_designs(
    style_id: int, ai_creativity: float, number_of_designs: int, ai_instruction: str,
    input_image1: UploadFile = File(None), mask: UploadFile = File(...),
    preset_id=None, output_id=None
):
    try:
        style_prompt = get_style_prompt_by_id(db=Helper.get_db(), style_id=style_id)
        user_typed = ai_instruction and ai_instruction.strip()
        if style_id == 1:
            final_prompt = (f"{ai_instruction.strip()}, photorealistic, high quality, 8k"
                           if user_typed else "beautiful landscape garden, photorealistic, high quality, 8k")
        else:
            if user_typed:
                style_obj = Helper.get_db().query(DesignStyles).filter_by(style_id=style_id).first()
                style_name = style_obj.style_name if style_obj else ""
                final_prompt = f"{ai_instruction.strip()}, {style_name} style, photorealistic, high quality, 8k"
            else:
                final_prompt = style_prompt or "beautiful landscape garden, photorealistic"

        model_obj = ImageProcessing(style_prompt=final_prompt)
        mask_path = Helper.save_uploaded_file(mask)
        s3_obj = S3(constant.BUCKET_NAME)

        if input_image1:
            rnd = str(uuid.uuid4())
            _, ext = os.path.splitext(input_image1.filename)
            image_path = Helper.save_uploaded_file(input_image1, filename=rnd + ext)
            image_link = s3_obj.upload_to_s3(image_path, "images")
            input_image_id = create_image(Helper.get_db(), image_link)
            ai_input_id = create_ai_input(
                Helper.get_db(), input_image_id, False, False,
                style_id, ai_creativity, number_of_designs, ai_instruction)
        else:
            return {"error": "No input image provided"}

        model_obj.process_image(image_path)
        model_obj.process_mask(mask_path)
        model_obj.process_prompt()
        model_obj.send_request(image_path, mask_path, ai_creativity, number_of_designs)

        out_ids, out_img_ids, img_links, accs = [], [], [], []
        for i in range(number_of_designs):
            out_fn = f"upscaled_{i}{os.path.basename(image_path)}"
            img_link = s3_obj.upload_to_s3(out_fn, "images")
            out_img_id = create_image(Helper.get_db(), img_link)
            acc = compute_accuracy(image_path, out_fn, final_prompt)
            out_id = create_ai_output(Helper.get_db(), ai_input_id, out_img_id)
            out_ids.append(out_id); out_img_ids.append(out_img_id)
            img_links.append(img_link); accs.append(acc)
            Helper.delete_uploaded_file(out_fn)

        Helper.delete_uploaded_file(image_path)
        Helper.delete_uploaded_file(mask_path)
        return {"output_ids": out_ids, "output_image_ids": out_img_ids,
                "image_links": img_links, "accuracies": accs}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/Save_Output_Image")
def save_output_image(output_id: int):
    return create_save(Helper.get_db(), output_id)

@app.put("/Save_Algorithm_Feedback")
def save_algo_feedback(output_id: int, feedback: str):
    return update_feedback(Helper.get_db(), output_id, feedback)

@app.get("/Get_Saved_Images")
def get_saved_image():
    return get_saved_images(Helper.get_db())

@app.post("/Delete_Saved_Image")
def delete_saved_image(saved_output_id: int):
    return delete_saved_output(Helper.get_db(), saved_output_id)


if __name__ == "__main__":
    uvicorn.run("init:app", host="0.0.0.0", port=port, reload=True)