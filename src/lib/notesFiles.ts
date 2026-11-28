// Prepare uploaded study notes for the AI summarizer.
// Images and PDFs go to the AI as base64; Excel and PowerPoint are converted to text in the browser.

export interface PreparedFile {
  name: string;
  mimeType: string;
  dataUrl?: string;
  text?: string;
}

export const SUMMARIZER_ACCEPT =
  "image/*,application/pdf,.pdf,.xls,.xlsx,.csv,.ppt,.pptx,.txt,.md";

export const MAX_FILE_BYTES = 20 * 1024 * 1024;

const readAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(`Could not read ${file.name}`));
    reader.readAsDataURL(file);
  });

const isSpreadsheet = (file: File) =>
  /\.(xlsx|xls|csv)$/i.test(file.name) ||
  file.type.includes("spreadsheet") ||
  file.type.includes("excel") ||
  file.type === "text/csv";

const isPresentation = (file: File) =>
  /\.(pptx|ppt)$/i.test(file.name) || file.type.includes("presentation") || file.type.includes("powerpoint");

const isPlainText = (file: File) => /\.(txt|md)$/i.test(file.name) || file.type.startsWith("text/");

const extractSpreadsheet = async (file: File): Promise<string> => {
  const XLSX = await import("xlsx");
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  return workbook.SheetNames.map((sheetName) => {
    const csv = XLSX.utils.sheet_to_csv(workbook.Sheets[sheetName]);
    return `Sheet: ${sheetName}\n${csv}`;
  })
    .join("\n\n")
    .slice(0, 40000);
};

const extractPresentation = async (file: File): Promise<string> => {
  const JSZip = (await import("jszip")).default;
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const slidePaths = Object.keys(zip.files)
    .filter((p) => /^ppt\/slides\/slide\d+\.xml$/.test(p))
    .sort((a, b) => {
      const n = (s: string) => Number(s.match(/slide(\d+)\.xml/)?.[1] || 0);
      return n(a) - n(b);
    });

  const slides: string[] = [];
  for (const path of slidePaths) {
    const xml = await zip.files[path].async("string");
    const texts = Array.from(xml.matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)).map((m) =>
      m[1].replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'"),
    );
    if (texts.length) slides.push(`Slide ${slides.length + 1}:\n${texts.join("\n")}`);
  }
  return slides.join("\n\n").slice(0, 40000);
};

export const prepareFileForSummary = async (file: File): Promise<PreparedFile> => {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error(`${file.name} is larger than 20MB. Please upload a smaller file.`);
  }

  if (file.type.startsWith("image/") || file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
    return {
      name: file.name,
      mimeType: /\.pdf$/i.test(file.name) ? "application/pdf" : (file.type || "image/jpeg"),
      dataUrl: (await readAsDataUrl(file)).replace(/^data:[^;]*;base64,/, `data:${/\.pdf$/i.test(file.name) ? "application/pdf" : (file.type || "image/jpeg")};base64,`),
    };
  }

  if (isSpreadsheet(file)) {
    const text = await extractSpreadsheet(file);
    if (!text.trim()) throw new Error(`No readable data found in ${file.name}.`);
    return { name: file.name, mimeType: "text/plain", text };
  }

  if (isPresentation(file)) {
    if (/\.ppt$/i.test(file.name)) {
      throw new Error(`Old .ppt files aren't supported — please save ${file.name} as .pptx or PDF.`);
    }
    const text = await extractPresentation(file);
    if (!text.trim()) throw new Error(`No readable text found in ${file.name}.`);
    return { name: file.name, mimeType: "text/plain", text };
  }

  if (isPlainText(file)) {
    const text = (await file.text()).slice(0, 40000);
    if (!text.trim()) throw new Error(`${file.name} is empty.`);
    return { name: file.name, mimeType: "text/plain", text };
  }

  throw new Error(`${file.name} isn't supported. Use a photo, PDF, Excel, or PowerPoint file.`);
};
