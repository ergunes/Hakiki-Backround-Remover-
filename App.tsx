
import React, { useState, useCallback, useRef } from 'react';
import { removeBackgroundFromImage } from './services/geminiService';
import { fileToBase64 } from './utils/fileUtils';
import { UploadIcon, MagicWandIcon, DownloadIcon, LoadingSpinnerIcon, ErrorIcon } from './components/icons';

type ImageState = {
  base64: string;
  mimeType: string;
} | null;

const App: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<ImageState>(null);
  const [processedImage, setProcessedImage] = useState<ImageState>(null);
  const [prompt, setPrompt] = useState<string>('Remove the background');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setError(null);
      setProcessedImage(null);
      setIsLoading(true);
      try {
        const { base64, mimeType } = await fileToBase64(file);
        setOriginalImage({ base64, mimeType });
      } catch (err) {
        setError('Failed to read the image file. Please try another one.');
        setOriginalImage(null);
      } finally {
        setIsLoading(false);
      }
    }
  }, []);

  const handleRemoveBackground = useCallback(async () => {
    if (!originalImage) {
      setError('Please upload an image first.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setProcessedImage(null);

    try {
      const result = await removeBackgroundFromImage(originalImage.base64, originalImage.mimeType, prompt);
      if (result) {
        setProcessedImage(result);
      } else {
        throw new Error('The AI model did not return an image. Please try again or adjust your prompt.');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
      setError(`Failed to process image: ${errorMessage}`);
    } finally {
      setIsLoading(false);
    }
  }, [originalImage, prompt]);

  const triggerFileSelect = () => fileInputRef.current?.click();
  
  const resetState = () => {
    setOriginalImage(null);
    setProcessedImage(null);
    setError(null);
    setIsLoading(false);
    if(fileInputRef.current) {
        fileInputRef.current.value = "";
    }
  }

  return (
    <div className="bg-gray-900 min-h-screen text-white font-sans p-4 sm:p-6 md:p-8">
      <div className="max-w-6xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">
            AI Background Remover
          </h1>
          <p className="text-gray-400 mt-2">Upload a photo, describe the edit, and let Gemini work its magic.</p>
        </header>

        <main className="bg-gray-800/50 rounded-2xl shadow-2xl p-4 sm:p-8 backdrop-blur-sm border border-gray-700">
          {!originalImage && !isLoading && (
            <div
              className="border-4 border-dashed border-gray-600 rounded-xl p-12 text-center cursor-pointer hover:border-purple-500 hover:bg-gray-800 transition-all duration-300"
              onClick={triggerFileSelect}
            >
              <input
                type="file"
                accept="image/png, image/jpeg, image/webp"
                onChange={handleImageUpload}
                ref={fileInputRef}
                className="hidden"
              />
              <UploadIcon className="w-16 h-16 mx-auto text-gray-500 mb-4" />
              <h3 className="text-xl font-semibold text-gray-200">Click to upload an image</h3>
              <p className="text-gray-400 mt-1">PNG, JPG, or WEBP. Max 10MB.</p>
            </div>
          )}
          
          {isLoading && !originalImage && (
             <div className="flex flex-col items-center justify-center p-12">
                <LoadingSpinnerIcon className="w-16 h-16 text-purple-500" />
                <p className="mt-4 text-lg text-gray-300">Processing your image...</p>
             </div>
          )}

          {originalImage && (
            <div className="flex flex-col gap-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="flex flex-col items-center">
                  <h3 className="text-2xl font-bold mb-4 text-gray-300">Original</h3>
                  <img src={`data:${originalImage.mimeType};base64,${originalImage.base64}`} alt="Original" className="rounded-xl shadow-lg w-full object-contain max-h-[60vh]" />
                </div>
                <div className="flex flex-col items-center">
                  <h3 className="text-2xl font-bold mb-4 text-gray-300">Result</h3>
                  <div className="w-full aspect-square md:aspect-auto h-full bg-gray-900/50 rounded-xl flex items-center justify-center border-2 border-dashed border-gray-700">
                    {isLoading && (
                      <div className="flex flex-col items-center text-center p-4">
                        <LoadingSpinnerIcon className="w-12 h-12 text-purple-500" />
                        <p className="mt-4 text-lg text-gray-300">Removing background...</p>
                         <p className="mt-2 text-sm text-gray-400">This may take a moment.</p>
                      </div>
                    )}
                    {error && (
                        <div className="flex flex-col items-center text-center p-4">
                            <ErrorIcon className="w-12 h-12 text-red-500" />
                            <p className="mt-4 text-lg text-red-400">An Error Occurred</p>
                            <p className="mt-2 text-sm text-gray-400 max-w-sm">{error}</p>
                        </div>
                    )}
                    {processedImage && !isLoading && (
                      <img src={`data:${processedImage.mimeType};base64,${processedImage.base64}`} alt="Processed" className="rounded-xl shadow-lg w-full object-contain max-h-[60vh]" />
                    )}
                    {!processedImage && !isLoading && !error && (
                      <div className="text-gray-500">The result will appear here.</div>
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-gray-900/50 p-6 rounded-xl border border-gray-700">
                <div className="flex flex-col md:flex-row items-center gap-4">
                  <div className="w-full flex-grow">
                     <label htmlFor="prompt" className="block text-sm font-medium text-gray-400 mb-1">Editing instruction</label>
                     <input
                      id="prompt"
                      type="text"
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      className="w-full bg-gray-800 border-gray-600 rounded-lg p-3 text-white placeholder-gray-500 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition"
                      placeholder="e.g., make the background transparent"
                      disabled={isLoading}
                    />
                  </div>
                  <button
                    onClick={handleRemoveBackground}
                    disabled={isLoading || !prompt}
                    className="w-full md:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-purple-600 text-white font-semibold rounded-lg shadow-md hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors duration-300"
                  >
                    <MagicWandIcon className="w-5 h-5" />
                    <span>{isLoading ? 'Processing...' : 'Apply Magic'}</span>
                  </button>
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-4">
                 <button
                    onClick={resetState}
                    className="w-full sm:w-auto px-6 py-2 bg-gray-700 text-white font-semibold rounded-lg hover:bg-gray-600 transition-colors"
                  >
                    Start Over
                 </button>
                 {processedImage && (
                    <a
                      href={`data:${processedImage.mimeType};base64,${processedImage.base64}`}
                      download={`processed-image.${processedImage.mimeType.split('/')[1] || 'png'}`}
                      className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 transition-colors"
                    >
                      <DownloadIcon className="w-5 h-5" />
                      Download Result
                    </a>
                 )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default App;
