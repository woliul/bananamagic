import React, { useState, useCallback, useRef, useEffect } from 'react';
import { removeBackground, editImage } from './services/geminiService';
import { fileToBase64, dataURLtoBase64 } from './utils/fileUtils';
import { DownloadIcon, XCircleIcon, PlusIcon, ShareIcon, UndoIcon, RedoIcon, CloseIcon, PhotoCameraIcon, AddPhotoAlternateIcon, FlipIcon, BackgroundReplaceIcon, WandStarsIcon } from './components/Icons';

interface ImageState {
    file: File;
    url: string;
}

const MaterialSpinner: React.FC = () => (
  <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-70 z-20 rounded-2xl">
    <svg className="animate-spin h-12 w-12 text-[#6750A4]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
  </div>
);

const UploadPlaceholder: React.FC<{ onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void }> = ({ onFileChange }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const handleAreaClick = () => fileInputRef.current?.click();

    return (
        <div 
          className="w-full h-full flex flex-col items-center justify-center text-gray-500 cursor-pointer"
          onClick={handleAreaClick}
        >
            <PhotoCameraIcon className="text-8xl text-[#6750A4] mb-4" />
            <p className="text-base font-medium text-gray-600">Tap to add a Photo</p>
            <input ref={fileInputRef} type="file" className="hidden" accept="image/*" onChange={onFileChange} />
        </div>
    );
};

const EditPromptModal: React.FC<{ isOpen: boolean; onClose: () => void; onSubmit: (prompt: string) => void; }> = ({ isOpen, onClose, onSubmit }) => {
    const [prompt, setPrompt] = useState('');

    useEffect(() => {
        if (isOpen) setPrompt('');
    }, [isOpen]);
    
    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (prompt.trim()) onSubmit(prompt.trim());
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={onClose}>
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
                <form onSubmit={handleSubmit}>
                    <h2 className="text-xl font-semibold text-gray-900 mb-2 flex items-center gap-3">
                        <WandStarsIcon className="text-2xl text-yellow-500"/>
                        Banana Magic
                    </h2>
                    <p className="text-gray-600 mb-4 text-sm">Describe any change you want to make to the image. Be creative!</p>
                    <textarea
                        value={prompt}
                        onChange={e => setPrompt(e.target.value)}
                        placeholder="e.g., make the person wear sunglasses..."
                        className="w-full px-4 py-3 bg-gray-100 text-gray-900 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6750A4] resize-none"
                        rows={3}
                        autoFocus
                    />
                    <div className="mt-6 flex justify-end gap-4">
                        <button type="button" onClick={onClose} className="px-5 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors">Cancel</button>
                        <button type="submit" className="px-5 py-2 text-sm font-medium text-white bg-[#6750A4] rounded-full hover:bg-[#5A458E] transition-colors disabled:opacity-50" disabled={!prompt.trim()}>Generate</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const App: React.FC = () => {
    const [originalImage, setOriginalImage] = useState<ImageState | null>(null);
    const [processedImageUrl, setProcessedImageUrl] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [isSharePopoverOpen, setIsSharePopoverOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [undoStack, setUndoStack] = useState<string[]>([]);
    const [redoStack, setRedoStack] = useState<string[]>([]);
    const [isFabOpen, setIsFabOpen] = useState(false);
    const [isPreviewingOriginal, setIsPreviewingOriginal] = useState(false);
    const shareRef = useRef<HTMLDivElement>(null);

    const currentImageUrl = processedImageUrl || originalImage?.url;
    const displayUrl = isPreviewingOriginal ? originalImage?.url : currentImageUrl;


    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (shareRef.current && !shareRef.current.contains(event.target as Node)) setIsSharePopoverOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            handleReset();
            setOriginalImage({ file, url: URL.createObjectURL(file) });
        }
    };

    const handleNewEdit = (editFunction: () => Promise<string>) => {
        setIsLoading(true);
        setError(null);
        setUndoStack(prev => (currentImageUrl ? [...prev, currentImageUrl] : prev));
        setRedoStack([]); // Clear redo stack on a new action

        editFunction()
            .then(resultUrl => {
                setProcessedImageUrl(resultUrl);
            })
            .catch(err => {
                setError(err instanceof Error ? err.message : 'An unknown error occurred.');
                setUndoStack(prev => prev.slice(0, -1)); // Revert undo stack if edit fails
            })
            .finally(() => {
                setIsLoading(false);
            });
    };

    const handleRemoveBackground = useCallback(async () => {
        if (!originalImage) return;
        setIsFabOpen(false);
        const performRemove = async () => {
            const { base64, mimeType } = await fileToBase64(originalImage.file);
            return await removeBackground(base64, mimeType);
        };
        handleNewEdit(performRemove);
    }, [originalImage, currentImageUrl]);
    
    const handleDownload = (format: 'png' | 'jpeg') => {
        if (!processedImageUrl) return;
        const link = document.createElement('a');
        const fileName = originalImage?.file.name.split('.')[0] || 'processed';
        
        if (format === 'png') {
            link.href = processedImageUrl;
            link.download = `${fileName}_edited.png`;
        } else {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.fillStyle = 'white';
                    ctx.fillRect(0, 0, canvas.width, canvas.height);
                    ctx.drawImage(img, 0, 0);
                    link.href = canvas.toDataURL('image/jpeg', 0.95);
                    link.download = `${fileName}_edited.jpg`;
                    link.click();
                }
            };
            img.src = processedImageUrl;
            return;
        }
        link.click();
    };

    const handleReset = () => {
        if (originalImage) URL.revokeObjectURL(originalImage.url);
        setOriginalImage(null);
        setProcessedImageUrl(null);
        setError(null);
        setIsSharePopoverOpen(false);
        setUndoStack([]);
        setRedoStack([]);
        setIsFabOpen(false);
    };

    const handleMagicEdit = useCallback(async (userPrompt: string) => {
        if (!processedImageUrl) return;
        const performEdit = async () => {
            const { base64, mimeType } = dataURLtoBase64(processedImageUrl);
            return await editImage(base64, mimeType, userPrompt);
        };
        handleNewEdit(performEdit);
    }, [processedImageUrl]);

    const handleUndo = () => {
        if (undoStack.length === 0) return;
        setIsFabOpen(false);
        
        const previousUrl = undoStack[undoStack.length - 1];
        
        if (currentImageUrl) setRedoStack(prev => [currentImageUrl, ...prev]);
        setUndoStack(prev => prev.slice(0, -1));
        setProcessedImageUrl(previousUrl);
    };

    const handleRedo = () => {
        if (redoStack.length === 0) return;
        setIsFabOpen(false);

        const nextUrl = redoStack[0];

        if (currentImageUrl) setUndoStack(prev => [...prev, currentImageUrl]);
        setRedoStack(prev => prev.slice(1));
        setProcessedImageUrl(nextUrl);
    };

    const handleModalSubmit = (prompt: string) => {
        handleMagicEdit(prompt);
        setIsEditModalOpen(false);
    };

    const FabAction: React.FC<{
        onClick: () => void;
        icon: React.ReactNode;
        label: string;
        disabled?: boolean;
    }> = ({ onClick, icon, label, disabled }) => (
        <button
            onClick={onClick}
            disabled={disabled}
            className="flex items-center justify-center gap-3 h-12 px-5 bg-[#EADDFF] text-[#1D192B] font-medium rounded-2xl shadow-md transition-all duration-200 hover:bg-[#DACEF2] hover:shadow-lg disabled:opacity-60 disabled:shadow-md disabled:cursor-not-allowed focus:outline-none focus:ring-2 ring-offset-2 ring-offset-white focus:ring-[#6750A4]"
        >
            {icon}
            <span>{label}</span>
        </button>
    );

    return (
        <div className="bg-white h-screen text-gray-800 font-sans flex flex-col relative overflow-hidden">
            <EditPromptModal 
                isOpen={isEditModalOpen} 
                onClose={() => setIsEditModalOpen(false)} 
                onSubmit={handleModalSubmit}
            />

            <header className="flex justify-between items-center h-16 px-4 flex-shrink-0">
                <button onClick={handleReset} className="flex items-center gap-2 px-4 py-2 text-lg font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
                    <AddPhotoAlternateIcon className="text-2xl" /> NEW
                </button>

                <div className="flex items-center gap-2">
                     <button onClick={handleUndo} disabled={undoStack.length === 0 || isLoading} className="p-3 disabled:opacity-50 text-gray-700 hover:bg-gray-100 rounded-full transition-colors"><UndoIcon className="text-2xl" /></button>
                     <button onClick={handleRedo} disabled={redoStack.length === 0 || isLoading} className="p-3 disabled:opacity-50 text-gray-700 hover:bg-gray-100 rounded-full transition-colors"><RedoIcon className="text-2xl" /></button>
                     <button
                        onMouseDown={() => setIsPreviewingOriginal(true)}
                        onMouseUp={() => setIsPreviewingOriginal(false)}
                        onMouseLeave={() => setIsPreviewingOriginal(false)}
                        onTouchStart={() => setIsPreviewingOriginal(true)}
                        onTouchEnd={() => setIsPreviewingOriginal(false)}
                        disabled={!processedImageUrl || isLoading}
                        className="p-3 disabled:opacity-50 text-gray-700 hover:bg-gray-100 rounded-full transition-colors"
                        aria-label="Preview original image"
                     >
                        <FlipIcon className="text-2xl" />
                     </button>
                     <div className="relative" ref={shareRef}>
                         <button onClick={() => currentImageUrl && setIsSharePopoverOpen(!isSharePopoverOpen)} disabled={!currentImageUrl} className="p-3 disabled:opacity-50 text-gray-700 hover:bg-gray-100 rounded-full transition-colors"><ShareIcon className="text-2xl" /></button>
                         {isSharePopoverOpen && currentImageUrl && (
                             <div className="absolute top-full right-0 mt-2 w-56 bg-white border border-gray-200 rounded-xl shadow-xl z-30 overflow-hidden">
                                <div className="p-2">
                                    <button onClick={() => { handleDownload('png'); setIsSharePopoverOpen(false); }} disabled={!processedImageUrl} className="w-full flex items-center gap-3 px-4 py-2 text-left text-sm text-gray-700 hover:bg-purple-50 hover:text-purple-800 rounded-lg transition-colors disabled:opacity-50">
                                        <DownloadIcon /> Download as PNG
                                    </button>
                                    <button onClick={() => { handleDownload('jpeg'); setIsSharePopoverOpen(false); }} disabled={!processedImageUrl} className="w-full flex items-center gap-3 px-4 py-2 mt-1 text-left text-sm text-gray-700 hover:bg-purple-50 hover:text-purple-800 rounded-lg transition-colors disabled:opacity-50">
                                        <DownloadIcon /> Download as JPG
                                    </button>
                                </div>
                            </div>
                        )}
                     </div>
                </div>
            </header>

            <main className="flex-grow flex flex-col items-center justify-start p-4 pt-8 pb-32">
                <div className="w-full max-w-2xl aspect-square flex items-center justify-center p-2 relative">
                    {isLoading && <MaterialSpinner />}
                    {displayUrl ? (
                        <img src={displayUrl} alt="Main display" className="object-contain max-h-full max-w-full rounded-xl" />
                    ) : (
                        <UploadPlaceholder onFileChange={handleFileChange} />
                    )}
                </div>

                {error && (
                    <div className="mt-6 p-3 w-full max-w-2xl bg-red-100 border border-red-300 text-red-800 rounded-lg flex items-center justify-center gap-3">
                        <XCircleIcon />
                        <p className="text-sm"><strong>Error:</strong> {error}</p>
                    </div>
                )}
            </main>
            
            {currentImageUrl && (
                <div className="fixed bottom-6 inset-x-0 z-40 flex flex-col-reverse items-center gap-4">
                    {/* Main FAB */}
                    <button
                        onClick={() => setIsFabOpen(!isFabOpen)}
                        className={`w-16 h-16 flex items-center justify-center bg-[#6750A4] text-white ${isFabOpen ? 'rounded-full' : 'rounded-2xl'} shadow-xl transition-all duration-300 transform hover:scale-105 hover:bg-[#5A458E] focus:outline-none focus:ring-4 focus:ring-purple-300`}
                        aria-label="Open actions menu"
                        aria-haspopup="true"
                        aria-expanded={isFabOpen}
                    >
                        <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
                            <div className={`absolute transition-all duration-300 ease-in-out ${isFabOpen ? 'opacity-0 rotate-45 scale-0' : 'opacity-100 rotate-0 scale-100'}`}>
                                <PlusIcon className="text-3xl" />
                            </div>
                            <div className={`absolute transition-all duration-300 ease-in-out ${isFabOpen ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 -rotate-45 scale-0'}`}>
                                <CloseIcon className="text-3xl" />
                            </div>
                        </div>
                    </button>
                    
                    {/* Action Buttons */}
                    <div 
                        className={`flex flex-col items-center gap-3 transition-all duration-300 ease-in-out ${isFabOpen ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}`}
                        aria-hidden={!isFabOpen}
                    >
                        <FabAction 
                            onClick={handleRemoveBackground}
                            icon={<BackgroundReplaceIcon />}
                            label="Remove Background"
                            disabled={!originalImage || isLoading}
                        />
                        <FabAction 
                            onClick={() => setIsEditModalOpen(true)}
                            icon={<WandStarsIcon />}
                            label="Banana Magic"
                            disabled={!processedImageUrl || isLoading}
                        />
                    </div>
                </div>
            )}
        </div>
    );
};

export default App;