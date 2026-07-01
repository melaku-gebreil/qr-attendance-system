import fs from 'fs';
import path from 'path';

const DB_FILE = path.join(process.cwd(), 'db.json');

const initialData = {
  users: [
    { _id: 'u1', name: 'Dr. Sarah Jenkins', email: 'sarah.j@university.edu', role: 'admin', department: 'Computer Science' },
    { _id: 'u2', name: 'Alex Rivera', email: 'alex.rivera@student.edu', role: 'student', department: 'Computer Science', qrCodeData: 'STUDENT-u2-ALEX' },
    { _id: 'u3', name: 'Mia Chen', email: 'mia.chen@student.edu', role: 'student', department: 'Computer Science', qrCodeData: 'STUDENT-u3-MIA' },
    { _id: 'u4', name: 'Liam Johnson', email: 'liam.j@student.edu', role: 'student', department: 'Mechanical Eng', qrCodeData: 'STUDENT-u4-LIAM' },
    { _id: 'u5', name: 'Elena Rostova', email: 'elena.r@student.edu', role: 'student', department: 'Data Science', qrCodeData: 'STUDENT-u5-ELENA' },
    { _id: 'u6', name: 'Marcus Brody', email: 'marcus.b@student.edu', role: 'student', department: 'Computer Science', qrCodeData: 'STUDENT-u6-MARCUS' }
  ],
  sessions: [
    {
      _id: 's1',
      title: 'CS-101: Introduction to Programming',
      creatorId: 'u1',
      creatorName: 'Dr. Sarah Jenkins',
      date: '2026-06-30',
      startTime: '09:00',
      endTime: '10:30',
      active: false,
      uniqueToken: 'session-s1-expired-token'
    },
    {
      _id: 's2',
      title: 'CS-202: Data Structures & Algorithms',
      creatorId: 'u1',
      creatorName: 'Dr. Sarah Jenkins',
      date: '2026-07-01',
      startTime: '10:00',
      endTime: '11:30',
      active: true,
      uniqueToken: 'session-s2-active-token'
    }
  ],
  attendance: [
    {
      _id: 'a1',
      sessionId: 's1',
      studentId: 'u2',
      studentName: 'Alex Rivera',
      studentEmail: 'alex.rivera@student.edu',
      studentDepartment: 'Computer Science',
      checkInTime: '2026-06-30T09:05:22.000Z',
      checkOutTime: '2026-06-30T10:28:11.000Z',
      status: 'present',
      deviceInfo: 'Safari / iPhone 13'
    },
    {
      _id: 'a2',
      sessionId: 's1',
      studentId: 'u3',
      studentName: 'Mia Chen',
      studentEmail: 'mia.chen@student.edu',
      studentDepartment: 'Computer Science',
      checkInTime: '2026-06-30T09:18:14.000Z',
      checkOutTime: '2026-06-30T10:25:00.000Z',
      status: 'late',
      deviceInfo: 'Chrome / macOS'
    },
    {
      _id: 'a3',
      sessionId: 's1',
      studentId: 'u4',
      studentName: 'Liam Johnson',
      studentEmail: 'liam.j@student.edu',
      studentDepartment: 'Mechanical Eng',
      checkInTime: '2026-06-30T09:02:11.000Z',
      checkOutTime: null,
      status: 'present',
      deviceInfo: 'Chrome / Windows 11'
    }
  ]
};

// Helper to load db
function loadDB() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf-8');
      return initialData;
    }
    const data = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    console.error("Error reading database file, returning initial schema:", error);
    return initialData;
  }
}

// Helper to save db
function saveDB(data) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (error) {
    console.error("Error writing to database file:", error);
  }
}

export const db = {
  // Collection standard queries
  users: {
    find: (filter = {}) => {
      const data = loadDB();
      return data.users.filter(u => {
        return Object.entries(filter).every(([key, val]) => u[key] === val);
      });
    },
    findOne: (filter = {}) => {
      const data = loadDB();
      return data.users.find(u => {
        return Object.entries(filter).every(([key, val]) => u[key] === val);
      }) || null;
    },
    create: (user) => {
      const data = loadDB();
      const newUser = { _id: 'u_' + Math.random().toString(36).substr(2, 9), ...user };
      data.users.push(newUser);
      saveDB(data);
      return newUser;
    }
  },

  sessions: {
    find: (filter = {}) => {
      const data = loadDB();
      return data.sessions.filter(s => {
        return Object.entries(filter).every(([key, val]) => s[key] === val);
      });
    },
    findOne: (filter = {}) => {
      const data = loadDB();
      return data.sessions.find(s => {
        return Object.entries(filter).every(([key, val]) => s[key] === val);
      }) || null;
    },
    create: (session) => {
      const data = loadDB();
      const newSession = {
        _id: 's_' + Math.random().toString(36).substr(2, 9),
        active: true,
        date: new Date().toISOString().split('T')[0],
        ...session
      };
      data.sessions.push(newSession);
      saveDB(data);
      return newSession;
    },
    updateOne: (filter, update) => {
      const data = loadDB();
      const sessionIndex = data.sessions.findIndex(s => {
        return Object.entries(filter).every(([key, val]) => s[key] === val);
      });
      if (sessionIndex === -1) return null;
      
      data.sessions[sessionIndex] = { ...data.sessions[sessionIndex], ...update };
      saveDB(data);
      return data.sessions[sessionIndex];
    },
    deleteOne: (filter) => {
      const data = loadDB();
      const initialLength = data.sessions.length;
      data.sessions = data.sessions.filter(s => {
        return !Object.entries(filter).every(([key, val]) => s[key] === val);
      });
      saveDB(data);
      return data.sessions.length < initialLength;
    }
  },

  attendance: {
    find: (filter = {}) => {
      const data = loadDB();
      return data.attendance.filter(a => {
        return Object.entries(filter).every(([key, val]) => a[key] === val);
      });
    },
    findOne: (filter = {}) => {
      const data = loadDB();
      return data.attendance.find(a => {
        return Object.entries(filter).every(([key, val]) => a[key] === val);
      }) || null;
    },
    create: (record) => {
      const data = loadDB();
      const newRecord = { _id: 'a_' + Math.random().toString(36).substr(2, 9), ...record };
      data.attendance.push(newRecord);
      saveDB(data);
      return newRecord;
    },
    updateOne: (filter, update) => {
      const data = loadDB();
      const recordIndex = data.attendance.findIndex(a => {
        return Object.entries(filter).every(([key, val]) => a[key] === val);
      });
      if (recordIndex === -1) return null;
      
      data.attendance[recordIndex] = { ...data.attendance[recordIndex], ...update };
      saveDB(data);
      return data.attendance[recordIndex];
    }
  }
};
