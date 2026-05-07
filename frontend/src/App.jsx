import React, { useState } from 'react';
import axios from 'axios';
import { Sparkles, Activity, Camera } from 'lucide-react';
import ImageUploader from './components/ImageUploader';
import ImagePreview from './components/ImagePreview';
import Controls from './components/Controls';
import WebcamCapture from './components/WebcamCapture';

const API_URL = 'http://localhost:8000';

function App() {
  const [file, setFile] = useState(null);
  const [uploadedFilename, setUploadedFilename] = useState(null);
  const [originalImageUrl, setOriginalImageUrl] = useState(null);
  const [processedImageUrl, setProcessedImageUrl] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showWebcam, setShowWebcam] = useState(false);
  const [isVideo, setIsVideo] = useState(false);
  const [error, setError] = useState(null);
  const [presets, setPresets] = useState([]);

  // Fetch presets on mount
  React.useEffect(() => {
    fetchPresets();
  }, []);

  const fetchPresets = async () => {
    try {
      const response = await axios.get(`${API_URL}/list-presets`);
      setPresets(response.data);
    } catch (err) {
      console.error('Failed to fetch presets:', err);
    }
  };

  const handleUploadPreset = async (file) => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      await axios.post(`${API_URL}/upload-preset`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      fetchPresets(); // Refresh list
    } catch (err) {
      console.error('Failed to upload preset:', err);
      setError('Failed to upload background preset.');
    }
  };

  const handleUpload = async (selectedFile) => {
    try {
      setError(null);
      setFile(selectedFile);
      setOriginalImageUrl(URL.createObjectURL(selectedFile));
      setProcessedImageUrl(null);
      setIsVideo(selectedFile.type.startsWith('video/'));
      setIsProcessing(true);

      const formData = new FormData();
      formData.append('file', selectedFile);

      const response = await axios.post(`${API_URL}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setUploadedFilename(response.data.filename);
    } catch (err) {
      console.error(err);
      setError('Failed to upload image/video. Make sure the backend is running.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleBlur = async () => {
    if (!uploadedFilename) return;

    try {
      setIsProcessing(true);
      setError(null);

      const endpoint = isVideo ? '/blur-video' : '/blur-background';
      const formData = new FormData();
      formData.append('filename', uploadedFilename);
      formData.append('object_detect', objectDetect);
      if (!isVideo) formData.append('intensity', 25);

      const response = await axios.post(`${API_URL}${endpoint}`, formData);

      setProcessedImageUrl(`${API_URL}/serve/${response.data.result_filename}?t=${Date.now()}`);
    } catch (err) {
      console.error(err);
      setError('Failed to process ' + (isVideo ? 'video' : 'image') + '.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleChangeBackground = async (bgUrl) => {
    if (!uploadedFilename) return;

    try {
      setIsProcessing(true);
      setError(null);

      const bgResponse = await fetch(bgUrl);
      const bgBlob = await bgResponse.blob();
      const bgFile = new File([bgBlob], 'background.jpg', { type: bgBlob.type });

      const endpoint = isVideo ? '/change-video-background' : '/change-background';
      const formData = new FormData();
      formData.append('filename', uploadedFilename);
      formData.append('bg_file', bgFile);
      formData.append('object_detect', objectDetect);

      const response = await axios.post(`${API_URL}${endpoint}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setProcessedImageUrl(`${API_URL}/serve/${response.data.result_filename}?t=${Date.now()}`);
    } catch (err) {
      console.error(err);
      setError('Failed to change background.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRemoveBackground = async () => {
    if (!uploadedFilename) return;

    try {
      setIsProcessing(true);
      setError(null);

      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg'));
      const bgFile = new File([blob], 'white_bg.jpg', { type: 'image/jpeg' });

      const endpoint = isVideo ? '/change-video-background' : '/change-background';
      const formData = new FormData();
      formData.append('filename', uploadedFilename);
      formData.append('bg_file', bgFile);

      const response = await axios.post(`${API_URL}${endpoint}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setProcessedImageUrl(`${API_URL}/serve/${response.data.result_filename}?t=${Date.now()}`);
    } catch (err) {
      console.error(err);
      setError('Failed to remove background.');
    } finally {
      setIsProcessing(false);
    }
  };


  const handleDownload = async () => {
    if (!processedImageUrl) return;

    try {
      const response = await fetch(processedImageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ai_edited_${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error(err);
    }
  };

  const handleReset = () => {
    setFile(null);
    setUploadedFilename(null);
    setOriginalImageUrl(null);
    setProcessedImageUrl(null);
    setError(null);
  };

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 relative z-10">

      {/* Header */}
      <div className="text-center mb-12 animate-fade-in">
        <div className="inline-flex items-center justify-center p-3 mb-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/20" style={{ boxShadow: '0 0 20px rgba(34,211,238,0.15)' }}>
          <Sparkles className="w-8 h-8 text-cyan-400" />
        </div>
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-4">
          <span className="text-slate-100">Visual</span>{' '}
          <span className="neon-text">Studio</span>
        </h1>
        <p className="text-lg text-slate-400 max-w-2xl mx-auto">
          Transform your portraits with real-time AI background blur and replacement powered by MediaPipe and neural networks.
        </p>
      </div>

      {error && (
        <div className="max-w-2xl mx-auto mb-6 p-4 rounded-xl bg-red-900/30 border border-red-500/50 text-red-200 text-center flex items-center justify-center gap-2">
          <Activity size={20} />
          {error}
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-6xl mx-auto">
        {!originalImageUrl ? (
          <div className="flex flex-col items-center">
            <ImageUploader onUpload={handleUpload} />
            <div className="mt-8 flex flex-col items-center">
              <p className="text-slate-500 mb-4">OR</p>
              <button
                onClick={() => setShowWebcam(true)}
                className="btn-secondary flex items-center gap-2 px-8"
              >
                <Camera size={20} />
                Capture from Webcam
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col">
            <ImagePreview
              originalImage={originalImageUrl}
              processedImage={processedImageUrl}
              isProcessing={isProcessing}
              onReset={handleReset}
              onDownload={handleDownload}
              isVideo={isVideo}
            />

            <Controls
              onBlur={handleBlur}
              onChangeBackground={handleChangeBackground}
              onRemoveBackground={handleRemoveBackground}
              objectDetect={objectDetect}
              setObjectDetect={setObjectDetect}
              isProcessing={isProcessing}
              presets={presets}
            />
          </div>
        )}
      </div>

      {showWebcam && (
        <WebcamCapture
          onCapture={handleUpload}
          onClose={() => setShowWebcam(false)}
          presets={presets}
        />
      )}

    </div>
  );
}

export default App;

