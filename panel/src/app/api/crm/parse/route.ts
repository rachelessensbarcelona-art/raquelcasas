import ExcelJS from "exceljs";
import Papa from "papaparse";
import { aiEnabled, describeAiError, extractContactsFromPdf } from "@/lib/ai";

export const maxDuration = 300;

function cellText(value: ExcelJS.CellValue): string {
  if (value == null) return "";
  if (value instanceof Date) return value.toLocaleDateString("es-ES");
  if (typeof value === "object") {
    if ("richText" in value) return value.richText.map((r) => r.text).join("");
    if ("text" in value) return String(value.text);
    if ("result" in value) return cellText(value.result as ExcelJS.CellValue);
    if ("error" in value) return "";
  }
  return String(value).trim();
}

/** Lee un Excel, CSV o PDF y devuelve cabeceras + filas para mapear columnas. */
export async function POST(request: Request) {
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Falta el archivo" }, { status: 400 });

  const name = file.name.toLowerCase();
  const buffer = Buffer.from(await file.arrayBuffer());

  try {
    if (name.endsWith(".xlsx")) {
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(buffer as unknown as ArrayBuffer);
      const sheet = wb.worksheets.find((s) => s.actualRowCount > 0);
      if (!sheet) return Response.json({ error: "El Excel está vacío" }, { status: 400 });
      const rows: string[][] = [];
      sheet.eachRow({ includeEmpty: false }, (row) => {
        const values = Array.isArray(row.values) ? row.values.slice(1) : [];
        rows.push(values.map((v) => cellText(v as ExcelJS.CellValue)));
      });
      return Response.json(toTable(rows));
    }

    if (name.endsWith(".csv") || name.endsWith(".txt")) {
      const text = buffer.toString("utf8").replace(/^﻿/, "");
      const parsed = Papa.parse<string[]>(text, { skipEmptyLines: true });
      return Response.json(toTable(parsed.data));
    }

    if (name.endsWith(".pdf")) {
      if (!aiEnabled()) {
        return Response.json({ error: "Para leer PDFs hace falta configurar ANTHROPIC_API_KEY." }, { status: 400 });
      }
      const contacts = await extractContactsFromPdf(buffer);
      const headers = ["Nombre", "Email", "Teléfono", "Empresa", "Notas"];
      const rows = contacts.map((c) => [c.nombre, c.email ?? "", c.telefono ?? "", c.empresa ?? "", c.notas ?? ""]);
      return Response.json({ headers, rows });
    }

    return Response.json({ error: "Formato no soportado. Usa .xlsx, .csv o .pdf (si es .xls, guárdalo como .xlsx)." }, { status: 400 });
  } catch (e) {
    console.error(e);
    const message = describeAiError(e);
    return Response.json({ error: `No se ha podido leer el archivo: ${message}` }, { status: 400 });
  }
}

function toTable(raw: string[][]) {
  const rows = raw.map((r) => r.map((c) => String(c ?? "").trim())).filter((r) => r.some(Boolean));
  const [headerRow = [], ...body] = rows;
  const width = Math.max(headerRow.length, ...body.map((r) => r.length));
  const headers = Array.from({ length: width }, (_, i) => headerRow[i] || `Columna ${i + 1}`);
  return { headers, rows: body.map((r) => Array.from({ length: width }, (_, i) => r[i] ?? "")) };
}
