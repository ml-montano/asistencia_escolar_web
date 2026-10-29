const { transaction } = require('../config/database');
const StudentRepository = require('../repositories/student.repository');
const AttendanceRepository = require('../repositories/attendance.repository');
const LinkRepository = require('../repositories/link.repository');
const NotificationRepository = require('../repositories/notification.repository');
const { notFound } = require('../utils/validation');

function register({ studentId, type, registeredByUserId, method, notes }) {
  const student = StudentRepository.findById(studentId);
  if (!student || student.status !== 'ACTIVO') throw notFound('El estudiante no existe o se encuentra inactivo.');

  return transaction(() => {
    const attendanceId = AttendanceRepository.create({ studentId, type, registeredByUserId, method, notes });
    const row = AttendanceRepository.findById(attendanceId);
    const guardians = LinkRepository.guardianIdsForStudent(studentId);
    const verb = type === 'ENTRADA' ? 'registró su entrada' : 'registró su salida';
    for (const guardianId of guardians) {
      NotificationRepository.create({
        recipientUserId: guardianId,
        studentId,
        attendanceRecordId: attendanceId,
        title: `${type === 'ENTRADA' ? 'Ingreso' : 'Salida'} registrado`,
        message: `${student.first_name} ${student.last_name} ${verb} correctamente.`
      });
    }
    return { attendance: row, notificationsCreated: guardians.length };
  });
}

module.exports = { register };
