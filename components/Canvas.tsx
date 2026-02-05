
import React, { useState, useRef } from 'react';
import { AppState, UIComponent } from '../types';
import { GoogleGenAI, Modality } from '@google/genai';
import { decode, encode, decodeAudioData } from '../services/audioUtils';

interface CanvasProps {
  appState: AppState;
  setAppState: React.Dispatch<React.SetStateAction<AppState>>;
  removeComponent: (id: string) => void;
}

const Canvas: React.FC<CanvasProps> = ({ appState, setAppState, removeComponent }) => {
  const [chatHistory, setChatHistory] = useState<Record<string, {role: string, text: string, urls?: any[]}[]>>({});
  const [visionResult, setVisionResult] = useState<Record<string, string>>({});
  const [uploadedImages, setUploadedImages] = useState<Record<string, {data: string, type: string}>>({});
  const [generatedMedia, setGeneratedMedia] = useState<Record<string, string>>({});
  const [isLiveActive, setIsLiveActive] = useState<Record<string, boolean>>({});

  const handleAction = (component: UIComponent) => {
    switch (component.actionType) {
      case 'alert': alert(component.actionValue || 'Action triggered!'); break;
      case 'log': console.log('App Log:', component.actionValue || 'Action triggered!'); break;
      case 'counter': setAppState(prev => ({ ...prev, counter: prev.counter + 1 })); break;
      default: break;
    }
  };

  const handleChat = async (compId: string, text: string, config: any) => {
    if (!text.trim()) return;
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
    const modelName = config?.grounding === 'maps' ? 'gemini-2.5-flash' : (config?.grounding === 'search' ? 'gemini-3-flash-preview' : 'gemini-3-pro-preview');
    
    const newMsg = { role: 'user', text };
    setChatHistory(prev => ({ ...prev, [compId]: [...(prev[compId] || []), newMsg] }));

    try {
      const tools: any[] = [];
      if (config?.grounding === 'search') tools.push({ googleSearch: {} });
      if (config?.grounding === 'maps') tools.push({ googleMaps: {} });

      const response = await ai.models.generateContent({
        model: modelName,
        contents: text,
        config: { tools: tools.length > 0 ? tools : undefined }
      });

      const urls = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
      const botMsg = { role: 'model', text: response.text || '', urls };
      setChatHistory(prev => ({ ...prev, [compId]: [...(prev[compId] || []), botMsg] }));
    } catch (e) {
      console.error(e);
    }
  };

  const handleVision = async (compId: string, file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const fullData = reader.result as string;
      const base64 = fullData.split(',')[1];
      setUploadedImages(prev => ({ ...prev, [compId]: { data: base64, type: file.type } }));
      
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-3-pro-preview',
          contents: {
            parts: [
              { inlineData: { data: base64, mimeType: file.type } },
              { text: "Describe this image in detail and identify key elements for animation." }
            ]
          }
        });
        setVisionResult(prev => ({ ...prev, [compId]: response.text || 'No description available.' }));
      } catch (e) { console.error(e); }
    };
    reader.readAsDataURL(file);
  };

  const handleAnimate = async (compId: string, config: any) => {
    const imageData = uploadedImages[compId];
    if (!imageData) return;

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
    setGeneratedMedia(prev => ({ ...prev, [compId]: 'loading' }));

    try {
      let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: "Animate this photo with cinematic camera movement",
        image: {
          imageBytes: imageData.data,
          mimeType: imageData.type
        },
        config: {
          numberOfVideos: 1,
          resolution: '720p',
          aspectRatio: config?.aspectRatio || '16:9'
        }
      });

      while (!operation.done) {
        await new Promise(r => setTimeout(r, 5000));
        operation = await ai.operations.getVideosOperation({ operation });
      }

      const link = operation.response?.generatedVideos?.[0]?.video?.uri;
      setGeneratedMedia(prev => ({ ...prev, [compId]: `${link}&key=${process.env.API_KEY}` }));
    } catch (e) {
      console.error(e);
      setGeneratedMedia(prev => ({ ...prev, [compId]: '' }));
    }
  };

  const handleGenerateMedia = async (compId: string, prompt: string, type: 'image' | 'video', config: any) => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
    setGeneratedMedia(prev => ({ ...prev, [compId]: 'loading' }));

    try {
      if (type === 'image') {
        const response = await ai.models.generateContent({
          model: 'gemini-3-pro-image-preview',
          contents: { parts: [{ text: prompt }] },
          config: { 
            imageConfig: { 
              aspectRatio: config?.aspectRatio || "1:1", 
              imageSize: config?.imageSize || "1K" 
            } 
          }
        });
        const imgPart = response.candidates?.[0]?.content?.parts.find(p => p.inlineData);
        if (imgPart) setGeneratedMedia(prev => ({ ...prev, [compId]: `data:image/png;base64,${imgPart.inlineData.data}` }));
      } else {
        let operation = await ai.models.generateVideos({
          model: 'veo-3.1-fast-generate-preview',
          prompt: prompt,
          config: { numberOfVideos: 1, resolution: '720p', aspectRatio: config?.aspectRatio || '16:9' }
        });
        while (!operation.done) {
          await new Promise(r => setTimeout(r, 5000));
          operation = await ai.operations.getVideosOperation({ operation });
        }
        const link = operation.response?.generatedVideos?.[0]?.video?.uri;
        setGeneratedMedia(prev => ({ ...prev, [compId]: `${link}&key=${process.env.API_KEY}` }));
      }
    } catch (e) {
      console.error(e);
      setGeneratedMedia(prev => ({ ...prev, [compId]: '' }));
    }
  };

  const renderComponent = (comp: UIComponent) => {
    const commonProps = {
      key: comp.id,
      className: `relative group ${comp.tailwindClasses}`,
      onClick: () => handleAction(comp)
    };

    const DeleteOverlay = () => (
      <button 
        onClick={(e) => { e.stopPropagation(); removeComponent(comp.id); }}
        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity z-50 shadow-lg"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
      </button>
    );

    switch (comp.type) {
      case 'ai-chatbot':
        return (
          <div className="relative w-full max-w-md m-2 group bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-gray-200 dark:border-slate-700 overflow-hidden flex flex-col h-96">
            <DeleteOverlay />
            <div className="p-3 bg-blue-600 text-white font-bold flex justify-between items-center">
              <span>{comp.label || 'AI Assistant'}</span>
              {comp.aiConfig?.grounding !== 'none' && <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded">{comp.aiConfig?.grounding} enabled</span>}
            </div>
            <div className="flex-1 overflow-auto p-4 space-y-3 text-sm">
              {(chatHistory[comp.id] || []).map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`p-2 rounded-lg max-w-[80%] ${m.role === 'user' ? 'bg-blue-100 text-blue-900' : 'bg-gray-100 dark:bg-slate-800'}`}>
                    {m.text}
                    {m.urls && <div className="mt-2 text-[10px] opacity-70">
                      Sources: {m.urls.map((u:any, j:number) => <a key={j} href={u.web?.uri || u.maps?.uri} target="_blank" className="block text-blue-500 underline truncate">{u.web?.title || u.maps?.title || 'Link'}</a>)}
                    </div>}
                  </div>
                </div>
              ))}
            </div>
            <div className="p-2 border-t dark:border-slate-800">
              <input 
                className="w-full p-2 text-sm rounded bg-gray-50 dark:bg-slate-800 outline-none" 
                placeholder="Ask something..."
                onKeyDown={(e) => { if(e.key === 'Enter') { handleChat(comp.id, e.currentTarget.value, comp.aiConfig); e.currentTarget.value = ''; } }}
              />
            </div>
          </div>
        );
      case 'image-vision':
        return (
          <div className="relative w-full max-w-sm m-2 group p-4 bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-gray-200 dark:border-slate-700">
            <DeleteOverlay />
            <p className="font-bold mb-2 text-sm">{comp.label || 'Image Analyzer & Animator'}</p>
            <div className="flex flex-col gap-2">
              <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && handleVision(comp.id, e.target.files[0])} className="text-xs" />
              {uploadedImages[comp.id] && (
                <div className="flex gap-2">
                   <button onClick={() => handleAnimate(comp.id, comp.aiConfig)} className="flex-1 bg-purple-500 hover:bg-purple-600 text-white text-[10px] py-2 rounded font-bold shadow-sm transition-colors">Animate with Veo</button>
                </div>
              )}
            </div>
            <div className="mt-4 space-y-4">
              {visionResult[comp.id] && (
                <div className="p-3 bg-gray-50 dark:bg-slate-800 rounded text-xs leading-relaxed border border-gray-100 dark:border-slate-700">
                  <p className="font-bold mb-1 opacity-50 uppercase text-[9px]">Analysis:</p>
                  {visionResult[comp.id]}
                </div>
              )}
              {generatedMedia[comp.id] === 'loading' ? (
                <div className="h-40 bg-gray-100 dark:bg-slate-800 animate-pulse rounded flex items-center justify-center text-[10px] font-bold">VEOWORKS: Rendering...</div>
              ) : generatedMedia[comp.id] ? (
                <div className="rounded overflow-hidden shadow-lg border border-gray-200">
                  <p className="p-2 bg-purple-500 text-white text-[9px] font-bold uppercase">Generated Video:</p>
                  <video src={generatedMedia[comp.id]} controls autoPlay loop className="w-full" />
                </div>
              ) : uploadedImages[comp.id] && (
                <div className="rounded overflow-hidden shadow-sm border border-gray-200">
                  <p className="p-2 bg-gray-100 dark:bg-slate-700 text-[9px] font-bold uppercase">Original Photo:</p>
                  <img src={`data:${uploadedImages[comp.id].type};base64,${uploadedImages[comp.id].data}`} className="w-full" />
                </div>
              )}
            </div>
          </div>
        );
      case 'media-generator':
        return (
          <div className="relative w-full max-w-sm m-2 group p-4 bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-gray-200 dark:border-slate-700">
            <DeleteOverlay />
            <p className="font-bold mb-2 text-sm">{comp.label || 'Media Generator'}</p>
            <textarea 
               className="w-full p-2 text-xs rounded bg-gray-50 dark:bg-slate-800 outline-none mb-2 border dark:border-slate-700" 
               placeholder="Describe an image or video..."
               rows={2}
               onKeyDown={(e) => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleGenerateMedia(comp.id, e.currentTarget.value, 'image', comp.aiConfig); } }}
            />
            <div className="flex gap-2 mb-2">
               <button onClick={(e) => { const ta = (e.currentTarget.parentElement?.previousElementSibling as HTMLTextAreaElement); handleGenerateMedia(comp.id, ta.value, 'image', comp.aiConfig); }} className="flex-1 bg-blue-500 hover:bg-blue-600 text-white text-[10px] py-2 rounded font-bold transition-colors">Generate Image</button>
               <button onClick={(e) => { const ta = (e.currentTarget.parentElement?.previousElementSibling as HTMLTextAreaElement); handleGenerateMedia(comp.id, ta.value, 'video', comp.aiConfig); }} className="flex-1 bg-purple-500 hover:bg-purple-600 text-white text-[10px] py-2 rounded font-bold transition-colors">Generate Video</button>
            </div>
            {generatedMedia[comp.id] === 'loading' ? (
              <div className="h-40 bg-gray-100 dark:bg-slate-800 animate-pulse rounded flex items-center justify-center text-[10px] font-bold">Creating...</div>
            ) : generatedMedia[comp.id] ? (
              generatedMedia[comp.id].startsWith('data:image') ? 
                <img src={generatedMedia[comp.id]} className="w-full rounded shadow-xl border" /> :
                <video src={generatedMedia[comp.id]} controls className="w-full rounded shadow-xl border" />
            ) : null}
          </div>
        );
      case 'ai-live':
        return (
          <div className="relative inline-block m-2 group">
            <DeleteOverlay />
            <button 
              className={`flex items-center gap-2 px-6 py-3 rounded-full font-bold shadow-xl transition-all ${isLiveActive[comp.id] ? 'bg-red-500 text-white ring-4 ring-red-100' : 'bg-gradient-to-r from-green-500 to-emerald-600 text-white hover:scale-105'}`}
              onClick={() => setIsLiveActive(prev => ({ ...prev, [comp.id]: !prev[comp.id] }))}
            >
              <div className={`w-3 h-3 rounded-full ${isLiveActive[comp.id] ? 'bg-white animate-ping' : 'bg-white'}`} />
              {isLiveActive[comp.id] ? 'Live Conversation' : comp.label || 'Start Native Audio'}
            </button>
            {isLiveActive[comp.id] && <p className="text-[10px] text-center mt-2 font-bold uppercase tracking-tighter text-red-500 animate-pulse">Low-latency session active</p>}
          </div>
        );
      case 'button': return (<div className="relative inline-block m-2 group"><button {...commonProps}>{comp.label || 'Click Me'}</button><DeleteOverlay /></div>);
      case 'text': return (<div className="relative m-2 group"><div {...commonProps} dangerouslySetInnerHTML={{ __html: comp.content || 'Sample Text' }} /><DeleteOverlay /></div>);
      case 'input': return (<div className="relative m-2 group"><input type="text" placeholder={comp.placeholder || 'Enter text...'} className={`border p-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 ${comp.tailwindClasses}`} onClick={(e) => e.stopPropagation()} /><DeleteOverlay /></div>);
      case 'graphic': return (<div className="relative inline-block m-2 group"><img src={comp.src || 'https://picsum.photos/400/300'} alt="Graphic" className={`max-w-full h-auto ${comp.tailwindClasses}`} /><DeleteOverlay /></div>);
      case 'card': return (<div className="relative m-2 group"><div className={`shadow-lg bg-white p-4 ${comp.tailwindClasses}`}>{comp.content || 'Card content here...'}</div><DeleteOverlay /></div>);
      case 'container': return (<div className={`border-2 border-dashed border-gray-300 min-h-[100px] m-2 p-4 relative group ${comp.tailwindClasses}`}>{comp.content || 'Container'}<DeleteOverlay /></div>);
      default: return null;
    }
  };

  return (
    <div className={`w-full h-full p-8 ${appState.theme === 'glass' ? 'bg-white/30 backdrop-blur-md' : ''}`}>
      {appState.components.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-full text-gray-400">
           <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
           <p className="text-xl font-medium">Your canvas is empty</p>
           <p className="text-sm">"Add an image analyzer" or "Create a grounded chatbot"</p>
        </div>
      ) : (
        <div className="flex flex-wrap items-start content-start gap-4">
          <div className="w-full mb-8 flex justify-end">
            <div className="px-6 py-2 bg-blue-600 text-white rounded-full font-bold shadow-2xl border-2 border-blue-400">Counter: {appState.counter}</div>
          </div>
          {appState.components.map(renderComponent)}
        </div>
      )}
    </div>
  );
};

export default Canvas;
