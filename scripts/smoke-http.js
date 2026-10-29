const { spawn } = require('child_process');
const assert = require('node:assert/strict');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const PORT = 31381;
const URL_BASE = `http://127.0.0.1:${PORT}`;
const child = spawn(process.execPath, ['--no-warnings', 'src/app.js'], {
  cwd: ROOT, env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore'
});

function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }
async function auth(username, password) {
  const login = await fetch(URL_BASE + '/api/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  assert.equal(login.status, 200, `login de ${username}`);
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const ses = await fetch(URL_BASE + '/api/session', { headers: { Cookie: cookie } });
  assert.equal(ses.status, 200, 'sesión');
  return { cookie, ...await ses.json() };
}
async function request(authData, method, route, payload) {
  return fetch(URL_BASE+route, { method, headers: {
    Cookie: authData.cookie, 'X-CSRF-Token': authData.csrfToken,
    ...(payload===undefined ? {} : {'Content-Type':'application/json'})
  }, ...(payload===undefined ? {} : {body:JSON.stringify(payload)}) });
}
(async () => {
  let online = false;
  for (let n = 0; n < 45; n++) {
    try { const r = await fetch(URL_BASE + '/api/health'); if (r.ok) { online = true; break; } }
    catch {}
    await sleep(100);
  }
  assert.ok(online, 'el servidor debe iniciar');
  const padre=await auth('padre','padre123');
  assert.ok(padre.permissions.includes('parent.children.view'));
  assert.equal((await request(padre,'GET','/api/admin/roles')).status,403);
  const admin=await auth('admin','admin123');
  assert.equal(admin.user.is_primary_admin,1);
  assert.equal((await request(admin,'GET','/api/admin/roles')).status,200);
  const tag=Date.now().toString(36);
  const created=await request(admin,'POST','/api/admin/users',{
    username:`admin2_${tag}`,firstName:'Segundo',lastName:'Admin',dni:'',email:'',phone:'',roleCode:'ADMIN',status:'ACTIVO',password:'clave789'
  });
  assert.equal(created.status,201,'crear un segundo ADMIN');
  const newUser=(await created.json()).user;
  const other=await auth(`admin2_${tag}`,'clave789');
  assert.equal(other.user.is_primary_admin,0);
  assert.ok(other.permissions.includes('admin.roles.manage'));
  assert.equal((await request(other,'PATCH',`/api/admin/users/${newUser.id}`,{
    firstName:'Nuevo',lastName:'Admin',roleCode:'ADMIN',status:'ACTIVO'
  })).status,403,'Un administrador no principal no puede editar usuarios');
  assert.equal((await request(other,'DELETE',`/api/admin/users/${newUser.id}`)).status,403);
  assert.equal((await request(other,'POST','/api/admin/roles',{
    code:`TEST_${tag}`,name:'Test',description:'Test',permissionCodes:[]
  })).status,403);
  assert.equal((await request(other,'DELETE','/api/admin/roles/1')).status,403);
  assert.equal((await request(admin,'DELETE',`/api/admin/users/${admin.user.id}`)).status,403,'prohibida la baja del principal');
  assert.equal((await request(admin,'DELETE','/api/admin/roles/1')).status,403,'prohibida la baja de ADMIN');
  assert.equal((await request(admin,'PATCH',`/api/admin/users/${newUser.id}`,{
    firstName:'Renombrado',lastName:'Admin',roleCode:'ADMIN',status:'ACTIVO',email:'',phone:''
  })).status,200,'el principal puede editar usuarios');
  assert.equal((await request(admin,'DELETE',`/api/admin/users/${newUser.id}`)).status,200,'el principal puede dar de baja usuarios');
  assert.equal((await request(other,'GET','/api/admin/users')).status,401,'la baja invalida la sesión anterior');
  const roleResponse=await request(admin,'POST','/api/admin/roles',{
    code:`PRUEBA_${tag}`.toUpperCase(),name:'Rol de prueba',description:'Rol temporal',permissionCodes:['dashboard.view']
  });
  assert.equal(roleResponse.status,201,'el principal puede crear roles');
  const roleId=(await roleResponse.json()).role.id;
  assert.equal((await request(admin,'PATCH',`/api/admin/roles/${roleId}`,{
    name:'Rol editado',description:'Descripción actualizada',permissionCodes:['profile.view']
  })).status,200,'el principal puede editar roles');
  assert.equal((await request(admin,'DELETE',`/api/admin/roles/${roleId}`)).status,200,'el principal puede dar de baja roles');
  console.log('OK: permisos de HTTP, usuario principal, edición, bajas, CSRF y sesiones revocadas.');
})().catch(err => { console.error(err); process.exitCode = 1; })
  .finally(() => { child.kill('SIGTERM'); });
