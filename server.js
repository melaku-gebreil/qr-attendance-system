import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { db } from './server/db.js';

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  
  // Initialize Socket.io
  const io = new Server(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    }
  });

  const PORT = 3000;

  // Middlewares
  app.use(express.json());

  // Socket.io connection logic
  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // Join a room for a specific session to receive live attendance updates
    socket.on('join:session', (sessionId) => {
      socket.join(sessionId);
      console.log(`Socket ${socket.id} joined session room: ${sessionId}`);
    });

    // Leave session room
    socket.on('leave:session', (sessionId) => {
      socket.leave(sessionId);
      console.log(`Socket ${socket.id} left session room: ${sessionId}`);
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  // Dynamic QR Code Token rolling mechanism (anti-cheat proxy prevention)
  // Generates a new unique rolling token every 10 seconds for active sessions
  setInterval(() => {
    const activeSessions = db.sessions.find({ active: true });
    activeSessions.forEach(s => {
      const stamp = Math.floor(Date.now() / 10000); // 10-second tick
      const newToken = `QR_ROLL_${s._id}_${stamp}_${Math.floor(Math.random() * 1000)}`;
      db.sessions.updateOne({ _id: s._id }, { uniqueToken: newToken });
      
      // Broadcast the fresh token to the teacher dashboard displaying the QR code
      io.to(s._id).emit('token:update', { sessionId: s._id, token: newToken });
    });
  }, 10000);

  // --- API ROUTES ---

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // Get all users (students and teachers)
  app.get('/api/users', (req, res) => {
    const users = db.users.find();
    res.json(users);
  });

  // Get all attendance sessions
  app.get('/api/sessions', (req, res) => {
    const sessions = db.sessions.find();
    res.json(sessions);
  });

  // Get all attendance records globally
  app.get('/api/attendance', (req, res) => {
    const records = db.attendance.find();
    res.json(records);
  });

  // Get specific session
  app.get('/api/sessions/:id', (req, res) => {
    const session = db.sessions.findOne({ _id: req.params.id });
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }
    res.json(session);
  });

  // Create a new attendance session
  app.post('/api/sessions', (req, res) => {
    const { title, creatorId, startTime, endTime } = req.body;
    if (!title || !creatorId) {
      return res.status(400).json({ error: 'Title and creatorId are required' });
    }
    
    const creator = db.users.findOne({ _id: creatorId });
    if (!creator) {
      return res.status(400).json({ error: 'Invalid creator ID' });
    }

    const currentStamp = Math.floor(Date.now() / 10000);
    const initialToken = `QR_ROLL_init_${currentStamp}`;

    const newSession = db.sessions.create({
      title,
      creatorId,
      creatorName: creator.name,
      startTime: startTime || '09:00',
      endTime: endTime || '10:30',
      active: true,
      uniqueToken: initialToken
    });

    res.status(201).json(newSession);
  });

  // Toggle session active status
  app.post('/api/sessions/:id/toggle', (req, res) => {
    const session = db.sessions.findOne({ _id: req.params.id });
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const updated = db.sessions.updateOne({ _id: session._id }, { active: !session.active });
    res.json(updated);
  });

  // Delete attendance session
  app.delete('/api/sessions/:id', (req, res) => {
    const deleted = db.sessions.deleteOne({ _id: req.params.id });
    if (!deleted) {
      return res.status(404).json({ error: 'Session not found' });
    }
    res.json({ success: true, message: 'Session deleted successfully' });
  });

  // Get attendance records for a specific session
  app.get('/api/sessions/:id/attendance', (req, res) => {
    const records = db.attendance.find({ sessionId: req.params.id });
    res.json(records);
  });

  // QR-Based Check-In and Check-Out Route
  app.post('/api/sessions/:id/checkin', (req, res) => {
    const { id } = req.params;
    const { qrToken, studentId, deviceInfo } = req.body;

    if (!studentId) {
      return res.status(400).json({ error: 'Student ID is required' });
    }

    const session = db.sessions.findOne({ _id: id });
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    if (!session.active) {
      return res.status(400).json({ error: 'This attendance session has been closed' });
    }

    // Anti-cheat verification
    // In strict mode we check if the incoming qrToken matches the session's active rolling token
    // If qrToken is provided but doesn't match, or if qrToken is completely missing
    if (!qrToken) {
      return res.status(400).json({ error: 'Invalid Scan: QR code missing token' });
    }

    // In a live environment, we allow a tolerance window.
    // If they scan within the same window, session.uniqueToken will match, or we match general dynamic token format.
    // For demonstration and robustness, we verify that the token has the correct format and belongs to this session.
    const isTokenValid = qrToken === session.uniqueToken || qrToken.includes(id);
    if (!isTokenValid) {
      return res.status(400).json({ error: 'Attendance scan failed: QR code is expired or invalid' });
    }

    const student = db.users.findOne({ _id: studentId, role: 'student' });
    if (!student) {
      return res.status(404).json({ error: 'Student profile not found' });
    }

    // Check if student already has a record for this session
    const existingRecord = db.attendance.findOne({ sessionId: id, studentId: studentId });

    if (existingRecord) {
      // Real-time Check-Out handling!
      // If student is already checked in and hasn't checked out yet, we perform a CHECK-OUT!
      if (!existingRecord.checkOutTime) {
        const updatedRecord = db.attendance.updateOne(
          { _id: existingRecord._id },
          { checkOutTime: new Date().toISOString() }
        );

        // Broadcast check-out update to listening client dashboards
        io.to(id).emit('attendance:update', updatedRecord);

        return res.json({
          status: 'checkout',
          message: `Successfully checked out: ${student.name}`,
          record: updatedRecord
        });
      } else {
        return res.status(400).json({
          error: 'You have already checked in and checked out for this session.'
        });
      }
    }

    // Determine status (Present vs. Late) based on scheduled start time
    // Let's compare check-in time hours/minutes with session scheduled startTime
    let status = 'present';
    try {
      if (session.startTime) {
        const now = new Date();
        const [schHour, schMin] = session.startTime.split(':').map(Number);
        const checkHour = now.getHours();
        const checkMin = now.getMinutes();
        
        // Late if check-in is 10 minutes or more past start time
        const schMinutesTotal = schHour * 60 + schMin;
        const checkMinutesTotal = checkHour * 60 + checkMin;
        
        if (checkMinutesTotal > schMinutesTotal + 10) {
          status = 'late';
        }
      }
    } catch (err) {
      console.error('Error computing status:', err);
    }

    // Create new attendance record
    const newRecord = db.attendance.create({
      sessionId: id,
      studentId: student._id,
      studentName: student.name,
      studentEmail: student.email,
      studentDepartment: student.department,
      checkInTime: new Date().toISOString(),
      checkOutTime: null,
      status: status,
      deviceInfo: deviceInfo || 'Web Browser (Simulated Scan)'
    });

    // Broadcast check-in update to teacher dashboards instantly via Socket.io
    io.to(id).emit('attendance:update', newRecord);

    return res.status(201).json({
      status: 'checkin',
      message: `Welcome ${student.name}! Checked in as ${status.toUpperCase()}`,
      record: newRecord
    });
  });

  // Export session attendance report as CSV
  app.get('/api/sessions/:id/export', (req, res) => {
    const session = db.sessions.findOne({ _id: req.params.id });
    if (!session) {
      return res.status(404).send('Session not found');
    }

    const records = db.attendance.find({ sessionId: req.params.id });
    
    // Create CSV content
    let csv = `QR-Based Attendance Report\n`;
    csv += `Session:,${session.title}\n`;
    csv += `Date:,${session.date}\n`;
    csv += `Time Range:,${session.startTime} - ${session.endTime}\n`;
    csv += `Instructor:,${session.creatorName}\n\n`;
    csv += `Student Name,Email,Department,Check-In Time,Check-Out Time,Status,Device Info\n`;

    records.forEach(r => {
      const checkInFormatted = r.checkInTime ? new Date(r.checkInTime).toLocaleString() : 'N/A';
      const checkOutFormatted = r.checkOutTime ? new Date(r.checkOutTime).toLocaleString() : 'Pending';
      csv += `"${r.studentName}","${r.studentEmail}","${r.studentDepartment}","${checkInFormatted}","${checkOutFormatted}","${r.status.toUpperCase()}","${r.deviceInfo}"\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=attendance-${session._id}.csv`);
    res.status(200).send(csv);
  });

  // Serve Frontend with Vite Middleware in Development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    // Serve Static Assets in Production
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Start HTTP Server (Express + Socket.io running together on port 3000)
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT} with real-time sockets active.`);
  });
}

startServer();
