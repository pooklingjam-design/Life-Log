
import React, { useState, useRef, useEffect } from 'react';
import { NoteItem, NoteType, TodoTask, KanbanBoardData } from '../types';
import { extractYoutubeId, formatDate, getFavicon, formatDuration } from '../utils/helpers';
import { Trash2, ExternalLink, CheckSquare, Square, Tag, Copy, Check, PlayCircle, Play, Pause, Mic, PenTool, Workflow } from 'lucide-react';
import KanbanBoard from './KanbanBoard';

interface NoteCardProps {
  item: NoteItem;
  onDelete: (id: string) => void;
  onToggleTodo?: (itemId: string, taskId: string) => void;
  onUpdate?: (id: string, updates: Partial<NoteItem>) => void;
  viewMode?: 'grid' | 'list';
}

// Simple Audio Player Component within Card
const CustomAudioPlayer: React.FC<{ src: string; duration?: number }> = ({ src, duration }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(duration || 0);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateProgress = () => {
      setCurrentTime(audio.currentTime);
      setProgress((audio.currentTime / audio.duration) * 100);
    };

    const handleLoadedMetadata = () => {
       if (!duration && !isNaN(audio.duration) && audio.duration !== Infinity) {
         setTotalDuration(audio.duration);
       }
    };

    const handleEnded = () => {
        setIsPlaying(false);
        setProgress(0);
    };

    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', updateProgress);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [duration]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!audioRef.current) return;
      const val = Number(e.target.value);
      const time = (val / 100) * (totalDuration || audioRef.current.duration);
      audioRef.current.currentTime = time;
      setProgress(val);
  };

  return (
    <div className="bg-indigo-50 rounded-lg p-3 border border-indigo-100 flex items-center gap-3">
      <audio ref={audioRef} src={src} preload="metadata" className="hidden" />
      
      <button 
        onClick={togglePlay}
        className="w-10 h-10 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full flex items-center justify-center shadow-md transition-all transform hover:scale-105 shrink-0"
      >
        {isPlaying ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" className="ml-0.5" />}
      </button>

      <div className="flex-1 min-w-0 flex flex-col justify-center gap-1">
         {/* Custom Range Input for Progress */}
         <div className="relative w-full h-1.5 bg-indigo-200 rounded-full overflow-hidden cursor-pointer group">
             <div className="absolute top-0 left-0 h-full bg-indigo-500 transition-all duration-100" style={{ width: `${progress}%` }}></div>
             <input 
                type="range" 
                min="0" 
                max="100" 
                value={progress || 0} 
                onChange={handleSeek}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
             />
         </div>
         <div className="flex justify-between text-[10px] font-mono text-indigo-400 font-medium">
            <span>{formatDuration(currentTime)}</span>
            <span>{formatDuration(totalDuration)}</span>
         </div>
      </div>
    </div>
  );
};


const NoteCard: React.FC<NoteCardProps> = ({ item, onDelete, onToggleTodo, onUpdate, viewMode = 'grid' }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const renderContent = () => {
    switch (item.type) {
      case NoteType.NOTE:
        return <p className="whitespace-pre-wrap text-slate-600 text-sm leading-relaxed">{item.content}</p>;

      case NoteType.LINK:
        return (
          <div className="flex flex-col gap-2">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 hover:border-blue-200 hover:bg-blue-50/30 transition-all group">
              <a 
                href={item.content} 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-3"
              >
                <img 
                  src={getFavicon(item.content)} 
                  alt="favicon" 
                  className="w-5 h-5 rounded-sm opacity-70"
                  onError={(e) => (e.currentTarget.style.display = 'none')}
                />
                <span className="flex-1 text-blue-600 font-medium truncate underline-offset-2 group-hover:underline decoration-blue-300">
                  {item.content}
                </span>
                <ExternalLink size={14} className="text-slate-400 group-hover:text-blue-500" />
              </a>
            </div>
          </div>
        );

      case NoteType.YOUTUBE:
        const videoId = extractYoutubeId(item.content);
        return (
          <div className="rounded-lg overflow-hidden bg-slate-100 aspect-video relative group border border-slate-200">
            {videoId ? (
              <iframe
                width="100%"
                height="100%"
                src={`https://www.youtube.com/embed/${videoId}`}
                title={item.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="absolute inset-0"
              />
            ) : (
              <div className="flex items-center justify-center h-full text-slate-400">
                <div className="text-center">
                  <PlayCircle size={48} className="mx-auto mb-2 text-slate-300" />
                  <p className="text-sm font-medium">Video Preview Unavailable</p>
                </div>
              </div>
            )}
          </div>
        );

      case NoteType.PHOTO:
        return (
          <div className="rounded-lg overflow-hidden border border-slate-100 bg-slate-50 relative group flex justify-center bg-slate-50">
            <img 
                src={item.content} 
                alt={item.title} 
                className={`w-full object-cover hover:opacity-95 transition-opacity ${viewMode === 'list' ? 'max-h-[500px]' : 'h-auto'}`} 
                loading="lazy" 
            />
             {/* Simple overlay gradient */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
          </div>
        );
      
      case NoteType.DRAWING:
        return (
            <div className="rounded-lg overflow-hidden border border-slate-200 bg-white p-2">
                <img src={item.content} alt="Whiteboard" className="w-full h-auto object-contain" />
            </div>
        );

      case NoteType.VOICE:
          return <CustomAudioPlayer src={item.content} duration={item.metadata?.duration} />;

      case NoteType.KANBAN:
          let boardData: KanbanBoardData;
          try {
              boardData = JSON.parse(item.content);
          } catch (e) {
              boardData = { columns: [] };
          }
          return (
             <div className="-mx-2">
                 <KanbanBoard 
                    data={boardData} 
                    onUpdate={(newData) => {
                        if (onUpdate) onUpdate(item.id, { content: JSON.stringify(newData) });
                    }}
                 />
             </div>
          );

      case NoteType.TODO:
        return (
          <ul className="space-y-2 mt-2">
            {item.tasks?.map((task: TodoTask) => (
              <li key={task.id} className="flex items-start gap-2 group cursor-pointer" onClick={() => onToggleTodo && onToggleTodo(item.id, task.id)}>
                <button className={`mt-0.5 transition-colors ${task.done ? 'text-green-500' : 'text-slate-300 group-hover:text-blue-500'}`}>
                  {task.done ? <CheckSquare size={18} /> : <Square size={18} />}
                </button>
                <span className={`text-sm flex-1 transition-all ${task.done ? 'text-slate-400 line-through decoration-slate-300' : 'text-slate-700'}`}>
                  {task.text}
                </span>
              </li>
            ))}
          </ul>
        );
      default:
        return null;
    }
  };

  // Increase width span for Kanban cards in grid view
  const getGridClass = () => {
      if (viewMode === 'list') return 'w-full';
      if (item.type === NoteType.KANBAN) return 'sm:col-span-2 lg:col-span-3'; // Full width on large screens
      return '';
  };

  return (
    <div className={`bg-white rounded-xl shadow-[0_2px_8px_rgba(0,0,0,0.04)] border border-slate-100 hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)] hover:border-slate-200 transition-all duration-300 overflow-hidden flex flex-col transform hover:-translate-y-0.5 ${viewMode === 'grid' ? 'h-full' : ''} ${getGridClass()}`}>
      <div className="p-5 flex-1">
        <div className="flex justify-between items-start gap-3 mb-3">
          <div className="flex-1 min-w-0">
             <h3 className="font-semibold text-slate-800 text-lg leading-snug truncate">{item.title}</h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
             {(item.type === NoteType.NOTE || item.type === NoteType.LINK) && (
                <button 
                  onClick={() => handleCopy(item.content)}
                  className="text-slate-300 hover:text-slate-600 transition-colors"
                  title="Copy content"
                >
                  {copied ? <Check size={16} className="text-green-500" /> : <Copy size={16} />}
                </button>
             )}
            <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider border flex items-center gap-1
              ${item.type === NoteType.NOTE ? 'bg-amber-50 text-amber-700 border-amber-100' : ''}
              ${item.type === NoteType.LINK ? 'bg-blue-50 text-blue-700 border-blue-100' : ''}
              ${item.type === NoteType.YOUTUBE ? 'bg-red-50 text-red-700 border-red-100' : ''}
              ${item.type === NoteType.PHOTO ? 'bg-sky-50 text-sky-700 border-sky-100' : ''}
              ${item.type === NoteType.VOICE ? 'bg-purple-50 text-purple-700 border-purple-100' : ''}
              ${item.type === NoteType.TODO ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : ''}
              ${item.type === NoteType.DRAWING ? 'bg-pink-50 text-pink-700 border-pink-100' : ''}
              ${item.type === NoteType.KANBAN ? 'bg-indigo-50 text-indigo-700 border-indigo-100' : ''}
            `}>
              {item.type === NoteType.VOICE && <Mic size={10} />}
              {item.type === NoteType.DRAWING && <PenTool size={10} />}
              {item.type === NoteType.KANBAN && <Workflow size={10} />}
              {item.type === NoteType.DRAWING ? 'Sketch' : item.type === NoteType.KANBAN ? 'Project' : item.type}
            </span>
          </div>
        </div>
        
        <div className="mb-4">
          {renderContent()}
        </div>

        <div className="flex flex-wrap gap-2 mt-auto pt-2">
          {item.tags.map((tag, idx) => (
            <span key={idx} className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-1 rounded hover:bg-slate-200 transition-colors cursor-default">
              <Tag size={10} />
              {tag}
            </span>
          ))}
        </div>
      </div>

      <div className="bg-slate-50/50 px-5 py-3 border-t border-slate-100 flex justify-between items-center text-xs text-slate-400">
        <span className="font-medium">{formatDate(item.createdAt)}</span>
        <button 
          onClick={() => onDelete(item.id)}
          className="text-slate-400 hover:text-red-500 transition-colors flex items-center gap-1 group px-2 py-1 rounded hover:bg-red-50"
        >
          <span className="hidden group-hover:inline font-medium transition-all">Delete</span>
          <Trash2 size={15} />
        </button>
      </div>
    </div>
  );
};

export default NoteCard;
