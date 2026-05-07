import os
import cv2
import uuid
import json
import base64
import numpy as np
import mediapipe as mp
from fastapi import FastAPI, UploadFile, File, Form, WebSocket
from fastapi.responses import FileResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from processing import get_mask, MODEL_PATH, OBJECT_MODEL_PATH
from mediapipe.tasks import python
from mediapipe.tasks.python import vision

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "uploads"
OUTPUT_DIR = "outputs"
os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(OUTPUT_DIR, exist_ok=True)

@app.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    filename = f"{uuid.uuid4()}_{file.filename}"
    file_path = os.path.join(UPLOAD_DIR, filename)
    with open(file_path, "wb") as buffer:
        buffer.write(await file.read())
    return {"filename": filename}

@app.post("/blur-background")
async def blur_background(
    filename: str = Form(...),
    intensity: int = Form(25),
    object_detect: bool = Form(False)
):
    try:
        input_path = os.path.join(UPLOAD_DIR, filename)
        if not os.path.exists(input_path):
            return JSONResponse(status_code=404, content={"message": "File not found"})

        image = cv2.imread(input_path)
        image_rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
        mask = get_mask(image_rgb, use_object_model=object_detect)
        
        mask_smooth = cv2.GaussianBlur(mask, (7, 7), 3)
        mask_3d = np.stack((mask_smooth,) * 3, axis=-1).astype(np.float32)

        blurred_image = cv2.GaussianBlur(image, (intensity, intensity), 0)
        processed_image = (mask_3d * image + (1 - mask_3d) * blurred_image).astype(np.uint8)

        output_filename = f"blurred_{filename}"
        output_path = os.path.join(OUTPUT_DIR, output_filename)
        cv2.imwrite(output_path, processed_image)

        return {"result_filename": output_filename}
    except Exception as e:
        return JSONResponse(status_code=500, content={"message": str(e)})

@app.post("/change-background")
async def change_background(
    filename: str = Form(...),
    bg_file: UploadFile = File(...),
    object_detect: bool = Form(False)
):
    try:
        input_path = os.path.join(UPLOAD_DIR, filename)
        bg_content = await bg_file.read()
        nparr = np.frombuffer(bg_content, np.uint8)
        bg_image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        image = cv2.imread(input_path)
        h, w, _ = image.shape
        bg_resized = cv2.resize(bg_image, (w, h))

        image_rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
        mask = get_mask(image_rgb, use_object_model=object_detect)
        
        mask_smooth = cv2.GaussianBlur(mask, (7, 7), 3)
        mask_3d = np.stack((mask_smooth,) * 3, axis=-1).astype(np.float32)

        processed_image = (mask_3d * image + (1 - mask_3d) * bg_resized).astype(np.uint8)

        output_filename = f"bg_replaced_{filename}"
        output_path = os.path.join(OUTPUT_DIR, output_filename)
        cv2.imwrite(output_path, processed_image)

        return {"result_filename": output_filename}
    except Exception as e:
        return JSONResponse(status_code=500, content={"message": str(e)})

@app.websocket("/ws/process")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    
    # We initialize both segmenters to allow switching
    base_options_selfie = python.BaseOptions(model_asset_path=MODEL_PATH)
    options_selfie = vision.ImageSegmenterOptions(
        base_options=base_options_selfie,
        output_confidence_masks=True
    )
    segmenter_selfie = vision.ImageSegmenter.create_from_options(options_selfie)
    
    base_options_obj = python.BaseOptions(model_asset_path=OBJECT_MODEL_PATH)
    options_obj = vision.ImageSegmenterOptions(
        base_options=base_options_obj,
        output_category_mask=True
    )
    segmenter_obj = vision.ImageSegmenter.create_from_options(options_obj)
    
    bg_cache = {}
    
    try:
        while True:
            message = await websocket.receive_text()
            try:
                data = json.loads(message)
                img_base64 = data.get("image")
                effect = data.get("effect", "blur")
                bg_url = data.get("bg_url")
                object_detect = data.get("object_detect", False)
                
                if not img_base64 or not img_base64.startswith("data:image"):
                    continue
                
                encoded = img_base64.split(",", 1)[1]
                img_data = base64.b64decode(encoded)
                nparr = np.frombuffer(img_data, np.uint8)
                frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
                if frame is None: continue
                
                h, w, _ = frame.shape
                image_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=image_rgb)
                
                if object_detect:
                    result = segmenter_obj.segment(mp_image)
                    cat_mask = result.category_mask.numpy_view()
                    # Catch everything that isn't absolute background
                    mask = np.where(cat_mask > 0, 1.0, 0.0).astype(np.float32)
                    # ULTRA-HEAVY DILATION for objects like phones/books
                    kernel = np.ones((15,15), np.uint8)
                    mask = cv2.dilate(mask, kernel, iterations=3)
                else:
                    result = segmenter_selfie.segment(mp_image)
                    # Use a very sensitive threshold to catch all hand movements
                    raw_mask = result.confidence_masks[0].numpy_view()
                    mask = np.where(raw_mask > 0.25, 1.0, 0.0).astype(np.float32)
                    # Smooth dilation
                    kernel = np.ones((6,6), np.uint8)
                    mask = cv2.dilate(mask, kernel, iterations=1)

                mask_smooth = cv2.GaussianBlur(mask, (5, 5), 0)
                mask_3d = np.stack((mask_smooth,) * 3, axis=-1).astype(np.float32)
                
                if effect == "background" and bg_url:
                    if bg_url not in bg_cache:
                        import requests
                        try:
                            response = requests.get(bg_url, timeout=5)
                            bg_arr = np.frombuffer(response.content, np.uint8)
                            bg_cache[bg_url] = cv2.imdecode(bg_arr, cv2.IMREAD_COLOR)
                        except: bg_cache[bg_url] = None
                    
                    bg_img = bg_cache.get(bg_url)
                    if bg_img is not None:
                        bg_resized = cv2.resize(bg_img, (w, h))
                        processed = (mask_3d * frame + (1 - mask_3d) * bg_resized).astype(np.uint8)
                    else: processed = frame
                else:
                    blurred = cv2.GaussianBlur(frame, (35, 35), 0)
                    processed = (mask_3d * frame + (1 - mask_3d) * blurred).astype(np.uint8)
                
                _, buffer = cv2.imencode('.jpg', processed, [cv2.IMWRITE_JPEG_QUALITY, 70])
                processed_base64 = base64.b64encode(buffer).decode('utf-8')
                await websocket.send_text(f"data:image/jpeg;base64,{processed_base64}")
                
            except Exception as e:
                continue
    except Exception as e:
        pass
    finally:
        segmenter_selfie.close()
        segmenter_obj.close()

@app.get("/serve/{filename}")
async def serve_file(filename: str):
    file_path = os.path.join(OUTPUT_DIR, filename)
    if not os.path.exists(file_path):
        file_path = os.path.join(UPLOAD_DIR, filename)
        if not os.path.exists(file_path):
            return JSONResponse(status_code=404, content={"message": "File not found"})
    return FileResponse(file_path)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
