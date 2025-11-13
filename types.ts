
export enum NoteType {
  NOTE = 'NOTE',
  LINK = 'LINK',
  YOUTUBE = 'YOUTUBE',
  PHOTO = 'PHOTO',
  VOICE = 'VOICE',
  TODO = 'TODO',
  DRAWING = 'DRAWING',
  KANBAN = 'KANBAN'
}

export interface TodoTask {
  id: string;
  text: string;
  done: boolean;
}

export interface KanbanTask {
  id: string;
  content: string;
}

export interface KanbanColumn {
  id: string;
  title: string;
  tasks: KanbanTask[];
}

export interface KanbanBoardData {
  columns: KanbanColumn[];
}

export interface NoteItem {
  id: string;
  userId?: string; // Added for security
  type: NoteType;
  title: string;
  content: string; // Holds text body, URL, Base64 image, Base64 audio, Base64 drawing, or JSON string for Kanban
  tags: string[];
  tasks?: TodoTask[]; // Only used if type is TODO
  createdAt: number;
  metadata?: {
    duration?: number; // Duration in seconds for audio
  };
}

export type FilterType = 'ALL' | NoteType;
