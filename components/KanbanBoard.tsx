
import React, { useState } from 'react';
import { KanbanBoardData } from '../types';
import { generateId } from '../utils/helpers';
import { Plus, X, MoreHorizontal } from 'lucide-react';

interface KanbanBoardProps {
  data: KanbanBoardData;
  onUpdate: (newData: KanbanBoardData) => void;
}

const KanbanBoard: React.FC<KanbanBoardProps> = ({ data, onUpdate }) => {
  const [draggedTask, setDraggedTask] = useState<{ taskId: string; sourceColId: string } | null>(null);
  const [newTaskContent, setNewTaskContent] = useState<{ [key: string]: string }>({});
  const [editingColumn, setEditingColumn] = useState<string | null>(null);

  const handleDragStart = (e: React.DragEvent, taskId: string, sourceColId: string) => {
    setDraggedTask({ taskId, sourceColId });
    e.dataTransfer.effectAllowed = 'move';
    // Optional: Set drag image logic here if needed
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, targetColId: string) => {
    e.preventDefault();
    if (!draggedTask) return;

    const { taskId, sourceColId } = draggedTask;
    if (sourceColId === targetColId) return;

    const newColumns = data.columns.map(col => {
      // Remove from source
      if (col.id === sourceColId) {
        return { ...col, tasks: col.tasks.filter(t => t.id !== taskId) };
      }
      // Add to target
      if (col.id === targetColId) {
        const taskToMove = data.columns.find(c => c.id === sourceColId)?.tasks.find(t => t.id === taskId);
        if (taskToMove) {
          return { ...col, tasks: [...col.tasks, taskToMove] };
        }
      }
      return col;
    });

    onUpdate({ columns: newColumns });
    setDraggedTask(null);
  };

  const addTask = (colId: string) => {
    const content = newTaskContent[colId];
    if (!content || !content.trim()) return;

    const newColumns = data.columns.map(col => {
      if (col.id === colId) {
        return {
          ...col,
          tasks: [...col.tasks, { id: generateId(), content: content.trim() }]
        };
      }
      return col;
    });

    onUpdate({ columns: newColumns });
    setNewTaskContent({ ...newTaskContent, [colId]: '' });
  };

  const deleteTask = (colId: string, taskId: string) => {
    const newColumns = data.columns.map(col => {
      if (col.id === colId) {
        return { ...col, tasks: col.tasks.filter(t => t.id !== taskId) };
      }
      return col;
    });
    onUpdate({ columns: newColumns });
  };

  const updateColumnTitle = (colId: string, newTitle: string) => {
    const newColumns = data.columns.map(col => 
      col.id === colId ? { ...col, title: newTitle } : col
    );
    onUpdate({ columns: newColumns });
    setEditingColumn(null);
  };

  return (
    <div className="flex gap-3 overflow-x-auto pb-2 min-h-[300px] items-start scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent">
      {data.columns.map(col => (
        <div 
          key={col.id}
          className="min-w-[220px] w-[220px] bg-slate-100 rounded-lg flex flex-col max-h-[400px] shrink-0 border border-slate-200"
          onDragOver={handleDragOver}
          onDrop={(e) => handleDrop(e, col.id)}
        >
          {/* Column Header */}
          <div className="p-3 flex items-center justify-between border-b border-slate-200/50">
            {editingColumn === col.id ? (
              <input 
                autoFocus
                className="w-full text-xs font-bold text-slate-700 bg-white px-1 py-0.5 rounded border border-blue-300 focus:outline-none"
                defaultValue={col.title}
                onBlur={(e) => updateColumnTitle(col.id, e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && updateColumnTitle(col.id, e.currentTarget.value)}
              />
            ) : (
              <h4 
                className="text-xs font-bold text-slate-600 uppercase tracking-wider cursor-pointer hover:text-blue-600"
                onClick={() => setEditingColumn(col.id)}
              >
                {col.title}
                <span className="ml-2 bg-slate-200 text-slate-500 rounded-full px-1.5 py-0.5 text-[10px]">{col.tasks.length}</span>
              </h4>
            )}
            <MoreHorizontal size={14} className="text-slate-400 cursor-not-allowed" />
          </div>

          {/* Tasks List */}
          <div className="p-2 flex-1 overflow-y-auto space-y-2 custom-scrollbar">
            {col.tasks.map(task => (
              <div
                key={task.id}
                draggable
                onDragStart={(e) => handleDragStart(e, task.id, col.id)}
                className="bg-white p-3 rounded shadow-sm border border-slate-200 cursor-grab active:cursor-grabbing group hover:shadow-md transition-all relative"
              >
                 <div className="flex justify-between items-start gap-2">
                    <p className="text-sm text-slate-700 whitespace-pre-wrap leading-snug">{task.content}</p>
                    <button 
                        onClick={() => deleteTask(col.id, task.id)}
                        className="text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                        <X size={12} />
                    </button>
                 </div>
              </div>
            ))}
            {col.tasks.length === 0 && (
                <div className="text-center py-4 border-2 border-dashed border-slate-200 rounded-lg">
                    <span className="text-xs text-slate-400">Drop items here</span>
                </div>
            )}
          </div>

          {/* Add Task Input */}
          <div className="p-2 mt-auto border-t border-slate-200/50">
            <div className="flex items-center gap-1">
                <input
                    type="text"
                    placeholder="Add task..."
                    className="flex-1 text-xs p-2 rounded border border-slate-200 focus:border-blue-400 focus:outline-none"
                    value={newTaskContent[col.id] || ''}
                    onChange={(e) => setNewTaskContent({ ...newTaskContent, [col.id]: e.target.value })}
                    onKeyDown={(e) => e.key === 'Enter' && addTask(col.id)}
                />
                <button 
                    onClick={() => addTask(col.id)}
                    className="p-2 bg-slate-200 hover:bg-slate-300 text-slate-600 rounded transition-colors"
                >
                    <Plus size={14} />
                </button>
            </div>
          </div>
        </div>
      ))}
      
      <div className="min-w-[40px] flex items-center justify-center">
          {/* Placeholder for adding new columns if needed later */}
      </div>
    </div>
  );
};

export default KanbanBoard;
