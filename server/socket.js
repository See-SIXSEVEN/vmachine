/**
 * Socket.IO Handler
 * Orchestrates real-time communication between Host Teacher Dashboard and Student Controllers.
 */

const { processVendingInput } = require('./vendingLogic');
const {
  PREDEFINED_CHALLENGES,
  createRoom,
  getRoom,
  addStudentToRoom,
  removeStudent,
  addRecentAttempt,
  getRoomStateForHost
} = require('./roomManager');

function setupSocketIO(io) {
  io.on('connection', (socket) => {
    // console.log(`[Socket] Connected: ${socket.id}`);

    /**
     * HOST EVENTS
     */
    socket.on('host:create-room', () => {
      const room = createRoom(socket.id);
      socket.join(room.roomCode);
      socket.emit('server:room-created', {
        success: true,
        roomCode: room.roomCode,
        roomState: getRoomStateForHost(room)
      });
      console.log(`[Host] Created room: ${room.roomCode}`);
    });

    socket.on('host:reconnect-room', ({ roomCode }) => {
      const room = getRoom(roomCode);
      if (room) {
        room.hostSocketId = socket.id;
        room.hostConnected = true;
        socket.join(room.roomCode);
        socket.emit('server:room-state', getRoomStateForHost(room));
      } else {
        socket.emit('server:error', { message: 'ไม่พบห้องเรียนเดิม' });
      }
    });

    socket.on('host:set-challenge', ({ roomCode, challengeId }) => {
      const room = getRoom(roomCode);
      if (!room) return;

      const challenge = PREDEFINED_CHALLENGES.find((c) => c.id === challengeId) || null;
      room.currentChallenge = challenge
        ? { id: challenge.id, title: challenge.title, description: challenge.description, targetHint: challenge.targetHint }
        : null;

      io.to(room.roomCode).emit('server:challenge-updated', {
        challenge: room.currentChallenge
      });
    });

    socket.on('host:reset-round', ({ roomCode }) => {
      const room = getRoom(roomCode);
      if (!room) return;

      io.to(room.roomCode).emit('server:round-reset');
    });

    socket.on('host:trigger-demo', ({ roomCode, demoPresetId }) => {
      const room = getRoom(roomCode);
      if (!room) return;

      let demoInput = null;
      switch (demoPresetId) {
        case 'demo-1': // Orange Juice Success
          demoInput = { money: 15, isMember: false, productId: 'orange-juice' };
          break;
        case 'demo-2': // Bubble Tea + Stamp
          demoInput = { money: 20, isMember: true, productId: 'bubble-tea' };
          break;
        case 'demo-3': // Bubble Tea No Stamp
          demoInput = { money: 20, isMember: false, productId: 'bubble-tea' };
          break;
        case 'demo-4': // Insufficient Money Coffee
          demoInput = { money: 15, isMember: false, productId: 'coffee' };
          break;
        default:
          demoInput = { money: 20, isMember: true, productId: 'bubble-tea' };
      }

      const demoGroupName = 'สาธิต (Demo Group)';
      const result = processVendingInput(demoInput);

      let challengeCompleted = false;
      if (room.currentChallenge) {
        const challengeDef = PREDEFINED_CHALLENGES.find((c) => c.id === room.currentChallenge.id);
        if (challengeDef && challengeDef.check(result)) {
          challengeCompleted = true;
        }
      }

      const attemptRecord = {
        groupName: demoGroupName,
        input: demoInput,
        result,
        challengeCompleted,
        timestamp: new Date().toLocaleTimeString('th-TH')
      };

      addRecentAttempt(room, attemptRecord);

      // Emit processing sequence to Host
      socket.emit('server:processing-start', {
        groupName: demoGroupName,
        input: demoInput
      });

      socket.emit('server:machine-result', {
        groupName: demoGroupName,
        input: demoInput,
        result,
        challengeCompleted,
        currentChallenge: room.currentChallenge,
        recentAttempts: room.recentAttempts
      });
    });

    /**
     * STUDENT EVENTS
     */
    socket.on('student:join-room', ({ roomCode, groupName }) => {
      const joinResult = addStudentToRoom(roomCode, socket.id, groupName);

      if (!joinResult.success) {
        socket.emit('student:join-response', {
          success: false,
          error: joinResult.error
        });
        return;
      }

      socket.join(joinResult.roomCode);

      socket.emit('student:join-response', {
        success: true,
        roomCode: joinResult.roomCode,
        student: joinResult.student,
        currentChallenge: joinResult.currentChallenge
      });

      const room = getRoom(joinResult.roomCode);
      if (room) {
        io.to(room.roomCode).emit('server:student-joined', {
          student: joinResult.student,
          studentsCount: room.students.size,
          studentsList: Array.from(room.students.values())
        });
      }
      console.log(`[Student] ${joinResult.student.groupName} joined room ${joinResult.roomCode}`);
    });

    socket.on('student:submit-input', ({ roomCode, groupName, money, isMember, productId }) => {
      const room = getRoom(roomCode);
      if (!room) {
        socket.emit('server:error', { message: 'ไม่พบห้องเรียนนี้' });
        return;
      }

      const rawInput = { money, isMember, productId };
      const result = processVendingInput(rawInput);

      let challengeCompleted = false;
      if (room.currentChallenge) {
        const challengeDef = PREDEFINED_CHALLENGES.find((c) => c.id === room.currentChallenge.id);
        if (challengeDef && challengeDef.check(result)) {
          challengeCompleted = true;
        }
      }

      const cleanGroupName = String(groupName || 'นักเรียน').trim();
      const attemptRecord = {
        groupName: cleanGroupName,
        input: rawInput,
        result,
        challengeCompleted,
        timestamp: new Date().toLocaleTimeString('th-TH')
      };

      addRecentAttempt(room, attemptRecord);

      // Notify Host and Student that processing has started
      io.to(room.roomCode).emit('server:processing-start', {
        groupName: cleanGroupName,
        input: rawInput
      });

      // Broadcast machine result to host
      io.to(room.roomCode).emit('server:machine-result', {
        groupName: cleanGroupName,
        input: rawInput,
        result,
        challengeCompleted,
        currentChallenge: room.currentChallenge,
        recentAttempts: room.recentAttempts
      });

      // Send result back to submitting student device
      socket.emit('student:result', {
        result,
        challengeCompleted,
        currentChallenge: room.currentChallenge
      });
    });

    /**
     * DISCONNECT EVENT
     */
    socket.on('disconnect', () => {
      const removed = removeStudent(socket.id);
      if (removed) {
        const room = getRoom(removed.roomCode);
        if (room) {
          io.to(room.roomCode).emit('server:student-left', {
            student: removed.student,
            studentsCount: room.students.size,
            studentsList: Array.from(room.students.values())
          });
        }
      }
    });
  });
}

module.exports = setupSocketIO;
