
import React from 'react';
import { FilterType, NoteType } from '../types';
import { Search, Filter, Zap, LogOut, User } from 'lucide-react';

interface HeaderProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  filterType: FilterType;
  setFilterType: (type: FilterType) => void;
  user: any;
  onLogout: () => void;
}

const Header: React.FC<HeaderProps> = ({ searchTerm, setSearchTerm, filterType, setFilterType, user, onLogout }) => {
  return (
    <header className="bg-white sticky top-0 z-50 border-b border-slate-200 shadow-sm backdrop-blur-xl bg-white/80 supports-[backdrop-filter]:bg-white/60">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Logo */}
          <div className="flex items-center justify-between md:justify-start">
            <div className="flex items-center gap-3 group cursor-default select-none">
                <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-200 text-white transform transition-transform group-hover:scale-105">
                <Zap size={22} fill="currentColor" className="text-blue-100" />
                </div>
                <div>
                    <h1 className="text-xl font-bold text-slate-800 tracking-tight">
                        LifeLog
                    </h1>
                    <p className="text-[10px] text-slate-500 font-bold tracking-widest uppercase">Personal Workspace</p>
                </div>
            </div>

            {/* Mobile User Profile (Visible only on small screens) */}
            <div className="md:hidden flex items-center gap-2">
                 <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center border border-blue-200 overflow-hidden">
                     {user.photoURL ? (
                        <img src={user.photoURL} alt="Profile" className="w-full h-full object-cover" />
                     ) : (
                        <span className="font-bold text-xs">{user.displayName ? user.displayName[0].toUpperCase() : <User size={14} />}</span>
                     )}
                 </div>
                 <button onClick={onLogout} className="text-slate-400 hover:text-red-500"><LogOut size={18} /></button>
            </div>
          </div>

          {/* Search & Filter */}
          <div className="flex flex-1 md:max-w-2xl gap-2 sm:gap-3 items-center">
            <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input
                    type="text"
                    placeholder="Search notes, links, tags..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border-transparent focus:bg-white border border-slate-200 hover:border-slate-300 focus:border-blue-500 rounded-lg text-sm transition-all focus:ring-4 focus:ring-blue-500/10 outline-none text-slate-700 placeholder-slate-400"
                />
            </div>
            
            <div className="relative group min-w-[130px] hidden sm:block">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Filter size={16} className="text-slate-500" />
                </div>
                <select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value as FilterType)}
                    className="w-full pl-9 pr-8 py-2.5 appearance-none bg-white border border-slate-200 hover:border-slate-300 focus:border-blue-500 rounded-lg text-sm font-medium text-slate-600 cursor-pointer focus:ring-4 focus:ring-blue-500/10 outline-none transition-all shadow-sm"
                >
                    <option value="ALL">All Items</option>
                    {Object.values(NoteType).map(t => (
                        <option key={t} value={t}>{t}</option>
                    ))}
                </select>
                {/* Custom arrow for select */}
                <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                    <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                </div>
            </div>

            {/* Desktop User Profile */}
            <div className="hidden md:flex items-center gap-3 pl-3 border-l border-slate-200 ml-1">
                <div className="text-right hidden lg:block">
                    <p className="text-xs font-bold text-slate-700 truncate max-w-[100px]">{user.displayName || 'User'}</p>
                    <p className="text-[10px] text-slate-400 truncate max-w-[100px]">Workspace</p>
                </div>
                <div className="relative group cursor-pointer">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-600 flex items-center justify-center border-2 border-white shadow-md overflow-hidden">
                         {user.photoURL ? (
                            <img src={user.photoURL} alt="Profile" className="w-full h-full object-cover" />
                         ) : (
                            <span className="font-bold text-sm">{user.displayName ? user.displayName[0].toUpperCase() : <User size={18} />}</span>
                         )}
                    </div>
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-xl border border-slate-100 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all transform origin-top-right z-50">
                        <div className="p-3 border-b border-slate-50 lg:hidden">
                             <p className="font-bold text-slate-700 text-sm">{user.displayName || 'User'}</p>
                             <p className="text-xs text-slate-500 truncate">{user.email}</p>
                        </div>
                        <button 
                            onClick={onLogout}
                            className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                        >
                            <LogOut size={16} /> Sign Out
                        </button>
                    </div>
                </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
