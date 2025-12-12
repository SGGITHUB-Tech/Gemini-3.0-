import React, { useState, useEffect, useRef } from 'react';
import { 
  Key, Smartphone, Monitor, Youtube, Tv2, 
  Wand2, Download, RefreshCw, Send, Loader2, Image as LucideImage 
} from 'lucide-react';
import { Platform, PLATFORMS, STYLE_TAGS, AppState } from './types';
import { generateVideoCover, editVideoCover } from './services/geminiService';
import { ImageUploader } from './components/ImageUploader';

// Utility to read file as Base64
const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });
};

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    apiKey: null,
    mainTitle: '',
    subTitle: '',
    platform: Platform.TikTok,
    mainImage: null,
    styleImage: null,
    customPrompt: '',
    styleTags: [],
    isGenerating: false,
    generatedImage: null,
    error: null,
  });

  const [inputKey, setInputKey] = useState('');
  const [editPrompt, setEditPrompt] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);

  // Load API Key on Mount
  useEffect(() => {
    const storedKey = localStorage.getItem('gemini_api_key');
    if (storedKey) {
      setState(prev => ({ ...prev, apiKey: storedKey }));
    }
  }, []);

  // Image Previews
  const [mainPreview, setMainPreview] = useState<string | null>(null);
  const [stylePreview, setStylePreview] = useState<string | null>(null);

  useEffect(() => {
    if (state.mainImage) {
      const url = URL.createObjectURL(state.mainImage);
      setMainPreview(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setMainPreview(null);
    }
  }, [state.mainImage]);

  useEffect(() => {
    if (state.styleImage) {
      const url = URL.createObjectURL(state.styleImage);
      setStylePreview(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setStylePreview(null);
    }
  }, [state.styleImage]);

  // Handlers
  const handleSaveKey = () => {
    if (inputKey.trim()) {
      localStorage.setItem('gemini_api_key', inputKey.trim());
      setState(prev => ({ ...prev, apiKey: inputKey.trim() }));
    }
  };

  const toggleStyleTag = (tag: string) => {
    setState(prev => {
      const tags = prev.styleTags.includes(tag)
        ? prev.styleTags.filter(t => t !== tag)
        : [...prev.styleTags, tag];
      return { ...prev, styleTags: tags };
    });
  };

  const handleGenerate = async () => {
    if (!state.mainTitle) {
      setState(prev => ({ ...prev, error: "请输入主标题" }));
      return;
    }
    
    setState(prev => ({ ...prev, isGenerating: true, error: null }));

    try {
      const mainBase64 = state.mainImage ? await fileToBase64(state.mainImage) : undefined;
      const styleBase64 = state.styleImage ? await fileToBase64(state.styleImage) : undefined;

      const resultImage = await generateVideoCover({
        apiKey: state.apiKey!,
        mainTitle: state.mainTitle,
        subTitle: state.subTitle,
        platform: state.platform,
        mainImageBase64: mainBase64,
        styleImageBase64: styleBase64,
        customPrompt: state.customPrompt,
        styleTags: state.styleTags,
      });

      setState(prev => ({ ...prev, generatedImage: resultImage }));
      
      // Scroll to result
      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);

    } catch (err: any) {
      if (err.message.includes('API key') || err.message.includes('403')) {
        setState(prev => ({ ...prev, error: "API Key 无效，请检查设置。", apiKey: null }));
        localStorage.removeItem('gemini_api_key');
      } else {
        setState(prev => ({ ...prev, error: err.message || "生成失败，请重试。" }));
      }
    } finally {
      setState(prev => ({ ...prev, isGenerating: false }));
    }
  };

  const handleEdit = async () => {
    if (!state.generatedImage || !editPrompt.trim()) return;

    setIsEditing(true);
    setState(prev => ({ ...prev, error: null }));

    try {
      const newImage = await editVideoCover({
        apiKey: state.apiKey!,
        imageBase64: state.generatedImage,
        instruction: editPrompt
      });
      
      setState(prev => ({ ...prev, generatedImage: newImage }));
      setEditPrompt('');
    } catch (err: any) {
       setState(prev => ({ ...prev, error: "修图失败: " + err.message }));
    } finally {
      setIsEditing(false);
    }
  };

  const handleDownload = () => {
    if (!state.generatedImage) return;
    const link = document.createElement('a');
    link.href = state.generatedImage;
    link.download = `cover_${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Icon Helper
  const getIcon = (name: string) => {
    switch (name) {
      case 'smartphone': return <Smartphone className="w-6 h-6" />;
      case 'book-heart': return <LucideImage className="w-6 h-6" />; // Lucide doesn't have heart-book, generic icon
      case 'tv-2': return <Tv2 className="w-6 h-6" />;
      case 'youtube': return <Youtube className="w-6 h-6" />;
      default: return <Monitor className="w-6 h-6" />;
    }
  };

  // --- Views ---

  // 1. Welcome / Login View
  if (!state.apiKey) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-50 to-indigo-100 p-4">
        <div className="bg-white/80 backdrop-blur-xl p-8 rounded-3xl shadow-2xl w-full max-w-md border border-white/50 text-center">
          <div className="mb-6 inline-flex items-center justify-center w-16 h-16 rounded-full bg-brand-100 text-brand-600 shadow-inner">
            <Key size={32} />
          </div>
          <h1 className="text-2xl font-bold text-slate-800 mb-2">欢迎使用封面工坊</h1>
          <p className="text-slate-500 mb-6 text-sm">请输入您的 Google Gemini API Key 开始创作。Key 将仅保存在您的本地浏览器中。</p>
          
          <div className="space-y-4">
            <input
              type="password"
              placeholder="Enter Gemini API Key"
              value={inputKey}
              onChange={(e) => setInputKey(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-brand-500 focus:ring-2 focus:ring-brand-200 outline-none transition-all"
            />
            <button
              onClick={handleSaveKey}
              disabled={!inputKey}
              className="w-full py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-medium shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              开始创作
            </button>
            <p className="text-xs text-slate-400 mt-4">
               没有 API Key? <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-brand-500 underline">去 Google AI Studio 获取</a>
            </p>
          </div>
        </div>
      </div>
    );
  }

  // 2. Main Application View
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center text-white">
              <Wand2 size={18} />
            </div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-brand-600 to-indigo-600 bg-clip-text text-transparent">
              Gemini 3.0 爆款视频封面工坊
            </h1>
          </div>
          <button 
            onClick={() => { localStorage.removeItem('gemini_api_key'); setState(prev => ({...prev, apiKey: null})); }}
            className="text-xs text-slate-400 hover:text-red-500 transition-colors"
          >
            退出 / 更换Key
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Left Column: Configuration */}
        <div className="space-y-8 animate-fade-in-up">
          
          {/* Section 1: Content */}
          <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-slate-700">
              <span className="w-1 h-6 bg-brand-500 rounded-full"></span>
              内容设定
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">主标题 (必填)</label>
                <input
                  type="text"
                  value={state.mainTitle}
                  onChange={(e) => setState({ ...state, mainTitle: e.target.value })}
                  placeholder="例如：月入过万的副业秘密"
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-brand-100 focus:border-brand-500 outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">副标题</label>
                <input
                  type="text"
                  value={state.subTitle}
                  onChange={(e) => setState({ ...state, subTitle: e.target.value })}
                  placeholder="例如：保姆级教程建议收藏"
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-brand-100 focus:border-brand-500 outline-none transition-all"
                />
              </div>
            </div>
          </section>

          {/* Section 2: Platform */}
          <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-slate-700">
              <span className="w-1 h-6 bg-brand-500 rounded-full"></span>
              平台选择
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {PLATFORMS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setState({ ...state, platform: p.id })}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all duration-200
                    ${state.platform === p.id 
                      ? 'border-brand-500 bg-brand-50 text-brand-700 shadow-md transform scale-105' 
                      : 'border-slate-100 text-slate-500 hover:border-brand-200 hover:bg-slate-50'}`}
                >
                  <div className="mb-2">{getIcon(p.iconName)}</div>
                  <span className="font-semibold text-sm">{p.name}</span>
                  <span className="text-xs opacity-70 mt-1">{p.ratio}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Section 3: Visuals */}
          <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
             <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-slate-700">
              <span className="w-1 h-6 bg-brand-500 rounded-full"></span>
              视觉素材
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <ImageUploader 
                label="主体图 (人物/产品)" 
                image={state.mainImage} 
                previewUrl={mainPreview}
                onImageChange={(file) => setState({ ...state, mainImage: file })} 
              />
              <ImageUploader 
                label="风格参考图" 
                image={state.styleImage} 
                previewUrl={stylePreview}
                onImageChange={(file) => setState({ ...state, styleImage: file })} 
              />
            </div>
          </section>

          {/* Section 4: Details */}
          <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-slate-700">
              <span className="w-1 h-6 bg-brand-500 rounded-full"></span>
              细节调整
            </h2>
            
            <div className="mb-4">
               <label className="block text-sm font-medium text-slate-600 mb-2">风格标签</label>
               <div className="flex flex-wrap gap-2">
                 {STYLE_TAGS.map(tag => (
                   <button
                    key={tag}
                    onClick={() => toggleStyleTag(tag)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors border
                      ${state.styleTags.includes(tag)
                        ? 'bg-brand-500 border-brand-500 text-white'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-brand-300'}`}
                   >
                     {tag}
                   </button>
                 ))}
               </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">自定义 AI 指令</label>
              <textarea
                value={state.customPrompt}
                onChange={(e) => setState({ ...state, customPrompt: e.target.value })}
                placeholder="例如：背景要是明亮的办公室，人物表情要夸张..."
                className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-brand-100 focus:border-brand-500 outline-none transition-all h-24 resize-none"
              />
            </div>
          </section>

          {/* Generate Button */}
          <button
            onClick={handleGenerate}
            disabled={state.isGenerating}
            className={`w-full py-4 rounded-2xl font-bold text-lg text-white shadow-xl flex items-center justify-center gap-2 transition-all
              ${state.isGenerating 
                ? 'bg-slate-400 cursor-not-allowed' 
                : 'bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 hover:shadow-2xl hover:scale-[1.01]'}`}
          >
            {state.isGenerating ? (
              <>
                <Loader2 className="animate-spin" />
                正在生成 4K 封面...
              </>
            ) : (
              <>
                <Wand2 className="w-5 h-5" />
                立即生成
              </>
            )}
          </button>
          
          {state.error && (
            <div className="p-4 bg-red-50 border border-red-100 text-red-600 rounded-xl text-sm text-center">
              {state.error}
            </div>
          )}

        </div>

        {/* Right Column: Result & Edit */}
        <div ref={resultRef} className="space-y-6">
           {state.generatedImage ? (
             <div className="bg-white p-6 rounded-3xl shadow-xl border border-slate-100 animate-fade-in sticky top-24">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-slate-800">生成结果</h2>
                  <button 
                    onClick={handleDownload}
                    className="flex items-center gap-1 text-sm bg-slate-900 text-white px-3 py-1.5 rounded-lg hover:bg-slate-700 transition-colors"
                  >
                    <Download size={14} />
                    下载图片
                  </button>
                </div>

                <div className="relative rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shadow-inner group">
                  <img 
                    src={state.generatedImage} 
                    alt="Generated Cover" 
                    className="w-full h-auto object-cover"
                  />
                  {/* Aspect Ratio Guide Overlay (Optional) */}
                  <div className="absolute top-2 right-2 bg-black/50 text-white text-xs px-2 py-1 rounded backdrop-blur-sm">
                     {PLATFORMS.find(p => p.id === state.platform)?.ratio}
                  </div>
                </div>

                {/* AI Edit Section */}
                <div className="mt-6 pt-6 border-t border-slate-100">
                  <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                    <RefreshCw size={16} />
                    AI 一键修图
                  </h3>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={editPrompt}
                      onChange={(e) => setEditPrompt(e.target.value)}
                      placeholder="例如：把背景改成红色，或者标题变大"
                      className="flex-1 px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-brand-100 focus:border-brand-500 outline-none"
                      onKeyDown={(e) => e.key === 'Enter' && handleEdit()}
                    />
                    <button
                      onClick={handleEdit}
                      disabled={isEditing || !editPrompt.trim()}
                      className={`px-4 py-2 rounded-xl text-white flex items-center justify-center transition-all
                        ${isEditing || !editPrompt.trim() ? 'bg-slate-300' : 'bg-brand-600 hover:bg-brand-700 shadow-lg'}`}
                    >
                      {isEditing ? <Loader2 className="animate-spin" size={20} /> : <Send size={20} />}
                    </button>
                  </div>
                </div>
             </div>
           ) : (
             <div className="h-full min-h-[400px] flex flex-col items-center justify-center bg-white rounded-3xl border-2 border-dashed border-slate-200 text-slate-400 p-8 text-center">
               <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                 <LucideImage size={40} className="text-slate-300" />
               </div>
               <h3 className="text-lg font-medium text-slate-500 mb-2">封面预览区</h3>
               <p className="text-sm">在左侧填写信息并点击生成，<br/>AI 将为您创造高质量的爆款封面</p>
             </div>
           )}
        </div>

      </main>
    </div>
  );
};

export default App;