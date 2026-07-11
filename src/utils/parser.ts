import * as pdfjsLib from 'pdfjs-dist/build/pdf';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.js?url';
import mammoth from 'mammoth';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

async function extractTextFromPDF(arrayBuffer: ArrayBuffer): Promise<string> {
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= pdf.numPages; i += 1) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items.map((item: any) => item.str).join(' ');
    pages.push(pageText);
  }
  return pages.join('\n\n');
}

async function extractTextFromDOCX(arrayBuffer: ArrayBuffer): Promise<string> {
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value;
}

export async function parseFileText(file: File): Promise<string> {
  const extension = file.name.split('.').pop()?.toLowerCase();
  const arrayBuffer = await file.arrayBuffer();

  if (extension === 'pdf') {
    return extractTextFromPDF(arrayBuffer);
  }

  if (extension === 'docx') {
    return extractTextFromDOCX(arrayBuffer);
  }

  throw new Error('Unsupported file type. Please upload a PDF or DOCX file.');
}

export async function parseResumeFile(file: File): Promise<string> {
  return parseFileText(file);
}

export async function parseJobDescriptionFile(file: File): Promise<string> {
  return parseFileText(file);
}
