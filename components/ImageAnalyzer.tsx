
import React, { useState, useCallback } from 'react';
import { analyzeImage } from '../services/geminiService';
import Button from './common/Button';
import Spinner from './common/Spinner';
import { ImageIcon, FileTextIcon } from './icons';

const ImageAnalyzer: React.FC = () => {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [prompt, setPrompt] = useState('');
  const [response, setResponse] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 4 * 1024 * 1024) { // 4MB limit
        setError('File size must be less than 4MB.');
        return;
      }
      setError('');
      setImageFile(file);
      if (file.type.startsWith('image/')) {
        setImagePreview(URL.createObjectURL(file));
      } else {
        setImagePreview('');
      }
      setResponse('');
    }
  };
  
  const handleAnalyze = useCallback(async () => {
    if (!imageFile || !prompt) {
      setError('Please upload a document and enter a prompt.');
      return;
    }
    setIsLoading(true);
    setError('');
    setResponse('');
    try {
      const result = await analyzeImage(prompt, imageFile);
      setResponse(result);
    } catch (err) {
      console.error('Document analysis failed:', err);
      setError('Failed to analyze the document. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [imageFile, prompt]);

  const renderPreview = () => {
    if (imagePreview) {
      return <img src={imagePreview} alt="Preview" className="rounded-lg max-h-64 mx-auto" />;
    }
    if (imageFile?.type === 'application/pdf') {
      return (
        <div className="text-center p-4 border border-slate-300 dark:border-slate-600 rounded-md bg-slate-50 dark:bg-slate-900/50">
          <FileTextIcon className="mx-auto h-12 w-12 text-slate-400" />
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 truncate">{imageFile.name}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-2 text-slate-900 dark:text-white">Document & Image Analyzer</h1>
      <p className="text-slate-600 dark:text-slate-400 mb-8">Upload a document or photo (e.g., a lease agreement, a photo of damages) and ask a question about it.</p>

      <div className="grid md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div>
            <label htmlFor="file-upload" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Upload Document</label>
            <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-slate-300 dark:border-slate-600 border-dashed rounded-md">
              <div className="space-y-1 text-center">
                <ImageIcon className="mx-auto h-12 w-12 text-slate-400" />
                <div className="flex text-sm text-slate-600 dark:text-slate-400">
                  <label htmlFor="file-upload" className="relative cursor-pointer bg-white dark:bg-slate-800 rounded-md font-medium text-primary-600 hover:text-primary-500 focus-within:outline-none">
                    <span>Upload a file</span>
                    <input id="file-upload" name="file-upload" type="file" className="sr-only" accept="image/png, image/jpeg, image/webp, application/pdf" onChange={handleFileChange} />
                  </label>
                  <p className="pl-1">or drag and drop</p>
                </div>
                <p className="text-xs text-slate-500">PDF, PNG, JPG, WEBP up to 4MB</p>
              </div>
            </div>
          </div>
          {imageFile && (
            <div className="mt-4">
              {renderPreview()}
            </div>
          )}
          <div>
            <label htmlFor="prompt" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Question / Prompt</label>
            <textarea
              id="prompt"
              name="prompt"
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full p-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-primary-500 focus:outline-none"
              placeholder="e.g., 'What does section 3 of this lease say about pets?' or 'Summarize this document.'"
            />
          </div>
          <Button onClick={handleAnalyze} isLoading={isLoading} disabled={!imageFile || !prompt}>
            Analyze Document
          </Button>
          {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
        </div>

        <div className="bg-white dark:bg-slate-800/50 p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-semibold mb-4 text-slate-900 dark:text-white">Analysis Result</h2>
          {isLoading ? (
            <Spinner />
          ) : (
            <div className="prose prose-slate dark:prose-invert max-w-none text-sm whitespace-pre-wrap">
              {response || 'The analysis from Gemini will appear here.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ImageAnalyzer;