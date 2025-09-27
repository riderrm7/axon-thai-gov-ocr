import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import FileUploadZone from './FileUploadZone';
import AccuracyMeter from './AccuracyMeter';
import AgentStatusCard from './AgentStatusCard';
import ProcessingRounds from './ProcessingRounds';
import MarkdownPreview from './MarkdownPreview';
import { ProcessingStatus } from '@shared/schema';

interface ProcessingDashboardProps {
  onStatusChange?: (status: ProcessingStatus) => void;
}

export default function ProcessingDashboard({ onStatusChange }: ProcessingDashboardProps) {
  // todo: remove mock functionality when integrating with real backend
  const [selectedFile, setSelectedFile] = useState<File | undefined>();
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentAccuracy, setCurrentAccuracy] = useState(0);
  const [currentRound, setCurrentRound] = useState(1);
  const [extractorStatus, setExtractorStatus] = useState<'idle' | 'running' | 'completed' | 'error'>('idle');
  const [verifierStatus, setVerifierStatus] = useState<'idle' | 'running' | 'completed' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [finalMarkdown, setFinalMarkdown] = useState('');
  const [processingCompleted, setProcessingCompleted] = useState(false);

  // todo: remove mock data when implementing real processing
  const mockRounds = [
    {
      round: 1,
      status: 'completed' as const,
      accuracy: 78.5,
      improvements: ['Upscale 1.5x', 'Threshold adjustment'],
      duration: '45s'
    },
    {
      round: 2,
      status: 'completed' as const,
      accuracy: 84.2,
      improvements: ['Thai digit whitelist', 'Dual-OCR rescue'],
      duration: '52s'
    },
    {
      round: 3,
      status: 'running' as const,
      accuracy: 87.1,
      improvements: ['Dictionary enhancement', 'Deskew correction'],
      duration: undefined
    },
    {
      round: 4,
      status: 'pending' as const,
      accuracy: 0,
      improvements: [],
      duration: undefined
    }
  ];

  const sampleMarkdown = `![seal](/images/seal.png)

# หนังสือราชการ
**ที่** นร ๐๑๐๕/๒๕๖๘  
**เรื่อง** ขอความร่วมมือการปฏิบัติงาน  

ลงวันที่ ๑๕ กันยายน พ.ศ. ๒๕๖๘

เรียน อธิบดีกรมการปกครอง

## รายละเอียด

ด้วยกระทรวงมหาดไทยมีความประสงค์จะดำเนินการจัดทำโครงการพัฒนาระบบ OCR สำหรับเอกสารราชการไทย เพื่อเพิ่มประสิทธิภาพในการประมวลผลเอกสาร จึงขอความร่วมมือในการ:

- การทดสอบระบบกับเอกสารจริง
- การตรวจสอบความถูกต้องของผลลัพธ์
- การให้ข้อเสนอแนะเพื่อการปรับปรุง

## ข้อมูลเทคนิค

| หัวข้อ | รายละเอียด |
|--------|------------|
| ความแม่นยำ | ≥ ๙๐% |
| ภาษาที่รองรับ | ไทย + เลขไทย |
| รูปแบบไฟล์ | PDF, PNG, JPG |

จึงเรียนมาเพื่อโปรดพิจารณา

**ลงชื่อ**  
(นายสมชาย ใจดี)  
อธิบดีกรมเทคโนโลยีสารสนเทศ`;

  const handleFileSelect = (file: File) => {
    console.log('Processing document:', file?.name);
    setSelectedFile(file);
    
    if (file) {
      // todo: replace with real API call to backend
      simulateProcessing();
    }
  };

  const simulateProcessing = () => {
    setIsProcessing(true);
    setProcessingCompleted(false);
    setExtractorStatus('running');
    setVerifierStatus('idle');
    setProgress(0);
    setCurrentAccuracy(0);
    
    // Notify parent component of status change
    onStatusChange?.({
      status: 'extracting',
      current_round: 1,
      accuracy: 0,
      message: 'Starting extraction process...'
    });

    // Simulate extractor agent
    const extractorInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(extractorInterval);
          setExtractorStatus('completed');
          setCurrentAccuracy(78.5); // First round accuracy
          
          // Start verifier after small delay
          setTimeout(() => {
            setVerifierStatus('running');
            setProgress(0);
            
            onStatusChange?.({
              status: 'verifying',
              current_round: 1,
              accuracy: 78.5,
              message: 'Verifying extraction accuracy...'
            });
            
            const verifierInterval = setInterval(() => {
              setProgress(prev => {
                if (prev >= 100) {
                  clearInterval(verifierInterval);
                  setVerifierStatus('completed');
                  
                  // Complete processing after final round
                  setTimeout(() => {
                    setCurrentAccuracy(91.2); // Final accuracy
                    setCurrentRound(4);
                    setFinalMarkdown(sampleMarkdown);
                    setProcessingCompleted(true);
                    setIsProcessing(false);
                    
                    onStatusChange?.({
                      status: 'completed',
                      current_round: 4,
                      accuracy: 91.2,
                      message: 'Document processing completed successfully'
                    });
                  }, 1000);
                  
                  return 100;
                }
                return prev + 12;
              });
            }, 200);
          }, 500);
          
          return 100;
        }
        return prev + 8;
      });
    }, 150);
  };

  if (!selectedFile && !isProcessing && !processingCompleted) {
    return (
      <div className="container mx-auto p-6 max-w-4xl" data-testid="upload-state">
        <div className="space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-semibold">Upload Government Document</h2>
            <p className="text-muted-foreground">
              Upload a Thai government document (PDF, PNG, or JPG) to begin OCR processing
            </p>
          </div>
          
          <FileUploadZone
            onFileSelect={handleFileSelect}
            isProcessing={isProcessing}
            selectedFile={selectedFile}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl" data-testid="processing-dashboard">
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left Column - Controls and Status */}
        <div className="lg:col-span-1 space-y-6">
          {/* File Info */}
          {selectedFile && (
            <FileUploadZone
              onFileSelect={handleFileSelect}
              isProcessing={isProcessing}
              selectedFile={selectedFile}
            />
          )}
          
          {/* Accuracy Meter */}
          <Card data-testid="card-accuracy-overview">
            <CardHeader>
              <CardTitle className="text-lg">Overall Accuracy</CardTitle>
            </CardHeader>
            <CardContent>
              <AccuracyMeter 
                accuracy={currentAccuracy}
                threshold={90}
                size="lg"
              />
            </CardContent>
          </Card>
          
          {/* Agent Status */}
          <div className="space-y-4">
            <AgentStatusCard
              type="extractor"
              status={extractorStatus}
              progress={extractorStatus === 'running' ? progress : 100}
              message={extractorStatus === 'running' ? 'Processing Thai text and numerals...' : 
                      extractorStatus === 'completed' ? 'Successfully extracted content' : ''}
              confidence={extractorStatus === 'completed' ? 0.92 : undefined}
              lastRun={extractorStatus === 'completed' ? '2 minutes ago' : undefined}
            />
            
            <AgentStatusCard
              type="verifier"
              status={verifierStatus}
              progress={verifierStatus === 'running' ? progress : 100}
              message={verifierStatus === 'running' ? 'Calculating accuracy scores...' : 
                      verifierStatus === 'completed' ? 'Accuracy validation complete' : 'Waiting for extraction'}
              confidence={verifierStatus === 'completed' ? 0.89 : undefined}
              lastRun={verifierStatus === 'completed' ? '1 minute ago' : undefined}
            />
          </div>
        </div>
        
        {/* Middle Column - Processing Rounds */}
        <div className="lg:col-span-1">
          <ProcessingRounds 
            rounds={mockRounds}
            currentRound={currentRound}
            targetAccuracy={90}
          />
        </div>
        
        {/* Right Column - Markdown Preview */}
        <div className="lg:col-span-1">
          {processingCompleted && finalMarkdown ? (
            <MarkdownPreview 
              markdown={finalMarkdown}
              accuracy={currentAccuracy}
              rounds={currentRound}
              filename={selectedFile?.name?.replace(/\.[^/.]+$/, '.md') || 'document.md'}
            />
          ) : (
            <Card className="h-full flex items-center justify-center" data-testid="card-preview-placeholder">
              <CardContent className="text-center space-y-3">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto">
                  <span className="text-2xl text-muted-foreground">📄</span>
                </div>
                <div>
                  <h3 className="font-medium">Document Preview</h3>
                  <p className="text-sm text-muted-foreground">
                    {isProcessing ? 'Processing document...' : 'Markdown preview will appear here'}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}