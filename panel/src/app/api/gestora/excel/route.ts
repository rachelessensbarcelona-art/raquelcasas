import { buildPackageExcel, parsePackageParams } from "@/lib/gestora";

export async function GET(request: Request) {
  const { year, quarter, businessId } = parsePackageParams(new URL(request.url));
  const { bytes, name } = await buildPackageExcel(year, quarter, businessId);
  return new Response(bytes, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name)}.xlsx`,
    },
  });
}
