# Base de datos SQL

Motor usado en esta versión: **SQLite**, mediante el módulo `node:sqlite` incluido en Node.js 22.5 o superior.

SQLite utiliza SQL relacional y permite ejecutar el proyecto sin instalar un servidor de base de datos adicional. El diseño conserva tablas, claves primarias, claves foráneas, índices, restricciones de integridad y relaciones adecuadas para elaborar el diagrama de base de datos.

- `schema.sql`: creación completa de tablas e índices.
- `seed.sql`: datos de demostración.
- `asistencia.db`: base generada por `npm run db:init`.

Para reconstruirla desde cero:

```bash
npm run db:init
```

- `migrate-v3.sql`: estructura de roles y permisos dinámicos.
- `migrate-v4.sql`: administrador principal, eliminación lógica de roles y usuarios, protección anti-bloqueo.
