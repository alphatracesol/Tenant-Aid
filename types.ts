
export type View = 'workflow' | 'chat' | 'image' | 'transcribe';

export interface Message {
  role: 'user' | 'model';
  text: string;
}
