import React, { useRef } from 'react';
import { Droplet, Image as ImageIcon, Trash2, Plus, Zap, User, Box } from 'lucide-react';

const Controls = ({ onBlur, onChangeBackground, onRemoveBackground, objectDetect, setObjectDetect, disabled }) => {
  const backgrounds = [
    { id: 'neon', name: 'Neon City', url: 'https://images.unsplash.com/photo-1555680202-c86f0e12f086?w=400&q=80' },
    { id: 'zen', name: 'Zen Garden', url: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=400&q=80' },
    { id: 'space', name: 'Deep Space', url: 'https://images.unsplash.com/photo-1506318137071-a8e063b4bec0?w=400&q=80' },
    { id: 'office', name: 'Modern Office', url: 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=400&q=80' }
  ];

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8 animate-fade-in">
      
      {/* AI Settings Section */}
      <div className="glass-panel p-6 rounded-2xl border border-white/5 shadow-xl">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-cyan-500/20 rounded-xl text-cyan-400">
              <Zap size={24} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">AI Detection Mode</h3>
              <p className="text-sm text-slate-400">Improve edge detection for objects like chairs or laptops</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 p-1.5 bg-slate-900/80 rounded-2xl border border-slate-700/50 backdrop-blur-sm">
            <button 
              onClick={() => setObjectDetect(false)}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${!objectDetect ? 'bg-cyan-500 text-slate-950 shadow-lg' : 'text-slate-400 hover:text-white hover:bg-slate-800/50'}`}
            >
              <User size={16} />
              Person Only
            </button>
            <button 
              onClick={() => setObjectDetect(true)}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${objectDetect ? 'bg-cyan-500 text-slate-950 shadow-lg' : 'text-slate-400 hover:text-white hover:bg-slate-800/50'}`}
            >
              <Box size={16} />
              Smart Detect
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Blur Card */}
        <div className="glass-panel p-8 rounded-3xl flex flex-col items-center text-center group hover:border-cyan-500/30 transition-colors">
          <div className="w-16 h-16 bg-blue-500/10 rounded-2xl flex items-center justify-center text-blue-400 mb-6 group-hover:scale-110 transition-transform">
            <Droplet size={32} />
          </div>
          <h3 className="text-xl font-bold text-white mb-2">Portrait Blur</h3>
          <p className="text-sm text-slate-400 mb-8 leading-relaxed">Apply a soft, DSLR-like bokeh effect to your background.</p>
          <button 
            onClick={onBlur}
            disabled={disabled}
            className="btn-primary w-full py-3 flex items-center justify-center gap-2"
          >
            Apply Blur
          </button>
        </div>

        {/* Change Background Card */}
        <div className="glass-panel p-8 rounded-3xl md:col-span-2 flex flex-col">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 bg-purple-500/10 rounded-xl flex items-center justify-center text-purple-400">
              <ImageIcon size={24} />
            </div>
            <div className="text-left">
              <h3 className="text-xl font-bold text-white">Replace Background</h3>
              <p className="text-sm text-slate-400">Teleport yourself to a different world.</p>
            </div>
          </div>
          
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {backgrounds.map((bg) => (
              <button
                key={bg.id}
                onClick={() => onChangeBackground(bg.url)}
                disabled={disabled}
                className="group relative aspect-square rounded-2xl overflow-hidden border-2 border-transparent hover:border-cyan-400 transition-all shadow-lg"
              >
                <img src={bg.url} alt={bg.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                  <span className="text-[10px] font-bold text-white uppercase tracking-wider">{bg.name}</span>
                </div>
              </button>
            ))}
          </div>

          <button 
            onClick={onRemoveBackground}
            disabled={disabled}
            className="w-full py-3 rounded-xl bg-white/5 border border-white/10 text-white font-bold hover:bg-white/10 transition-all flex items-center justify-center gap-2"
          >
            <Trash2 size={18} />
            Clean White Background
          </button>
        </div>
      </div>
    </div>
  );
};

export default Controls;
