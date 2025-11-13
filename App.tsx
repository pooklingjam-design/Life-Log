
import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import NoteForm from './components/NoteForm';
import NoteCard from './components/NoteCard';
import Auth from './components/Auth';
import { NoteItem, FilterType, NoteType } from './types';
import { getFavicon } from './utils/helpers';
import { LayoutGrid, Loader2, List, ExternalLink } from 'lucide-react';

const App: React.FC = () => {
  const [user, setUser] = useState<any | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [items, setItems] = useState<NoteItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<FilterType>('ALL');
  const [dataLoading, setDataLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Initialize Auth from LocalStorage
  useEffect(() => {
    const storedUser = localStorage.getItem('lifeLogUser');
    if (storedUser) {
        setUser(JSON.parse(storedUser));
    }
    setAuthLoading(false);
  }, []);

  // Load Data from LocalStorage
  useEffect(() => {
    if (!user) {
      setItems([]);
      return;
    }

    setDataLoading(true);
    try {
        // Load global notes or user-specific notes if you want to separate them
        const storedNotes = localStorage.getItem(`lifeLogNotes_${user.uid}`);
        if (storedNotes) {
            setItems(JSON.parse(storedNotes));
        } else {
             // Try legacy storage key if user specific not found
            const legacyNotes = localStorage.getItem('notes');
            if (legacyNotes) setItems(JSON.parse(legacyNotes));
        }
    } catch (e) {
        console.error("Failed to load notes", e);
    } finally {
        setDataLoading(false);
    }
  }, [user]);

  // Save Data to LocalStorage whenever items change
  useEffect(() => {
      if (user && items.length >= 0) {
          localStorage.setItem(`lifeLogNotes_${user.uid}`, JSON.stringify(items));
      }
  }, [items, user]);

  const handleLogin = (userData: any) => {
      setUser(userData);
      localStorage.setItem('lifeLogUser', JSON.stringify(userData));
  };

  const handleLogout = () => {
      setUser(null);
      localStorage.removeItem('lifeLogUser');
  };

  const addItem = (newItem: NoteItem) => {
    if (!user) return;
    // Add userId to item for consistency, though we store locally by key
    const itemWithUser = { ...newItem, userId: user.uid };
    setItems(prev => [itemWithUser, ...prev]);
  };

  const deleteItem = (id: string) => {
    if (window.confirm('Are you sure you want to delete this item?')) {
       setItems(prev => prev.filter(item => item.id !== id));
    }
  };

  const updateItem = (id: string, updates: Partial<NoteItem>) => {
      setItems(prev => prev.map(item => item.id === id ? { ...item, ...updates } : item));
  };

  const toggleTodo = (itemId: string, taskId: string) => {
    setItems(prev => prev.map(item => {
        if (item.id !== itemId || !item.tasks) return item;
        return {
            ...item,
            tasks: item.tasks.map(task => 
                task.id === taskId ? { ...task, done: !task.done } : task
            )
        };
    }));
  };

  const filteredItems = items.filter(item => {
    const matchesType = filterType === 'ALL' || item.type === filterType;
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = 
      item.title.toLowerCase().includes(searchLower) || 
      (item.type !== NoteType.PHOTO && item.type !== NoteType.DRAWING && item.type !== NoteType.VOICE && item.type !== NoteType.KANBAN && item.content.toLowerCase().includes(searchLower)) ||
      item.tags.some(tag => tag.toLowerCase().includes(searchLower));
    
    return matchesType && matchesSearch;
  });

  // Get recent links for "Top Sites" section (Top 5)
  const topSites = items
    .filter(item => item.type === NoteType.LINK)
    .slice(0, 5);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc]">
        <Loader2 size={40} className="animate-spin text-blue-500" />
      </div>
    );
  }

  if (!user) {
    return <Auth onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] font-sans text-gray-900">
      <Header 
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        filterType={filterType}
        setFilterType={setFilterType}
        user={user}
        onLogout={handleLogout}
      />
      
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="max-w-3xl mx-auto mb-12">
          <NoteForm onAdd={addItem} />
        </div>

        {dataLoading && items.length === 0 ? (
           <div className="flex justify-center py-20">
              <Loader2 size={32} className="animate-spin text-slate-300" />
           </div>
        ) : items.length === 0 ? (
           <div className="text-center py-20 animate-in fade-in slide-in-from-bottom-4 duration-500">
             <div className="bg-white p-6 rounded-full inline-block shadow-sm mb-4 border border-slate-100">
                <LayoutGrid size={48} className="text-blue-200" />
             </div>
             <h2 className="text-2xl font-bold text-gray-800 mb-2">Start your journey</h2>
             <p className="text-gray-500 max-w-sm mx-auto">
               Your workspace is ready. Create your first note, save a link, or upload a photo above!
             </p>
           </div>
        ) : (
          <>
            {/* Top Sites Section */}
            {topSites.length > 0 && filterType === 'ALL' && !searchTerm && (
               <div className="mb-10">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <ExternalLink size={14} /> Top Sites
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                     {topSites.map(link => (
                        <a 
                          key={link.id}
                          href={link.content}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-300 transition-all group flex items-center gap-3 overflow-hidden"
                        >
                           <div className="w-8 h-8 rounded bg-slate-50 flex items-center justify-center shrink-0 p-1">
                             <img 
                               src={getFavicon(link.content)} 
                               alt="" 
                               className="w-full h-full object-contain opacity-80 group-hover:opacity-100"
                               onError={(e) => (e.currentTarget.style.display = 'none')}
                             />
                           </div>
                           <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-slate-700 truncate group-hover:text-blue-600 transition-colors">{link.title}</p>
                              <p className="text-[10px] text-slate-400 truncate">
                                {(() => {
                                    try { return new URL(link.content).hostname.replace('www.', ''); }
                                    catch { return 'link'; }
                                })()}
                              </p>
                           </div>
                        </a>
                     ))}
                  </div>
               </div>
            )}

            {/* Your Collection Header - Separated Section */}
            <div className="flex items-center justify-between mb-6 pt-6 border-t border-slate-200">
                <div className="flex flex-col">
                    <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                        Your Collection 
                        <span className="bg-blue-100 text-blue-700 text-xs font-bold py-0.5 px-2.5 rounded-full">
                            {filteredItems.length}
                        </span>
                    </h2>
                    <p className="text-sm text-slate-400 mt-1">Manage your notes, tasks, and projects</p>
                </div>
                
                <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
                    <button 
                      onClick={() => setViewMode('grid')} 
                      className={`p-1.5 rounded transition-all ${viewMode === 'grid' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'}`}
                      title="Grid View"
                    >
                        <LayoutGrid size={18} />
                    </button>
                    <button 
                      onClick={() => setViewMode('list')} 
                      className={`p-1.5 rounded transition-all ${viewMode === 'list' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'}`}
                      title="List View"
                    >
                        <List size={18} />
                    </button>
                </div>
            </div>

            {filteredItems.length > 0 ? (
                <div className={viewMode === 'grid' 
                    ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-start"
                    : "flex flex-col gap-4 max-w-3xl mx-auto"
                }>
                {filteredItems.map(item => (
                    <NoteCard 
                    key={item.id} 
                    item={item} 
                    onDelete={deleteItem}
                    onToggleTodo={toggleTodo}
                    onUpdate={updateItem}
                    viewMode={viewMode}
                    />
                ))}
                </div>
            ) : (
                <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-200">
                    <p className="text-gray-400 font-medium">No items found matching your search.</p>
                    <button 
                      onClick={() => {setSearchTerm(''); setFilterType('ALL');}}
                      className="mt-2 text-blue-600 hover:underline text-sm"
                    >
                      Clear filters
                    </button>
                </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default App;
