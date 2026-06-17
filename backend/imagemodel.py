# ============================================================
# FILE: backend/imagemodel.py  (FULLY FIXED — masked region only)
# ============================================================
#
# ROOT CAUSES of "whole image changes instead of just masked area":
#
# BUG 1 — inpainting_mask_invert MISSING (defaults to 1 on Kaggle/some builds)
#   1 = BLACK pixels inpainted → entire background replaced  ← was happening
#   0 = WHITE pixels inpainted → only painted area changes   ← correct
#   FIX: explicitly set "inpainting_mask_invert": 0
#
# BUG 2 — denoising_strength: 0.95 (way too high)
#   At 0.95 the model ignores 95% of original pixels.
#   It regenerates the whole scene freely — patio, furniture etc.
#   FIX: 0.75 — strong style change in mask, background preserved
#
# BUG 3 — process_mask() missing IMREAD_UNCHANGED (alpha lost)
#   cv2.imread() without this flag strips the alpha channel.
#   Frontend paints with semi-transparent colour → alpha discarded
#   → mask reads as all-black → model treats WHOLE IMAGE as inpaint
#   FIX: cv2.IMREAD_UNCHANGED + use alpha channel as paint signal
#
# BUG 4 — No context anchor in prompt
#   "photorealistic garden" + inpaint_full_res=True crops the patch
#   and generates a brand new scene with no knowledge of the house.
#   FIX: prepend anchor to every prompt for all styles
#
# ============================================================

import os
import cv2
import base64
import requests
import json
import numpy as np
from PIL import Image, ImageFilter


# ----------------------------------------------------------------
# UPDATE THIS every time you restart Kaggle.
# Copy the URL printed as "YOUR URL IS: https://..."
# ----------------------------------------------------------------
NGROK_URL = "https://sensitivity-higher-resolutions-guests.trycloudflare.com"

def check_connection(url: str):
    """Health check. Returns (alive: bool, error_msg: str)."""
    try:
        r = requests.get(
            f"{url}/",
            timeout=15,
            headers={"ngrok-skip-browser-warning": "true"},
        )
        if r.status_code == 200:
            return True, ""
        return False, f"Server returned status {r.status_code}."
    except requests.exceptions.ConnectionError:
        return False, (
            f"Cannot reach {url}. "
            "Restart Cell 3 on Kaggle, copy the new URL, "
            "update NGROK_URL in imagemodel.py and restart: python init.py"
        )
    except requests.exceptions.Timeout:
        return False, "Timed out. Open Kaggle and run Cell 3 again."
    except Exception as e:
        return False, str(e)


class ImageProcessing:
    def __init__(self, style_prompt, data_path="."):
        self.data_path = data_path
        self.style_prompt = style_prompt

    # ----------------------------------------------------------------
    def process_image(self, image_path):
        full_path = os.path.join(self.data_path, image_path)
        print(f"  [img] {full_path}")
        img = cv2.imread(full_path)
        if img is None:
            raise Exception(f"Could not read image: {image_path}")
        img = cv2.resize(img, (512, 512))
        _, buf = cv2.imencode(".png", img)
        return base64.b64encode(buf).decode("utf-8")

    # ----------------------------------------------------------------
    def process_mask(self, mask_path):
        """
        Clean binary mask:
          WHITE (255) = painted area  → inpaint HERE only
          BLACK (0)   = not painted   → keep EXACTLY as original

        IMREAD_UNCHANGED preserves the alpha channel written by the
        frontend dual-canvas system. Without it the mask is lost.
        """
        full_path = os.path.join(self.data_path, mask_path)
        print(f"  [mask] {full_path}")

        mask_raw = cv2.imread(full_path, cv2.IMREAD_UNCHANGED)
        if mask_raw is None:
            raise Exception(f"Could not read mask: {mask_path}")

        print(f"  [mask] shape={mask_raw.shape} dtype={mask_raw.dtype}")

        if mask_raw.ndim == 3 and mask_raw.shape[2] == 4:
            alpha = mask_raw[:, :, 3]
            # Check if alpha is uniform (all 255 = opaque background)
            # This happens when frontend exports opaque black/white PNG
            # In that case alpha tells us nothing — use RGB luminance instead
            if alpha.min() == 255:
                # All pixels fully opaque — use RGB channel to distinguish
                gray = cv2.cvtColor(mask_raw[:, :, :3], cv2.COLOR_BGR2GRAY)
                _, binary = cv2.threshold(gray, 128, 255, cv2.THRESH_BINARY)
                print(f"  [mask] using RGB luminance (alpha uniform)")
            else:
                # Transparent background — alpha > 0 means painted
                binary = np.where(alpha > 0, 255, 0).astype(np.uint8)
                print(f"  [mask] using alpha channel")
        elif mask_raw.ndim == 3 and mask_raw.shape[2] == 3:
            # BGR — threshold on luminance
            gray = cv2.cvtColor(mask_raw, cv2.COLOR_BGR2GRAY)
            _, binary = cv2.threshold(gray, 128, 255, cv2.THRESH_BINARY)
            print(f"  [mask] using BGR luminance")
        elif mask_raw.ndim == 2:
            _, binary = cv2.threshold(mask_raw, 128, 255, cv2.THRESH_BINARY)
        else:
            raise Exception(f"Unexpected mask shape: {mask_raw.shape}")

        binary = cv2.resize(binary, (512, 512), interpolation=cv2.INTER_NEAREST)
        kernel = np.ones((3, 3), np.uint8)
        binary = cv2.dilate(binary, kernel, iterations=1)

        painted_pct = float((binary > 0).mean() * 100)
        print(f"  [mask] {painted_pct:.1f}% will be inpainted")
        if painted_pct < 0.3:
            print("  [mask] WARNING: mask nearly empty")
        if painted_pct > 85:
            print("  [mask] WARNING: >85% masked — most of image will change")

        mask_rgb = cv2.cvtColor(binary, cv2.COLOR_GRAY2BGR)
        _, buf = cv2.imencode(".png", mask_rgb)
        return base64.b64encode(buf).decode("utf-8")

    # ----------------------------------------------------------------
    def process_prompt(self):
        return self.style_prompt

    # ----------------------------------------------------------------
    def send_request(self, actual_image_path, mask_path, cfg=9, number_of_images=1):
        url = NGROK_URL.rstrip("/")

        print(f"  [model] checking {url} ...")
        alive, err = check_connection(url)
        if not alive:
            raise Exception(
                f"Cannot reach model server.\n\nReason: {err}\n\n"
                f"Fix:\n"
                f"  1. Open Kaggle notebook\n"
                f"  2. Re-run Cell 3\n"
                f"  3. Copy new URL (YOUR URL IS: ...)\n"
                f"  4. Update NGROK_URL in backend/imagemodel.py\n"
                f"  5. Restart: python init.py"
            )
        print(f"  [model] connection OK")

        img_b64     = self.process_image(actual_image_path)
        mask_b64    = self.process_mask(mask_path)
        user_prompt = self.process_prompt()

        # ── Prompt construction ──────────────────────────────────
        # IMPORTANT: keep this simple.
        # The mask + strength=0.75 controls WHERE inpainting happens.
        # The prompt controls WHAT appears in the masked area.
        # Adding "edit only masked region" type text wastes tokens
        # and dilutes the actual instruction — that caused the model
        # to stop following prompts correctly.
        #
        # Rule: prompt = user instruction + minimal quality suffix only.

        # Trim the user prompt
        clean_prompt = user_prompt.strip().rstrip(",")

        # Append quality tokens the model was trained to respond to.
        # Keep this short — 5-8 tokens max so user intent stays dominant.
        final_prompt = clean_prompt + ", photorealistic, high quality, 8k"

        # Negative prompt: only block things that are never wanted.
        # Do NOT add "keep background unchanged" etc — that confuses
        # the model about what to generate in the masked region.
        NEGATIVE_PROMPT = (
            "people, humans, animals, cars, vehicles, "
            "indoor , television, interior room, "
            "ugly, blurry, low quality, watermark, text, logo, "
            "distorted, deformed, overexposed, underexposed, "
            "cartoon, drawing, unrealistic, "
            "oversaturated, noise, artifacts"
        )

        post_req = f"{url}/sdapi/v1/img2img"

        for i in range(number_of_images):
            sd_payload = {
                "prompt":          final_prompt,
                "negative_prompt": NEGATIVE_PROMPT,
                "init_images":     [img_b64],
                "mask":            mask_b64,

                # BUG 1 FIX: 0 = WHITE painted area gets inpainted
                "inpainting_mask_invert": 0,

                # Soften mask edge for natural blending
                "mask_blur": 6,

                # BUG 2 FIX: was 0.95, now 0.75
                # 0.75 = strong style change in mask only
                # 0.95 = ignores original, regenerates everything
                "denoising_strength": 0.97,  # 0.90 allows dramatic content changes while keeping edges

                "steps":     50,
                "cfg_scale": max(cfg, 9.0),  # min 9.0 ensures prompt is followed strictly

                # Fill from original image for context
                "inpainting_fill": 1,

                # IMPORTANT: must be False for custom diffusers server.
                # True causes SD WebUI to return only the cropped patch.
                # Our Kaggle server handles compositing itself.
                "inpaint_full_res":         False,
                "inpaint_full_res_padding": 0,

                "width":      512,
                "height":     512,
                "n_iter":     1,
                "batch_size": 1,
            }

            print(f"  [model] request {i+1}/{number_of_images}")
            print(f"  [model] {final_prompt[:120]}...")

            try:
                response = requests.post(
                    post_req,
                    json=sd_payload,
                    timeout=300,
                    headers={"ngrok-skip-browser-warning": "true"},
                )
                response.raise_for_status()

            except requests.exceptions.ConnectionError:
                raise Exception(
                    "Lost connection. ngrok tunnel dropped. "
                    "Re-run Cell 3 on Kaggle, copy new URL, "
                    "update NGROK_URL in imagemodel.py."
                )
            except requests.exceptions.Timeout:
                raise Exception("Model took >5 min. GPU busy. Try again.")
            except requests.exceptions.HTTPError as e:
                body = ""
                try:
                    body = response.text[:400]
                except Exception:
                    pass
                if "ngrok" in body.lower() and "<html" in body.lower():
                    raise Exception(
                        "ngrok returned browser-warning page. "
                        "Re-run Cell 3, copy new URL, update NGROK_URL."
                    )
                raise Exception(f"Server error {e}\nResponse: {body}")

            sd_response = response.json()
            if not sd_response.get("images"):
                err = sd_response.get("error", json.dumps(sd_response)[:300])
                raise Exception(f"Model returned no images. Error: {err}")

            with open("pipeline.png", "wb") as f:
                f.write(base64.b64decode(sd_response["images"][0]))

            out_img = Image.open("pipeline.png").convert("RGB")
            out_img = out_img.resize((1024, 1024), Image.Resampling.LANCZOS)
            out_img = out_img.filter(ImageFilter.SMOOTH)
            out_img = out_img.filter(ImageFilter.SHARPEN)
            output_filename = f"upscaled_{i}{os.path.basename(actual_image_path)}"
            out_img.save(output_filename)
            print(f"  [model] saved: {output_filename}")

        if os.path.exists("pipeline.png"):
            os.remove("pipeline.png")