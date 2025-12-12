export enum Platform {
  TikTok = 'TikTok',
  RedBook = 'RedBook',
  Bilibili = 'Bilibili',
  YouTube = 'YouTube',
}

export interface PlatformConfig {
  id: Platform;
  name: string;
  ratio: string; // e.g., "9:16"
  iconName: string;
  description: string;
}

export interface GenerationParams {
  apiKey: string;
  mainTitle: string;
  subTitle: string;
  platform: Platform;
  mainImageBase64?: string;
  styleImageBase64?: string;
  customPrompt: string;
  styleTags: string[];
}

export interface EditParams {
  apiKey: string;
  imageBase64: string;
  instruction: string;
}

export interface AppState {
  apiKey: string | null;
  mainTitle: string;
  subTitle: string;
  platform: Platform;
  mainImage: File | null;
  styleImage: File | null;
  customPrompt: string;
  styleTags: string[];
  isGenerating: boolean;
  generatedImage: string | null; // Base64 data URL
  error: string | null;
}

export const STYLE_TAGS = [
  "强冲突", "清新干货", "电影感", "搞钱风", 
  "极简主义", "赛博朋克", "高饱和度", "情绪感"
];

export const PLATFORMS: PlatformConfig[] = [
  { id: Platform.TikTok, name: '抖音', ratio: '9:16', iconName: 'smartphone', description: '竖屏短视频' },
  { id: Platform.RedBook, name: '小红书', ratio: '3:4', iconName: 'book-heart', description: '种草笔记' },
  { id: Platform.Bilibili, name: 'B站', ratio: '4:3', iconName: 'tv-2', description: '中长视频' },
  { id: Platform.YouTube, name: 'YouTube', ratio: '16:9', iconName: 'youtube', description: '横屏宽画幅' },
];