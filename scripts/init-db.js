const { initializeDatabase, DB_PATH } = require('../src/config/database');
initializeDatabase({ reset: true });
console.log(`Base de datos creada correctamente: ${DB_PATH}`);
console.log('Usuarios demo:');
console.log('  admin    / admin123');
console.log('  auxiliar / aux123');
console.log('  padre    / padre123');
