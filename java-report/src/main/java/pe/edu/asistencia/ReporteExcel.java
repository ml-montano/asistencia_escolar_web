package pe.edu.asistencia;

import com.google.common.collect.ImmutableList;
import com.google.common.collect.ImmutableSet;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import java.io.*;
import java.nio.charset.StandardCharsets;

/** Reporte generado desde datos autorizados y filtrados por el backend Node. */
public final class ReporteExcel {
  private static final Logger LOG = LoggerFactory.getLogger(ReporteExcel.class); // Logback / SLF4J
  private static final ImmutableList<String> COLUMNAS = ImmutableList.of(
      "Fecha", "Tipo", "DNI", "Estudiante", "Grado", "Seccion", "RegistradoPor", "Observaciones"); // Guava
  private static final int MAX_FILAS = 1000;
  private ReporteExcel() {}

  public static void main(String[] args) {
    try {
      generar(System.in, System.out);
    } catch (Exception e) {
      LOG.error("No se pudo generar el reporte de asistencia: {}", e.getClass().getSimpleName());
      System.exit(1);
    }
  }

  static void generar(InputStream fuente, OutputStream destino) throws IOException {
    try (Reader reader = new InputStreamReader(fuente, StandardCharsets.UTF_8);
         CSVParser csv = CSVFormat.DEFAULT.builder().setHeader().setSkipHeaderRecord(true).get().parse(reader);
         Workbook workbook = new XSSFWorkbook()) { // Apache Commons CSV y Apache POI
      if (!ImmutableSet.copyOf(csv.getHeaderNames()).equals(ImmutableSet.copyOf(COLUMNAS))) {
        throw new IOException("Columnas del reporte no validas");
      }
      Sheet sheet = workbook.createSheet("Asistencia");
      CellStyle titleStyle = workbook.createCellStyle();
      Font font = workbook.createFont(); font.setBold(true); titleStyle.setFont(font);
      Row header = sheet.createRow(0);
      for (int col = 0; col < COLUMNAS.size(); col++) {
        Cell cell = header.createCell(col); cell.setCellValue(COLUMNAS.get(col)); cell.setCellStyle(titleStyle);
      }
      int rowNum = 1;
      for (CSVRecord record : csv) {
        if (rowNum > MAX_FILAS) throw new IOException("Limite de filas superado");
        Row row = sheet.createRow(rowNum++);
        for (int col = 0; col < COLUMNAS.size(); col++) {
          String value = record.get(COLUMNAS.get(col));
          // Siempre como texto, nunca formulas de Excel introducidas por usuarios.
          row.createCell(col, CellType.STRING).setCellValue(value);
        }
      }
      sheet.createFreezePane(0, 1);
      for (int col = 0; col < COLUMNAS.size(); col++) sheet.setColumnWidth(col, col == 7 ? 10000 : 5200);
      workbook.write(destino);
      destino.flush();
      LOG.info("Reporte XLSX generado correctamente ({} registros)", rowNum - 1); // Sin datos personales
    }
  }
}
