/**
 * Student Controller Client Script
 */

document.addEventListener('DOMContentLoaded', () => {
  const socket = io();

  // Parse parameters from URL query string or sessionStorage
  const urlParams = new URLSearchParams(window.location.search);
  let roomCode = urlParams.get('room') || sessionStorage.getItem('vm_roomCode') || '';
  let groupName = urlParams.get('group') || sessionStorage.getItem('vm_groupName') || '';

  roomCode = roomCode.trim().toUpperCase();
  groupName = groupName.trim();

  // Redirect to landing page if room code or group name missing
  if (!roomCode || !groupName) {
    alert('กรุณากรอกรหัสห้องเรียนและชื่อกลุ่มเพื่อเข้าร่วม');
    window.location.href = '/';
    return;
  }

  // Save to session storage
  sessionStorage.setItem('vm_roomCode', roomCode);
  sessionStorage.setItem('vm_groupName', groupName);

  // DOM Elements
  const stGroupName = document.getElementById('st-group-name');
  const stRoomCode = document.getElementById('st-room-code');
  const stSocketStatus = document.getElementById('st-socket-status');
  const stChallengeBanner = document.getElementById('st-challenge-banner');
  const stChallengeText = document.getElementById('st-challenge-text');

  // Input Controls
  const moneyBtns = document.querySelectorAll('.money-btn');
  const memberToggle = document.getElementById('member-toggle');
  const memberBooleanBadge = document.getElementById('member-boolean-badge');
  const prodCards = document.querySelectorAll('.student-prod-card');

  // Input Preview
  const pvMoney = document.getElementById('pv-money');
  const pvMember = document.getElementById('pv-member');
  const pvProduct = document.getElementById('pv-product');

  const btnSendInput = document.getElementById('btn-send-input');

  // Result Feedback Drawer
  const studentResultCard = document.getElementById('student-result-card');
  const stResBadge = document.getElementById('st-res-badge');
  const stResIcon = document.getElementById('st-res-icon');
  const stResName = document.getElementById('st-res-name');
  const stResChange = document.getElementById('st-res-change');
  const stResMsg = document.getElementById('st-res-msg');

  // Active Input State
  let selectedMoney = 15;
  let selectedMember = false;
  let selectedProductId = 'orange-juice';

  const PRODUCT_NAMES = {
    'orange-juice': 'น้ำส้ม',
    'bubble-tea': 'ชามุก',
    'coffee': 'กาแฟ'
  };

  stGroupName.textContent = `กลุ่ม: ${groupName}`;
  stRoomCode.textContent = roomCode;

  // Socket Connection Handlers
  socket.emit('student:join-room', { roomCode, groupName });

  socket.on('student:join-response', (res) => {
    if (!res.success) {
      alert(res.error || 'ไม่สามารถเข้าร่วมห้องเรียนได้');
      window.location.href = '/';
      return;
    }

    if (res.currentChallenge) {
      renderChallenge(res.currentChallenge);
    }
  });

  socket.on('server:challenge-updated', (data) => {
    renderChallenge(data.challenge);
  });

  socket.on('student:result', (data) => {
    const { result, challengeCompleted } = data;
    renderResult(result, challengeCompleted);
  });

  socket.on('disconnect', () => {
    stSocketStatus.className = 'status-pill reconnecting';
    stSocketStatus.textContent = '🟠 กำลังเชื่อมต่อใหม่...';
  });

  socket.on('connect', () => {
    stSocketStatus.className = 'status-pill connected';
    stSocketStatus.textContent = '🟢 Connected';
    socket.emit('student:join-room', { roomCode, groupName });
  });

  // Money Preset selection
  moneyBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      if (window.soundFx) window.soundFx.playClick();
      moneyBtns.forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedMoney = Number(btn.dataset.money);
      updatePreview();
    });
  });

  // Member Toggle selection
  memberToggle.addEventListener('change', (e) => {
    if (window.soundFx) window.soundFx.playClick();
    selectedMember = e.target.checked;
    if (selectedMember) {
      memberBooleanBadge.textContent = 'TRUE';
      memberBooleanBadge.className = 'boolean-badge true';
    } else {
      memberBooleanBadge.textContent = 'FALSE';
      memberBooleanBadge.className = 'boolean-badge false';
    }
    updatePreview();
  });

  // Product Card selection
  prodCards.forEach(card => {
    card.addEventListener('click', () => {
      if (window.soundFx) window.soundFx.playClick();
      prodCards.forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      selectedProductId = card.dataset.productId;
      updatePreview();
    });
  });

  // Update Preview Box
  function updatePreview() {
    pvMoney.textContent = `${selectedMoney} บาท`;
    pvMember.textContent = selectedMember ? 'TRUE' : 'FALSE';
    pvMember.style.color = selectedMember ? 'var(--success)' : 'var(--danger)';
    pvProduct.textContent = PRODUCT_NAMES[selectedProductId] || selectedProductId;
  }

  // Send Input Form Handler
  btnSendInput.addEventListener('click', () => {
    if (window.soundFx) window.soundFx.playCoin();

    // Lock button temporarily to prevent double submission
    btnSendInput.disabled = true;
    btnSendInput.textContent = '⏳ กำลังส่ง INPUT ไปที่ตู้...';

    // Submit raw input to server
    socket.emit('student:submit-input', {
      roomCode,
      groupName,
      money: selectedMoney,
      isMember: selectedMember,
      productId: selectedProductId
    });

    // Cooldown lock
    setTimeout(() => {
      btnSendInput.disabled = false;
      btnSendInput.textContent = '🚀 ส่ง INPUT ไปที่ตู้ขายสินค้า';
    }, 2500);
  });

  // Render Result Feedback Card
  function renderResult(result, challengeCompleted) {
    studentResultCard.classList.add('active');

    if (result.success) {
      stResBadge.textContent = 'SUCCESS';
      stResBadge.className = 'badge badge-success';
      stResIcon.textContent = result.product.icon;
      stResName.textContent = result.product.name;
      stResChange.textContent = result.change;
      stResMsg.textContent = result.message;

      if (window.soundFx) {
        if (result.stamp > 0) window.soundFx.playStamp();
        else window.soundFx.playSuccess();
      }
    } else {
      stResBadge.textContent = 'FAILED';
      stResBadge.className = 'badge badge-danger';
      stResIcon.textContent = '❌';
      stResName.textContent = 'ไม่จ่ายสินค้า';
      stResChange.textContent = '0';
      stResMsg.textContent = result.message;

      if (window.soundFx) window.soundFx.playError();
    }

    if (challengeCompleted) {
      setTimeout(() => {
        alert('🎉 ยินดีด้วย! กลุ่มของคุณทำภารกิจ Challenge สำเร็จแล้ว!');
      }, 200);
    }
  }

  function renderChallenge(challenge) {
    if (challenge) {
      stChallengeText.textContent = `${challenge.title}: ${challenge.description}`;
      stChallengeBanner.style.display = 'block';
    } else {
      stChallengeBanner.style.display = 'none';
    }
  }

  // Initial preview update
  updatePreview();
});
