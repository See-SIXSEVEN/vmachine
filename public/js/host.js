/**
 * Host Teacher Dashboard Controller Script
 */

document.addEventListener('DOMContentLoaded', () => {
  const socket = io();

  let roomCode = null;
  let explainSpeed = 'normal'; // 'normal' | 'fast'
  let soundMuted = false;
  let processingQueue = [];
  let isAnimating = false;

  // DOM Elements
  const roomCodeEl = document.getElementById('host-room-code');
  const connectedCountEl = document.getElementById('connected-count');
  const modalCountEl = document.getElementById('modal-students-count');
  const studentsContainer = document.getElementById('students-list-container');
  const joinUrlInput = document.getElementById('join-url-input');
  const qrCanvas = document.getElementById('qrcode-canvas');

  // Educational Step Header Cards
  const stepCardInput = document.getElementById('step-card-input');
  const stepCardCondition = document.getElementById('step-card-condition');
  const stepCardOutput = document.getElementById('step-card-output');

  // Input Monitor
  const inMonMoney = document.getElementById('in-mon-money');
  const inMonMember = document.getElementById('in-mon-member');
  const inMonItem = document.getElementById('in-mon-item');
  const currentGroupLabel = document.getElementById('current-group-label');

  // Vending Machine Display
  const mInsertedMoney = document.getElementById('m-inserted-money');
  const mMemberFlag = document.getElementById('m-member-flag');

  // Trace & Output Elements
  const traceStep1 = document.getElementById('trace-step-1');
  const traceStep2 = document.getElementById('trace-step-2');
  const traceStep3 = document.getElementById('trace-step-3');
  const traceRes1 = document.getElementById('trace-res-1');
  const traceRes2 = document.getElementById('trace-res-2');
  const traceRes3 = document.getElementById('trace-res-3');
  const booleanSummary = document.getElementById('boolean-math-summary');

  const resultCardBox = document.getElementById('result-card-box');
  const outProductVal = document.getElementById('out-product-val');
  const outChangeVal = document.getElementById('out-change-val');
  const outStampVal = document.getElementById('out-stamp-val');
  const outMsgVal = document.getElementById('out-msg-val');

  const recentAttemptsList = document.getElementById('recent-attempts-list');
  const promptText = document.getElementById('prompt-text');

  // Teacher Question Prompts Array
  const TEACHER_PROMPTS = [
    "Input ของกลุ่มนี้ประกอบด้วยอะไรบ้าง?",
    "Condition ไหนมีผลเป็น TRUE? Condition ไหนเป็น FALSE?",
    "ก่อนดู Output นักเรียนคิดว่าจะเกิดอะไรขึ้นกับ Input ชุดนี้?",
    "ถ้าเปลี่ยน Member จาก FALSE เป็น TRUE ผลลัพธ์จะเปลี่ยนอย่างไร?",
    "เงินทอนจัดเป็น Input หรือ Output ของระบบ?",
    "ราคาสินค้า (เช่น น้ำส้ม 15 บาท) เป็น Input หรือ Condition?"
  ];

  // Initialize Socket connection
  socket.emit('host:create-room');

  socket.on('server:room-created', (data) => {
    roomCode = data.roomCode;
    roomCodeEl.textContent = roomCode;

    const joinUrl = `${window.location.origin}/student?room=${roomCode}`;
    joinUrlInput.value = joinUrl;

    generateQRCode(joinUrl);
    updateStudentsList(data.roomState.studentsList || []);
  });

  socket.on('server:student-joined', (data) => {
    updateStudentsList(data.studentsList || []);
    if (window.soundFx) window.soundFx.playClick();
  });

  socket.on('server:student-left', (data) => {
    updateStudentsList(data.studentsList || []);
  });

  socket.on('server:processing-start', (data) => {
    if (window.soundFx) window.soundFx.playProcessing();
  });

  socket.on('server:machine-result', (data) => {
    processingQueue.push(data);
    processNextInQueue();
  });

  socket.on('server:challenge-updated', (data) => {
    const activeBar = document.getElementById('active-challenge-bar');
    const titleEl = document.getElementById('active-challenge-title');
    const descEl = document.getElementById('active-challenge-desc');

    if (data.challenge) {
      titleEl.textContent = data.challenge.title;
      descEl.textContent = data.challenge.description;
      activeBar.style.display = 'flex';
    } else {
      activeBar.style.display = 'none';
    }
  });

  socket.on('server:round-reset', () => {
    resetHostDisplay();
  });

  /**
   * Process incoming submission queue sequentially
   */
  async function processNextInQueue() {
    if (isAnimating || processingQueue.length === 0) return;
    isAnimating = true;

    const data = processingQueue.shift();
    const { groupName, input, result, challengeCompleted, recentAttempts } = data;

    const delayMs = explainSpeed === 'fast' ? 150 : 500;

    // STEP 1: INPUT HIGHLIGHT
    setEduStepActive('input');
    currentGroupLabel.textContent = `กลุ่ม: ${groupName}`;

    inMonMoney.textContent = `${input.money}฿`;
    inMonMember.textContent = input.isMember ? 'TRUE' : 'FALSE';
    inMonItem.textContent = input.productName || input.productId;

    mInsertedMoney.textContent = `${input.money}฿`;
    mMemberFlag.textContent = input.isMember ? 'TRUE' : 'FALSE';

    if (window.VendingAnimations) {
      window.VendingAnimations.setLedState('processing');
      window.VendingAnimations.updateDigitalDisplay(`PROCESSING: ${groupName.toUpperCase()}`);
      window.VendingAnimations.highlightShowcaseProduct(input.productId);
      window.VendingAnimations.clearDispenseSlot();
    }

    await sleep(delayMs);

    // STEP 2: CONDITION EVALUATION & SCANNER
    setEduStepActive('condition');
    resetTraceItems();

    if (window.VendingAnimations) {
      window.VendingAnimations.updateDigitalDisplay('CHECKING CONDITIONS...');
    }

    const trace = result.conditionTrace || [];
    
    // Step 1 check
    if (trace[0]) {
      traceStep1.classList.add('scanned', trace[0].result ? 'pass' : 'fail');
      traceRes1.textContent = trace[0].result ? '✅ TRUE' : '❌ FALSE';
      traceRes1.className = `eval-res ${trace[0].result ? 'true' : 'false'}`;
    }
    await sleep(delayMs);

    // Step 2 check
    if (trace[1]) {
      traceStep2.classList.add('scanned', trace[1].result ? 'pass' : 'fail');
      traceRes2.textContent = trace[1].result ? '✅ TRUE' : '❌ FALSE';
      traceRes2.className = `eval-res ${trace[1].result ? 'true' : 'false'}`;
    }
    await sleep(delayMs);

    // Step 3 check
    if (trace[2]) {
      traceStep3.classList.add('scanned', trace[2].result ? 'pass' : 'fail');
      traceRes3.textContent = trace[2].result ? '✅ TRUE' : '❌ FALSE';
      traceRes3.className = `eval-res ${trace[2].result ? 'true' : 'false'}`;
    }

    booleanSummary.textContent = result.booleanSummary || '';
    await sleep(delayMs);

    // STEP 3: OUTPUT GENERATION & MACHINE DISPENSE
    setEduStepActive('output');

    if (result.success) {
      if (window.VendingAnimations) {
        window.VendingAnimations.setLedState('success');
        window.VendingAnimations.updateDigitalDisplay('PURCHASE SUCCESS');
        window.VendingAnimations.dispenseItem(result.product, true);
      }

      if (window.soundFx) {
        if (result.stamp > 0) window.soundFx.playStamp();
        else window.soundFx.playSuccess();
      }

      resultCardBox.className = 'result-card-box success';
      outProductVal.textContent = `${result.product.icon} ${result.product.name}`;
      outChangeVal.textContent = `${result.change} บาท`;
      outStampVal.textContent = result.stamp > 0 ? `+${result.stamp} ⭐ (สะสมแล้ว)` : '0';
      outMsgVal.textContent = result.message;

    } else {
      if (window.VendingAnimations) {
        window.VendingAnimations.setLedState('error');
        window.VendingAnimations.updateDigitalDisplay('INSUFFICIENT MONEY');
        window.VendingAnimations.dispenseItem(null, false);
      }

      if (window.soundFx) window.soundFx.playError();

      resultCardBox.className = 'result-card-box error';
      outProductVal.textContent = '❌ ไม่จ่ายสินค้า';
      outChangeVal.textContent = '0 บาท';
      outStampVal.textContent = '0';
      outMsgVal.textContent = result.message;
    }

    // Render Recent Attempts Log
    renderRecentAttempts(recentAttempts || []);

    // Rotate Teacher Prompt
    rotateTeacherPrompt();

    // Check challenge completion popup
    if (challengeCompleted) {
      setTimeout(() => {
        alert(`🎉 กลุ่ม "${groupName}" ทำภารกิจ Challenge สำเร็จ!`);
      }, 300);
    }

    await sleep(1500);
    isAnimating = false;
    processNextInQueue();
  }

  // Helper Functions
  function setEduStepActive(stepName) {
    stepCardInput.classList.remove('active');
    stepCardCondition.classList.remove('active');
    stepCardOutput.classList.remove('active');

    if (stepName === 'input') stepCardInput.classList.add('active');
    if (stepName === 'condition') stepCardCondition.classList.add('active');
    if (stepName === 'output') stepCardOutput.classList.add('active');
  }

  function resetTraceItems() {
    [traceStep1, traceStep2, traceStep3].forEach(el => {
      el.className = 'trace-item';
    });
    traceRes1.textContent = '-';
    traceRes2.textContent = '-';
    traceRes3.textContent = '-';
  }

  function resetHostDisplay() {
    setEduStepActive('input');
    currentGroupLabel.textContent = 'รอ Input...';
    inMonMoney.textContent = '-';
    inMonMember.textContent = '-';
    inMonItem.textContent = '-';
    mInsertedMoney.textContent = '0฿';
    mMemberFlag.textContent = 'FALSE';

    resetTraceItems();
    booleanSummary.textContent = 'TRUE AND TRUE AND FALSE => FALSE';

    resultCardBox.className = 'result-card-box';
    outProductVal.textContent = '-';
    outChangeVal.textContent = '-';
    outStampVal.textContent = '-';
    outMsgVal.textContent = 'รอการส่ง Input จากนักเรียน...';

    if (window.VendingAnimations) {
      window.VendingAnimations.setLedState('idle');
      window.VendingAnimations.updateDigitalDisplay('READY FOR INPUT');
      window.VendingAnimations.clearShowcaseHighlight();
      window.VendingAnimations.clearDispenseSlot();
    }
  }

  function updateStudentsList(students) {
    connectedCountEl.textContent = students.length;
    modalCountEl.textContent = students.length;

    if (students.length === 0) {
      studentsContainer.innerHTML = `<div style="color: var(--text-muted); text-align: center;">ยังไม่มีกลุ่มเชื่อมต่อ</div>`;
      return;
    }

    studentsContainer.innerHTML = students.map(s => `
      <div style="background: var(--bg-card); padding: 8px 12px; border-radius: 6px; display: flex; align-items: center; justify-content: space-between;">
        <span style="font-weight: 700; color: var(--text-primary);">● ${escapeHtml(s.groupName)}</span>
        <span style="font-size: 0.75rem; color: var(--text-muted); font-family: var(--font-mono);">${new Date(s.joinedAt).toLocaleTimeString('th-TH')}</span>
      </div>
    `).join('');
  }

  function renderRecentAttempts(attempts) {
    if (!attempts || attempts.length === 0) return;

    recentAttemptsList.innerHTML = attempts.map(att => `
      <div style="background: #080d18; border: 1px solid var(--border-color); padding: 6px 10px; border-radius: 4px; font-size: 0.78rem; display: flex; align-items: center; justify-content: space-between;">
        <span><strong>${escapeHtml(att.groupName)}</strong>: ${att.input.money}฿ | ${att.input.isMember ? 'MEMBER' : 'NON-MEMBER'} | ${att.input.productId}</span>
        <span style="color: ${att.result.success ? 'var(--success)' : 'var(--danger)'}; font-weight: 700;">${att.result.success ? 'SUCCESS' : 'INSUFFICIENT'}</span>
      </div>
    `).join('');
  }

  function rotateTeacherPrompt() {
    const idx = Math.floor(Math.random() * TEACHER_PROMPTS.length);
    promptText.textContent = `"${TEACHER_PROMPTS[idx]}"`;
  }

  function generateQRCode(url) {
    if (typeof QRCode !== 'undefined' && qrCanvas) {
      QRCode.toCanvas(qrCanvas, url, { width: 220, margin: 2 }, (error) => {
        if (error) console.error('QR Code error:', error);
      });
    }
  }

  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // Modals & Controls Binding
  setupModal('btn-show-qr', 'qr-modal', 'btn-close-qr');
  setupModal('btn-students-list', 'students-modal', 'btn-close-students');
  setupModal('btn-challenge-mode', 'challenge-modal', 'btn-close-challenge');
  setupModal('btn-demo-mode', 'demo-modal', 'btn-close-demo');

  document.getElementById('btn-copy-link').addEventListener('click', () => {
    navigator.clipboard.writeText(joinUrlInput.value);
    alert('คัดลอกลิงก์เข้าร่วมห้องเรียนเรียบร้อยแล้ว!');
  });

  document.getElementById('btn-toggle-sound').addEventListener('click', (e) => {
    if (window.soundFx) {
      const isMuted = window.soundFx.toggleMute();
      e.target.textContent = isMuted ? '🔇 เสียง OFF' : '🔊 เสียง ON';
    }
  });

  document.getElementById('btn-speed-toggle').addEventListener('click', (e) => {
    explainSpeed = explainSpeed === 'normal' ? 'fast' : 'normal';
    e.target.textContent = explainSpeed === 'fast' ? '⚡ Speed: เร็ว' : '⚡ Speed: ปกติ';
  });

  document.getElementById('btn-reset-round').addEventListener('click', () => {
    socket.emit('host:reset-round', { roomCode });
  });

  document.getElementById('btn-fullscreen').addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  });

  // Challenge Selection
  document.querySelectorAll('.challenge-opt-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const cid = btn.dataset.challengeId;
      socket.emit('host:set-challenge', { roomCode, challengeId: cid });
      closeModal('challenge-modal');
    });
  });

  document.getElementById('btn-clear-challenge').addEventListener('click', () => {
    socket.emit('host:set-challenge', { roomCode, challengeId: null });
  });

  // Demo Presets Selection
  document.querySelectorAll('.demo-preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const did = btn.dataset.demoId;
      socket.emit('host:trigger-demo', { roomCode, demoPresetId: did });
      closeModal('demo-modal');
    });
  });

  function setupModal(btnId, modalId, closeBtnId) {
    const btn = document.getElementById(btnId);
    const modal = document.getElementById(modalId);
    const closeBtn = document.getElementById(closeBtnId);

    if (btn && modal && closeBtn) {
      btn.addEventListener('click', () => {
        if (window.soundFx) window.soundFx.playClick();
        modal.classList.add('active');
      });

      closeBtn.addEventListener('click', () => {
        if (window.soundFx) window.soundFx.playClick();
        modal.classList.remove('active');
      });

      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('active');
      });
    }
  }

  function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.remove('active');
  }
});
