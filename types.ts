export interface Point {
  x: number;
  y: number;
}

export interface Stroke {
  points: Point[];
  color: string;
  width: number;
  isEraser: boolean;
}

export type PageData = Stroke[];

export interface BoardData {
  pages: PageData[];
}

export enum ToolType {
  PEN = 'PEN',
  ERASER = 'ERASER',
}

export interface DrawingSettings {
  color: string;
  width: number;
  tool: ToolType;
}

// Window augmentation for global variables mentioned in requirements
declare global {
  interface Window {
    __app_id?: string;
    __firebase_config?: string; // JSON string
    __initial_auth_token?: string;
  }
}