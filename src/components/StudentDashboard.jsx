import React, { useState } from 'react';
import ScannerComponent from './ScannerComponent.jsx';
import { 
  User, Calendar, Clock, CheckCircle, AlertTriangle, BookOpen, 
  Sparkles, ShieldCheck, HelpCircle, History, Camera, Eye, LogOut 
} from 'lucide-react';

export default function StudentDashboard({ 
  currentUser, 
  sessions, 
  attendance, 
  onSimulateCheckIn, 
  onWebcamScanSuccess,
  actionResponse 
}) {
  const [showWebcamScanner, setShowWebcamScanner] = useState(false);
  const [activeTab, setActiveTab] = useState('active'); // 'active' or 'history'

  // Filter attendance history for the logged-in student
  const studentAttendance = attendance.filter(a => a.studentId === currentUser._id);
  
  // Filter active sessions available
  const activeSessions = sessions.filter(s => s.active);

  // Compute student stats
  const totalCheckedClasses = studentAttendance.length;
  const lateCheckedCount = studentAttendance.filter(a => a.status === 'late').length;
  const presentCheckedCount = totalCheckedClasses - lateCheckedCount;
  
  // Calculate attendance rate (e.g., of all sessions in database)
  const totalAvailableSessions = sessions.length || 1;
  const attendanceRate = Math.round((totalCheckedClasses / totalAvailableSessions) * 100);

  const handleManualSimulation = (session) => {
    onSimulateCheckIn({
      sessionId: session._id,
      studentId: currentUser._id,
      qrToken: session.uniqueToken,
      deviceInfo: `Safari / iOS 17.4 (Student Simulator)`
    });
  };

  const handleQrScannerSuccess = (scannedText) => {
    onWebcamScanSuccess(scannedText);
    setShowWebcamScanner(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 text-slate-100">
      
      {/* Student Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <div className="flex items-center space-x-2 text-emerald-400 text-xs font-mono font-medium uppercase tracking-wider mb-1">
            <ShieldCheck className="h-4 w-4" />
            <span>Student Portal Active</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Welcome back, {currentUser.name}!
          </h1>
          <p className="text-slate-400 text-xs mt-1">
            Scan active classroom QR codes to mark your attendance, monitor your class logs, and manage check-outs.
          </p>
        </div>

        {/* Attendance Rate Pill */}
        <div className="flex items-center space-x-3 bg-slate-900 border border-slate-800 px-4 py-2.5 rounded-xl">
          <div className="text-right">
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Presence Rate</span>
            <span className="text-sm font-bold font-mono text-emerald-400">{attendanceRate}%</span>
          </div>
          <div className="w-10 h-10 rounded-full border-2 border-emerald-500/20 flex items-center justify-center text-xs font-mono font-bold text-emerald-400 bg-emerald-500/5">
            {totalCheckedClasses}/{totalAvailableSessions}
          </div>
        </div>
      </div>

      {/* Grid: Left Column (Student Card & Action Sheets), Right Column (History & Logs) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Side: QR Scanning & Student Identification Card */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Digital Student QR Identification Card */}
          <div className="relative bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/20 border border-slate-800 rounded-3xl p-6 overflow-hidden shadow-xl group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl -mr-10 -mt-10 group-hover:bg-indigo-500/20 transition-all duration-700"></div>
            
            <div className="flex justify-between items-start mb-6">
              <div className="space-y-1">
                <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">University Digital Badge</span>
                <h3 className="text-lg font-bold text-white tracking-tight">{currentUser.name}</h3>
                <p className="text-slate-400 text-xs font-mono">{currentUser.email}</p>
              </div>
              <div className="bg-slate-950 p-2.5 border border-slate-800 rounded-xl font-mono text-emerald-400 text-[10px] font-semibold">
                ID: {currentUser._id.toUpperCase()}
              </div>
            </div>

            <div className="border-t border-slate-850 pt-4 flex justify-between items-center">
              <div>
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">Department / Major</span>
                <span className="text-xs font-medium text-slate-300">{currentUser.department}</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">Status</span>
                <span className="inline-flex items-center space-x-1 text-xs text-emerald-400 font-semibold">
                  <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                  <span>Registered Active</span>
                </span>
              </div>
            </div>
          </div>

          {/* Core Action Panel: QR Scan Action Sheets */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-md space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="font-sans text-sm font-semibold text-white flex items-center space-x-2">
                <BookOpen className="h-4.5 w-4.5 text-emerald-400" />
                <span>Active Lecture Rooms</span>
              </h3>
              <span className="bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded text-[10px] font-mono uppercase font-bold border border-emerald-500/10">
                {activeSessions.length} Online
              </span>
            </div>

            {/* Response Banner for actions */}
            {actionResponse && (
              <div className={`p-4 rounded-xl text-xs flex items-start space-x-3 border animate-fadeIn ${
                actionResponse.error 
                  ? 'bg-rose-500/10 border-rose-500/20 text-rose-300' 
                  : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
              }`}>
                {actionResponse.error ? (
                  <AlertTriangle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <span className="font-semibold block">{actionResponse.error ? 'Scan Failed' : 'Check-In Logged'}</span>
                  <p className="leading-relaxed text-slate-400">{actionResponse.error || actionResponse.message}</p>
                </div>
              </div>
            )}

            {/* List of active sessions with scanner buttons */}
            <div className="space-y-3">
              {activeSessions.map(session => {
                const checkedInRecord = studentAttendance.find(a => a.sessionId === session._id);
                const isCheckedIn = !!checkedInRecord;
                const isCheckedOut = checkedInRecord && !!checkedInRecord.checkOutTime;

                return (
                  <div key={session._id} className="bg-slate-950 border border-slate-850 p-4 rounded-xl space-y-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="text-xs font-semibold text-slate-200">{session.title}</h4>
                        <div className="flex items-center space-x-2 text-[10px] font-mono text-slate-500 mt-1">
                          <span>{session.startTime} - {session.endTime}</span>
                          <span>•</span>
                          <span>{session.creatorName}</span>
                        </div>
                      </div>

                      {/* Status badges */}
                      {isCheckedIn ? (
                        isCheckedOut ? (
                          <span className="bg-slate-800 text-slate-400 border border-slate-700 px-2 py-0.5 rounded text-[9px] font-mono uppercase font-bold">
                            Completed
                          </span>
                        ) : (
                          <span className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded text-[9px] font-mono uppercase font-bold">
                            Checked In
                          </span>
                        )
                      ) : (
                        <span className="bg-indigo-500/15 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded text-[9px] font-mono uppercase font-bold animate-pulse">
                          Pending Scan
                        </span>
                      )}
                    </div>

                    {/* QR Action Buttons */}
                    <div className="grid grid-cols-2 gap-2">
                      {/* Webcam Scanner trigger */}
                      <button
                        onClick={() => setShowWebcamScanner(!showWebcamScanner)}
                        disabled={isCheckedOut}
                        className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-sans text-[11px] font-medium py-2 px-3 rounded-lg flex items-center justify-center space-x-1.5 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Camera className="h-3.5 w-3.5 text-emerald-400" />
                        <span>{showWebcamScanner ? 'Hide Camera' : 'Camera Scan'}</span>
                      </button>

                      {/* Simulator Scan */}
                      <button
                        onClick={() => handleManualSimulation(session)}
                        disabled={isCheckedOut}
                        className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-sans text-[11px] font-semibold py-2 px-3 rounded-lg flex items-center justify-center space-x-1.5 transition-all cursor-pointer shadow-md shadow-emerald-500/10 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>{isCheckedIn ? 'Simulate Check-Out' : 'Simulate Scan'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}

              {activeSessions.length === 0 && (
                <div className="text-center py-8 text-xs text-slate-500 bg-slate-950 border border-slate-850 rounded-xl">
                  No active classroom rooms are open for check-in right now. Ask your instructor to launch a session.
                </div>
              )}
            </div>

            {/* Instruction Tips */}
            <div className="bg-indigo-950/10 border border-indigo-950/30 rounded-xl p-4 text-[11px] text-slate-400 space-y-1">
              <span className="font-semibold text-indigo-300 block flex items-center space-x-1">
                <HelpCircle className="h-3.5 w-3.5 text-indigo-400" />
                <span>QR-Based Punctuality System</span>
              </span>
              <p className="leading-relaxed">
                Check-ins are open during the class schedule. If you scan within 10 minutes of the start time, you are marked as **PRESENT**. Scans after 10 minutes are logged as **LATE**. Scanning again at class conclusion records your **CHECK-OUT**.
              </p>
            </div>
          </div>

          {/* Active webcam modal/drawer inside column */}
          {showWebcamScanner && activeSessions.length > 0 && (
            <div className="animate-fadeIn">
              <ScannerComponent 
                onScanSuccess={handleQrScannerSuccess} 
                activeSession={activeSessions[0]} 
              />
            </div>
          )}

        </div>

        {/* Right Side: Log History & Performance Summary */}
        <div className="lg:col-span-7 space-y-6">
          
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-md">
            
            {/* Tab navigation */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
              <h2 className="font-sans text-sm font-semibold text-white flex items-center space-x-2">
                <History className="h-4.5 w-4.5 text-indigo-400" />
                <span>Personal Attendance Registry Logs</span>
              </h2>
              <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-850 text-[10px] font-mono">
                <button
                  onClick={() => setActiveTab('active')}
                  className={`px-2.5 py-1 rounded-md transition-colors ${activeTab === 'active' ? 'bg-indigo-500 text-white font-medium' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  My Summary
                </button>
                <button
                  onClick={() => setActiveTab('history')}
                  className={`px-2.5 py-1 rounded-md transition-colors ${activeTab === 'history' ? 'bg-indigo-500 text-white font-medium' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  Full History ({totalCheckedClasses})
                </button>
              </div>
            </div>

            {activeTab === 'active' ? (
              <div className="space-y-6">
                
                {/* Stats Summary Panel */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-slate-950 border border-slate-850 p-3.5 rounded-xl text-center">
                    <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block mb-1">Present Days</span>
                    <span className="text-base font-bold font-mono text-emerald-400">{presentCheckedCount}</span>
                  </div>
                  <div className="bg-slate-950 border border-slate-850 p-3.5 rounded-xl text-center">
                    <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block mb-1">Late Arrivals</span>
                    <span className="text-base font-bold font-mono text-amber-500">{lateCheckedCount}</span>
                  </div>
                  <div className="bg-slate-950 border border-slate-850 p-3.5 rounded-xl text-center">
                    <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block mb-1">Total Classes</span>
                    <span className="text-base font-bold font-mono text-slate-300">{totalCheckedClasses}</span>
                  </div>
                </div>

                {/* Checklist guide */}
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold text-slate-300">My Registered Classes Checklist</h4>
                  <div className="space-y-2.5">
                    {sessions.map(s => {
                      const checked = studentAttendance.find(a => a.sessionId === s._id);
                      return (
                        <div key={s._id} className="flex items-center justify-between bg-slate-950/60 p-3 rounded-xl border border-slate-850 text-xs">
                          <div className="flex items-center space-x-3 min-w-0">
                            <div className={`p-1.5 rounded-lg border ${checked ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-slate-900 border-slate-800 text-slate-600'}`}>
                              <CheckCircle className="h-4 w-4" />
                            </div>
                            <span className="font-medium text-slate-200 truncate">{s.title}</span>
                          </div>
                          
                          {checked ? (
                            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold uppercase ${checked.status === 'present' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-500'}`}>
                              {checked.status}
                            </span>
                          ) : (
                            <span className="text-slate-500 text-[10px] font-mono uppercase">Not Logged</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>
            ) : (
              <div className="space-y-4">
                {studentAttendance.length > 0 ? (
                  <div className="overflow-x-auto border border-slate-850 rounded-xl">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-950 text-slate-400 font-mono text-[10px] uppercase tracking-wider border-b border-slate-850">
                          <th className="py-3 px-4">Session Title</th>
                          <th className="py-3 px-4">Check-In Time</th>
                          <th className="py-3 px-4">Check-Out Time</th>
                          <th className="py-3 px-4">Punctuality</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-850 bg-slate-900/40">
                        {studentAttendance.map(log => {
                          const s = sessions.find(sess => sess._id === log.sessionId);
                          return (
                            <tr key={log._id} className="hover:bg-slate-850/40 transition-colors">
                              <td className="py-2.5 px-4 font-medium text-slate-200">
                                {s ? s.title : 'Deleted Lecture'}
                              </td>
                              <td className="py-2.5 px-4 font-mono text-slate-400">
                                {new Date(log.checkInTime).toLocaleString()}
                              </td>
                              <td className="py-2.5 px-4 font-mono text-slate-400">
                                {log.checkOutTime ? (
                                  <span className="text-emerald-400">{new Date(log.checkOutTime).toLocaleTimeString()}</span>
                                ) : (
                                  <span className="text-slate-600">Pending Out</span>
                                )}
                              </td>
                              <td className="py-2.5 px-4">
                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold font-sans uppercase ${
                                  log.status === 'present' 
                                    ? 'bg-emerald-500/10 text-emerald-400' 
                                    : 'bg-amber-500/10 text-amber-500'
                                }`}>
                                  {log.status}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-12 text-xs text-slate-500 bg-slate-950 border border-slate-850 rounded-xl">
                    You have not checked-in to any lectures yet. Mark presence above to start logging.
                  </div>
                )}
              </div>
            )}

          </div>

        </div>

      </div>

    </div>
  );
}
