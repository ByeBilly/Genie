
export type ComponentType = 
  | 'button' 
  | 'text' 
  | 'input' 
  | 'graphic' 
  | 'card' 
  | 'container'
  | 'ai-chatbot'
  | 'ai-live'
  | 'image-vision'
  | 'media-generator';

export interface UIComponent {
  id: string;
  type: ComponentType;
  label?: string;
  content?: string;
  placeholder?: string;
  src?: string;
  tailwindClasses: string;
  actionType?: 'alert' | 'log' | 'navigate' | 'toggle' | 'counter';
  actionValue?: string;
  parentId?: string;
  // AI Specific configs
  aiConfig?: {
    model?: string;
    grounding?: 'search' | 'maps' | 'none';
    aspectRatio?: '16:9' | '9:16';
    imageSize?: '1K' | '2K' | '4K';
  };
}

export interface AppState {
  title: string;
  theme: 'light' | 'dark' | 'glass';
  components: UIComponent[];
  counter: number;
}

export interface VoiceSessionState {
  isConnected: boolean;
  isListening: boolean;
  transcription: string;
}
