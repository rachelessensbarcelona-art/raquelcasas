import { buildPackagePdf, parsePackageParams } from "@/lib/gestora";

export const maxDuration = 120;

export async function GET(request: Request) {
  const { year, quarter, businessId } = parsePackageParams(new URL(request.url));
  const { bytes, name } = await buildPackagePdf(year, quarter, businessId);
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name)}.pdf`,
    },
  });
}
