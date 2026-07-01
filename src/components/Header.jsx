import React from 'react';
import { User, Shield, Users, Radio, CheckCircle, RefreshCw } from 'lucide-react';

export default function Header({ 
  currentUser, 
  users, 
  onSelectUser, 
  socketConnected, 
  onForceRefresh 
}) {
  const adminUsers = users.filter(u => u.role === 'admin');
  const studentUsers = users.filter(u => u.role === 'student');

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          
          {/* Logo & Brand */}
          <div className="flex items-center space-x-3">
            <div className="bg-emerald-500 text-slate-900 p-2 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Shield className="h-6 w-6" />
            </div>
            <div>
              <span className="font-sans text-lg font-bold tracking-tight bg-gradient-to-r from-emerald-400 to-teal-200 bg-clip-text text-transparent">
                QR-Attend
              </span>
              <span className="hidden sm:inline-block ml-2 text-xs font-mono text-slate-400 border border-slate-800 px-2 py-0.5 rounded">
                v1.1 Live
              </span>
            </div>
          </div>

          {/* Center Connection Status */}
          <div className="flex items-center space-x-2 bg-slate-950 px-3 py-1.5 rounded-full border border-slate-800">
            <span className={`relative flex h-2 w-2 ${socketConnected ? 'text-emerald-500' : 'text-amber-500'}`}>
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${socketConnected ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
              <span className={`relative inline-flex rounded-full h-2 w-2 ${socketConnected ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
            </span>
            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider">
              {socketConnected ? 'Socket Connected' : 'Connecting Sockets...'}
            </span>
            <button 
              onClick={onForceRefresh}
              title="Sync Data"
              className="p-1 hover:text-emerald-400 text-slate-500 transition-colors ml-1"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Profile & Role Switcher */}
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 text-right hidden md:block">
              <div className="text-sm font-medium">{currentUser.name}</div>
              <div className="text-xs font-mono text-slate-400 capitalize">
                Role: {currentUser.role === 'admin' ? 'Teacher / Admin' : 'Student'} ({currentUser.department})
              </div>
            </div>

            {/* Selector Dropdown */}
            <div className="relative">
              <select
                value={currentUser._id}
                onChange={(e) => {
                  const selected = users.find(u => u._id === e.target.value);
                  if (selected) onSelectUser(selected);
                }}
                className="bg-slate-800 border border-slate-700 text-slate-100 text-xs rounded-lg focus:ring-emerald-500 focus:border-emerald-500 block p-2 pr-8 shadow-sm cursor-pointer hover:bg-slate-750 transition-all focus:outline-none"
              >
                <optgroup label="Administrators / Teachers">
                  {adminUsers.map(u => (
                    <option key={u._id} value={u._id}>
                      👨‍🏫 Admin: {u.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Simulated Students">
                  {studentUsers.map(u => (
                    <option key={u._id} value={u._id}>
                      🎓 Student: {u.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
          </div>

        </div>
      </div>
    </header>
  );
}
