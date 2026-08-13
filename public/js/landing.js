/**
 * Landing Page JavaScript Handler
 */

document.addEventListener('DOMContentLoaded', () => {
  const btnOpenHost = document.getElementById('btn-open-host');
  const btnOpenStudentModal = document.getElementById('btn-open-student-modal');
  const btnCloseModal = document.getElementById('btn-close-modal');
  const joinModal = document.getElementById('join-modal');
  const joinForm = document.getElementById('join-form');
  const roomInput = document.getElementById('room-code-input');
  const groupInput = document.getElementById('group-name-input');
  const joinError = document.getElementById('join-error');

  // Teacher Host button -> Go to /host
  btnOpenHost.addEventListener('click', () => {
    if (window.soundFx) window.soundFx.playClick();
    window.location.href = '/host';
  });

  // Student modal toggles
  btnOpenStudentModal.addEventListener('click', () => {
    if (window.soundFx) window.soundFx.playClick();
    joinModal.classList.add('active');
    roomInput.focus();
  });

  btnCloseModal.addEventListener('click', () => {
    if (window.soundFx) window.soundFx.playClick();
    joinModal.classList.remove('active');
  });

  joinModal.addEventListener('click', (e) => {
    if (e.target === joinModal) {
      joinModal.classList.remove('active');
    }
  });

  // Auto uppercase room code
  roomInput.addEventListener('input', () => {
    roomInput.value = roomInput.value.toUpperCase();
    joinError.classList.remove('active');
  });

  // Form submit
  joinForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (window.soundFx) window.soundFx.playClick();

    const roomCode = roomInput.value.trim().toUpperCase();
    const groupName = groupInput.value.trim();

    if (!roomCode || roomCode.length < 4) {
      showError('กรุณากรอก Room Code 4 ตัวอักษร');
      return;
    }

    if (!groupName) {
      showError('กรุณากรอกชื่อกลุ่ม');
      return;
    }

    // Save to sessionStorage and navigate
    sessionStorage.setItem('vm_roomCode', roomCode);
    sessionStorage.setItem('vm_groupName', groupName);

    window.location.href = `/student?room=${encodeURIComponent(roomCode)}&group=${encodeURIComponent(groupName)}`;
  });

  function showError(msg) {
    joinError.textContent = msg;
    joinError.classList.add('active');
    if (window.soundFx) window.soundFx.playError();
  }
});
