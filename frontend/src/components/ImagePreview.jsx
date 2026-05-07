import React, { useState } from 'react';
import { Download, RefreshCw, Layers } from 'lucide-react';

const ImagePreview = ({ originalImage, processedImage, isProcessing, onReset, onDownload, isVideo }) => {
  const [showOriginal, setShowOriginal] = useState(false);

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center animate-fade-in">
      <div className="relative w-full aspect-video glass-panel rounded-2xl overflow-hidden shadow-2xl mb-6">
        
        {/* Loading Overlay */}
        {isProcessing && (
          <div className="absolute inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex flex-col items-center justify-center">
            <RefreshCw className="w-12 h-12 text-cyan-400 animate-spin mb-4" />
            <p className="neon-text font-medium text-lg animate-pulse">Processing {isVideo ? 'Video' : 'Image'}...</p>
            <p className="text-slate-500 text-xs mt-2">This may take a minute for videos</p>
          </div>
        )}

        {/* Media Display */}
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950">
          {isVideo ? (
            <video
              key={showOriginal && processedImage ? originalImage : (processedImage || originalImage)}
              src={showOriginal && processedImage ? originalImage : (processedImage || originalImage)}
              className="w-full h-full object-contain"
              controls
              autoPlay
              loop
              muted
            />
          ) : (
            <img
              src={showOriginal && processedImage ? originalImage : (processedImage || originalImage)}
              alt="Preview"
              className="w-full h-full object-contain"
            />
          )}
        </div>

        {/* Comparison Toggle */}
        {processedImage && !isProcessing && (
          <div className="absolute top-4 right-4 z-40">
            <button
              onMouseDown={() => setShowOriginal(true)}
              onMouseUp={() => setShowOriginal(false)}
              onMouseLeave={() => setShowOriginal(false)}
              onTouchStart={() => setShowOriginal(true)}
              onTouchEnd={() => setShowOriginal(false)}
              className="glass-card px-4 py-2 flex items-center gap-2 text-sm font-medium hover:bg-slate-700/60 transition-colors"
            >
              <Layers size={16} className="text-cyan-400" />
              Hold to see Original
            </button>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-4 justify-center w-full">
        <button
          onClick={onReset}
          className="btn-secondary flex items-center gap-2"
          disabled={isProcessing}
        >
          <RefreshCw size={18} />
          Upload New
        </button>
        
        {processedImage && (
          <button
            onClick={onDownload}
            className="btn-primary flex items-center gap-2"
          >
            <Download size={18} />
            Download Result
          </button>
        )}
      </div>
    </div>
  );
};

export default ImagePreview;
