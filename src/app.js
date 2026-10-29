const http = require('http');
const { URL } = require('url');
const routes = require('./routes/api.routes');
const { initializeDatabase } = require('./config/database');
const { requireUser, verifyCsrf } = require('./middleware/session');
const { sendJson, routeMatch, serveStatic, securityHeaders } = require('./utils/http');

initializeDatabase();

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '127.0.0.1';

function findRoute(method, pathname) {
  for (const route of routes) {
    if (route.method !== method) continue;
    const params = routeMatch(pathname, route.pattern);
    if (params) return { route, params };
  }
  return null;
}

const server = http.createServer(async (req, res) => {
  securityHeaders(res);
  const url = new URL(req.url, `http://${req.headers.host || `${HOST}:${PORT}`}`);

  if (url.pathname === '/api/health') return sendJson(res, 200, { ok: true, service: 'asistencia-escolar-web', version: '3.1.0' });

  if (url.pathname.startsWith('/api/')) {
    const match = findRoute(req.method, url.pathname);
    if (!match) return sendJson(res, 404, { error: 'Ruta API no encontrada.' });

    try {
      const ctx = { req, res, url, params: match.params, user: null, session: null };
      if (!match.route.public) {
        const auth = requireUser(req, match.route.roles || [], match.route.permission || null);
        ctx.user = auth.user;
        ctx.session = auth.session;
        if (match.route.primaryAdminOnly && !auth.user.is_primary_admin) {
          const error=new Error('Solo el administrador principal puede gestionar usuarios y roles.');
          error.statusCode=403;
          throw error;
        }
      }
      if (match.route.csrf) verifyCsrf(req);
      await match.route.handler(ctx);
    } catch (error) {
      const status = Number(error.statusCode || 500);
      if (status >= 500) console.error('[SERVER]', error);
      if (!res.headersSent) sendJson(res, status, { error: status >= 500 ? 'Ocurrió un error interno en el servidor.' : error.message });
    }
    return;
  }

  if (serveStatic(req, res, url.pathname)) return;
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Página no encontrada');
});

server.listen(PORT, HOST, () => {
  console.log('===============================================');
  console.log(' Sistema Web de Asistencia Escolar - v3.1.0');
  console.log('===============================================');
  console.log(` URL: http://${HOST}:${PORT}`);
  console.log(' Usuarios demo: admin / auxiliar / padre');
  console.log('===============================================');
});

module.exports = server;
