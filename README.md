# AI Background Editor

A full-stack AI-powered web application for real-time background blur and background replacement using Python, FastAPI, OpenCV, MediaPipe, and React.

## Features
- **Modern UI**: Glassmorphism, neon accents, and dark tech aesthetic built with React and Tailwind CSS.
- **Image Upload**: Drag & drop image uploads.
- **Portrait Blur**: Apply professional DSLR-like bokeh to the background.
- **Change Background**: Replace the original background with new AI-generated or premium background images.
- **Real-Time Processing**: Lightning-fast human segmentation using MediaPipe Selfie Segmentation.
- **Smooth Edges**: Feathered mask blending for natural-looking boundaries.

## Tech Stack
- **Frontend**: React (Vite), Tailwind CSS, Framer Motion, Axios
- **Backend**: Python, FastAPI, OpenCV, MediaPipe, NumPy
- **Server**: Uvicorn

## Installation & Setup

### Prerequisites
- Python 3.8+
- Node.js 18+

### 1. Backend Setup
1. Open a terminal and navigate to the project root directory.
2. Create and activate a Python virtual environment:
   ```bash
   python3 -m venv venv
   source venv/bin/activate  # On Windows use `venv\Scripts\activate`
   ```
3. Navigate to the backend directory and install dependencies:
   ```bash
   pip install -r backend/requirements.txt
   ```
4. Start the FastAPI server:
   ```bash
   cd backend
   uvicorn main:app --reload
   ```
   The backend will be running at `http://localhost:8000`

### 2. Frontend Setup
1. Open a new terminal window.
2. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the Vite development server:
   ```bash
   npm run dev
   ```
   The frontend will be running at `http://localhost:5173`

## Usage
1. Open the frontend URL in your browser.
2. Drag and drop a photo containing a person into the upload area.
3. Click **Apply Background Blur** to blur the background.
4. Click on any of the background previews to replace the background.
5. Use the "Hold to see Original" button to compare your results.
6. Click **Download Result** to save your edited image.
