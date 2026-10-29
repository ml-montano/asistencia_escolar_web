const AttendanceService = require('../services/attendance.service');
const ReportService = require('../services/report.service');
const AttendanceRepository = require('../repositories/attendance.repository');
const StudentRepository = require('../repositories/student.repository');
const { readJson, sendJson, clientIp } = require('../utils/http');
const { positiveInt, oneOf, text } = require('../utils/validation');
const { writeAudit } = require('../utils/audit');

function students(ctx) {
  const search = text(ctx.url.searchParams.get('search'), 80);
  sendJson(ctx.res, 200, { students: StudentRepository.list({ search, status: 'ACTIVO', limit: 100 }) });
}

async function register(ctx) {
  const body = await readJson(ctx.req);
  const studentId = positiveInt(body.studentId, 'Estudiante');
  const type = oneOf(body.type, ['ENTRADA', 'SALIDA'], 'Tipo de asistencia');
  const method = oneOf(body.method || 'BUSQUEDA', ['BUSQUEDA', 'MANUAL'], 'Método');
  const notes = text(body.notes, 250);
  const result = AttendanceService.register({ studentId, type, registeredByUserId: ctx.user.id, method, notes });
  writeAudit({ userId: ctx.user.id, action: 'REGISTRAR_ASISTENCIA', entityType: 'ATTENDANCE', entityId: result.attendance.id, details: `${type} - estudiante ${studentId}`, ipAddress: clientIp(ctx.req) });
  sendJson(ctx.res, 201, { ok: true, ...result });
}

function history(ctx) {
  const type = String(ctx.url.searchParams.get('type') || '').toUpperCase();
  const search = text(ctx.url.searchParams.get('search'), 80);
  const dateFrom = String(ctx.url.searchParams.get('dateFrom') || '');
  const dateTo = String(ctx.url.searchParams.get('dateTo') || '');
  sendJson(ctx.res, 200, { attendance: AttendanceRepository.list({ search, type: ['ENTRADA','SALIDA'].includes(type) ? type : '', dateFrom, dateTo, limit: 700 }) });
}

async function updateStudentAcademic(ctx) {
  const id = positiveInt(ctx.params.id, 'Estudiante');
  if (!StudentRepository.findById(id)) {
    const e = new Error('El estudiante no existe.');
    e.statusCode = 404;
    throw e;
  }
  const body = await readJson(ctx.req);
  StudentRepository.updateAcademic(id, { level: text(body.level, 40), grade: text(body.grade, 30), section: text(body.section, 20) });
  writeAudit({ userId: ctx.user.id, action: 'ACTUALIZAR_DATOS_ACADEMICOS', entityType: 'STUDENT', entityId: id, details: 'Nivel, grado o sección actualizados por auxiliar', ipAddress: clientIp(ctx.req) });
  sendJson(ctx.res, 200, { ok: true, student: StudentRepository.findById(id) });
}

async function exportExcel(ctx) {
  const workbook = await ReportService.exportXlsx(ctx.url);
  writeAudit({userId:ctx.user.id,action:'EXPORTAR_ASISTENCIA',entityType:'REPORT',
    details:'Exportación de historial a XLSX',ipAddress:clientIp(ctx.req)});
  ctx.res.writeHead(200,{
    'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'Content-Disposition':'attachment; filename="asistencia.xlsx"',
    'Cache-Control':'no-store',
    'Content-Length':workbook.length
  });
  ctx.res.end(workbook);
}
module.exports = { students, register, history, updateStudentAcademic, exportExcel };
