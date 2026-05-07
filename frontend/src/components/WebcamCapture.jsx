import React, { useRef, useCallback, useState, useEffect } from 'react';
import Webcam from 'react-webcam';
import { Camera, RefreshCw, X, Play, StopCircle, Droplet, Image as ImageIcon, Zap, User, Box } from 'lucide-react';

const BACKGROUNDS = [
  { id: 'blur', label: 'Blur', effect: 'blur', icon: <Droplet size={16} /> },
  { id: 'neon-city', label: 'Neon', effect: 'background', url: 'https://images.unsplash.com/photo-1555680202-c86f0e12f086?w=400&q=80', icon: <ImageIcon size={16} /> },
  { id: 'gradient', label: 'Zen', effect: 'background', url: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=400&q=80', icon: <ImageIcon size={16} /> },
  { id: 'space', label: 'Space', effect: 'background', url: 'https://images.unsplash.com/photo-1506318137071-a8e063b4bec0?w=400&q=80', icon: <ImageIcon size={16} /> },
  { id: 'office', label: 'Office', effect: 'background', url: 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=400&q=80', icon: <ImageIcon size={16} /> },
];

const WebcamCapture = ({ onCapture, onClose }) => {
  const webcamRef = useRef(null);
  const wsRef = useRef(null);
  const effectRef = useRef(BACKGROUNDS[0]);
  const objectDetectRef = useRef(false);

  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isLiveMode, setIsLiveMode] = useState(false);
  const [liveImage, setLiveImage] = useState(null);
  const [error, setError] = useState(null);
  const [selectedEffect, setSelectedEffect] = useState(BACKGROUNDS[0]);
  const [objectDetect, setObjectDetect] = useState(false);

  useEffect(() => {
    effectRef.current = selectedEffect;
    objectDetectRef.current = objectDetect;
  }, [selectedEffect, objectDetect]);

  useEffect(() => {
    return () => {
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  const sendFrame = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && webcamRef.current) {
      const imageSrc = webcamRef.current.getScreenshot();
      if (imageSrc) {
        const message = JSON.stringify({
          image: imageSrc,
          effect: effectRef.current.effect,
          bg_url: effectRef.current.url,
          object_detect: objectDetectRef.current
        });
        wsRef.current.send(message);
      }
    }
  }, []);

  const toggleLiveMode = () => {
    if (isLiveMode) {
      if (wsRef.current) wsRef.current.close();
      setIsLiveMode(false);
      setLiveImage(null);
    } else {
      setError(null);
      try {
        const host = window.location.hostname;
        const ws = new WebSocket(`ws://${host}:8000/ws/process`);

        ws.onopen = () => {
          setIsLiveMode(true);
          setTimeout(() => {
            if (webcamRef.current) {
              const src = webcamRef.current.getScreenshot();
              if (src) ws.send(JSON.stringify({
                image: src,
                effect: effectRef.current.effect,
                bg_url: effectRef.current.url,
                object_detect: objectDetectRef.current
              }));
            }
          }, 500);
        };

        ws.onmessage = (event) => {
          setLiveImage(event.data);
          if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            setTimeout(sendFrame, 40);
          }
        };

        ws.onerror = (err) => {
          setError("Connection failed. Check if backend is running.");
          setIsLiveMode(false);
        };

        ws.onclose = () => {
          setIsLiveMode(false);
          setLiveImage(null);
        };

        wsRef.current = ws;
      } catch (e) {
        setError("Could not establish connection.");
      }
    }
  };

  const capture = useCallback(() => {
    const imageSrc = liveImage || (webcamRef.current ? webcamRef.current.getScreenshot() : null);
    if (imageSrc) {
      fetch(imageSrc)
        .then(res => res.blob())
        .then(blob => {
          const file = new File([blob], "capture.jpg", { type: "image/jpeg" });
          onCapture(file);
          onClose();
        });
    }
  }, [webcamRef, liveImage, onCapture, onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-4 animate-fade-in">
      <div className="relative glass-panel rounded-3xl overflow-hidden max-w-5xl w-full flex flex-col items-center p-8 shadow-[0_0_80px_rgba(34,211,238,0.15)] border border-white/5">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 bg-slate-800/50 hover:bg-slate-700 rounded-full text-slate-400 hover:text-white transition-colors z-10"
        >
          <X size={24} />
        </button>

        <div className="flex items-center gap-3 mb-8">
          <Zap className="text-cyan-400 animate-pulse" size={24} />
          <h2 className="text-2xl font-bold neon-text">Live Studio</h2>
        </div>

        {error && (
          <div className="w-full mb-6 p-4 bg-red-900/30 border border-red-500/50 rounded-2xl text-red-200 text-sm text-center">
            {error}
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-8 w-full mb-8">
          {/* Main Feed */}
          <div className="relative flex-1 aspect-video rounded-3xl overflow-hidden bg-slate-900 border border-slate-800 shadow-inner">
            <div className={liveImage ? "hidden" : "block w-full h-full"}>
              <Webcam
                audio={false}
                ref={webcamRef}
                screenshotFormat="image/jpeg"
                className="w-full h-full object-cover"
                onUserMedia={() => setIsCameraReady(true)}
                videoConstraints={{
                  facingMode: "user",
                  width: 640,
                  height: 360
                }}
              />
            </div>
            {liveImage && (
              <img src={liveImage} className="w-full h-full object-cover" alt="Live AI" />
            )}
            {!isCameraReady && !liveImage && !error && (
              <div className="absolute inset-0 flex items-center justify-center">
                <RefreshCw className="w-12 h-12 text-cyan-400 animate-spin" />
              </div>
            )}
            {isLiveMode && (
              <div className="absolute top-4 left-4 flex items-center gap-2 px-4 py-1.5 bg-slate-950/80 backdrop-blur-md rounded-full border border-cyan-500/30 text-[10px] font-bold text-cyan-400 tracking-widest uppercase">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                Live Processing
              </div>
            )}
          </div>

          {/* Side Controls */}
          <div className="w-full lg:w-64 flex flex-col gap-6">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">AI Mode</p>
              <div className="flex p-1 bg-slate-900/80 rounded-2xl border border-slate-800">
                <button
                  onClick={() => setObjectDetect(false)}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all ${!objectDetect ? 'bg-cyan-500 text-slate-950' : 'text-slate-500 hover:text-white'}`}
                >
                  <User size={14} />
                  Person
                </button>
                <button
                  onClick={() => setObjectDetect(true)}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all ${objectDetect ? 'bg-cyan-500 text-slate-950' : 'text-slate-500 hover:text-white'}`}
                >
                  <Box size={14} />
                  Smart
                </button>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Live Effects</p>
              <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
                {BACKGROUNDS.map((bg) => (
                  <button
                    key={bg.id}
                    onClick={() => setSelectedEffect(bg)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all border ${selectedEffect.id === bg.id
                        ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/50 shadow-lg'
                        : 'bg-slate-800/40 text-slate-400 border-slate-700 hover:border-slate-600'
                      }`}
                  >
                    {bg.icon}
                    {bg.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-4 w-full">
          <button
            onClick={toggleLiveMode}
            disabled={!isCameraReady}
            className={`flex items-center justify-center gap-3 px-10 py-4 rounded-2xl font-bold transition-all min-w-[220px] shadow-xl ${isLiveMode
                ? 'bg-red-500/10 text-red-400 border border-red-500/30 hover:bg-red-500/20'
                : 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 hover:bg-cyan-500/20'
              }`}
          >
            {isLiveMode ? <StopCircle size={22} /> : <Play size={22} />}
            {isLiveMode ? 'Stop Live Studio' : 'Start Live Studio'}
          </button>

          <button
            onClick={capture}
            disabled={!isCameraReady}
            className="btn-primary flex items-center justify-center gap-3 px-12 py-4 rounded-2xl min-w-[220px] shadow-xl"
          >
            <Camera size={22} />
            Capture Photo
          </button>
        </div>
      </div>
    </div>
  );
};

export default WebcamCapture;
