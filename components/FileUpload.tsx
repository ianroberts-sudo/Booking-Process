import React, { useCallback, useState } from 'react';
import { Upload, FileText, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

interface FileUploadProps {
  onFileSelect: (file: File) => void;
  isAnalyzing: boolean;
  error?: string | null;
}

export const FileUpload: React.FC<FileUploadProps> = ({ onFileSelect, isAnalyzing, error }) => {
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setFileName(file.name);
      onFileSelect(file);
    }
  }, [onFileSelect]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setFileName(file.name);
      onFileSelect(file);
    }
  }, [onFileSelect]);

  return (
    <div className="w-full max-w-xl mx-auto">
      <div
        className={`relative flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-xl transition-all duration-300 ease-in-out
          ${dragActive ? 'border-indigo-500 bg-indigo-50 scale-[1.02]' : 'border-slate-300 bg-slate-50'}
          ${error ? 'border-red-400 bg-red-50' : ''}
        `}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          type="file"
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
          onChange={handleChange}
          accept="image/jpeg,image/png,image/webp,application/pdf,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
          disabled={isAnalyzing}
        />

        <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center px-4">
          {isAnalyzing ? (
            <>
              <Loader2 className="w-12 h-12 mb-4 text-indigo-600 animate-spin" />
              <p className="text-lg font-semibold text-indigo-900">Analyzing Document...</p>
              <p className="text-sm text-indigo-600 mt-2">Extracting PO Details with Gemini AI</p>
            </>
          ) : fileName ? (
            <>
              <CheckCircle className="w-12 h-12 mb-4 text-green-500" />
              <p className="text-lg font-semibold text-slate-700">{fileName}</p>
              <p className="text-sm text-slate-500 mt-1">Click or drag to replace</p>
            </>
          ) : (
            <>
              <Upload className={`w-12 h-12 mb-4 ${dragActive ? 'text-indigo-500' : 'text-slate-400'}`} />
              <p className="mb-2 text-lg font-medium text-slate-700">
                <span className="font-bold text-indigo-600">Click to upload</span> or drag and drop
              </p>
              <p className="text-sm text-slate-500">Delivery Paperwork (Image, PDF, Excel, CSV)</p>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="mt-4 flex items-center p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          <AlertCircle className="w-5 h-5 mr-3 flex-shrink-0" />
          <p>{error}</p>
        </div>
      )}
    </div>
  );
};