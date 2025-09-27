import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileText, Image, FileCheck } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface FileUploadZoneProps {
  onFileSelect: (file: File) => void;
  isProcessing: boolean;
  selectedFile?: File;
}

export default function FileUploadZone({ onFileSelect, isProcessing, selectedFile }: FileUploadZoneProps) {
  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      onFileSelect(acceptedFiles[0]);
    }
  }, [onFileSelect]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'image/png': ['.png'],
      'image/jpeg': ['.jpg', '.jpeg']
    },
    multiple: false,
    disabled: isProcessing
  });

  const getFileIcon = (file: File) => {
    if (file.type === 'application/pdf') return <FileText className="w-6 h-6" />;
    if (file.type.startsWith('image/')) return <Image className="w-6 h-6" />;
    return <FileCheck className="w-6 h-6" />;
  };

  if (selectedFile && !isProcessing) {
    return (
      <Card className="p-8 border-2 border-dashed border-primary/20 hover-elevate" data-testid="file-selected-zone">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary/10 rounded-lg text-primary">
              {getFileIcon(selectedFile)}
            </div>
            <div>
              <h3 className="font-medium text-foreground" data-testid="text-filename">{selectedFile.name}</h3>
              <p className="text-sm text-muted-foreground">
                {(selectedFile.size / 1024 / 1024).toFixed(2)} MB • {selectedFile.type}
              </p>
            </div>
          </div>
          <Button 
            variant="outline" 
            onClick={() => onFileSelect(null as any)}
            data-testid="button-remove-file"
          >
            Remove
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card 
      {...getRootProps()}
      className={`p-12 border-2 border-dashed transition-colors cursor-pointer hover-elevate ${
        isDragActive 
          ? 'border-primary bg-primary/5' 
          : 'border-muted-foreground/25 hover:border-primary/50'
      } ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
      data-testid="file-upload-zone"
    >
      <input {...getInputProps()} />
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="p-4 bg-muted rounded-full">
          <Upload className="w-8 h-8 text-muted-foreground" />
        </div>
        <div>
          <h3 className="text-lg font-medium mb-2">
            {isDragActive ? 'Drop your document here' : 'Upload Thai Government Document'}
          </h3>
          <p className="text-muted-foreground mb-4">
            Drag and drop a PDF, PNG, or JPG file here, or click to browse
          </p>
          <div className="flex gap-2 justify-center text-xs text-muted-foreground">
            <span className="px-2 py-1 bg-muted rounded">PDF</span>
            <span className="px-2 py-1 bg-muted rounded">PNG</span>
            <span className="px-2 py-1 bg-muted rounded">JPG</span>
          </div>
        </div>
        {!isDragActive && (
          <Button className="mt-2" data-testid="button-browse-files">
            Browse Files
          </Button>
        )}
      </div>
    </Card>
  );
}