import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { 
  Plus, Calendar, Users, CheckCircle, Clock, AlertTriangle, 
  Play, Square, Trash2, FileSpreadsheet, Sparkles, Check, 
  HelpCircle, ChevronRight, BarChart2, PieChart as PieIcon, TrendingUp 
} from 'lucide-react';
import { 
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, 
  PieChart, Pie, Cell, Legend 
} from 'recharts';

export default function AdminDashboard({ 
  sessions, 
  attendance, 
  users, 
  onCreateSession, 
  onToggleSession, 
  onDeleteSession, 
  onSimulateCheckIn,
  activeSessionId, 
  setActiveSessionId 
}) {
  const [newTitle, setNewTitle] = useState('');
  const [newStartTime, setNewStartTime] = useState('09:00');
  const [newEndTime, setNewEndTime] = useState('10:30');
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState('');
  const [tokenTimeLeft, setTokenTimeLeft] = useState(10);
  const [simulatedStudentId, setSimulatedStudentId] = useState('');

  // Selected session for details
  const activeSession = sessions.find(s => s._id === activeSessionId) || sessions.find(s => s.active) || null;
  const currentSessionId = activeSession ? activeSession._id : null;

  // Active session records
  const sessionRecords = attendance.filter(r => r.sessionId === currentSessionId);
  const students = users.filter(u => u.role === 'student');

  // Set selected simulated student if not set
  useEffect(() => {
    if (students.length > 0 && !simulatedStudentId) {
      setSimulatedStudentId(students[0]._id);
    }
  }, [students, simulatedStudentId]);

  // Sync activeSessionId
  useEffect(() => {
    if (activeSession && activeSession._id !== activeSessionId) {
      setActiveSessionId(activeSession._id);
    }
  }, [activeSession]);

  // Generate QR code whenever the dynamic rolling token changes on the active session
  useEffect(() => {
    if (activeSession && activeSession.uniqueToken) {
      QRCode.toDataURL(activeSession.uniqueToken, { 
        width: 320, 
        margin: 1, 
        color: {
          dark: '#0f172a', // slate-900
          light: '#f8fafc' // slate-50
        } 
      }, (err, url) => {
        if (err) console.error("QR Code Generation Error:", err);
        else setQrCodeDataUrl(url);
      });
    } else {
      setQrCodeDataUrl('');
    }
  }, [activeSession?.uniqueToken]);

  // Handle countdown ring for dynamic token rolling
  useEffect(() => {
    if (!activeSession?.active) return;
    
    // Simple 10s countdown synchronized with server interval
    const interval = setInterval(() => {
      setTokenTimeLeft(prev => {
        if (prev <= 1) return 10;
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [activeSession?.active, activeSession?.uniqueToken]);

  // Reset timer on token update
  useEffect(() => {
    setTokenTimeLeft(10);
  }, [activeSession?.uniqueToken]);

  // Metrics computing
  const totalStudentsCount = students.length;
  const activeSessionsCount = sessions.filter(s => s.active).length;
  
  // Overall statistics
  const presentCount = attendance.filter(r => r.status === 'present').length;
  const lateCount = attendance.filter(r => r.status === 'late').length;
  const totalCheckInsCount = presentCount + lateCount;
  
  // Charts preparations
  const statusData = [
    { name: 'Present', value: presentCount, color: '#10b981' }, // emerald-500
    { name: 'Late', value: lateCount, color: '#f59e0b' },      // amber-500
    { name: 'Absent / Pending', value: Math.max(0, (totalStudentsCount * sessions.length) - totalCheckInsCount), color: '#64748b' } // slate-500
  ];

  // Compute department breakdown of current attendance records
  const deptBreakdown = {};
  attendance.forEach(r => {
    const dept = r.studentDepartment || 'Unknown';
    deptBreakdown[dept] = (deptBreakdown[dept] || 0) + 1;
  });

  const departmentChartData = Object.entries(deptBreakdown).map(([name, value]) => ({
    name,
    value
  }));

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onCreateSession({
      title: newTitle,
      startTime: newStartTime,
      endTime: newEndTime
    });
    setNewTitle('');
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-slate-100">
      
      {/* Top Welcome Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            👨‍🏫 Instructor Admin Workspace
          </h1>
          <p className="text-slate-400 text-xs font-sans mt-1">
            Create attendance rooms, monitor real-time check-ins, view dynamic anti-cheat security status, and extract CSV reports.
          </p>
        </div>
        
        {/* Dynamic Live Counter */}
        <div className="flex items-center space-x-3 bg-emerald-500/10 border border-emerald-500/20 px-4 py-2 rounded-xl text-emerald-400 text-xs font-mono font-medium">
          <span className="h-2 w-2 bg-emerald-500 rounded-full animate-pulse"></span>
          <span>WebSocket Real-Time Listener Active</span>
        </div>
      </div>

      {/* Grid of Key Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center space-x-4 shadow-md">
          <div className="bg-emerald-500/10 p-3 rounded-xl text-emerald-400">
            <CheckCircle className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-mono text-slate-400">Total Check-Ins</div>
            <div className="text-xl font-bold font-mono">{totalCheckInsCount}</div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center space-x-4 shadow-md">
          <div className="bg-amber-500/10 p-3 rounded-xl text-amber-400">
            <Clock className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-mono text-slate-400">Late Arrivals</div>
            <div className="text-xl font-bold font-mono text-amber-400">{lateCount}</div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center space-x-4 shadow-md">
          <div className="bg-blue-500/10 p-3 rounded-xl text-blue-400">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-mono text-slate-400">Registered Students</div>
            <div className="text-xl font-bold font-mono">{totalStudentsCount}</div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center space-x-4 shadow-md">
          <div className="bg-indigo-500/10 p-3 rounded-xl text-indigo-400">
            <Calendar className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-mono text-slate-400">Total Sessions</div>
            <div className="text-xl font-bold font-mono">{sessions.length}</div>
          </div>
        </div>
      </div>

      {/* Layout Grid: Left (Session Selector & Creator), Right (Live Scanning Monitor) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Hand: Management Room Selection & Session Creation */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Create Session Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-md">
            <h2 className="font-sans text-base font-semibold text-white mb-4 flex items-center space-x-2">
              <Plus className="h-5 w-5 text-emerald-400" />
              <span>Launch New Attendance Session</span>
            </h2>
            
            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-1">
                  Session Room Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. CS-301: Computer Networks"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none transition-all placeholder-slate-600"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-1">
                    Start Time
                  </label>
                  <input
                    type="time"
                    value={newStartTime}
                    onChange={(e) => setNewStartTime(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:ring-0"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-1">
                    End Time
                  </label>
                  <input
                    type="time"
                    value={newEndTime}
                    onChange={(e) => setNewEndTime(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:ring-0"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-sans text-xs font-semibold py-2.5 rounded-xl shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center space-x-2 cursor-pointer mt-2"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Launch & Open Room</span>
              </button>
            </form>
          </div>

          {/* Sessions List Column */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-md">
            <h2 className="font-sans text-sm font-semibold text-white mb-3 flex items-center space-x-2">
              <Calendar className="h-4.5 w-4.5 text-indigo-400" />
              <span>Available Attendance Rooms</span>
            </h2>
            
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {sessions.map(s => {
                const isSelected = s._id === currentSessionId;
                const recCount = attendance.filter(r => r.sessionId === s._id).length;
                return (
                  <div
                    key={s._id}
                    onClick={() => setActiveSessionId(s._id)}
                    className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all flex justify-between items-center ${
                      isSelected 
                        ? 'bg-slate-800 border-emerald-500/50 shadow-md shadow-emerald-500/5' 
                        : 'bg-slate-950 border-slate-850 hover:bg-slate-850'
                    }`}
                  >
                    <div className="space-y-1 min-w-0 pr-2">
                      <div className="text-xs font-semibold text-slate-100 truncate">{s.title}</div>
                      <div className="flex items-center space-x-2 text-[10px] font-mono text-slate-400">
                        <span>{s.startTime} - {s.endTime}</span>
                        <span>•</span>
                        <span className="truncate">{s.date}</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2 shrink-0">
                      {s.active ? (
                        <span className="bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded text-[9px] font-mono uppercase font-semibold border border-emerald-500/10 animate-pulse">
                          Active
                        </span>
                      ) : (
                        <span className="bg-slate-800 text-slate-400 px-2 py-0.5 rounded text-[9px] font-mono uppercase border border-slate-700/50">
                          Closed
                        </span>
                      )}
                      <span className="bg-indigo-500/10 text-indigo-300 px-2 py-0.5 rounded text-[9px] font-mono font-medium">
                        {recCount} Checked
                      </span>
                    </div>
                  </div>
                );
              })}
              {sessions.length === 0 && (
                <div className="text-center py-8 text-xs text-slate-500">
                  No attendance rooms active. Use the form above to launch one.
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Right Hand: Active Session QR Panel & Live Check-In Feeds */}
        <div className="lg:col-span-8">
          
          {activeSession ? (
            <div className="space-y-6">
              
              {/* Core Active Panel Header */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-md">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-800 pb-5">
                  <div>
                    <div className="flex items-center space-x-2.5">
                      <span className={`h-2.5 w-2.5 rounded-full ${activeSession.active ? 'bg-emerald-500 animate-pulse' : 'bg-slate-500'}`}></span>
                      <h2 className="text-lg font-bold text-white">{activeSession.title}</h2>
                    </div>
                    <p className="text-slate-400 text-xs font-sans mt-1">
                      Instructor: <span className="font-medium text-slate-300">{activeSession.creatorName}</span> • Time frame: <span className="font-medium font-mono text-slate-300">{activeSession.startTime} - {activeSession.endTime}</span> ({activeSession.date})
                    </p>
                  </div>

                  {/* Actions Row */}
                  <div className="flex items-center space-x-2 w-full md:w-auto">
                    <button
                      onClick={() => onToggleSession(activeSession._id)}
                      className={`flex-1 md:flex-none font-sans text-xs font-semibold px-4 py-2 rounded-xl border flex items-center justify-center space-x-1.5 transition-all ${
                        activeSession.active 
                          ? 'bg-rose-500/10 text-rose-400 border-rose-500/20 hover:bg-rose-500/20' 
                          : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                      }`}
                    >
                      {activeSession.active ? (
                        <>
                          <Square className="h-3.5 w-3.5" />
                          <span>Close Room</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5 fill-current" />
                          <span>Reopen Room</span>
                        </>
                      )}
                    </button>

                    <a
                      href={`/api/sessions/${activeSession._id}/export`}
                      className="flex-1 md:flex-none bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-sans text-xs font-medium px-4 py-2 rounded-xl flex items-center justify-center space-x-1.5 transition-all"
                    >
                      <FileSpreadsheet className="h-4 w-4 text-emerald-400" />
                      <span>CSV Report</span>
                    </a>

                    <button
                      onClick={() => {
                        if (confirm('Are you sure you want to delete this session and all its attendance records permanently?')) {
                          onDeleteSession(activeSession._id);
                        }
                      }}
                      className="bg-slate-850 hover:bg-rose-950/40 p-2.5 rounded-xl border border-slate-800 hover:border-rose-500/30 text-slate-400 hover:text-rose-400 transition-colors"
                      title="Delete Session"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Main Session Content Grid: QR Display (Left) vs Simulator Controls (Right) */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mt-6">
                  
                  {/* QR Core Code Box */}
                  <div className="md:col-span-5 flex flex-col items-center justify-center bg-slate-950 border border-slate-850 p-5 rounded-2xl text-center relative overflow-hidden">
                    
                    {activeSession.active ? (
                      <div className="space-y-4 w-full">
                        <div className="text-xs font-mono text-emerald-400 uppercase tracking-wider font-semibold flex items-center justify-center space-x-1.5">
                          <span className="flex h-1.5 w-1.5 relative">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                          </span>
                          <span>Dynamic Secure QR</span>
                        </div>
                        
                        {qrCodeDataUrl ? (
                          <div className="p-3 bg-white rounded-xl shadow-lg max-w-[210px] mx-auto border border-slate-800 transition-all hover:scale-102">
                            <img src={qrCodeDataUrl} alt="Session QR Code" className="w-full h-auto" />
                          </div>
                        ) : (
                          <div className="w-48 h-48 bg-slate-900 rounded-xl flex items-center justify-center animate-pulse border border-slate-800 text-xs text-slate-500">
                            Generating code...
                          </div>
                        )}

                        {/* Roll Token Progress Bar */}
                        <div className="space-y-1.5">
                          <div className="flex justify-between text-[10px] font-mono text-slate-400 px-1">
                            <span>Dynamic Anti-Cheat Rolling Token</span>
                            <span className="text-emerald-400">Refreshes in {tokenTimeLeft}s</span>
                          </div>
                          <div className="w-full bg-slate-900 h-1 rounded-full overflow-hidden">
                            <div 
                              className="bg-emerald-500 h-full transition-all duration-1000 ease-linear"
                              style={{ width: `${(tokenTimeLeft / 10) * 100}%` }}
                            ></div>
                          </div>
                        </div>

                        <p className="text-[10px] text-slate-500 font-sans leading-relaxed">
                          This QR Code rotates tokens every 10 seconds. Students must scan this live stream using their mobile cameras to check-in. Prevents attendance proxy cheats.
                        </p>
                      </div>
                    ) : (
                      <div className="p-8 text-center space-y-3">
                        <div className="bg-slate-900 p-3 rounded-full border border-slate-800 text-slate-400 inline-block">
                          <Square className="h-6 w-6" />
                        </div>
                        <h4 className="text-sm font-semibold text-slate-200">Session Completed / Closed</h4>
                        <p className="text-xs text-slate-400 max-w-[220px] mx-auto leading-relaxed">
                          This room is locked. Reopen the session above to regenerate the rolling QR Code.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Simulator Testing Tools Panel */}
                  <div className="md:col-span-7 flex flex-col justify-between bg-slate-950 border border-slate-850 p-5 rounded-2xl">
                    <div className="space-y-3.5">
                      <div className="flex items-center space-x-2 text-xs font-mono text-indigo-400 uppercase tracking-wider font-semibold">
                        <Sparkles className="h-4 w-4 text-indigo-400" />
                        <span>Interactive Check-In Simulator</span>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        Simulate actual mobile scanner operations instantly. Choose any student below to process their real-time check-in/out WebSocket event:
                      </p>

                      {/* Simulation Controls */}
                      <div className="space-y-3 bg-slate-900/60 p-4 rounded-xl border border-slate-850">
                        <div>
                          <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">
                            Select Student Profile
                          </label>
                          <select
                            value={simulatedStudentId}
                            onChange={(e) => setSimulatedStudentId(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-lg p-2 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          >
                            {students.map(st => {
                              const alreadyChecked = sessionRecords.find(r => r.studentId === st._id);
                              const statusText = alreadyChecked 
                                ? (alreadyChecked.checkOutTime ? ' (Checked Out)' : ' (Present - Click to Out)') 
                                : '';
                              return (
                                <option key={st._id} value={st._id}>
                                  🎓 {st.name} ({st.department}){statusText}
                                </option>
                              );
                            })}
                          </select>
                        </div>

                        <button
                          onClick={() => {
                            if (!simulatedStudentId) return;
                            onSimulateCheckIn({
                              sessionId: activeSession._id,
                              studentId: simulatedStudentId,
                              qrToken: activeSession.uniqueToken,
                              deviceInfo: `Simulated Tablet / Chrome (Admin Room)`
                            });
                          }}
                          disabled={!activeSession.active}
                          className="w-full bg-indigo-500 hover:bg-indigo-600 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-sans text-xs font-semibold py-2 rounded-lg transition-all flex items-center justify-center space-x-1.5 cursor-pointer shadow-md shadow-indigo-500/10"
                        >
                          <Check className="h-4 w-4" />
                          <span>Trigger QR Scan Event</span>
                        </button>
                      </div>
                    </div>

                    <div className="border-t border-slate-850 mt-4 pt-3.5">
                      <div className="flex items-start space-x-2 text-[11px] text-slate-500 leading-normal">
                        <HelpCircle className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <p>
                          <strong>Tip:</strong> In our QR-Based system, scanning a second time triggers a <strong>Check-Out</strong>. Pick a student, scan once, and watch the status become 'Present'. Scan them again, and they will check out live!
                        </p>
                      </div>
                    </div>
                  </div>

                </div>

                {/* Real-time Streaming Check-In Table */}
                <div className="border-t border-slate-800 mt-6 pt-5">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-sans text-xs font-semibold text-slate-300 flex items-center space-x-2 uppercase tracking-wider">
                      <Users className="h-4 w-4 text-emerald-400" />
                      <span>Live Check-In Registry ({sessionRecords.length} Students)</span>
                    </h3>
                  </div>

                  {sessionRecords.length > 0 ? (
                    <div className="overflow-x-auto border border-slate-850 rounded-xl">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-950 text-slate-400 font-mono text-[10px] uppercase tracking-wider border-b border-slate-850">
                            <th className="py-3 px-4">Student</th>
                            <th className="py-3 px-4">Department</th>
                            <th className="py-3 px-4">Check-In Time</th>
                            <th className="py-3 px-4">Check-Out Time</th>
                            <th className="py-3 px-4">Status</th>
                            <th className="py-3 px-4">Scanner Device</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-850 bg-slate-900/40">
                          {sessionRecords.map(r => {
                            const isNew = new Date() - new Date(r.checkInTime) < 5000;
                            return (
                              <tr 
                                key={r._id} 
                                className={`transition-colors duration-500 ${isNew ? 'bg-emerald-950/20 text-emerald-100' : 'hover:bg-slate-850/40'}`}
                              >
                                <td className="py-2.5 px-4 font-medium text-slate-200">
                                  <div>{r.studentName}</div>
                                  <div className="text-[10px] text-slate-500 font-mono">{r.studentEmail}</div>
                                </td>
                                <td className="py-2.5 px-4 text-slate-400">{r.studentDepartment}</td>
                                <td className="py-2.5 px-4 font-mono text-slate-300">
                                  {new Date(r.checkInTime).toLocaleTimeString()}
                                </td>
                                <td className="py-2.5 px-4 font-mono text-slate-400">
                                  {r.checkOutTime ? (
                                    <span className="text-emerald-400">
                                      {new Date(r.checkOutTime).toLocaleTimeString()}
                                    </span>
                                  ) : (
                                    <span className="text-amber-500 animate-pulse font-medium">Inside Class</span>
                                  )}
                                </td>
                                <td className="py-2.5 px-4">
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold font-sans capitalize ${
                                    r.status === 'present' 
                                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                                      : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                  }`}>
                                    {r.status}
                                  </span>
                                </td>
                                <td className="py-2.5 px-4 font-mono text-[10px] text-slate-500 max-w-[140px] truncate" title={r.deviceInfo}>
                                  {r.deviceInfo}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="bg-slate-950 border border-slate-850 rounded-xl p-8 text-center text-xs text-slate-500">
                      No check-ins captured for this session yet. Instruct students to scan, or use the Simulator Tool above!
                    </div>
                  )}
                </div>

              </div>

              {/* Data Visualization Analytics Block */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Attendance Status Pie Distribution */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-md">
                  <h3 className="font-sans text-xs font-semibold text-slate-300 flex items-center space-x-2 uppercase tracking-wider mb-4">
                    <PieIcon className="h-4.5 w-4.5 text-indigo-400" />
                    <span>Attendance Rate & Status Distribution</span>
                  </h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={statusData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {statusData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px' }}
                          itemStyle={{ color: '#f8fafc' }}
                        />
                        <Legend verticalAlign="bottom" height={36} formatter={(value) => <span className="text-slate-300 text-xs font-sans">{value}</span>} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Department Distribution Bar Chart */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-md">
                  <h3 className="font-sans text-xs font-semibold text-slate-300 flex items-center space-x-2 uppercase tracking-wider mb-4">
                    <BarChart2 className="h-4.5 w-4.5 text-emerald-400" />
                    <span>Attendance by Student Major / Department</span>
                  </h3>
                  <div className="h-64">
                    {departmentChartData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={departmentChartData}>
                          <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} />
                          <YAxis stroke="#64748b" fontSize={10} tickLine={false} allowDecimals={false} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px' }}
                            itemStyle={{ color: '#f8fafc' }}
                          />
                          <Bar dataKey="value" fill="#10b981" radius={[4, 4, 0, 0]}>
                            {departmentChartData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#10b981' : '#6366f1'} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-xs text-slate-500 text-center">
                        No checked-in student data yet to render department analytics.
                      </div>
                    )}
                  </div>
                </div>

              </div>

            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-400 flex flex-col items-center justify-center min-h-[400px]">
              <Calendar className="h-10 w-10 text-slate-600 mb-3" />
              <h3 className="text-base font-semibold text-slate-200">No Selected Room</h3>
              <p className="text-xs text-slate-500 max-w-sm mt-1 leading-relaxed">
                Choose an existing attendance room from the left side list or use the launcher to create a brand new room.
              </p>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
