# 2. Arquitectura de la solución

El proyecto utiliza una **arquitectura web cliente-servidor por capas**, adecuada para documentarla posteriormente en el informe académico.

```text
Navegador
  ↓ HTTP / JSON
Rutas y controladores
  ↓
Servicios / reglas de negocio
  ↓
Repositorios SQL
  ↓
SQLite
```

## Capa de presentación
`public/` contiene HTML, CSS y JavaScript. La interfaz muestra opciones según el rol, pero la seguridad no depende de ocultar botones: los permisos vuelven a validarse en el servidor.

## Capa de control
`src/controllers/` recibe las solicitudes, valida entradas básicas y coordina la respuesta HTTP.

## Capa de negocio
`src/services/` contiene reglas que involucran más de una entidad. Por ejemplo, registrar asistencia también genera notificaciones para los padres vinculados.

## Capa de acceso a datos
`src/repositories/` encapsula las consultas SQL y evita colocar SQL directamente en la interfaz.

## Persistencia
`database/schema.sql` define el modelo físico mediante SQL. `database/asistencia.db` es la base SQLite generada para la demostración.

## Seguridad implementada
- Hash Scrypt con salt por usuario.
- Sesiones HTTP-only.
- SameSite=Strict.
- Token CSRF para operaciones de escritura.
- Validación de roles del lado servidor.
- Consultas SQL parametrizadas.
- Cabeceras CSP, X-Frame-Options y X-Content-Type-Options.
- Bitácora de auditoría.


## Complemento del avance 3

1. La autorizacion RBAC consulta SQLite por cada operacion del backend.
2. El modulo `java-report` ejecuta un JAR Java mediante `spawn` sin shell para convertir datos CSV autorizados a Excel.
3. El proceso Java usa Guava, Apache Commons CSV, Apache POI y Logback; los logs se emiten a stderr sin datos de estudiantes.
4. El backend no entrega registros no autorizados a dicho proceso.
