// Pembuat PDF sederhana tanpa pustaka luar: teks per baris, satu halaman.

// Escape karakter khusus PDF pada teks.
function escapeText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

// Bangun dokumen PDF dari judul dan daftar baris teks.
export function buildPdf(title: string, lines: string[]): Buffer {
  const contentLines = ["BT /F1 16 Tf 40 800 Td (" + escapeText(title) + ") Tj ET"];
  let yPosition = 770;
  for (const line of lines) {
    contentLines.push("BT /F1 11 Tf 40 " + yPosition + " Td (" + escapeText(line) + ") Tj ET");
    yPosition -= 18;
  }
  const content = Buffer.from(contentLines.join("\n"), "utf8");
  const objects: Buffer[] = [
    Buffer.from("<< /Type /Catalog /Pages 2 0 R >>"),
    Buffer.from("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"),
    Buffer.from("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>"),
    Buffer.concat([Buffer.from("<< /Length " + content.length + " >>\nstream\n"), content, Buffer.from("\nendstream")]),
    Buffer.from("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
  ];
  const chunks: Buffer[] = [Buffer.from("%PDF-1.4\n")];
  const offsets: number[] = [];
  let position = chunks[0].length;
  objects.forEach((object, index) => {
    offsets.push(position);
    const chunk = Buffer.concat([Buffer.from((index + 1) + " 0 obj\n"), object, Buffer.from("\nendobj\n")]);
    chunks.push(chunk);
    position += chunk.length;
  });
  const xref = "xref\n0 6\n0000000000 65535 f \n" + offsets.map((offset) => String(offset).padStart(10, "0") + " 00000 n \n").join("");
  chunks.push(Buffer.from(xref + "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + position + "\n%%EOF"));
  return Buffer.concat(chunks);
}
