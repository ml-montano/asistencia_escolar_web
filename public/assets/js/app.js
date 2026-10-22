const $ = (id) => document.getElementById(id);
const state = {
  user: null,
  csrf: '',
  selectedStudent: null,
  selectedChildId: null,
  roles: [],
  users: [],
  students: [],
  toastTimer: null
};

function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function initials(first = '', last = '') {
  return `${String(first).trim()[0] || ''}${String(last).trim()[0] || ''}`.toUpperCase() || 'U';
}

function parseDbDate(value) {
  if (!value) return null;
  const normalized = String(value).includes('T') ? String(value) : String(value).replace(' ', 'T');
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

function localDate(value) {
  const d = parseDbDate(value);
  return d ? new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(d) : '-';
}

function localTime(value) {
  const d = parseDbDate(value);
  return d ? new Intl.DateTimeFormat('es-PE', { hour: '2-digit', minute: '2-digit' }).format(d) : '-';
}

function localDateTime(value) {
  const d = parseDbDate(value);
  return d ? new Intl.DateTimeFormat('es-PE', { dateStyle: 'short', timeStyle: 'short' }).format(d) : '-';
}

function toast(message, type = 'success') {
  const box = $('toast');
  clearTimeout(state.toastTimer);
  box.textContent = message;
  box.className = `toast show ${type}`;
  state.toastTimer = setTimeout(() => box.className = 'toast', 3200);
}

async function api(url, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
  if (state.csrf && options.method && !['GET', 'HEAD'].includes(options.method.toUpperCase())) headers['X-CSRF-Token'] = state.csrf;
  const res = await fetch(url, { ...options, headers, cache: 'no-store' });
  const text = await res.text();
  let data = {};
  if (text) {
    try { data = JSON.parse(text); } catch { data = { error: text }; }
  }
  if (res.status === 401) {
    location.replace('/');
    throw new Error(data.error || 'Sesión finalizada.');
  }
  if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
  return data;
}

const NAV = {
  ADMIN: [
    ['General', 'dashboard', '⌂', 'Inicio'],
    ['Asistencia', 'attendance-register', '✓', 'Registrar asistencia'],
    ['Asistencia', 'attendance-history', '≡', 'Historial general'],
    ['Administración', 'admin-users', '♙', 'Usuarios y roles'],
    ['Administración', 'admin-students', '◎', 'Estudiantes'],
    ['Administración', 'admin-links', '↔', 'Vínculos familiares'],
    ['Administración', 'admin-audit', '◫', 'Auditoría'],
    ['Cuenta', 'profile', '⚙', 'Mi cuenta']
  ],
  AUXILIAR: [
    ['General', 'dashboard', '⌂', 'Inicio'],
    ['Asistencia', 'attendance-register', '✓', 'Registrar asistencia'],
    ['Asistencia', 'attendance-history', '≡', 'Historial general'],
    ['Cuenta', 'profile', '⚙', 'Mi cuenta']
  ],
  PADRE: [
    ['General', 'dashboard', '⌂', 'Inicio'],
    ['Familia', 'parent-children', '♙', 'Mis hijos'],
    ['Familia', 'parent-notifications', '◉', 'Notificaciones'],
    ['Cuenta', 'profile', '⚙', 'Mi cuenta']
  ]
};

const VIEW_META = {
  dashboard: ['Panel', 'Inicio'],
  'parent-children': ['Padre / Apoderado', 'Mis hijos'],
  'parent-notifications': ['Padre / Apoderado', 'Notificaciones'],
  'attendance-register': ['Asistencia', 'Registrar asistencia'],
  'attendance-history': ['Asistencia', 'Historial general'],
  'admin-users': ['Administración', 'Usuarios y roles'],
  'admin-students': ['Administración', 'Estudiantes'],
  'admin-links': ['Administración', 'Vínculos familiares'],
  'admin-audit': ['Administración', 'Auditoría'],
  profile: ['Cuenta', 'Mi perfil']
};

function buildNav() {
  const items = NAV[state.user.role_code] || [];
  let currentGroup = '';
  $('nav').innerHTML = items.map(([group, view, icon, label]) => {
    const groupHtml = group !== currentGroup ? `<div class="nav-label">${esc(group)}</div>` : '';
    currentGroup = group;
    return `${groupHtml}<button class="nav-btn" type="button" data-view="${view}"><span class="nav-icon">${icon}</span>${esc(label)}</button>`;
  }).join('');
  $('nav').querySelectorAll('[data-view]').forEach(btn => btn.addEventListener('click', () => navigate(btn.dataset.view)));
}

async function navigate(view) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(v => v.classList.toggle('active', v.dataset.view === view));
  const target = $(`view-${view}`);
  if (!target) return;
  target.classList.add('active');
  const [eyebrow, title] = VIEW_META[view] || ['Panel', 'Sistema'];
  $('pageEyebrow').textContent = eyebrow;
  $('pageTitle').textContent = title;
  $('sidebar').classList.remove('open');

  try {
    if (view === 'dashboard') await loadDashboard();
    if (view === 'parent-children') await loadChildren();
    if (view === 'parent-notifications') await loadNotifications();
    if (view === 'attendance-register') await searchStudents();
    if (view === 'attendance-history') await loadHistory();
    if (view === 'admin-users') await loadUsers();
    if (view === 'admin-students') await loadAdminStudents();
    if (view === 'admin-links') await loadLinks();
    if (view === 'admin-audit') await loadAudit();
    if (view === 'profile') fillProfile();
  } catch (error) {
    toast(error.message, 'error');
  }
}

function roleLabel(code) {
  return ({ ADMIN: 'Administración', AUXILIAR: 'Auxiliar', PADRE: 'Padre / Apoderado' })[code] || code;
}

function statCard(icon, value, label) {
  return `<article class="stat-card"><div class="stat-top"><span>${esc(label)}</span><span class="stat-icon">${icon}</span></div><strong>${esc(value)}</strong><span>Total registrado</span></article>`;
}

async function loadDashboard() {
  const data = await api('/api/dashboard');
  const s = data.stats;
  const first = state.user.first_name;
  $('welcomeTitle').textContent = `Hola, ${first}`;
  const role = state.user.role_code;
  $('welcomeText').textContent = role === 'PADRE'
    ? 'Consulta la asistencia y los avisos de los estudiantes vinculados a tu cuenta.'
    : role === 'AUXILIAR'
      ? 'Registra entradas y salidas y consulta la actividad escolar del día.'
      : 'Supervisa estudiantes, usuarios, vínculos y el movimiento de asistencia.';

  if (role === 'ADMIN') {
    $('statsGrid').innerHTML = [
      statCard('◎', s.students, 'Estudiantes activos'),
      statCard('♙', s.parents, 'Padres activos'),
      statCard('✓', s.attendanceToday, 'Registros hoy'),
      statCard('↔', s.links, 'Vínculos familiares')
    ].join('');
    $('quickActions').innerHTML = quickButton('attendance-register', 'Registrar asistencia', 'Ingreso o salida de estudiante') + quickButton('admin-users', 'Gestionar usuarios', 'Roles y accesos') + quickButton('admin-students', 'Gestionar estudiantes', 'Datos académicos') + quickButton('admin-audit', 'Ver auditoría', 'Trazabilidad del sistema');
  } else if (role === 'AUXILIAR') {
    $('statsGrid').innerHTML = [
      statCard('◎', s.students, 'Estudiantes activos'),
      statCard('✓', s.attendanceToday, 'Registros hoy'),
      statCard('→', s.entriesToday, 'Entradas hoy'),
      statCard('←', s.exitsToday, 'Salidas hoy')
    ].join('');
    $('quickActions').innerHTML = quickButton('attendance-register', 'Registrar asistencia', 'Buscar estudiante y marcar movimiento') + quickButton('attendance-history', 'Consultar historial', 'Filtrar registros anteriores') + quickButton('profile', 'Mi cuenta', 'Contacto y contraseña');
  } else {
    $('statsGrid').innerHTML = [
      statCard('♙', s.children, 'Hijos vinculados'),
      statCard('✓', s.attendanceToday, 'Registros hoy'),
      statCard('◉', s.unreadNotifications, 'Avisos sin leer')
    ].join('');
    $('quickActions').innerHTML = quickButton('parent-children', 'Ver mis hijos', 'Historial por estudiante') + quickButton('parent-notifications', 'Ver notificaciones', 'Entradas y salidas recientes') + quickButton('profile', 'Mi cuenta', 'Contacto y contraseña');
  }
  bindQuickActions();
}

function quickButton(view, title, desc) {
  return `<button class="quick-action" type="button" data-quick="${view}"><strong>${esc(title)}</strong><span>${esc(desc)}</span></button>`;
}
function bindQuickActions() {
  $('quickActions').querySelectorAll('[data-quick]').forEach(b => b.addEventListener('click', () => navigate(b.dataset.quick)));
}

async function loadChildren() {
  const data = await api('/api/parent/children');
  const children = data.children;
  $('childrenGrid').innerHTML = children.length ? children.map(s => `
    <article class="child-card ${state.selectedChildId === s.id ? 'selected' : ''}" data-child="${s.id}">
      <div class="child-card-top"><div class="avatar">${initials(s.first_name, s.last_name)}</div><div><strong>${esc(s.first_name)} ${esc(s.last_name)}</strong><div class="muted small-text">DNI ${esc(s.dni)}</div></div></div>
      <p>${esc(s.level || 'Sin nivel')} · ${esc(s.grade || 'Sin grado')} · Sección ${esc(s.section || '-')} · ${esc(s.relationship || 'Apoderado')}</p>
    </article>`).join('') : '<div class="empty-state"><div class="empty-icon">♙</div><h3>Sin estudiantes vinculados</h3><p>Administración debe asignar un estudiante a esta cuenta.</p></div>';
  $('childrenGrid').querySelectorAll('[data-child]').forEach(card => card.addEventListener('click', async () => {
    state.selectedChildId = Number(card.dataset.child);
    document.querySelectorAll('.child-card').forEach(x => x.classList.toggle('selected', Number(x.dataset.child) === state.selectedChildId));
    const child = children.find(x => x.id === state.selectedChildId);
    $('childHistoryTitle').textContent = `Historial de ${child.first_name} ${child.last_name}`;
    await loadParentAttendance();
  }));
  if (!state.selectedChildId && children.length) {
    state.selectedChildId = children[0].id;
    $('childrenGrid').querySelector(`[data-child="${state.selectedChildId}"]`)?.classList.add('selected');
    $('childHistoryTitle').textContent = `Historial de ${children[0].first_name} ${children[0].last_name}`;
    await loadParentAttendance();
  }
}

async function loadParentAttendance() {
  if (!state.selectedChildId) return;
  const qs = new URLSearchParams({ studentId: state.selectedChildId });
  if ($('parentTypeFilter').value) qs.set('type', $('parentTypeFilter').value);
  if ($('parentFrom').value) qs.set('dateFrom', $('parentFrom').value);
  if ($('parentTo').value) qs.set('dateTo', $('parentTo').value);
  const data = await api(`/api/parent/attendance?${qs}`);
  $('parentHistoryBody').innerHTML = data.attendance.length ? data.attendance.map(a => `
    <tr><td>${localDate(a.registered_at)}</td><td>${localTime(a.registered_at)}</td><td>${attendanceBadge(a.type)}</td><td>${esc(a.grade || '-')} ${esc(a.section || '')}</td><td>${esc(a.registered_by_name)}</td><td>${esc(a.notes || '-')}</td></tr>
  `).join('') : '<tr><td colspan="6" class="empty">No hay registros con los filtros seleccionados.</td></tr>';
}

async function loadNotifications() {
  const data = await api('/api/parent/notifications');
  $('notificationList').innerHTML = data.notifications.length ? data.notifications.map(n => `
    <article class="notification ${n.is_read ? '' : 'unread'}">
      <div><strong>${esc(n.title)} · ${esc(n.first_name)} ${esc(n.last_name)}</strong><p>${esc(n.message)}</p><time>${localDateTime(n.created_at)}</time></div>
      ${n.is_read ? '<span class="badge neutral">Leído</span>' : `<button class="btn secondary small" type="button" data-read="${n.id}">Marcar leído</button>`}
    </article>`).join('') : '<div class="empty-state"><div class="empty-icon">◉</div><h3>Sin notificaciones</h3><p>Los avisos de asistencia aparecerán aquí.</p></div>';
  $('notificationList').querySelectorAll('[data-read]').forEach(btn => btn.addEventListener('click', async () => {
    try { await api(`/api/parent/notifications/${btn.dataset.read}/read`, { method: 'PATCH' }); await loadNotifications(); }
    catch (e) { toast(e.message, 'error'); }
  }));
}

function attendanceBadge(type) {
  return `<span class="badge ${type === 'ENTRADA' ? 'entry' : 'exit'}">${esc(type)}</span>`;
}

async function searchStudents() {
  const q = $('studentSearch')?.value.trim() || '';
  const data = await api(`/api/students?search=${encodeURIComponent(q)}`);
  const students = data.students;
  $('studentResults').innerHTML = students.length ? students.map(s => `
    <button class="result-item ${state.selectedStudent?.id === s.id ? 'selected' : ''}" type="button" data-student="${s.id}">
      <span class="avatar">${initials(s.first_name, s.last_name)}</span>
      <span><strong>${esc(s.first_name)} ${esc(s.last_name)}</strong><br><small>DNI ${esc(s.dni)} · ${esc(s.level || '-')} ${esc(s.grade || '')} ${esc(s.section || '')}</small></span>
      <span class="result-tag">${esc(s.grade || '—')} ${esc(s.section || '')}</span>
    </button>`).join('') : '<div class="empty-state"><div class="empty-icon">⌕</div><h3>Sin resultados</h3><p>Prueba con otro DNI o nombre.</p></div>';
  $('studentResults').querySelectorAll('[data-student]').forEach(btn => btn.addEventListener('click', () => selectStudent(students.find(s => s.id === Number(btn.dataset.student)))));
}

function selectStudent(student) {
  state.selectedStudent = student;
  $('selectedStudentEmpty').classList.add('hidden');
  $('selectedStudentPanel').classList.remove('hidden');
  $('studentInitials').textContent = initials(student.first_name, student.last_name);
  $('selectedName').textContent = `${student.first_name} ${student.last_name}`;
  $('selectedMeta').textContent = `DNI ${student.dni} · ${student.level || '-'} · ${student.grade || '-'} · Sección ${student.section || '-'}`;
  $('studentResults').querySelectorAll('[data-student]').forEach(x => x.classList.toggle('selected', Number(x.dataset.student) === student.id));
}

async function registerAttendance(type) {
  if (!state.selectedStudent) return toast('Selecciona un estudiante.', 'error');
  const student = state.selectedStudent;
  const ok = confirm(`¿Registrar ${type} para ${student.first_name} ${student.last_name}?`);
  if (!ok) return;
  try {
    const data = await api('/api/attendance', {
      method: 'POST',
      body: JSON.stringify({ studentId: student.id, type, method: 'BUSQUEDA', notes: $('attendanceNotes').value.trim() })
    });
    $('attendanceNotes').value = '';
    toast(`${type} registrada. Se generaron ${data.notificationsCreated} notificación(es).`);
  } catch (e) { toast(e.message, 'error'); }
}

function openAcademicModal() {
  const s = state.selectedStudent;
  if (!s) return;
  openModal('Editar datos académicos', `
    <p class="muted">El Auxiliar puede modificar únicamente nivel, grado y sección. DNI y nombres quedan protegidos.</p>
    <div class="form-grid">
      <label class="field">Nivel<input id="mLevel" value="${esc(s.level || '')}" maxlength="40"></label>
      <label class="field">Grado<input id="mGrade" value="${esc(s.grade || '')}" maxlength="30"></label>
      <label class="field">Sección<input id="mSection" value="${esc(s.section || '')}" maxlength="20"></label>
    </div>
    <div class="modal-actions"><button class="btn secondary" type="button" data-modal-cancel>Cancelar</button><button id="saveAcademicBtn" class="btn primary" type="button">Guardar</button></div>`);
  $('saveAcademicBtn').addEventListener('click', async () => {
    try {
      const data = await api(`/api/students/${s.id}/academic`, { method: 'PATCH', body: JSON.stringify({ level: $('mLevel').value, grade: $('mGrade').value, section: $('mSection').value }) });
      state.selectedStudent = data.student;
      selectStudent(data.student);
      closeModal();
      toast('Datos académicos actualizados.');
      await searchStudents();
    } catch (e) { toast(e.message, 'error'); }
  });
}

async function loadHistory() {
  const qs = new URLSearchParams();
  if ($('historySearch').value.trim()) qs.set('search', $('historySearch').value.trim());
  if ($('historyType').value) qs.set('type', $('historyType').value);
  if ($('historyFrom').value) qs.set('dateFrom', $('historyFrom').value);
  if ($('historyTo').value) qs.set('dateTo', $('historyTo').value);
  const data = await api(`/api/attendance?${qs}`);
  $('historyBody').innerHTML = data.attendance.length ? data.attendance.map(a => `
    <tr><td><strong>${esc(a.first_name)} ${esc(a.last_name)}</strong></td><td>${esc(a.dni)}</td><td>${localDate(a.registered_at)}</td><td>${localTime(a.registered_at)}</td><td>${attendanceBadge(a.type)}</td><td>${esc(a.grade || '-')} ${esc(a.section || '')}</td><td>${esc(a.registered_by_name)}</td><td>${esc(a.notes || '-')}</td></tr>
  `).join('') : '<tr><td colspan="8" class="empty">Sin registros.</td></tr>';
}

async function loadUsers() {
  const qs = new URLSearchParams();
  if ($('userSearch').value.trim()) qs.set('search', $('userSearch').value.trim());
  if ($('userRoleFilter').value) qs.set('role', $('userRoleFilter').value);
  if ($('userStatusFilter').value) qs.set('status', $('userStatusFilter').value);
  const [usersData, rolesData] = await Promise.all([api(`/api/admin/users?${qs}`), state.roles.length ? Promise.resolve({ roles: state.roles }) : api('/api/admin/roles')]);
  state.users = usersData.users;
  state.roles = rolesData.roles;
  $('usersBody').innerHTML = state.users.length ? state.users.map(u => `
    <tr><td><strong>${esc(u.username)}</strong></td><td>${esc(u.dni || '-')}</td><td>${esc(u.full_name)}</td><td><span class="badge role">${esc(u.role_name)}</span></td><td>${esc(u.email || '-')}<br><span class="muted">${esc(u.phone || '')}</span></td><td><span class="badge ${u.status === 'ACTIVO' ? 'active' : 'inactive'}">${esc(u.status)}</span></td><td><button class="btn secondary small" type="button" data-edit-user="${u.id}">Editar</button></td></tr>
  `).join('') : '<tr><td colspan="7" class="empty">Sin usuarios.</td></tr>';
  $('usersBody').querySelectorAll('[data-edit-user]').forEach(b => b.addEventListener('click', () => openUserModal(state.users.find(x => x.id === Number(b.dataset.editUser)))));
}

function openUserModal(user = null) {
  const roleOptions = state.roles.map(r => `<option value="${r.code}" ${user?.role_code === r.code ? 'selected' : ''}>${esc(r.name)}</option>`).join('');
  openModal(user ? 'Editar usuario' : 'Nuevo usuario', `
    <div class="form-grid">
      ${user ? `<label class="field">Usuario<input value="${esc(user.username)}" disabled></label>` : '<label class="field">Usuario<input id="mUsername" maxlength="40" placeholder="usuario" required></label>'}
      <label class="field">DNI<input id="mDni" value="${esc(user?.dni || '')}" maxlength="15"></label>
      <label class="field">Nombres<input id="mFirstName" value="${esc(user?.first_name || '')}" maxlength="80" required></label>
      <label class="field">Apellidos<input id="mLastName" value="${esc(user?.last_name || '')}" maxlength="100" required></label>
      <label class="field">Rol<select id="mRoleCode">${roleOptions}</select></label>
      <label class="field">Estado<select id="mUserStatus"><option value="ACTIVO" ${user?.status !== 'INACTIVO' ? 'selected' : ''}>ACTIVO</option><option value="INACTIVO" ${user?.status === 'INACTIVO' ? 'selected' : ''}>INACTIVO</option></select></label>
      <label class="field">Correo<input id="mEmail" type="email" value="${esc(user?.email || '')}"></label>
      <label class="field">Teléfono<input id="mPhone" value="${esc(user?.phone || '')}" maxlength="30"></label>
      <label class="field">${user ? 'Nueva contraseña (opcional)' : 'Contraseña'}<input id="mPassword" type="password" minlength="6" maxlength="128"></label>
    </div>
    <div class="modal-actions"><button class="btn secondary" type="button" data-modal-cancel>Cancelar</button><button id="saveUserBtn" class="btn primary" type="button">Guardar usuario</button></div>`);
  $('saveUserBtn').addEventListener('click', async () => {
    const body = {
      username: user ? undefined : $('mUsername').value.trim(),
      dni: $('mDni').value.trim(),
      firstName: $('mFirstName').value.trim(),
      lastName: $('mLastName').value.trim(),
      roleCode: $('mRoleCode').value,
      status: $('mUserStatus').value,
      email: $('mEmail').value.trim(),
      phone: $('mPhone').value.trim(),
      password: $('mPassword').value
    };
    try {
      await api(user ? `/api/admin/users/${user.id}` : '/api/admin/users', { method: user ? 'PATCH' : 'POST', body: JSON.stringify(body) });
      closeModal();
      toast('Usuario guardado correctamente.');
      await loadUsers();
    } catch (e) { toast(e.message, 'error'); }
  });
}

async function loadAdminStudents() {
  const qs = new URLSearchParams();
  if ($('adminStudentSearch').value.trim()) qs.set('search', $('adminStudentSearch').value.trim());
  if ($('studentStatusFilter').value) qs.set('status', $('studentStatusFilter').value);
  const data = await api(`/api/admin/students?${qs}`);
  state.students = data.students;
  $('adminStudentsBody').innerHTML = state.students.length ? state.students.map(s => `
    <tr><td>${esc(s.dni)}</td><td><strong>${esc(s.first_name)} ${esc(s.last_name)}</strong></td><td>${esc(s.level || '-')}</td><td>${esc(s.grade || '-')}</td><td>${esc(s.section || '-')}</td><td><span class="badge ${s.status === 'ACTIVO' ? 'active' : 'inactive'}">${esc(s.status)}</span></td><td><button class="btn secondary small" type="button" data-edit-student="${s.id}">Editar</button></td></tr>
  `).join('') : '<tr><td colspan="7" class="empty">Sin estudiantes.</td></tr>';
  $('adminStudentsBody').querySelectorAll('[data-edit-student]').forEach(b => b.addEventListener('click', () => openStudentModal(state.students.find(x => x.id === Number(b.dataset.editStudent)))));
}

function openStudentModal(student = null) {
  openModal(student ? 'Editar estudiante' : 'Nuevo estudiante', `
    <div class="form-grid">
      <label class="field">DNI<input id="mStudentDni" value="${esc(student?.dni || '')}" maxlength="15" required></label>
      <label class="field">Nombres<input id="mStudentFirst" value="${esc(student?.first_name || '')}" maxlength="80" required></label>
      <label class="field">Apellidos<input id="mStudentLast" value="${esc(student?.last_name || '')}" maxlength="100" required></label>
      <label class="field">Nivel<input id="mStudentLevel" value="${esc(student?.level || '')}" maxlength="40" placeholder="Primaria / Secundaria"></label>
      <label class="field">Grado<input id="mStudentGrade" value="${esc(student?.grade || '')}" maxlength="30"></label>
      <label class="field">Sección<input id="mStudentSection" value="${esc(student?.section || '')}" maxlength="20"></label>
      <label class="field">Estado<select id="mStudentStatus"><option value="ACTIVO" ${student?.status !== 'INACTIVO' ? 'selected' : ''}>ACTIVO</option><option value="INACTIVO" ${student?.status === 'INACTIVO' ? 'selected' : ''}>INACTIVO</option></select></label>
    </div>
    <div class="modal-actions"><button class="btn secondary" type="button" data-modal-cancel>Cancelar</button><button id="saveStudentBtn" class="btn primary" type="button">Guardar estudiante</button></div>`);
  $('saveStudentBtn').addEventListener('click', async () => {
    const body = {
      dni: $('mStudentDni').value.trim(), firstName: $('mStudentFirst').value.trim(), lastName: $('mStudentLast').value.trim(),
      level: $('mStudentLevel').value.trim(), grade: $('mStudentGrade').value.trim(), section: $('mStudentSection').value.trim(), status: $('mStudentStatus').value
    };
    try {
      await api(student ? `/api/admin/students/${student.id}` : '/api/admin/students', { method: student ? 'PATCH' : 'POST', body: JSON.stringify(body) });
      closeModal(); toast('Estudiante guardado correctamente.'); await loadAdminStudents();
    } catch (e) { toast(e.message, 'error'); }
  });
}

async function loadLinks() {
  const [linksData, usersData, studentsData] = await Promise.all([
    api('/api/admin/links'), api('/api/admin/users?role=PADRE&status=ACTIVO'), api('/api/admin/students?status=ACTIVO')
  ]);
  $('linkParent').innerHTML = usersData.users.map(u => `<option value="${u.id}">${esc(u.full_name)} (${esc(u.username)})</option>`).join('');
  $('linkStudent').innerHTML = studentsData.students.map(s => `<option value="${s.id}">${esc(s.first_name)} ${esc(s.last_name)} · ${esc(s.dni)}</option>`).join('');
  $('linksBody').innerHTML = linksData.links.length ? linksData.links.map(l => `
    <tr><td><strong>${esc(l.guardian_name)}</strong></td><td>${esc(l.username)}</td><td>${esc(l.first_name)} ${esc(l.last_name)}</td><td>${esc(l.dni)}</td><td>${esc(l.relationship)} ${l.is_primary ? '<span class="badge role">Principal</span>' : ''}</td><td><button class="btn secondary small" type="button" data-unlink="${l.id}">Quitar</button></td></tr>
  `).join('') : '<tr><td colspan="6" class="empty">No hay vínculos.</td></tr>';
  $('linksBody').querySelectorAll('[data-unlink]').forEach(btn => btn.addEventListener('click', async () => {
    if (!confirm('¿Quitar este vínculo? El historial de asistencia del estudiante no se eliminará.')) return;
    try { await api(`/api/admin/links/${btn.dataset.unlink}`, { method: 'DELETE' }); toast('Vínculo retirado.'); await loadLinks(); }
    catch (e) { toast(e.message, 'error'); }
  }));
}

async function createLink() {
  if (!$('linkParent').value || !$('linkStudent').value) return toast('Selecciona padre y estudiante.', 'error');
  try {
    await api('/api/admin/links', { method: 'POST', body: JSON.stringify({ guardianUserId: Number($('linkParent').value), studentId: Number($('linkStudent').value), relationship: $('linkRelationship').value.trim(), isPrimary: $('linkPrimary').checked }) });
    toast('Vínculo creado correctamente.'); await loadLinks();
  } catch (e) { toast(e.message, 'error'); }
}

async function loadAudit() {
  const data = await api('/api/admin/audit');
  $('auditBody').innerHTML = data.audit.length ? data.audit.map(a => `
    <tr><td>${localDateTime(a.created_at)}</td><td>${esc(a.user_name)}<br><span class="muted">${esc(a.username || '')}</span></td><td><span class="badge neutral">${esc(a.action)}</span></td><td>${esc(a.entity_type)}${a.entity_id ? ` #${a.entity_id}` : ''}</td><td>${esc(a.details || '-')}</td><td>${esc(a.ip_address || '-')}</td></tr>
  `).join('') : '<tr><td colspan="6" class="empty">Sin eventos.</td></tr>';
}

function fillProfile() {
  const u = state.user;
  $('profileUsername').value = u.username || '';
  $('profileRole').value = u.role_name || roleLabel(u.role_code);
  $('profileName').value = u.full_name || '';
  $('profileDni').value = u.dni || '';
  $('profileEmail').value = u.email || '';
  $('profilePhone').value = u.phone || '';
  $('currentPassword').value = '';
  $('newPassword').value = '';
}

async function saveProfile(event) {
  event.preventDefault();
  try {
    const data = await api('/api/profile', { method: 'PATCH', body: JSON.stringify({ email: $('profileEmail').value.trim(), phone: $('profilePhone').value.trim(), currentPassword: $('currentPassword').value, newPassword: $('newPassword').value }) });
    state.user = data.user;
    renderUser();
    fillProfile();
    toast('Perfil actualizado.');
  } catch (e) { toast(e.message, 'error'); }
}

function openModal(title, body) {
  $('modalTitle').textContent = title;
  $('modalBody').innerHTML = body;
  $('modalBody').querySelectorAll('[data-modal-cancel]').forEach(btn => btn.addEventListener('click', closeModal));
  $('modal').showModal();
}
function closeModal() { if ($('modal').open) $('modal').close(); }

function renderUser() {
  $('sidebarName').textContent = state.user.full_name;
  $('sidebarRole').textContent = state.user.role_name;
  $('avatar').textContent = initials(state.user.first_name, state.user.last_name);
}

function bindStaticEvents() {
  $('menuBtn').addEventListener('click', () => $('sidebar').classList.toggle('open'));
  $('profileQuick').addEventListener('click', () => navigate('profile'));
  $('logoutBtn').addEventListener('click', async () => {
    try { await api('/api/auth/logout', { method: 'POST' }); } finally { location.replace('/'); }
  });
  $('modalClose').addEventListener('click', closeModal);
  $('modal').addEventListener('click', (e) => { if (e.target === $('modal')) closeModal(); });
  $('parentFilterBtn').addEventListener('click', () => loadParentAttendance().catch(e => toast(e.message, 'error')));
  $('readAllBtn').addEventListener('click', async () => { try { await api('/api/parent/notifications/read-all', { method: 'PATCH' }); await loadNotifications(); toast('Notificaciones marcadas como leídas.'); } catch (e) { toast(e.message, 'error'); } });
  $('studentSearchBtn').addEventListener('click', () => searchStudents().catch(e => toast(e.message, 'error')));
  $('studentSearch').addEventListener('keydown', e => { if (e.key === 'Enter') searchStudents().catch(err => toast(err.message, 'error')); });
  $('entryBtn').addEventListener('click', () => registerAttendance('ENTRADA'));
  $('exitBtn').addEventListener('click', () => registerAttendance('SALIDA'));
  $('editAcademicBtn').addEventListener('click', openAcademicModal);
  $('historyFilterBtn').addEventListener('click', () => loadHistory().catch(e => toast(e.message, 'error')));
  $('newUserBtn').addEventListener('click', () => openUserModal());
  $('userFilterBtn').addEventListener('click', () => loadUsers().catch(e => toast(e.message, 'error')));
  $('newStudentBtn').addEventListener('click', () => openStudentModal());
  $('adminStudentFilterBtn').addEventListener('click', () => loadAdminStudents().catch(e => toast(e.message, 'error')));
  $('createLinkBtn').addEventListener('click', createLink);
  $('profileForm').addEventListener('submit', saveProfile);
}

(async function init() {
  try {
    const session = await api('/api/session');
    state.user = session.user;
    state.csrf = session.csrfToken;
    renderUser();
    buildNav();
    bindStaticEvents();
    $('todayLabel').textContent = new Intl.DateTimeFormat('es-PE', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }).format(new Date());
    await navigate('dashboard');
  } catch (error) {
    console.error(error);
    location.replace('/');
  }
})();
