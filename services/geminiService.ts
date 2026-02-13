import { GoogleGenAI, Type } from "@google/genai";
import { ExtractedInfo } from "../types";
import * as XLSX from "xlsx";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Analyzes the uploaded delivery paperwork (Image, CSV, Excel) to extract PO Number and Supplier.
 */
export const analyzePaperwork = async (file: File): Promise<ExtractedInfo> => {
  try {
    const modelId = "gemini-3-flash-preview"; 
    let contents: any;

    const isSpreadsheet = 
      file.type === 'text/csv' || 
      file.type.includes('excel') || 
      file.type.includes('spreadsheet') ||
      file.name.endsWith('.csv') || 
      file.name.endsWith('.xlsx') || 
      file.name.endsWith('.xls');

    if (isSpreadsheet) {
      // Handle Spreadsheet
      const arrayBuffer = await file.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const csvText = XLSX.utils.sheet_to_csv(worksheet);

      const prompt = `
        Analyze this delivery manifest data (converted from spreadsheet). 
        Extract the "Purchase Order Number" (often labeled as PO#, P.O. No, or Order Ref) and the "Supplier Name".
        Clean up the PO number (remove 'PO-' prefix if you want, but preferably keep the raw number found).
        If multiple POs are found, return the first one.
        
        Data:
        ${csvText.substring(0, 10000)} 
      `;
      // Limit text length to avoid token limits if file is huge, though Gemini Flash has large context.

      contents = {
        parts: [{ text: prompt }]
      };

    } else {
      // Handle Image
      const base64Image = await fileToBase64(file);
      const prompt = `
        Analyze this delivery paperwork image. 
        Extract the "Purchase Order Number" (often labeled as PO#, P.O. No, or Order Ref) and the "Supplier Name".
        Clean up the PO number (remove 'PO-' prefix if you want, but preferably keep the raw number found).
        If multiple POs are found, return the first one.
      `;

      contents = {
        parts: [
          {
            inlineData: {
              data: base64Image,
              mimeType: file.type || "image/png",
            },
          },
          {
            text: prompt,
          },
        ],
      };
    }

    const response = await ai.models.generateContent({
      model: modelId,
      contents: contents,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            poNumber: {
              type: Type.STRING,
              description: 'The purchase order number.',
            },
            supplier: {
              type: Type.STRING,
              description: 'The supplier name.',
            },
          },
        },
      },
    });

    const text = response.text || "{}";
    const parsed = JSON.parse(text);

    return {
      poNumber: parsed.poNumber || null,
      supplier: parsed.supplier || null,
      confidence: 0.9,
    };

  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return {
      poNumber: null,
      supplier: null,
      confidence: 0,
    };
  }
};

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      // Remove the data URL prefix (e.g., "data:image/jpeg;base64,")
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = error => reject(error);
  });
};