# Base de datos SQL

Motor utilizado: **SQLite** a través del módulo nativo `node:sqlite` (Node.js 22.5+).

El modelo relacional implementa claves primarias, claves foráneas, índices y restricciones de integridad (`CHECK`, `UNIQUE`, `ON DELETE RESTRICT`).

- `schema.sql`: definición de tablas e índices.
- `seed.sql`: datos iniciales de prueba.
- `asistencia.db`: archivo de base de datos SQLite.

Para reinicializar la base de datos desde cero:

```bash
npm run db:init
```
