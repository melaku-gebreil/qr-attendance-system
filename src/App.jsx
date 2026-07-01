import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import Header from './components/Header.jsx';
import AdminDashboard from './components/AdminDashboard.jsx';
import StudentDashboard from './components/StudentDashboard.jsx';
import { ShieldAlert, BookOpen, Clock, Activity, Users } from 'lucide-react';

export default function App() {
  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [attendance, setAttendance] = useState([]);
  
  const [activeSessionId, setActiveSessionId] = useState('');
  const [socketConnected, setSocketConnected] = useState(false);
  const [actionResponse, setActionResponse] = useState(null);
  const [loading, setLoading] = useState(true);

  const socketRef = useRef(null);

  // Load initial data
  const fetchData = async () => {
    try {
      setLoading(true);
      const [usersRes, sessionsRes, attendanceRes] = await Promise.all([
        fetch('/api/users'),
        fetch('/api/sessions'),
        fetch('/api/attendance')
      ]);

      const usersData = await usersRes.json();
      const sessionsData = await sessionsRes.json();
      const attendanceData = await attendanceRes.json();

      setUsers(usersData);
      setSessions(sessionsData);
      setAttendance(attendanceData);

      // Default to Dr. Sarah Jenkins (the teacher) on load
      if (usersData.length > 0) {
        const adminUser = usersData.find(u => u.role === 'admin') || usersData[0];
        setCurrentUser(adminUser);
      }
    } catch (err) {
      console.error('Error fetching system state:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Socket.io Client Setup
  useEffect(() => {
    // Connect to the same port hosting the application
    const socket = io();
    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('Socket.io connection established.');
      setSocketConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('Socket.io connection severed.');
      setSocketConnected(false);
    });

    // Real-time Attendance Updates
    socket.on('attendance:update', (updatedRecord) => {
      console.log('Received live attendance update:', updatedRecord);
      
      setAttendance(prev => {
        const existsIndex = prev.findIndex(r => r._id === updatedRecord._id);
        if (existsIndex > -1) {
          // Replace with updated checkout record
          const next = [...prev];
          next[existsIndex] = updatedRecord;
          return next;
        } else {
          // Prepend brand new check-in record
          return [updatedRecord, ...prev];
        }
      });
    });

    // Real-time Dynamic QR Token Rolling
    socket.on('token:update', ({ sessionId, token }) => {
      console.log(`Live QR Token roll for session ${sessionId}:`, token);
      setSessions(prev => 
        prev.map(s => s._id === sessionId ? { ...s, uniqueToken: token } : s)
      );
    });

    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, []);

  // Manage room subscription when the active admin session shifts
  useEffect(() => {
    if (socketRef.current && activeSessionId) {
      // Join the session channel to listen to its live stream
      socketRef.current.emit('join:session', activeSessionId);

      return () => {
        socketRef.current.emit('leave:session', activeSessionId);
      };
    }
  }, [activeSessionId]);

  // Handle Switch User Profile
  const handleSelectUser = (user) => {
    setCurrentUser(user);
    setActionResponse(null);
    
    // Automatically join first active session room as socket room if student
    if (user.role === 'student') {
      const firstActive = sessions.find(s => s.active);
      if (firstActive) {
        socketRef.current.emit('join:session', firstActive._id);
      }
    }
  };

  // --- API OPERATIONS ---

  // Admin Launch New Session
  const handleCreateSession = async (formData) => {
    try {
      const response = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          creatorId: currentUser._id
        })
      });
      const newSession = await response.json();
      if (response.ok) {
        setSessions(prev => [newSession, ...prev]);
        setActiveSessionId(newSession._id);
      }
    } catch (err) {
      console.error('Failed to create attendance session:', err);
    }
  };

  // Admin End / Resume Session Toggle
  const handleToggleSession = async (sessionId) => {
    try {
      const response = await fetch(`/api/sessions/${sessionId}/toggle`, {
        method: 'POST'
      });
      const updatedSession = await response.json();
      if (response.ok) {
        setSessions(prev => prev.map(s => s._id === sessionId ? updatedSession : s));
      }
    } catch (err) {
      console.error('Failed to toggle session status:', err);
    }
  };

  // Admin Delete Session
  const handleDeleteSession = async (sessionId) => {
    try {
      const response = await fetch(`/api/sessions/${sessionId}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        setSessions(prev => prev.filter(s => s._id !== sessionId));
        setAttendance(prev => prev.filter(r => r.sessionId !== sessionId));
        if (activeSessionId === sessionId) {
          setActiveSessionId('');
        }
      }
    } catch (err) {
      console.error('Failed to delete session:', err);
    }
  };

  // Student Simulated Scan or Admin Direct Trigger Scan
  const handleSimulateCheckIn = async ({ sessionId, studentId, qrToken, deviceInfo }) => {
    try {
      setActionResponse(null);
      const response = await fetch(`/api/sessions/${sessionId}/checkin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId,
          qrToken,
          deviceInfo
        })
      });
      
      const data = await response.json();
      if (response.ok) {
        setActionResponse({
          error: null,
          message: data.message,
          status: data.status
        });
        
        // Keep in mind: Socket.io handles adding the attendance record reactively,
        // but we can force refresh just in case
      } else {
        setActionResponse({
          error: data.error || 'Check-in scan rejected.',
          message: null
        });
      }
    } catch (err) {
      console.error('Checkin simulation failed:', err);
      setActionResponse({
        error: 'Network connectivity fault. Please verify server status.',
        message: null
      });
    }
  };

  // Web Camera scanned success handler
  const handleWebcamScanSuccess = (scannedText) => {
    setActionResponse(null);
    console.log('Decoded text from physical camera stream:', scannedText);

    // Parse token format: QR_ROLL_${s._id}_${stamp}_${random}
    if (!scannedText.startsWith('QR_ROLL_')) {
      setActionResponse({
        error: 'Invalid QR Format. This is not a valid QR-Attend classroom code.',
        message: null
      });
      return;
    }

    const parts = scannedText.split('_');
    const sessionId = parts[2];

    if (!sessionId) {
      setActionResponse({
        error: 'Invalid Code: Could not extract classroom identity.',
        message: null
      });
      return;
    }

    // Call check-in api using webcam credentials
    handleSimulateCheckIn({
      sessionId: sessionId,
      studentId: currentUser._id,
      qrToken: scannedText,
      deviceInfo: `Mobile Camera Scan (Webcam Stream)`
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-400 space-y-4">
        <div className="h-8 w-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
        <span className="font-mono text-xs uppercase tracking-wider">Syncing MERN Core State...</span>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 max-w-sm text-center space-y-4">
          <ShieldAlert className="h-12 w-12 text-rose-400 mx-auto animate-pulse" />
          <h3 className="text-white text-lg font-bold">Registry Initialization Fault</h3>
          <p className="text-slate-400 text-xs leading-relaxed">
            Could not initialize student or admin registry schema. Ensure your backend database connection is active.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 font-sans selection:bg-emerald-500 selection:text-slate-950">
      
      {/* Top bar Switcher Header */}
      <Header 
        currentUser={currentUser} 
        users={users} 
        onSelectUser={handleSelectUser}
        socketConnected={socketConnected}
        onForceRefresh={fetchData}
      />

      {/* Workspace Switcher */}
      {currentUser.role === 'admin' ? (
        <AdminDashboard 
          sessions={sessions}
          attendance={attendance}
          users={users}
          onCreateSession={handleCreateSession}
          onToggleSession={handleToggleSession}
          onDeleteSession={handleDeleteSession}
          onSimulateCheckIn={handleSimulateCheckIn}
          activeSessionId={activeSessionId}
          setActiveSessionId={setActiveSessionId}
        />
      ) : (
        <StudentDashboard 
          currentUser={currentUser}
          sessions={sessions}
          attendance={attendance}
          onSimulateCheckIn={handleSimulateCheckIn}
          onWebcamScanSuccess={handleWebcamScanSuccess}
          actionResponse={actionResponse}
        />
      )}

      {/* Footer System Credits */}
      <footer className="border-t border-slate-900 bg-slate-950 py-8 text-center text-[10px] font-mono text-slate-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-1">
          <p>QR-Based Attendance Tracking Platform • MERN Stack Architecture</p>
          <p className="text-slate-700">Real-Time Events powered by WebSocket • Styled via Tailwind CSS</p>
        </div>
      </footer>

    </div>
  );
}
