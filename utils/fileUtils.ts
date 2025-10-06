export const fileToBase64 = (file: File): Promise<{ base64: string; mimeType: string }> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            const result = reader.result as string;
            const [header, base64] = result.split(',');
            if (!header || !base64) {
                return reject(new Error("Invalid file format."));
            }
            const mimeTypeMatch = header.match(/:(.*?);/);
            if (!mimeTypeMatch || !mimeTypeMatch[1]) {
                 return reject(new Error("Could not determine file MIME type."));
            }
            
            resolve({ base64, mimeType: mimeTypeMatch[1] });
        };
        reader.onerror = (error) => reject(error);
    });
};

export const dataURLtoBase64 = (dataUrl: string): { base64: string; mimeType: string } => {
    const [header, base64] = dataUrl.split(',');
    if (!header || !base64) {
        throw new Error("Invalid data URL format.");
    }
    const mimeTypeMatch = header.match(/:(.*?);/);
    if (!mimeTypeMatch || !mimeTypeMatch[1]) {
        throw new Error("Could not determine MIME type from data URL.");
    }
    return { base64, mimeType: mimeTypeMatch[1] };
};