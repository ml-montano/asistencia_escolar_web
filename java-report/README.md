# Motor Java de reportes XLSX – Avance 3

Compilar con **JDK 21** y **Apache Maven** (requiere acceso a Maven Central la primera vez):

```bash
cd java-report
mvn -B clean package
```

Se genera `target/asistencia-reportes-3.0.0.jar`. Iniciar posteriormente el servidor Node con `npm start` y descargar desde **Historial general → Exportar Excel**.

El backend verifica la sesión y `attendance.history.view`; recupera **únicamente** registros filtrados de SQLite y envía CSV por stdin al motor Java sin archivos temporales con datos privados. Java lo valida y produce un `.xlsx` por stdout; Logback registra solo el resultado en stderr. La ejecución usa `spawn` sin shell, un límite de filas y un tiempo de espera. Si el .jar no está compilado, la ruta devuelve 503 e instrucciones.

| Biblioteca | Uso real en el código |
|---|---|
| Google Guava | `ImmutableList`, `ImmutableSet` para el esquema permitido |
| Apache Commons CSV | parseo robusto de CSV con encabezados |
| Apache POI | creación del libro `.xlsx`, encabezado y filas |
| Logback | registro técnico en stderr, sin información personal |

Java no sustituye al backend Node.js: el motor de reportes es un módulo funcional adicional. Para el proyecto académico, documentar expresamente la arquitectura híbrida.
