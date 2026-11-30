import ExcelJS from "exceljs";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { db } from "./db";
import { date, money, quarterRange } from "./format";
import { invoiceTotals, modelo130Estimate } from "./queries";
import { readStoredFile } from "./storage";

export function parsePackageParams(url: URL) {
  const year = Number(url.searchParams.get("anio")) || new Date().getFullYear();
  const quarter = Math.min(4, Math.max(1, Number(url.searchParams.get("t")) || 1));
  const businessId = url.searchParams.get("negocio") || undefined;
  return { year, quarter, businessId };
}

export async function loadPackage(year: number, quarter: number, businessId?: string) {
  const { start, end } = quarterRange(year, quarter);
  const [invoices, totals, business, m130] = await Promise.all([
    db.invoice.findMany({
      where: { date: { gte: start, lt: end }, ...(businessId ? { businessId } : {}) },
      include: { business: true },
      orderBy: [{ type: "asc" }, { date: "asc" }],
    }),
    invoiceTotals(start, end, businessId),
    businessId ? db.business.findUnique({ where: { id: businessId } }) : null,
    businessId ? Promise.resolve(null) : modelo130Estimate(year, quarter),
  ]);
  return {
    gastos: invoices.filter((i) => i.type === "gasto"),
    ingresos: invoices.filter((i) => i.type === "ingreso"),
    totals,
    business,
    m130,
  };
}

export const packageName = (year: number, quarter: number, businessName?: string | null) =>
  `Facturas_T${quarter}_${year}${businessName ? `_${businessName.replace(/[^\p{L}\p{N}]+/gu, "-")}` : ""}`;

type Pkg = Awaited<ReturnType<typeof loadPackage>>;
type Inv = Pkg["gastos"][number];

// ---------- PDF ----------

const A4: [number, number] = [595.28, 841.89];
// Colores de la web raquelrodriguez.es
const INK = rgb(0.075, 0.082, 0.082); // #131515
const BRONZE = rgb(0.604, 0.455, 0.282); // #9a7448
const BRONZE_SOFT = rgb(0.949, 0.91, 0.855); // #f2e8da
const GRAY = rgb(0.373, 0.388, 0.388); // #5f6363
const CANVAS = rgb(0.969, 0.969, 0.969); // #f7f7f7
const LINE = rgb(0.906, 0.898, 0.882); // #e7e5e1
const WHITE = rgb(1, 1, 1);

/** Rectángulo redondeado con sombra suave (x, y = esquina superior izquierda en coordenadas PDF). */
function card(p: PDFPage, x: number, top: number, w: number, h: number, opts: { r?: number; fill?: ReturnType<typeof rgb>; shadow?: boolean } = {}) {
  const r = opts.r ?? 16;
  const path = `M ${r} 0 H ${w - r} Q ${w} 0 ${w} ${r} V ${h - r} Q ${w} ${h} ${w - r} ${h} H ${r} Q 0 ${h} 0 ${h - r} V ${r} Q 0 0 ${r} 0 Z`;
  if (opts.shadow !== false) {
    p.drawSvgPath(path, { x: x, y: top - 6, color: rgb(0.02, 0.03, 0.05), opacity: 0.035, borderWidth: 0 });
    p.drawSvgPath(path, { x: x, y: top - 2, color: rgb(0.02, 0.03, 0.05), opacity: 0.03, borderWidth: 0 });
  }
  p.drawSvgPath(path, { x, y: top, color: opts.fill ?? WHITE, borderWidth: 0 });
}

/** Texto en mayúsculas con espaciado entre letras (etiquetas tipo Apple). */
function eyebrow(p: PDFPage, s: string, x: number, y: number, f: PDFFont, size = 7.5, color = BRONZE, spacing = 1.2) {
  let cx = x;
  for (const ch of clean(s).toUpperCase()) {
    p.drawText(ch, { x: cx, y, size, font: f, color });
    cx += f.widthOfTextAtSize(ch, size) + spacing;
  }
}

/** Las fuentes estándar de PDF solo admiten WinAnsi: quitamos lo que no se pueda dibujar. */
const clean = (s: string | null | undefined) =>
  (s ?? "").replace(/[\u202F\u2009]/g, " ").replace(/[^\x20-\x7E -ÿ€‘’“”–—•…]/g, "").trim();

function fit(text: string, font: PDFFont, size: number, max: number) {
  let t = clean(text);
  while (t.length > 1 && font.widthOfTextAtSize(t, size) > max) t = t.slice(0, -2) + "…";
  return t;
}

export async function buildPackagePdf(year: number, quarter: number, businessId?: string) {
  const pkg = await loadPackage(year, quarter, businessId);
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  pdf.setTitle(`Facturas T${quarter} ${year} - Raquel Rodríguez`);

  // Portada con resumen e índice
  const W = A4[0], Hh = A4[1], M = 44;
  const fondo = (p: PDFPage) => p.drawRectangle({ x: 0, y: 0, width: W, height: Hh, color: CANVAS });
  const text = (p: PDFPage, s: string, x: number, yy: number, size = 10, f = font, color = INK) =>
    p.drawText(clean(s), { x, y: yy, size, font: f, color });
  const right = (p: PDFPage, s: string, xr: number, yy: number, size = 10, f = bold, color = INK) =>
    p.drawText(clean(s), { x: xr - f.widthOfTextAtSize(clean(s), size), y: yy, size, font: f, color });
  const pie = (p: PDFPage, n: number) => {
    text(p, `Raquel Rodríguez · Paquete para la gestoría · T${quarter} ${year}`, M, 26, 7.5, font, GRAY);
    right(p, String(n), W - M, 26, 7.5, font, GRAY);
  };
  let nPage = 1;
  let page = pdf.addPage(A4);
  fondo(page);

  // Cabecera: monograma + nombre
  page.drawCircle({ x: M + 13, y: Hh - 58, size: 13, color: INK });
  const mono = "RR";
  text(page, mono, M + 13 - bold.widthOfTextAtSize(mono, 8.5) / 2, Hh - 61, 8.5, bold, WHITE);
  text(page, "Raquel Rodríguez", M + 34, Hh - 54, 10.5, bold);
  text(page, `Generado el ${date(new Date())}`, M + 34, Hh - 67, 8, font, GRAY);
  right(page, pkg.business ? clean(pkg.business.name) : "Todas las empresas", W - M, Hh - 61, 8.5, bold, BRONZE);

  // Título
  let y = Hh - 120;
  eyebrow(page, "Paquete para la gestoría", M, y, bold);
  y -= 40;
  text(page, `Trimestre ${quarter}`, M, y, 34, bold);
  text(page, String(year), M + bold.widthOfTextAtSize(`Trimestre ${quarter} `, 34), y, 34, bold, BRONZE);
  y -= 22;
  const { start, end } = quarterRange(year, quarter);
  const fin = new Date(end.getTime() - 86400000);
  text(page, `Del ${date(start)} al ${date(fin)} · ${pkg.gastos.length} gastos y ${pkg.ingresos.length} ingresos`, M, y, 10, font, GRAY);

  // Tarjeta principal: rendimiento neto
  const t = pkg.totals;
  y -= 28;
  const heroH = 118;
  card(page, M, y, W - 2 * M, heroH, { r: 20, fill: INK });
  eyebrow(page, "Rendimiento neto del trimestre", M + 24, y - 30, bold, 7.5, rgb(0.79, 0.64, 0.46));
  text(page, money(t.beneficio), M + 24, y - 72, 34, bold, WHITE);
  const colX = W - M - 180;
  text(page, "Ingresos", colX, y - 40, 8.5, font, rgb(0.75, 0.75, 0.75));
  right(page, money(t.ingresosBase), W - M - 24, y - 40, 10, bold, WHITE);
  text(page, "Gastos", colX, y - 62, 8.5, font, rgb(0.75, 0.75, 0.75));
  right(page, money(t.gastosBase), W - M - 24, y - 62, 10, bold, WHITE);
  page.drawLine({ start: { x: colX, y: y - 74 }, end: { x: W - M - 24, y: y - 74 }, thickness: 0.5, color: rgb(0.3, 0.3, 0.3) });
  text(page, "Base imponible, sin IVA", colX, y - 92, 7.5, font, rgb(0.6, 0.6, 0.6));
  y -= heroH + 16;

  // Mosaico de cifras
  const tiles: [string, string, string?][] = [
    ["IVA repercutido", money(t.ingresosIva), "Lo que cobraste de IVA"],
    ["IVA soportado", money(t.gastosIva), "Lo que pagaste de IVA"],
    ["Resultado IVA · 303", money(t.ivaResultado), "Estimado"],
    ["Retenciones IRPF", money(t.ingresosIrpf), "Te las retuvieron tus clientes"],
  ];
  if (pkg.m130 != null) tiles.push(["Pago IRPF · 130", money(pkg.m130), "Estimado"]);
  tiles.push(["Facturas sin revisar", String(t.pendientes), t.pendientes ? "Revísalas en el panel" : "Todo revisado"]);
  const gap = 12, cols3 = 3, tw = (W - 2 * M - gap * (cols3 - 1)) / cols3, th = 78;
  tiles.forEach(([label, value, hint], k) => {
    const cx = M + (k % cols3) * (tw + gap);
    const cy = y - Math.floor(k / cols3) * (th + gap);
    card(page, cx, cy, tw, th, { r: 16 });
    text(page, label, cx + 16, cy - 22, 8, font, GRAY);
    const warn = label === "Facturas sin revisar" && t.pendientes > 0;
    text(page, fit(value, bold, 17, tw - 32), cx + 16, cy - 46, 17, bold, warn ? rgb(0.7, 0.4, 0) : INK);
    if (hint) text(page, fit(hint, font, 7, tw - 32), cx + 16, cy - 62, 7, font, warn ? rgb(0.7, 0.4, 0) : GRAY);
  });
  y -= Math.ceil(tiles.length / cols3) * (th + gap) + 4;
  text(page, "Importes orientativos calculados a partir de las facturas registradas. La gestoría debe validarlos.", M, y, 7.5, font, GRAY);
  y -= 30;

  // Índice de documentos en una tarjeta
  const ordered = [...pkg.gastos.map((i, n) => ({ i, label: `G${n + 1}` })), ...pkg.ingresos.map((i, n) => ({ i, label: `I${n + 1}` }))];
  const cols = [M + 18, M + 62, M + 130, W - M - 190, W - M - 112, W - M - 18];
  const rowH = 22;
  const drawIndexCard = (rows: number, title: boolean) => {
    const h = (title ? 54 : 0) + 30 + Math.max(1, rows) * rowH + 12;
    card(page, M, y, W - 2 * M, h, { r: 18 });
    if (title) {
      text(page, "Índice de documentos", M + 18, y - 30, 13, bold);
      right(page, `${ordered.length} documento${ordered.length === 1 ? "" : "s"}`, W - M - 18, y - 30, 8.5, font, GRAY);
      y -= 54;
    } else y -= 12;
    ["Ref.", "Fecha", "Proveedor / cliente"].forEach((hd, k) => eyebrow(page, hd, cols[k], y - 14, bold, 6.5, GRAY, 0.8));
    right(page, "BASE", cols[3] + 46, y - 14, 6.5, bold, GRAY);
    right(page, "IVA", cols[4] + 46, y - 14, 6.5, bold, GRAY);
    right(page, "TOTAL", cols[5], y - 14, 6.5, bold, GRAY);
    y -= 30;
  };
  const roomRows = (yy: number) => Math.floor((yy - 70 - 30 - 12) / rowH);
  let restantes = ordered.length;
  let first = true;
  let fits = Math.min(restantes, roomRows(y - 54));
  drawIndexCard(fits, true);
  if (!ordered.length) {
    text(page, "No hay facturas registradas en este trimestre.", cols[0], y - 14, 9, font, GRAY);
  }
  let usadas = 0;
  for (const { i, label } of ordered) {
    if (usadas >= fits) {
      pie(page, nPage++);
      page = pdf.addPage(A4);
      fondo(page);
      y = Hh - 50;
      restantes = ordered.length - ordered.findIndex((o) => o.label === label);
      fits = Math.min(restantes, roomRows(y));
      drawIndexCard(fits, false);
      usadas = 0;
    }
    first = false;
    const yy = y - 14;
    const gasto = i.type === "gasto";
    const chipW = bold.widthOfTextAtSize(label, 7.5) + 12;
    card(page, cols[0] - 2, yy + 11, chipW, 15, { r: 7.5, fill: gasto ? BRONZE_SOFT : rgb(0.91, 0.93, 0.95), shadow: false });
    text(page, label, cols[0] + 4, yy, 7.5, bold, gasto ? BRONZE : rgb(0.25, 0.32, 0.4));
    text(page, date(i.date), cols[1], yy, 8.5, font, GRAY);
    text(page, fit(i.partyName ?? "—", font, 9, cols[3] - cols[2] - 50), cols[2], yy, 9);
    right(page, money(i.base), cols[3] + 46, yy, 8.5, font, GRAY);
    right(page, money(i.ivaAmount), cols[4] + 46, yy, 8.5, font, GRAY);
    right(page, money(i.total), cols[5], yy, 9, bold);
    usadas++;
    if (usadas < fits) page.drawLine({ start: { x: cols[0], y: y - rowH + 2 }, end: { x: cols[5], y: y - rowH + 2 }, thickness: 0.4, color: LINE });
    y -= rowH;
  }
  void first;
  pie(page, nPage++);

  // Un documento por factura, con cabecera identificativa
  for (const { i, label } of ordered) {
    const stamp = `${label} · ${i.type === "gasto" ? "GASTO" : "INGRESO"} · ${date(i.date)} · ${i.partyName ?? "—"} · Total ${money(i.total)}`;
    const drawStamp = (p: PDFPage) => {
      const { width, height } = p.getSize();
      p.drawRectangle({ x: 0, y: height - 26, width, height: 26, color: INK, opacity: 0.94 });
      p.drawRectangle({ x: 0, y: height - 26, width: 5, height: 26, color: BRONZE });
      p.drawText(fit(stamp, bold, 8.5, width - 44), { x: 20, y: height - 17, size: 8.5, font: bold, color: WHITE });
    };
    const file = i.filePath ? await readStoredFile(i.filePath).catch(() => null) : null;

    if (file && i.mimeType === "application/pdf") {
      try {
        const src = await PDFDocument.load(file, { ignoreEncryption: true });
        const pages = await pdf.copyPages(src, src.getPageIndices());
        pages.forEach((p, k) => {
          pdf.addPage(p);
          if (k === 0) drawStamp(p);
        });
        continue;
      } catch {
        // si el PDF está dañado, se añade una página con los datos
      }
    }
    const p = pdf.addPage(A4);
    drawStamp(p);
    if (file && i.mimeType?.startsWith("image/")) {
      const img = i.mimeType === "image/png" ? await pdf.embedPng(file) : await pdf.embedJpg(file);
      const maxW = A4[0] - 60;
      const maxH = A4[1] - 70;
      const scale = Math.min(maxW / img.width, maxH / img.height, 1.5);
      const w = img.width * scale;
      const h = img.height * scale;
      p.drawImage(img, { x: (A4[0] - w) / 2, y: A4[1] - 40 - h, width: w, height: h });
    } else {
      let yy = A4[1] - 80;
      const rows: [string, string][] = [
        ["Registro sin documento adjunto", ""],
        ["Fecha", date(i.date)],
        ["Número", i.number ?? "—"],
        [i.type === "gasto" ? "Proveedor" : "Cliente", i.partyName ?? "—"],
        ["NIF", i.partyNif ?? "—"],
        ["Concepto", i.concept ?? "—"],
        ["Base imponible", money(i.base)],
        [`IVA (${i.ivaRate} %)`, money(i.ivaAmount)],
        [`IRPF (${i.irpfRate} %)`, money(i.irpfAmount)],
        ["Total", money(i.total)],
      ];
      for (const [k, v] of rows) {
        text(p, k, 50, yy, 11, v ? font : bold, v ? GRAY : INK);
        if (v) text(p, fit(v, bold, 11, 330), 200, yy, 11, bold);
        yy -= 20;
      }
    }
  }

  return { bytes: await pdf.save(), name: packageName(year, quarter, pkg.business?.name) };
}

// ---------- Excel ----------

export async function buildPackageExcel(year: number, quarter: number, businessId?: string) {
  const pkg = await loadPackage(year, quarter, businessId);
  const wb = new ExcelJS.Workbook();
  wb.creator = "Panel de Raquel";
  const eur = '#,##0.00 "€"';

  const resumen = wb.addWorksheet("Resumen");
  resumen.columns = [{ width: 42 }, { width: 18 }];
  resumen.addRow([`Facturas T${quarter} ${year}${pkg.business ? ` · ${pkg.business.name}` : ""}`]).font = { bold: true, size: 14 };
  resumen.addRow([]);
  const t = pkg.totals;
  const rows: [string, number][] = [
    ["Ingresos (base imponible)", t.ingresosBase],
    ["IVA repercutido", t.ingresosIva],
    ["Retenciones IRPF soportadas", t.ingresosIrpf],
    ["Gastos (base imponible)", t.gastosBase],
    ["IVA soportado", t.gastosIva],
    ["Resultado IVA (303, estimado)", t.ivaResultado],
    ["Rendimiento neto", t.beneficio],
  ];
  if (pkg.m130 != null) rows.push(["Pago fraccionado IRPF (130, estimado)", pkg.m130]);
  for (const [k, v] of rows) resumen.addRow([k, v]).getCell(2).numFmt = eur;
  resumen.addRow([]);
  resumen.addRow(["Nº de gastos", pkg.gastos.length]);
  resumen.addRow(["Nº de ingresos", pkg.ingresos.length]);
  resumen.addRow(["Importes orientativos. La gestoría debe validarlos."]).font = { italic: true, color: { argb: "FF5F6363" } };

  const sheet = (name: string, list: Inv[], prefix: string, partyLabel: string) => {
    const ws = wb.addWorksheet(name);
    ws.columns = [
      { header: "Ref.", key: "ref", width: 7 },
      { header: "Fecha", key: "date", width: 12 },
      { header: "Nº factura", key: "number", width: 16 },
      { header: partyLabel, key: "party", width: 30 },
      { header: "NIF", key: "nif", width: 14 },
      { header: "Concepto", key: "concept", width: 32 },
      { header: "Categoría", key: "category", width: 24 },
      { header: "Negocio", key: "business", width: 18 },
      { header: "Base", key: "base", width: 12, style: { numFmt: eur } },
      { header: "IVA %", key: "ivaRate", width: 8 },
      { header: "Cuota IVA", key: "iva", width: 12, style: { numFmt: eur } },
      { header: "IRPF %", key: "irpfRate", width: 8 },
      { header: "Retención", key: "irpf", width: 12, style: { numFmt: eur } },
      { header: "Total", key: "total", width: 12, style: { numFmt: eur } },
      { header: "Revisada", key: "status", width: 10 },
    ];
    ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF131515" } };
    list.forEach((i, n) =>
      ws.addRow({
        ref: `${prefix}${n + 1}`,
        date: i.date,
        number: i.number,
        party: i.partyName,
        nif: i.partyNif,
        concept: i.concept,
        category: i.category,
        business: i.business?.name,
        base: i.base,
        ivaRate: i.ivaRate,
        iva: i.ivaAmount,
        irpfRate: i.irpfRate,
        irpf: i.irpfAmount,
        total: i.total,
        status: i.status === "revisada" ? "Sí" : "No",
      }),
    );
    ws.getColumn("date").numFmt = "dd/mm/yyyy";
    if (list.length) {
      const last = list.length + 1;
      const totalRow = ws.addRow({
        party: "TOTAL",
        base: { formula: `SUM(I2:I${last})` },
        iva: { formula: `SUM(K2:K${last})` },
        irpf: { formula: `SUM(M2:M${last})` },
        total: { formula: `SUM(N2:N${last})` },
      });
      totalRow.font = { bold: true };
    }
    ws.views = [{ state: "frozen", ySplit: 1 }];
  };
  sheet("Gastos", pkg.gastos, "G", "Proveedor");
  sheet("Ingresos", pkg.ingresos, "I", "Cliente");

  const buffer = await wb.xlsx.writeBuffer();
  return { bytes: new Uint8Array(buffer as ArrayBuffer), name: packageName(year, quarter, pkg.business?.name) };
}
