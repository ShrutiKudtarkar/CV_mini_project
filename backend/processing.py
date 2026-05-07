import os
import cv2
import numpy as np
import mediapipe as mp
from mediapipe.tasks import python
from mediapipe.tasks.python import vision

# Path to the selfie segmenter model
MODEL_PATH = os.path.join(os.path.dirname(__file__), 'selfie_segmenter.tflite')
OBJECT_MODEL_PATH = os.path.join(os.path.dirname(__file__), 'deeplab_v3.tflite')

def get_mask(image_rgb, use_object_model=False):
    """
    Generate a segmentation mask for the foreground.
    If use_object_model is True, uses DeepLabV3 to detect objects as well as people.
    """
    model_path = OBJECT_MODEL_PATH if use_object_model else MODEL_PATH
    
    # Create a MediaPipe Image from the numpy array
    mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=image_rgb)

    # Configure and create the segmenter
    base_options = python.BaseOptions(model_asset_path=model_path)
    
    if use_object_model:
        # DeepLabV3 + Ultra-Inclusive Dilation
        options = vision.ImageSegmenterOptions(
            base_options=base_options,
            output_category_mask=True
        )
        segmenter = vision.ImageSegmenter.create_from_options(options)
        result = segmenter.segment(mp_image)
        category_mask = result.category_mask.numpy_view()
        
        # 0 is background, > 0 is person/objects
        mask = np.where(category_mask > 0, 1.0, 0.0).astype(np.float32)
        
        # HEAVY DILATION: This creates a "safety buffer" around you
        # to catch phones, books, and bottles you are holding.
        kernel = np.ones((15, 15), np.uint8)
        mask = cv2.dilate(mask, kernel, iterations=3)
    else:
        # High Precision Selfie Mode
        options = vision.ImageSegmenterOptions(
            base_options=base_options,
            output_confidence_masks=True
        )
        segmenter = vision.ImageSegmenter.create_from_options(options)
        result = segmenter.segment(mp_image)
        mask = result.confidence_masks[0].numpy_view()
        
        # Be a bit more inclusive of hands (threshold 0.25)
        mask = np.where(mask > 0.25, 1.0, 0.0).astype(np.float32)
        kernel = np.ones((5, 5), np.uint8)
        mask = cv2.dilate(mask, kernel, iterations=1)



    segmenter.close()
    return mask


def apply_blur(image, blur_intensity=21):
    """
    Apply Gaussian blur to the background of the image while keeping
    the foreground (person) sharp. Uses feathered blending for smooth edges.
    """
    mask = get_mask(image)

    # Ensure blur intensity is odd and at least 3
    blur_intensity = max(3, blur_intensity)
    if blur_intensity % 2 == 0:
        blur_intensity += 1

    # Blur the original image
    blurred_image = cv2.GaussianBlur(image, (blur_intensity, blur_intensity), 0)

    # Feathered blending: soften the 2D mask edges first, then expand to 3 channels
    mask_smooth = cv2.GaussianBlur(mask, (7, 7), 3)
    mask_3d = np.stack((mask_smooth,) * 3, axis=-1).astype(np.float32)

    # Blend: foreground from original, background from blurred
    output_image = (mask_3d * image + (1 - mask_3d) * blurred_image).astype(np.uint8)
    return output_image


def apply_background(image, background_image):
    """
    Replace the background of the image with a new image.
    Uses feathered mask blending for smooth, natural-looking edges.
    """
    mask = get_mask(image)

    # Resize background to match original image dimensions
    h, w, _ = image.shape
    background_resized = cv2.resize(background_image, (w, h))

    # Feathered blending: soften the 2D mask edges first, then expand to 3 channels
    mask_smooth = cv2.GaussianBlur(mask, (7, 7), 3)
    mask_3d = np.stack((mask_smooth,) * 3, axis=-1).astype(np.float32)

    # Blend: foreground from original, background from new background
    output_image = (mask_3d * image + (1 - mask_3d) * background_resized).astype(np.uint8)
    return output_image

def process_video(input_path, output_path, effect_type='blur', **kwargs):
    """
    Process a video file frame by frame and apply the selected effect.
    Optimized to reuse the segmenter instance.
    """
    cap = cv2.VideoCapture(input_path)
    if not cap.isOpened():
        return False
        
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS)
    
    # Use MP4V codec for broad compatibility
    fourcc = cv2.VideoWriter_fourcc(*'mp4v') 
    out = cv2.VideoWriter(output_path, fourcc, fps, (width, height))
    
    # Configure MediaPipe segmenter once for the whole video
    base_options = python.BaseOptions(model_asset_path=MODEL_PATH)
    options = vision.ImageSegmenterOptions(
        base_options=base_options,
        output_category_mask=True
    )
    segmenter = vision.ImageSegmenter.create_from_options(options)
    
    bg_image = None
    if effect_type == 'background' and 'bg_path' in kwargs:
        bg_image = cv2.imread(kwargs['bg_path'])
    
    intensity = kwargs.get('intensity', 25)
    
    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break
            
        # Inline the processing logic to reuse the segmenter
        image_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=image_rgb)
        result = segmenter.segment(mp_image)
        
        # Use category mask for faster video processing
        category_mask = result.category_mask.numpy_view()
        
        # Resize category mask if needed
        if category_mask.shape[0] != height or category_mask.shape[1] != width:
            category_mask = cv2.resize(category_mask, (width, height), interpolation=cv2.INTER_NEAREST)
            
        mask = np.where(category_mask == 0, 1.0, 0.0).astype(np.float32) # Flipped as per previous fix
        
        mask_smooth = cv2.GaussianBlur(mask, (7, 7), 3)
        mask_3d = np.stack((mask_smooth,) * 3, axis=-1).astype(np.float32)
        
        if effect_type == 'blur':
            blurred_image = cv2.GaussianBlur(frame, (intensity, intensity), 0)
            processed_frame = (mask_3d * frame + (1 - mask_3d) * blurred_image).astype(np.uint8)
        elif effect_type == 'background' and bg_image is not None:
            bg_resized = cv2.resize(bg_image, (width, height))
            processed_frame = (mask_3d * frame + (1 - mask_3d) * bg_resized).astype(np.uint8)
        else:
            processed_frame = frame
            
        out.write(processed_frame)
        
    segmenter.close()
    cap.release()
    out.release()
    return True


