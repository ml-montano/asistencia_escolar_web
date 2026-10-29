const $ = (id) => document.getElementById(id);
const state = {
  user: null,
  csrf: '',
  selectedStudent: null,
  selectedChildId: null,
  roles: [],
  permissions: [],
  permissionCatalog: [],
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

const NAV = [
  ['General', 'dashboard', '⌂', 'Inicio', 'dashboard.view'],
  ['Asistencia', 'attendance-register', '✓', 'Registrar asistencia', 'attendance.register'],
  ['Asistencia', 'attendance-history', '≡', 'Historial general', 'attendance.history.view'],
  ['Familia', 'parent-children', '♙', 'Mis hijos', 'parent.children.view'],
  ['Familia', 'parent-notifications', '◉', 'Notificaciones', 'parent.notifications.view'],
  ['Administración', 'admin-users', '♙', 'Usuarios', 'admin.users.view'],
  ['Administración', 'admin-roles', '⚙', 'Roles y permisos', 'admin.roles.view'],
  ['Administración', 'admin-students', '◎', 'Estudiantes', 'admin.students.view'],
  ['Administración', 'admin-links', '↔', 'Vínculos familiares', 'admin.links.view'],
  ['Administración', 'admin-audit', '◫', 'Auditoría', 'admin.audit.view'],
  ['Cuenta', 'profile', '⚙', 'Mi cuenta', 'profile.view']
];
const can = (code) => state.permissions.includes(code);
const canManageRoles = () => !!state.user?.is_primary_admin && can('admin.roles.manage');
const canManageUsers = () => !!state.user?.is_primary_admin && can('admin.users.manage');
const viewAllowed = (view) => NAV.some(i => i[1] === view && can(i[4]));

const VIEW_META = {
  dashboard: ['Panel', 'Inicio'],
  'parent-children': ['Padre / Apoderado', 'Mis hijos'],
  'parent-notifications': ['Padre / Apoderado', 'Notificaciones'],
  'attendance-register': ['Asistencia', 'Registrar asistencia'],
  'attendance-history': ['Asistencia', 'Historial general'],
  'admin-users': ['Administración', 'Usuarios'],
  'admin-roles': ['Administración', 'Roles y permisos'],
  'admin-students': ['Administración', 'Estudiantes'],
  'admin-links': ['Administración', 'Vínculos familiares'],
  'admin-audit': ['Administración', 'Auditoría'],
  profile: ['Cuenta', 'Mi perfil']
};

function buildNav() {
  const items = NAV.filter(i => can(i[4]));
  let currentGroup = '';
  $('nav').innerHTML = items.map(([group, view, icon, label]) => {
    const groupHtml = group !== currentGroup ? `<div class="nav-label">${esc(group)}</div>` : '';
    currentGroup = group;
    return `${groupHtml}<button class="nav-btn" type="button" data-view="${view}"><span class="nav-icon">${icon}</span>${esc(label)}</button>`;
  }).join('');
  $('nav').querySelectorAll('[data-view]').forEach(btn => btn.addEventListener('click', () => navigate(btn.dataset.view)));
}

async function navigate(view) {
  if (!viewAllowed(view)) return toast('No tienes permiso para acceder a esta sección.', 'error');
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
    if (view === 'admin-roles') await loadRoles();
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
  return `<article class="stat-card"><div class="stat-top"><span>${esc(label)}</span><span class="stat-icon">${icon}</span></div><strong>${esc(value)}</strong><span>Dato actualizado desde la base de datos</span></article>`;
}

async function loadDashboard() {
  const data = await api('/api/dashboard');
  const s = data.stats;
  const first = state.user.first_name;
  $('welcomeTitle').textContent = `Hola, ${first}`;
  const actions = [];
  if (can('attendance.register')) actions.push(quickButton('attendance-register', 'Registrar asistencia', 'Registrar una entrada o salida'));
  if (can('attendance.history.view')) actions.push(quickButton('attendance-history', 'Historial', 'Revisar registros anteriores'));
  if (can('admin.users.view')) actions.push(quickButton('admin-users', 'Usuarios', canManageUsers() ? 'Administrar accesos' : 'Consultar usuarios'));
  if (can('admin.roles.view')) actions.push(quickButton('admin-roles', 'Roles y permisos', canManageRoles() ? 'Administrar funciones editables' : 'Consultar permisos'));
  if (can('admin.students.view')) actions.push(quickButton('admin-students', 'Estudiantes', 'Gestionar estudiantes'));
  if (can('admin.audit.view')) actions.push(quickButton('admin-audit', 'Auditoría', 'Consultar trazabilidad'));
  if (can('parent.children.view')) actions.push(quickButton('parent-children', 'Mis hijos', 'Ver historial familiar'));
  if (can('parent.notifications.view')) actions.push(quickButton('parent-notifications', 'Notificaciones', 'Revisar avisos'));
  if (can('profile.view')) actions.push(quickButton('profile', 'Mi cuenta', 'Datos personales'));
  $('quickActions').innerHTML = actions.join('');
  $('welcomeText').textContent = 'Funciones habilitadas según los permisos actuales de tu rol.';
  if (can('admin.users.view')) {
    $('statsGrid').innerHTML = [
      statCard('◎', s.students, 'Estudiantes activos'),
      statCard('♙', s.parents, 'Padres activos'),
      statCard('✓', s.attendanceToday, 'Registros hoy'),
      statCard('↔', s.links, 'Vínculos familiares')
    ].join('');
  } else if (can('attendance.history.view') || can('attendance.register')) {
    $('statsGrid').innerHTML = [
      statCard('◎', s.students, 'Estudiantes activos'),
      statCard('✓', s.attendanceToday, 'Registros hoy'),
      statCard('→', s.entriesToday, 'Entradas hoy'),
      statCard('←', s.exitsToday, 'Salidas hoy')
    ].join('');
  } else {
    $('statsGrid').innerHTML = [
      statCard('♙', s.children, 'Hijos vinculados'),
      statCard('✓', s.attendanceToday, 'Registros hoy'),
      statCard('◉', s.unreadNotifications, 'Avisos sin leer')
    ].join('');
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
      ${n.is_read ? '<span class="badge neutral">Leído</span>' : can('parent.notifications.manage') ? `<button class="btn secondary small" type="button" data-read="${n.id}">Marcar leído</button>` : '<span class="badge neutral">No leído</span>'}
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

async function loadRoles() {
  const [roleData, permissionData] = await Promise.all([
    api('/api/admin/roles'), api('/api/admin/permissions')
  ]);
  state.roles = roleData.roles;
  state.permissionCatalog = permissionData.permissions;
  $('newRoleBtn').hidden = !canManageRoles();
  $('rolesBody').innerHTML = state.roles.map(r => `<tr>
    <td><strong>${esc(r.name)}</strong><div class="muted small-text">${esc(r.code)}</div></td>
    <td>${esc(r.description)}</td>
    <td>${r.users_count}</td><td>${r.permissionCodes.length} funciones</td>
    <td>${canManageRoles() ? `<button class="btn secondary small" data-edit-role="${r.id}" type="button">Editar</button> <button class="btn danger small" data-delete-role="${r.id}" type="button" ${r.code==='ADMIN' ? 'disabled title="Rol principal protegido"' : ''}>Eliminar</button>` : '-'}</td>
  </tr>`).join('');
  $('rolesBody').querySelectorAll('[data-delete-role]').forEach(btn => btn.addEventListener('click', async () => {
    const role=state.roles.find(r=>r.id===Number(btn.dataset.deleteRole));
    if (!role || !confirm(`¿Eliminar el rol «${role.name}»? Solo se puede eliminar si no tiene usuarios asignados.`)) return;
    try { await api(`/api/admin/roles/${role.id}`,{method:'DELETE'}); toast('Rol eliminado.'); await loadRoles(); }
    catch(e) { toast(e.message,'error'); }
  }));
  $('rolesBody').querySelectorAll('[data-edit-role]').forEach(btn => {
    btn.addEventListener('click', () => openRoleModal(state.roles.find(r => r.id === Number(btn.dataset.editRole))));
  });
}

function openRoleModal(role = null) {
  if (!canManageRoles()) return;
  const current = new Set(role?.permissionCodes || ['dashboard.view','profile.view','profile.edit']);
  const groups = [...new Set(state.permissionCatalog.map(p => p.module))];
  const checkboxes = groups.map(group => `<fieldset class="role-permission-group"><legend>${esc(group)}</legend>
    ${state.permissionCatalog.filter(p => p.module === group).map(p => `<label class="check-row">
      <input type="checkbox" data-role-permission="${esc(p.code)}" ${current.has(p.code) ? 'checked' : ''}>
      <span><strong>${esc(p.name)}</strong><span class="muted small-text"> — ${esc(p.description)}</span></span>
    </label>`).join('')}
  </fieldset>`).join('');
  openModal(role ? 'Editar rol y funciones' : 'Crear rol', `
    <div class="form-grid">
      <label class="field">Código de rol<input id="mRoleIdentifier" maxlength="30" pattern="[A-Za-z][A-Za-z0-9_]{2,29}" ${role ? 'disabled' : ''} value="${esc(role?.code || '')}" placeholder="EJ. SECRETARIA"></label>
      <label class="field">Nombre del rol<input id="mRoleName" maxlength="80" value="${esc(role?.name || '')}"></label>
    </div>
    <label class="field">Descripción<input id="mRoleDescription" maxlength="250" value="${esc(role?.description || '')}"></label>
    <p class="muted">Las funciones marcadas se guardan en SQLite y se aplican inmediatamente en el servidor.</p>
    <div class="role-permissions-grid">${checkboxes}</div>
    <div class="modal-actions"><button class="btn secondary" type="button" data-modal-cancel>Cancelar</button><button id="saveRoleBtn" class="btn primary" type="button">Guardar rol y permisos</button></div>`);
  $('saveRoleBtn').addEventListener('click', async () => {
    const payload = {
      code: $('mRoleIdentifier').value.trim().toUpperCase(),
      name: $('mRoleName').value.trim(), description: $('mRoleDescription').value.trim(),
      permissionCodes: [...$('modalBody').querySelectorAll('[data-role-permission]:checked')].map(el => el.dataset.rolePermission)
    };
    try {
      await api(role ? `/api/admin/roles/${role.id}` : '/api/admin/roles', { method: role ? 'PATCH' : 'POST', body: JSON.stringify(payload) });
      closeModal();
      toast('Rol y permisos guardados.');
      await loadRoles();
      state.roles = []; // recarga roles para el formulario de usuarios
      const session = await api('/api/session');
      state.permissions = session.permissions;
      state.user = session.user;
      renderUser(); buildNav();
    } catch(e) { toast(e.message, 'error'); }
  });
}

async function downloadExcel() {
  const qs = new URLSearchParams();
  const fields = [['historySearch','search'],['historyType','type'],['historyFrom','dateFrom'],['historyTo','dateTo']];
  for (const [id,key] of fields) if ($(id).value.trim()) qs.set(key,$(id).value.trim());
  try {
    const res=await fetch(`/api/attendance/export.xlsx?${qs}`,{credentials:'same-origin',cache:'no-store'});
    if (!res.ok) {const d=await res.json();throw new Error(d.error||'Error al generar Excel');}
    const file=await res.blob();const url=URL.createObjectURL(file);
    const anchor=document.createElement('a');anchor.href=url;anchor.download='asistencia.xlsx';anchor.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  } catch(e) {toast(e.message,'error');}
}

async function loadUsers() {
  const qs = new URLSearchParams();
  if ($('userSearch').value.trim()) qs.set('search', $('userSearch').value.trim());
  if ($('userRoleFilter').value) qs.set('role', $('userRoleFilter').value);
  if ($('userStatusFilter').value) qs.set('status', $('userStatusFilter').value);
  const [usersData, rolesData] = await Promise.all([api(`/api/admin/users?${qs}`), state.roles.length ? Promise.resolve({ roles: state.roles }) : api('/api/admin/user-roles')]);
  state.users = usersData.users;
  state.roles = rolesData.roles;
  $('userRoleFilter').innerHTML = '<option value="">Todos los roles</option>' + state.roles.map(r => `<option value="${esc(r.code)}">${esc(r.name)}</option>`).join('');
  $('userRoleFilter').value = qs.get('role') || '';
  $('newUserBtn').hidden = !canManageUsers();
  $('usersBody').innerHTML = state.users.length ? state.users.map(u => `
    <tr><td><strong>${esc(u.username)}</strong>${u.is_primary_admin ? '<div class="muted small-text">Administrador principal</div>' : ''}</td><td>${esc(u.dni || '-')}</td><td>${esc(u.full_name)}</td><td><span class="badge role">${esc(u.role_name)}</span></td><td>${esc(u.email || '-')}<br><span class="muted">${esc(u.phone || '')}</span></td><td><span class="badge ${u.status === 'ACTIVO' ? 'active' : 'inactive'}">${esc(u.status)}</span></td><td>${canManageUsers() ? `<button class="btn secondary small" type="button" data-edit-user="${u.id}">Editar</button> <button class="btn danger small" type="button" data-delete-user="${u.id}" ${u.is_primary_admin ? 'disabled title="Cuenta principal protegida"' : ''}>Eliminar</button>` : '-'}</td></tr>
  `).join('') : '<tr><td colspan="7" class="empty">Sin usuarios.</td></tr>';
  $('usersBody').querySelectorAll('[data-edit-user]').forEach(b => b.addEventListener('click', () => openUserModal(state.users.find(x => x.id === Number(b.dataset.editUser)))));
  $('usersBody').querySelectorAll('[data-delete-user]').forEach(b => b.addEventListener('click', async () => {
    const user=state.users.find(x=>x.id===Number(b.dataset.deleteUser));
    if (!user || !confirm(`¿Eliminar la cuenta «${user.username}»? Perderá el acceso de inmediato, pero su historial permanecerá en la base de datos.`)) return;
    try { await api(`/api/admin/users/${user.id}`,{method:'DELETE'}); toast('Usuario eliminado y acceso revocado.'); await loadUsers(); }
    catch(e) { toast(e.message,'error'); }
  }));
}

function openUserModal(user = null) {
  if (!canManageUsers()) return;
  const roleOptions = state.roles.map(r => `<option value="${r.code}" ${user?.role_code === r.code ? 'selected' : ''}>${esc(r.name)}</option>`).join('');
  openModal(user ? 'Editar usuario' : 'Nuevo usuario', `
    <div class="form-grid">
      <label class="field">Usuario<input id="mUsername" value="${esc(user?.username || '')}" maxlength="40" placeholder="usuario" required></label>
      ${user?.is_primary_admin ? '<p class="muted small-text">Cuenta principal protegida: no se puede cambiar el rol ni inactivar.</p>' : ''}
      <label class="field">DNI<input id="mDni" value="${esc(user?.dni || '')}" maxlength="15"></label>
      <label class="field">Nombres<input id="mFirstName" value="${esc(user?.first_name || '')}" maxlength="80" required></label>
      <label class="field">Apellidos<input id="mLastName" value="${esc(user?.last_name || '')}" maxlength="100" required></label>
      <label class="field">Rol<select id="mRoleCode" ${user?.is_primary_admin ? 'disabled' : ''}>${roleOptions}</select></label>
      <label class="field">Estado<select id="mUserStatus" ${user?.is_primary_admin ? 'disabled' : ''}><option value="ACTIVO" ${user?.status !== 'INACTIVO' ? 'selected' : ''}>ACTIVO</option><option value="INACTIVO" ${user?.status === 'INACTIVO' ? 'selected' : ''}>INACTIVO</option></select></label>
      <label class="field">Correo<input id="mEmail" type="email" value="${esc(user?.email || '')}"></label>
      <label class="field">Teléfono<input id="mPhone" value="${esc(user?.phone || '')}" maxlength="30"></label>
      <label class="field">${user ? 'Nueva contraseña (opcional)' : 'Contraseña'}<input id="mPassword" type="password" minlength="6" maxlength="128"></label>
    </div>
    <div class="modal-actions"><button class="btn secondary" type="button" data-modal-cancel>Cancelar</button><button id="saveUserBtn" class="btn primary" type="button">Guardar usuario</button></div>`);
  $('saveUserBtn').addEventListener('click', async () => {
    const body = {
      username: $('mUsername').value.trim(),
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
    <tr><td>${esc(s.dni)}</td><td><strong>${esc(s.first_name)} ${esc(s.last_name)}</strong></td><td>${esc(s.level || '-')}</td><td>${esc(s.grade || '-')}</td><td>${esc(s.section || '-')}</td><td><span class="badge ${s.status === 'ACTIVO' ? 'active' : 'inactive'}">${esc(s.status)}</span></td><td>${can('admin.students.manage') ? `<button class="btn secondary small" type="button" data-edit-student="${s.id}">Editar</button>` : '-'}</td></tr>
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
    api('/api/admin/links'), api('/api/admin/guardians'), api('/api/admin/link-students')
  ]);
  $('linkParent').innerHTML = usersData.users.map(u => `<option value="${u.id}">${esc(u.full_name)} (${esc(u.username)})</option>`).join('');
  $('linkStudent').innerHTML = studentsData.students.map(s => `<option value="${s.id}">${esc(s.first_name)} ${esc(s.last_name)} · ${esc(s.dni)}</option>`).join('');
  $('linksBody').innerHTML = linksData.links.length ? linksData.links.map(l => `
    <tr><td><strong>${esc(l.guardian_name)}</strong></td><td>${esc(l.username)}</td><td>${esc(l.first_name)} ${esc(l.last_name)}</td><td>${esc(l.dni)}</td><td>${esc(l.relationship)} ${l.is_primary ? '<span class="badge role">Principal</span>' : ''}</td><td>${can('admin.links.manage') ? `<button class="btn secondary small" type="button" data-unlink="${l.id}">Quitar</button>` : '-'}</td></tr>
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
  $('sidebarRole').textContent = state.user.is_primary_admin ? 'Administrador principal' : state.user.role_name;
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
  $('entryBtn').hidden = !can('attendance.register');
  $('exitBtn').hidden = !can('attendance.register');
  $('editAcademicBtn').hidden = !can('attendance.students.academic.edit');
  $('readAllBtn').hidden = !can('parent.notifications.manage');
  $('newStudentBtn').hidden = !can('admin.students.manage');
  $('profileForm').querySelector('button[type=submit]').hidden = !can('profile.edit');
  $('createLinkBtn').hidden = !can('admin.links.manage');
  $('entryBtn').addEventListener('click', () => registerAttendance('ENTRADA'));
  $('exitBtn').addEventListener('click', () => registerAttendance('SALIDA'));
  $('editAcademicBtn').addEventListener('click', openAcademicModal);
  $('historyFilterBtn').addEventListener('click', () => loadHistory().catch(e => toast(e.message, 'error')));
  $('downloadExcelBtn').addEventListener('click', downloadExcel);
  $('newUserBtn').addEventListener('click', () => openUserModal());
  $('newRoleBtn').addEventListener('click', () => openRoleModal());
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
    state.permissions = session.permissions || [];
    state.csrf = session.csrfToken;
    renderUser();
    buildNav();
    bindStaticEvents();
    $('todayLabel').textContent = new Intl.DateTimeFormat('es-PE', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }).format(new Date());
    await navigate(viewAllowed('dashboard') ? 'dashboard' : (NAV.find(item => viewAllowed(item[1])) || [,'profile'])[1]);
  } catch (error) {
    console.error(error);
    location.replace('/');
  }
})();
