# Evidencias de Git y GitHub – completar por los estudiantes

**No se creó un historial artificial**. Desde la carpeta raíz del proyecto:

```bash
git init
git add .
git commit -m "chore: base entregable avance 3"
git branch -M main
git remote add origin https://github.com/USUARIO/REPOSITORIO.git
git push -u origin main
```

Para posteriores cambios reales, hacer commits separados y descriptivos, por ejemplo `feat: permisos dinámicos en SQLite`, `feat: edición de roles`, `feat: exportación xlsx con motor Java`, `test: validar seguridad y permisos`, `docs: evidencias de rúbrica` **a medida que se ejecutan**, no reconstruir fechas o autorías inexistentes.

Guardar capturas de:
1. URL real del repositorio.
2. Lista de commits y su fecha.
3. Archivos del proyecto subidos.
4. Una versión concreta de cada cambio relevante.
5. `git status` limpio y ejecución de `npm test`.

**No subir** `database/asistencia.db`, contraseñas reales, `.env`, `node_modules`, `java-report/target/` ni historiales de estudiantes reales. El `.gitignore` los excluye. Dejar bases de ejemplo solo para entorno de demostración.
