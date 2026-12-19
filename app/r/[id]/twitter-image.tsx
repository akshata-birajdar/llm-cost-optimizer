import { renderOgImage } from "@/lib/og";

export const alt = "LLM Cost Optimizer report";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return renderOgImage(id);
}
