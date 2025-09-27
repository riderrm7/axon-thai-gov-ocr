import { useState } from 'react';
import FileUploadZone from '../FileUploadZone';

export default function FileUploadZoneExample() {
  const [selectedFile, setSelectedFile] = useState<File | undefined>();
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFileSelect = (file: File) => {
    console.log('File selected:', file?.name);
    setSelectedFile(file);
    // Simulate processing for demo
    if (file) {
      setIsProcessing(true);
      setTimeout(() => setIsProcessing(false), 2000);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <FileUploadZone 
        onFileSelect={handleFileSelect}
        isProcessing={isProcessing}
        selectedFile={selectedFile}
      />
    </div>
  );
}