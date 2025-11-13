
import React, { useState, useRef, useEffect } from 'react';
import { NoteType, NoteItem, TodoTask, KanbanBoardData } from '../types';
import { generateId, fileToBase64, formatDuration } from '../utils/helpers';
import { FileText, Link as LinkIcon, Youtube, Image as ImageIcon, CheckSquare, Plus, X, UploadCloud, Download, Mic, Square, Play, Trash2, PenTool, Workflow } from 'lucide-react';
import DrawingCanvas from './DrawingCanvas';

interface NoteFormProps {
  onAdd: (item: NoteItem) => void;
}

const NoteForm: React.FC<NoteFormProps> = ({ onAdd }) => {
  const [activeType, setActiveType] = useState<NoteType>(NoteType.NOTE);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState('');
  const [tasks, setTasks] = useState<{ text: string }[]>([{ text: '' }]);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [drawingData, setDrawingData] = useState<string | null>(null);
  
  // Voice Recording States
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    };
  }, [audioPreviewUrl]);

  const resetForm = () => {
    setTitle('');
    setContent('');
    setTags('');
    setTasks([{ text: '' }]);
    setImagePreview(null);
    setIsDragging(false);
    setAudioBlob(null);
    setDrawingData(null);
    if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    setAudioPreviewUrl(null);
    setRecordingDuration(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAddTask = () => {
    setTasks([...tasks, { text: '' }]);
  };

  const handleTaskChange = (index: number, value: string) => {
    const newTasks = [...tasks];
    newTasks[index].text = value;
    setTasks(newTasks);
  };

  const removeTask = (index: number) => {
    if (tasks.length > 1) {
      const newTasks = tasks.filter((_, i) => i !== index);
      setTasks(newTasks);
    }
  };

  const processFile = async (file: File) => {
    if (!file.type.startsWith('image/')) return;
    try {
      const base64 = await fileToBase64(file);
      setImagePreview(base64);
      setContent(base64);
      if (!title) {
        setTitle(file.name.split('.')[0]);
      }
    } catch (err) {
      console.error("Failed to upload image", err);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      await processFile(e.target.files[0]);
    }
  };

  // Drag and Drop Handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (activeType !== NoteType.PHOTO) setActiveType(NoteType.PHOTO);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    setActiveType(NoteType.PHOTO); // Switch to photo tab on drop
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await processFile(e.dataTransfer.files[0]);
    }
  };

  // Voice Recording Handlers
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      const chunks: BlobPart[] = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        setAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setAudioPreviewUrl(url);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingDuration(0);
      
      timerRef.current = window.setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);

    } catch (err) {
      console.error("Error accessing microphone:", err);
      alert("Could not access microphone. Please ensure you have granted permission.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (!title) setTitle(`Voice Note ${new Date().toLocaleTimeString()}`);
    }
  };

  const clearRecording = () => {
    setAudioBlob(null);
    if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    setAudioPreviewUrl(null);
    setRecordingDuration(0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    let finalContent = content;
    let finalTasks: TodoTask[] = [];
    let finalDuration = 0;

    if (activeType === NoteType.TODO) {
      finalTasks = tasks
        .filter(t => t.text.trim() !== '')
        .map(t => ({ id: generateId(), text: t.text, done: false }));
      if (finalTasks.length === 0) return; 
      finalContent = 'Todo List';
    } else if (activeType === NoteType.PHOTO) {
        if (!imagePreview) return;
        finalContent = imagePreview;
    } else if (activeType === NoteType.VOICE) {
        if (!audioBlob) return;
        finalContent = await fileToBase64(audioBlob);
        finalDuration = recordingDuration;
    } else if (activeType === NoteType.DRAWING) {
        if (!drawingData) return;
        finalContent = drawingData;
    } else if (activeType === NoteType.KANBAN) {
        const initialBoard: KanbanBoardData = {
          columns: [
            { id: generateId(), title: 'To Do', tasks: [] },
            { id: generateId(), title: 'In Progress', tasks: [] },
            { id: generateId(), title: 'Done', tasks: [] }
          ]
        };
        finalContent = JSON.stringify(initialBoard);
    } else {
        if (!content.trim()) return;
    }

    const newItem: NoteItem = {
      id: generateId(),
      type: activeType,
      title,
      content: finalContent,
      tags: tags.split(',').map(t => t.trim()).filter(t => t !== ''),
      tasks: activeType === NoteType.TODO ? finalTasks : undefined,
      createdAt: Date.now(),
      metadata: activeType === NoteType.VOICE ? { duration: finalDuration } : undefined
    };

    onAdd(newItem);
    resetForm();
  };

  const getTypeIcon = (type: NoteType) => {
    switch(type) {
      case NoteType.NOTE: return <FileText size={18} />;
      case NoteType.LINK: return <LinkIcon size={18} />;
      case NoteType.YOUTUBE: return <Youtube size={18} />;
      case NoteType.PHOTO: return <ImageIcon size={18} />;
      case NoteType.TODO: return <CheckSquare size={18} />;
      case NoteType.VOICE: return <Mic size={18} />;
      case NoteType.DRAWING: return <PenTool size={18} />;
      case NoteType.KANBAN: return <Workflow size={18} />;
    }
  };

  return (
    <div 
      className={`bg-white rounded-xl shadow-md shadow-slate-200/50 border border-slate-100 overflow-hidden mb-8 transition-all duration-300 ${isDragging ? 'ring-4 ring-blue-400/50 scale-[1.01]' : ''}`}
      onDragOver={handleDragOver}
    >
        {/* Overlay for File Drop */}
        {isDragging && (
            <div className="absolute inset-0 bg-blue-500/10 backdrop-blur-sm z-50 flex items-center justify-center pointer-events-none" onDragLeave={handleDragLeave} onDrop={handleDrop}>
                 <div className="bg-white p-6 rounded-2xl shadow-2xl flex flex-col items-center animate-bounce">
                     <UploadCloud size={48} className="text-blue-600 mb-2" />
                     <span className="text-lg font-bold text-blue-700">Drop image to upload</span>
                 </div>
            </div>
        )}

      {/* Tab Navigation */}
      <div className="flex border-b border-slate-100 overflow-x-auto scrollbar-hide bg-slate-50/80">
        {Object.values(NoteType).map((type) => (
          <button
            key={type}
            onClick={() => setActiveType(type)}
            className={`flex-1 flex items-center justify-center gap-2 py-4 px-4 text-sm font-medium transition-all whitespace-nowrap border-b-2
              ${activeType === type 
                ? 'text-blue-600 border-blue-600 bg-white' 
                : 'text-slate-500 border-transparent hover:text-slate-700 hover:bg-slate-100'
              }`}
          >
            {getTypeIcon(type)}
            {type === NoteType.DRAWING ? 'Whiteboard' : type === NoteType.KANBAN ? 'Project' : type}
          </button>
        ))}
      </div>

      {/* Form Body */}
      <form onSubmit={handleSubmit} className="p-6 space-y-5">
        <div>
          <input
            type="text"
            placeholder={activeType === NoteType.KANBAN ? "Project Name..." : "Title of your entry..."}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full text-xl font-semibold placeholder-slate-300 border-none focus:ring-0 p-0 text-slate-800 bg-transparent focus:outline-none"
            required
          />
        </div>

        <div className="min-h-[100px]">
          {activeType === NoteType.NOTE && (
            <textarea
              placeholder="Write your thoughts here..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full h-32 resize-none bg-slate-50 border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 p-4 text-sm text-slate-700 transition-all placeholder-slate-400"
            />
          )}

          {activeType === NoteType.LINK && (
            <div className="space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">URL Address</label>
                <input
                    type="url"
                    placeholder="https://example.com"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className="w-full bg-slate-50 border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 p-3 text-sm text-slate-700"
                />
            </div>
          )}

          {activeType === NoteType.YOUTUBE && (
            <div className="space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">YouTube Link</label>
                <input
                    type="url"
                    placeholder="https://youtube.com/watch?v=..."
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className="w-full bg-slate-50 border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 p-3 text-sm text-slate-700"
                />
            </div>
          )}

          {activeType === NoteType.PHOTO && (
            <div className="border-2 border-dashed border-slate-200 hover:border-blue-400 rounded-xl p-8 text-center transition-all duration-200 relative group cursor-pointer min-h-[200px] flex flex-col items-center justify-center bg-slate-50 hover:bg-blue-50/30">
              <input 
                type="file" 
                ref={fileInputRef}
                accept="image/*" 
                onChange={handleImageUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              
              {imagePreview ? (
                <div className="relative inline-block w-full">
                    <img src={imagePreview} alt="Preview" className="max-h-64 mx-auto rounded-lg shadow-sm object-contain bg-white p-2 border border-slate-100" />
                    <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-lg pointer-events-none">
                        <span className="bg-white text-slate-800 px-4 py-2 rounded-full text-sm font-medium shadow-lg transform translate-y-2 group-hover:translate-y-0 transition-transform">Change Photo</span>
                    </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-4 pointer-events-none">
                  <div className="bg-blue-50 text-blue-500 group-hover:bg-blue-100 group-hover:text-blue-600 p-4 rounded-full mb-3 transition-colors duration-300">
                    <UploadCloud size={32} />
                  </div>
                  <p className="font-semibold text-slate-700 text-lg">Drag & Drop Image</p>
                  <p className="text-sm text-slate-400 mt-1">or click to browse</p>
                </div>
              )}
            </div>
          )}

          {activeType === NoteType.VOICE && (
            <div className="flex flex-col items-center justify-center min-h-[200px] bg-slate-50 rounded-xl border border-slate-200 p-6">
              {!audioPreviewUrl ? (
                <>
                  {isRecording ? (
                    <div className="flex flex-col items-center gap-4 animate-in fade-in duration-300">
                      <div className="relative">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                        <div className="relative w-16 h-16 bg-red-500 rounded-full flex items-center justify-center text-white shadow-lg shadow-red-200">
                           <Mic size={32} />
                        </div>
                      </div>
                      <div className="text-center space-y-1">
                        <div className="text-2xl font-mono font-bold text-slate-800 tabular-nums">
                          {formatDuration(recordingDuration)}
                        </div>
                        <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Recording...</p>
                      </div>
                      <button
                        type="button"
                        onClick={stopRecording}
                        className="mt-2 flex items-center gap-2 px-6 py-2 bg-slate-800 text-white rounded-full hover:bg-slate-900 transition-colors shadow-lg"
                      >
                        <Square size={16} fill="currentColor" /> Stop Recording
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-3 text-center animate-in zoom-in-95 duration-300">
                       <button
                        type="button"
                        onClick={startRecording}
                        className="w-20 h-20 bg-white border-4 border-blue-100 hover:border-blue-200 text-blue-600 rounded-full flex items-center justify-center shadow-sm hover:shadow-md transition-all transform hover:scale-105 group"
                      >
                        <Mic size={36} className="group-hover:text-blue-700" />
                      </button>
                      <div>
                        <h3 className="font-semibold text-slate-700">Click to Record</h3>
                        <p className="text-sm text-slate-400 max-w-[200px]">Speak your thoughts clearly to save a voice note</p>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="w-full max-w-md animate-in slide-in-from-bottom-4 duration-300">
                  <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm flex items-center gap-4">
                     <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center shrink-0">
                       <Mic size={20} />
                     </div>
                     <div className="flex-1 min-w-0">
                        <div className="h-8 bg-slate-100 rounded overflow-hidden relative">
                           {/* Simple fake waveform viz */}
                           <div className="absolute inset-0 flex items-center justify-around px-2 gap-0.5 opacity-30">
                              {Array.from({length: 20}).map((_, i) => (
                                <div key={i} className="w-1 bg-indigo-500 rounded-full" style={{ height: `${Math.random() * 80 + 20}%` }}></div>
                              ))}
                           </div>
                           <audio src={audioPreviewUrl} controls className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                        </div>
                        <div className="flex justify-between mt-1">
                           <span className="text-[10px] text-slate-400 font-bold uppercase">Preview</span>
                           <span className="text-[10px] text-slate-500 font-mono">{formatDuration(recordingDuration)}</span>
                        </div>
                     </div>
                     <button
                        type="button"
                        onClick={clearRecording}
                        className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                        title="Delete recording"
                     >
                        <Trash2 size={18} />
                     </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeType === NoteType.DRAWING && (
              <div className="min-h-[400px]">
                  {drawingData ? (
                      <div className="relative group">
                        <img src={drawingData} alt="Drawing Preview" className="w-full rounded-lg border border-slate-200 shadow-sm bg-white" />
                        <div className="absolute inset-0 bg-slate-900/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-lg">
                             <button 
                                type="button"
                                onClick={() => setDrawingData(null)}
                                className="bg-white text-red-600 px-4 py-2 rounded-full font-medium shadow-lg flex items-center gap-2 hover:bg-red-50"
                             >
                                <Trash2 size={16} /> Discard Drawing
                             </button>
                        </div>
                      </div>
                  ) : (
                      <DrawingCanvas 
                        onSave={(data) => {
                            setDrawingData(data);
                            if (!title) setTitle(`Whiteboard Idea ${new Date().toLocaleTimeString()}`);
                        }} 
                        onCancel={() => setActiveType(NoteType.NOTE)}
                      />
                  )}
              </div>
          )}

          {activeType === NoteType.KANBAN && (
            <div className="bg-slate-50 p-8 rounded-xl border border-slate-200 text-center">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4 text-blue-600">
                    <Workflow size={32} />
                </div>
                <h3 className="text-lg font-semibold text-slate-800 mb-2">New Workflow Board</h3>
                <p className="text-slate-500 text-sm max-w-sm mx-auto">
                    Create a new project with "To Do", "In Progress" and "Done" columns. You can manage tasks and move them between stages later.
                </p>
            </div>
          )}

          {activeType === NoteType.TODO && (
            <div className="space-y-2">
              {tasks.map((task, index) => (
                <div key={index} className="flex items-center gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <div className="text-slate-300"><CheckSquare size={18}/></div>
                    <input
                        type="text"
                        placeholder={`Task ${index + 1}`}
                        value={task.text}
                        onChange={(e) => handleTaskChange(index, e.target.value)}
                        className="flex-1 bg-slate-50 border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 p-2.5 text-sm text-slate-700 transition-all"
                    />
                    {tasks.length > 1 && (
                        <button 
                            type="button"
                            onClick={() => removeTask(index)}
                            className="text-slate-300 hover:text-red-500 p-2 hover:bg-red-50 rounded-full transition-colors"
                        >
                            <X size={16} />
                        </button>
                    )}
                </div>
              ))}
              <button
                type="button"
                onClick={handleAddTask}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1 mt-3 px-3 py-1.5 rounded hover:bg-blue-50 transition-colors w-fit"
              >
                <Plus size={16} /> Add Another Task
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-4 pt-5 border-t border-slate-100">
            <div className="flex-1">
                <input
                    type="text"
                    placeholder="Add tags separated by commas..."
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    className="w-full bg-white border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 p-2.5 text-sm text-slate-600"
                />
            </div>
            {activeType !== NoteType.DRAWING || drawingData ? (
                 <button 
                    type="submit"
                    disabled={(activeType === NoteType.VOICE && !audioBlob) || (activeType === NoteType.PHOTO && !imagePreview) || (activeType === NoteType.DRAWING && !drawingData)}
                    className={`px-8 py-2.5 font-medium rounded-lg shadow-md transition-all transform flex items-center justify-center gap-2
                    ${((activeType === NoteType.VOICE && !audioBlob) || (activeType === NoteType.PHOTO && !imagePreview) || (activeType === NoteType.DRAWING && !drawingData))
                        ? 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none' 
                        : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-200 hover:shadow-lg hover:shadow-blue-300 hover:-translate-y-0.5 active:scale-95'}
                    `}
                >
                    <Plus size={18} strokeWidth={2.5} />
                    Save {activeType === NoteType.KANBAN ? 'Project' : 'Item'}
                </button>
            ) : null}
        </div>
      </form>
    </div>
  );
};

export default NoteForm;
