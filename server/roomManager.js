/**
 * Room Manager
 * Manages classroom sessions, connected student groups, submission queues, and challenge states.
 */

const { processVendingInput } = require('./vendingLogic');

const rooms = new Map();

const PREDEFINED_CHALLENGES = [
  {
    id: 'ch-1',
    title: 'Challenge 01: ชามุกสะสมแสตมป์',
    description: 'ทำอย่างไรให้ตู้จ่าย "ชามุก + แสตมป์สะสม 1 ดวง"',
    targetHint: 'วิเคราะห์ Condition ของชามุก และ เงื่อนไขสมาชิก',
    check: (result) => result.product?.id === 'bubble-tea' && result.success && result.stamp === 1
  },
  {
    id: 'ch-2',
    title: 'Challenge 02: น้ำส้มเงินทอน',
    description: 'ซื้อ "น้ำส้ม" และให้ได้เงินทอน 5 บาท',
    targetHint: 'ตรวจสอบราคาน้ำส้ม (15฿) และคำนวณเงินใส่',
    check: (result) => result.product?.id === 'orange-juice' && result.success && result.change === 5
  },
  {
    id: 'ch-3',
    title: 'Challenge 03: เงินไม่เพียงพอ',
    description: 'ทำให้เครื่องขึ้น "จำนวนเงินไม่เพียงพอ" เมื่อเลือกกาแฟ',
    targetHint: 'ราคากาแฟ 25฿ ต้องใส่เงินเท่าไรจึงจะไม่พอ?',
    check: (result) => result.product?.id === 'coffee' && !result.success
  },
  {
    id: 'ch-4',
    title: 'Challenge 04: ชามุกไม่มีแสตมป์',
    description: 'ซื้อ "ชามุก" สำเร็จ แต่ไม่ได้รับแสตมป์สะสม',
    targetHint: 'ต้องกำหนดค่า Member อย่างไรเพื่อไม่ให้เกิดโบนัสแสตมป์?',
    check: (result) => result.product?.id === 'bubble-tea' && result.success && result.stamp === 0
  }
];

/**
 * Generate a clear 4-character room code excluding ambiguous characters
 */
function generateRoomCode() {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = '';
  do {
    code = '';
    for (let i = 0; i < 4; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
  } while (rooms.has(code));
  return code;
}

/**
 * Create a new room for a teacher host
 */
function createRoom(hostSocketId) {
  const roomCode = generateRoomCode();
  const room = {
    roomCode,
    hostSocketId,
    hostConnected: true,
    students: new Map(), // socketId -> { id, groupName, joinedAt }
    currentChallenge: null,
    recentAttempts: [],
    settings: {
      sound: true,
      explainSpeed: 'normal' // 'normal' | 'fast'
    },
    queue: [],
    isProcessing: false,
    createdAt: new Date()
  };

  rooms.set(roomCode, room);
  return room;
}

/**
 * Get room by room code
 */
function getRoom(roomCode) {
  if (!roomCode) return null;
  return rooms.get(roomCode.toString().toUpperCase().trim()) || null;
}

/**
 * Register student joining room
 */
function addStudentToRoom(roomCode, socketId, groupName) {
  const room = getRoom(roomCode);
  if (!room) {
    return { success: false, error: 'ไม่พบห้องเรียนนี้ กรุณาตรวจสอบ Room Code อีกครั้ง' };
  }

  const cleanName = String(groupName || '').trim().substring(0, 30);
  if (!cleanName) {
    return { success: false, error: 'กรุณากรอกชื่อกลุ่ม' };
  }

  const studentData = {
    id: socketId,
    groupName: cleanName,
    joinedAt: new Date()
  };

  room.students.set(socketId, studentData);

  return {
    success: true,
    roomCode: room.roomCode,
    student: studentData,
    studentsCount: room.students.size,
    currentChallenge: room.currentChallenge
  };
}

/**
 * Remove student on disconnect
 */
function removeStudent(socketId) {
  for (const [code, room] of rooms.entries()) {
    if (room.students.has(socketId)) {
      const student = room.students.get(socketId);
      room.students.delete(socketId);
      return { roomCode: code, student, remainingCount: room.students.size };
    }
  }
  return null;
}

/**
 * Add attempt result to room history log (keeps last 10)
 */
function addRecentAttempt(room, attemptData) {
  room.recentAttempts.unshift(attemptData);
  if (room.recentAttempts.length > 10) {
    room.recentAttempts.pop();
  }
}

/**
 * Format room state payload for Host Dashboard
 */
function getRoomStateForHost(room) {
  if (!room) return null;
  return {
    roomCode: room.roomCode,
    hostConnected: room.hostConnected,
    studentsCount: room.students.size,
    studentsList: Array.from(room.students.values()),
    currentChallenge: room.currentChallenge,
    recentAttempts: room.recentAttempts,
    settings: room.settings
  };
}

module.exports = {
  PREDEFINED_CHALLENGES,
  createRoom,
  getRoom,
  addStudentToRoom,
  removeStudent,
  addRecentAttempt,
  getRoomStateForHost
};
