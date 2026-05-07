import React, { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadCloud, Image as ImageIcon } from 'lucide-react';

const ImageUploader = ({ onUpload }) => {
  const onDrop = useCallback((acceptedFiles) => {
    if (acceptedFiles && acceptedFiles.length > 0) {
      onUpload(acceptedFiles[0]);
    }
  }, [onUpload]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.webp'],
      'video/*': ['.mp4', '.mov', '.avi', '.webm']
    },
    multiple: false
  });

  return (
    <div className="w-full max-w-2xl mx-auto animate-fade-in">
      <div
        {...getRootProps()}
        className={`glass-panel rounded-3xl p-12 text-center cursor-pointer transition-all duration-300 border-2 border-dashed ${
          isDragActive ? 'border-cyan-400 bg-cyan-900/20' : 'border-slate-600 hover:border-cyan-500/50 hover:bg-slate-800/50'
        }`}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center justify-center space-y-4">
          <div className={`p-4 rounded-full ${isDragActive ? 'bg-cyan-500/20 text-cyan-400' : 'bg-slate-800 text-slate-400'} transition-colors duration-300`}>
            {isDragActive ? (
              <UploadCloud size={48} className="animate-bounce" />
            ) : (
              <ImageIcon size={48} />
            )}
          </div>
          <div>
            <p className="text-xl font-medium text-slate-200 mb-2">
              {isDragActive ? 'Drop your media here' : 'Drag & drop image or video'}
            </p>
            <p className="text-sm text-slate-400">
              or click to browse from your device
            </p>
          </div>
          <div className="pt-4 flex flex-wrap justify-center gap-2 text-xs text-slate-500">
            <span className="px-2 py-1 rounded bg-slate-800/50 border border-slate-700">JPEG</span>
            <span className="px-2 py-1 rounded bg-slate-800/50 border border-slate-700">PNG</span>
            <span className="px-2 py-1 rounded bg-slate-800/50 border border-slate-700">MP4</span>
            <span className="px-2 py-1 rounded bg-slate-800/50 border border-slate-700">MOV</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImageUploader;
