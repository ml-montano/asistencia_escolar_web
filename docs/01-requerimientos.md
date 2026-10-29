# 1. Base funcional del proyecto

## Problema identificado
El control manual de entradas y salidas escolares puede generar registros dispersos, dificultad para consultar el historial y poca visibilidad para los padres o apoderados. El sistema web centraliza el registro de asistencia y separa las funciones según el rol de cada usuario.

## Actores
- **Padre / Apoderado:** consulta únicamente a los estudiantes vinculados a su cuenta, revisa historial y notificaciones y actualiza sus datos de contacto o contraseña.
- **Auxiliar:** busca estudiantes, registra entradas y salidas, consulta el historial general y puede actualizar solo nivel, grado y sección.
- **Administración:** gestiona usuarios, roles, accesos, estudiantes, vínculos padre–estudiante y auditoría.

## Historias de usuario
- **HU01:** Como usuario, quiero iniciar sesión para acceder solo a las funciones de mi rol.
- **HU02:** Como padre, quiero ver a mis hijos vinculados para consultar su asistencia.
- **HU03:** Como padre, quiero recibir una notificación interna cuando se registra una entrada o salida.
- **HU04:** Como auxiliar, quiero buscar estudiantes por DNI o nombre para registrar su asistencia rápidamente.
- **HU05:** Como auxiliar, quiero consultar el historial general para verificar registros anteriores.
- **HU06:** Como administrador, quiero crear usuarios y asignarles un rol para controlar sus permisos.
- **HU07:** Como administrador, quiero habilitar o quitar acceso a una cuenta sin eliminar su información histórica.
- **HU08:** Como administrador, quiero gestionar estudiantes y vincularlos con padres o apoderados.
- **HU09:** Como administrador, quiero consultar una bitácora para saber qué operaciones relevantes se realizaron.

## Requerimientos funcionales
1. RF01 – Autenticar usuarios mediante usuario y contraseña.
2. RF02 – Autorizar funciones de acuerdo con el rol ADMIN, AUXILIAR o PADRE.
3. RF03 – Gestionar usuarios y su estado ACTIVO/INACTIVO.
4. RF04 – Gestionar estudiantes y sus datos académicos.
5. RF05 – Vincular uno o más estudiantes con una cuenta Padre / Apoderado.
6. RF06 – Buscar estudiantes activos por DNI o nombre.
7. RF07 – Registrar movimientos de ENTRADA y SALIDA.
8. RF08 – Consultar el historial mediante filtros de estudiante, tipo y fecha.
9. RF09 – Generar notificaciones internas para los apoderados vinculados.
10. RF10 – Mantener una bitácora de auditoría de las operaciones relevantes.
11. RF11 – Permitir al usuario actualizar correo, teléfono y contraseña.
12. RF12 – Restringir al auxiliar la edición de estudiante a nivel, grado y sección.

## Requerimientos no funcionales
- **RNF01 Seguridad:** contraseñas almacenadas mediante hash Scrypt y validación de permisos en servidor.
- **RNF02 Integridad:** claves foráneas y restricciones SQL para conservar relaciones válidas.
- **RNF03 Usabilidad:** interfaz responsive para PC, tablet y móvil.
- **RNF04 Trazabilidad:** registro de usuario, acción, entidad, fecha e IP en auditoría.
- **RNF05 Rendimiento:** índices SQL sobre búsquedas y relaciones de mayor uso.
- **RNF06 Mantenibilidad:** separación por capas: controlador, servicio, repositorio y base de datos.
