const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const AttendanceRepository = require('../repositories/attendance.repository');
const { ROOT } = require('../config/database');
const JAR = path.join(ROOT, 'java-report','target','asistencia-reportes-3.0.0.jar');

function csvCell(value) {
  const text = String(value ?? '');
  return '"' + text.replaceAll('"','""') + '"';
}
function dateParam(value) {
  const s = String(value ?? '');
  if (s && !/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const e = new Error('Fecha de filtro no válida.'); e.statusCode=400; throw e;
  }
  return s;
}
function payload(url) {
  const rows = AttendanceRepository.list({
    search: String(url.searchParams.get('search') || '').slice(0,80),
    type: ['ENTRADA','SALIDA'].includes(url.searchParams.get('type')) ? url.searchParams.get('type') : '',
    dateFrom: dateParam(url.searchParams.get('dateFrom')),
    dateTo: dateParam(url.searchParams.get('dateTo')),
    limit: 1000
  });
  const fields = ['Fecha','Tipo','DNI','Estudiante','Grado','Seccion','RegistradoPor','Observaciones'];
  const csv = [fields.map(csvCell).join(',')];
  for (const r of rows) csv.push([
    r.registered_at,r.type,r.dni,`${r.first_name} ${r.last_name}`,r.grade,r.section,r.registered_by_name,r.notes
  ].map(csvCell).join(','));
  return csv.join('\r\n')+'\r\n';
}
function exportXlsx(url) {
  if (!fs.existsSync(JAR)) {
    const e = new Error('El motor Java de reportes no está compilado. Ejecuta mvn -B clean package dentro de java-report.');
    e.statusCode = 503; return Promise.reject(e);
  }
  const input = payload(url);
  return new Promise((resolve,reject) => {
    const proc = spawn('java',['-jar',JAR],{cwd:ROOT,stdio:['pipe','pipe','pipe']});
    const chunks=[];let size=0;let stderr='';let timedOut=false;
    const timer = setTimeout(() => { timedOut=true;proc.kill(); },25000);
    proc.stdout.on('data',chunk => {size+=chunk.length;if(size>20*1024*1024) proc.kill();else chunks.push(chunk);});
    proc.stderr.on('data',chunk => {stderr=(stderr+chunk.toString('utf8')).slice(-2000);});
    proc.on('error',err => {clearTimeout(timer);const e=new Error('No se pudo ejecutar Java. Verifica JDK 21.');e.statusCode=503;reject(e);});
    proc.on('close',code => {
      clearTimeout(timer);
      if (code !== 0 || timedOut || size>20*1024*1024) {
        const e=new Error('No se pudo generar el Excel. Revisa el registro del módulo Java.');e.statusCode=503;return reject(e);
      }
      resolve(Buffer.concat(chunks));
    });
    proc.stdin.on('error',()=>{});
    proc.stdin.end(input,'utf8');
  });
}
module.exports={exportXlsx};
