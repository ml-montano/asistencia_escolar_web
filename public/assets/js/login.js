const form = document.getElementById('loginForm');
const errorBox = document.getElementById('loginError');
const loginBtn = document.getElementById('loginBtn');
const password = document.getElementById('password');

document.getElementById('togglePassword').addEventListener('click', (event) => {
  const showing = password.type === 'text';
  password.type = showing ? 'password' : 'text';
  event.currentTarget.textContent = showing ? 'Ver' : 'Ocultar';
});

(async () => {
  try {
    const res = await fetch('/api/session', { cache: 'no-store' });
    if (res.ok) location.replace('/app');
  } catch {}
})();

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  errorBox.textContent = '';
  loginBtn.disabled = true;
  loginBtn.textContent = 'Validando...';
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: document.getElementById('username').value.trim(),
        password: password.value
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'No se pudo iniciar sesión.');
    location.replace('/app');
  } catch (error) {
    errorBox.textContent = error.message;
  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = 'Iniciar sesión';
  }
});
