
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { UIComponent, AppState } from './types';
import Canvas from './components/Canvas';
import BuilderConsole from './components/BuilderConsole';
import InstructionModal from './components/InstructionModal';
import WelcomeOverlay from './components/WelcomeOverlay';
import { GoogleGenAI, LiveServerMessage, Modality, Type, FunctionDeclaration } from '@google/genai';
import { decode, encode, decodeAudioData } from './services/audioUtils';
import { generateAppHtml, downloadFile } from './services/exporter';

const App: React.FC = () => {
  const [apiKey, setApiKey] = useState<string>(() => localStorage.getItem('genie_api_key') || process.env.API_KEY || '');
  const [appState, setAppState] = useState<AppState>({
    title: 'Genie AI Suite',
    theme: 'light',
    components: [
      {
        id: 'initial-vision',
        type: 'image-vision',
        label: 'Image Insight & Animation',
        tailwindClasses: 'w-full max-w-sm',
        aiConfig: { aspectRatio: '16:9' }
      }
    ],
    counter: 0
  });

  const [isLiveActive, setIsLiveActive] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [messages, setMessages] = useState<{ role: 'user' | 'model', text: string }[]>([]);
  const [showInstructions, setShowInstructions] = useState(false);

  const sessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  // Handle Login / API Key Set
  const handleLogin = (key: string) => {
    setApiKey(key);
    localStorage.setItem('genie_api_key', key);
  };

  const addComponent = useCallback((component: Omit<UIComponent, 'id'>) => {
    const id = Math.random().toString(36).substr(2, 9);
    setAppState(prev => ({ ...prev, components: [...prev.components, { ...component, id }] }));
  }, []);

  const updateComponent = useCallback((id: string, updates: Partial<UIComponent>) => {
    setAppState(prev => ({ ...prev, components: prev.components.map(c => c.id === id ? { ...c, ...updates } : c) }));
  }, []);

  const removeComponent = useCallback((id: string) => {
    setAppState(prev => ({ ...prev, components: prev.components.filter(c => c.id !== id) }));
  }, []);

  const resetApp = useCallback(() => {
    setAppState({ title: 'New Project', theme: 'light', components: [], counter: 0 });
  }, []);

  const handleDownload = useCallback(() => {
    const html = generateAppHtml(appState);
    downloadFile(`${appState.title.toLowerCase().replace(/\s+/g, '-')}.html`, html);
  }, [appState]);

  const tools: FunctionDeclaration[] = [
    {
      name: 'addComponent',
      description: 'Add a new UI component. Supports standard types and AI types: ai-chatbot, ai-live, image-vision, media-generator.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          type: { type: Type.STRING, enum: ['button', 'text', 'input', 'graphic', 'card', 'container', 'ai-chatbot', 'ai-live', 'image-vision', 'media-generator'] },
          label: { type: Type.STRING },
          tailwindClasses: { type: Type.STRING },
          aiConfig: {
            type: Type.OBJECT,
            properties: {
              grounding: { type: Type.STRING, enum: ['search', 'maps', 'none'] },
              aspectRatio: { type: Type.STRING, enum: ['16:9', '9:16'] },
              imageSize: { type: Type.STRING, enum: ['1K', '2K', '4K'] }
            }
          },
          actionType: { type: Type.STRING, enum: ['alert', 'log', 'counter'] },
          actionValue: { type: Type.STRING }
        },
        required: ['type', 'tailwindClasses']
      }
    },
    {
      name: 'updateComponent',
      description: 'Modify an existing component.',
      parameters: {
        type: Type.OBJECT,
        properties: { id: { type: Type.STRING }, tailwindClasses: { type: Type.STRING }, label: { type: Type.STRING } },
        required: ['id']
      }
    },
    {
      name: 'setAppMetadata',
      description: 'Change app title or theme.',
      parameters: {
        type: Type.OBJECT,
        properties: { title: { type: Type.STRING }, theme: { type: Type.STRING, enum: ['light', 'dark', 'glass'] } }
      }
    },
    { name: 'downloadApp', parameters: { type: Type.OBJECT, properties: {} } },
    { name: 'showInstructions', parameters: { type: Type.OBJECT, properties: {} } }
  ];

  const handleFunctionCall = (fc: any) => {
    if (fc.name === 'addComponent') addComponent(fc.args as any);
    if (fc.name === 'updateComponent') updateComponent(fc.args.id, fc.args);
    if (fc.name === 'setAppMetadata') setAppState(prev => ({ ...prev, ...fc.args }));
    if (fc.name === 'downloadApp') handleDownload();
    if (fc.name === 'showInstructions') setShowInstructions(true);
  };

  const handleCommand = async (text: string) => {
    if (!text.trim()) return;
    setMessages(prev => [...prev, { role: 'user', text }]);
    setIsProcessing(true);
    try {
      const ai = new GoogleGenAI({ apiKey }); // Use state apiKey
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: text,
        config: {
          systemInstruction: `You are a world-class AI App Builder. You build interactive apps by calling addComponent. 
          Use 'ai-chatbot' for grounded chat (search/maps). 
          Use 'ai-live' for real-time voice (Native Audio). 
          Use 'image-vision' for image analysis and photo-to-video animation. 
          Use 'media-generator' for text-to-image (Nano Pro) or text-to-video (Veo) generation.
          Always use professional Tailwind styles. Use 'gemini-2.5-flash-lite' internally for simple UI logic generation.`,
          tools: [{ functionDeclarations: tools }]
        }
      });
      if (response.functionCalls) response.functionCalls.forEach(handleFunctionCall);
      if (response.text) setMessages(prev => [...prev, { role: 'model', text: response.text }]);
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { role: 'model', text: "Request failed." }]);
    } finally { setIsProcessing(false); }
  };

  const toggleLive = async () => {
    if (isLiveActive) { sessionRef.current?.close(); setIsLiveActive(false); return; }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
    audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    const outputNode = audioContextRef.current.createGain();
    outputNode.connect(audioContextRef.current.destination);
    const inputContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

    const sessionPromise = ai.live.connect({
      model: 'gemini-2.5-flash-native-audio-preview-12-2025',
      callbacks: {
        onopen: () => {
          setIsLiveActive(true);
          const source = inputContext.createMediaStreamSource(stream);
          const scriptProcessor = inputContext.createScriptProcessor(4096, 1, 1);
          scriptProcessor.onaudioprocess = (e) => {
            const inputData = e.inputBuffer.getChannelData(0);
            const int16 = new Int16Array(inputData.length);
            for (let i = 0; i < inputData.length; i++) int16[i] = inputData[i] * 32768;
            sessionPromise.then(s => s.sendRealtimeInput({ media: { data: encode(new Uint8Array(int16.buffer)), mimeType: 'audio/pcm;rate=16000' } }));
          };
          source.connect(scriptProcessor);
          scriptProcessor.connect(inputContext.destination);
        },
        onmessage: async (msg: LiveServerMessage) => {
          const audioBase64 = msg.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
          if (audioBase64 && audioContextRef.current) {
            const ctx = audioContextRef.current;
            nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
            const buffer = await decodeAudioData(decode(audioBase64), ctx, 24000, 1);
            const source = ctx.createBufferSource();
            source.buffer = buffer;
            source.connect(outputNode);
            source.start(nextStartTimeRef.current);
            nextStartTimeRef.current += buffer.duration;
            sourcesRef.current.add(source);
          }
          if (msg.toolCall) {
            for (const fc of msg.toolCall.functionCalls) {
              handleFunctionCall(fc);
              sessionPromise.then(s => s.sendToolResponse({ functionResponses: { id: fc.id, name: fc.name, response: { result: "Success." } } }));
            }
          }
          if (msg.serverContent?.interrupted) { sourcesRef.current.forEach(s => s.stop()); sourcesRef.current.clear(); nextStartTimeRef.current = 0; }
        },
        onclose: () => setIsLiveActive(false),
        onerror: (e) => setIsLiveActive(false)
      },
      config: {
        responseModalities: [Modality.AUDIO],
        systemInstruction: "You build apps. Call tools to add components. You can add AI-powered chatbot, vision, and generator widgets.",
        tools: [{ functionDeclarations: tools }]
      }
    });
    sessionRef.current = await sessionPromise;
  };

  return (
    <div className={`flex flex-col md:flex-row h-screen w-screen transition-colors duration-500 ${appState.theme === 'dark' ? 'bg-slate-900 text-white' : 'bg-gray-100 text-slate-900'}`}>
      {!apiKey && <WelcomeOverlay onLogin={handleLogin} />}
      <InstructionModal isOpen={showInstructions} onClose={() => setShowInstructions(false)} />
      <div className="w-full md:w-96 flex flex-col border-r border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl z-20 overflow-hidden">
        <header className="p-6 border-b dark:border-slate-800">
          <h1 className="text-2xl font-bold flex items-center gap-2 text-blue-500">GenieApp <span className="text-[10px] bg-blue-100 text-blue-600 px-2 py-0.5 rounded-full">AI+</span></h1>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1 uppercase tracking-widest font-bold">Intelligent Builder</p>
        </header>
        <BuilderConsole messages={messages} onSendCommand={handleCommand} isProcessing={isProcessing} isLive={isLiveActive} onToggleLive={toggleLive} />
      </div>
      <main className="flex-1 relative overflow-auto p-4 md:p-12 flex items-center justify-center">
        <div className="w-full max-w-5xl h-full flex flex-col">
          <div className="mb-4 flex justify-between items-center">
            <h2 className="text-xl font-bold tracking-tight">{appState.title}</h2>
            <div className="flex gap-2">
              <button onClick={handleDownload} className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-xl hover:bg-green-600 transition-all shadow-lg active:scale-95"><span className="text-xs font-bold">EXPORT APP</span></button>
              <button onClick={resetApp} className="px-4 py-2 bg-white dark:bg-slate-800 border border-red-200 text-red-500 rounded-xl text-xs font-bold hover:bg-red-50 transition-all">RESET</button>
            </div>
          </div>
          <div className="flex-1 overflow-auto rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.1)] bg-white dark:bg-slate-800 border-8 border-gray-100/50 dark:border-slate-700/50 min-h-[600px] relative">
            <Canvas appState={appState} setAppState={setAppState} removeComponent={removeComponent} />
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
