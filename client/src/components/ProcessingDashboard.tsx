import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import FileUploadZone from './FileUploadZone';
import AccuracyMeter from './AccuracyMeter';
import AgentStatusCard from './AgentStatusCard';
import ProcessingRounds from './ProcessingRounds';
import MarkdownPreview from './MarkdownPreview';
import FieldSeparatedView from './FieldSeparatedView';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ProcessingStatus } from '@shared/schema';
import { apiClient, type ProcessingStatusResponse, type DocumentResult } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

interface ProcessingDashboardProps {
  onStatusChange?: (status: ProcessingStatus) => void;
}

export default function ProcessingDashboard({ onStatusChange }: ProcessingDashboardProps) {
  const [selectedFile, setSelectedFile] = useState<File | undefined>();
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentAccuracy, setCurrentAccuracy] = useState(0);
  const [currentRound, setCurrentRound] = useState(1);
  const [extractorStatus, setExtractorStatus] = useState<'idle' | 'running' | 'completed' | 'error'>('idle');
  const [verifierStatus, setVerifierStatus] = useState<'idle' | 'running' | 'completed' | 'error'>('idle');
  const [finalMarkdown, setFinalMarkdown] = useState('');
  const [processingCompleted, setProcessingCompleted] = useState(false);
  const [currentDocId, setCurrentDocId] = useState<string | null>(null);
  const [processingRounds, setProcessingRounds] = useState<any[]>([]);
  const [demoMode, setDemoMode] = useState(false);
  const { toast } = useToast();
  
  // Polling for status updates
  const pollingInterval = useRef<NodeJS.Timeout | null>(null);

  // todo: remove mock data when implementing real processing
  const mockRounds = [
    {
      round: 1,
      status: 'completed' as const,
      accuracy: 78.5,
      improvements: ['Upscale 1.5x', 'Threshold adjustment'],
      duration: '45s',
      improvementDetails: {
        preprocessing: ['Increased image resolution by 1.5x', 'Applied adaptive threshold filter', 'Enhanced contrast for Thai characters'],
        ocr_settings: ['Enabled Thai language detection', 'Adjusted confidence threshold to 0.8', 'Activated Thai numeral recognition'],
        suggestions: ['Focus on document header area', 'Improve line detection accuracy'],
        accuracy_gain: 6.5,
        processing_time: '45s'
      }
    },
    {
      round: 2,
      status: 'completed' as const,
      accuracy: 84.2,
      improvements: ['Thai digit whitelist', 'Dual-OCR rescue'],
      duration: '52s',
      improvementDetails: {
        preprocessing: ['Applied noise reduction filter', 'Enhanced edge detection for Thai text'],
        ocr_settings: ['Enabled Thai digit whitelist (๐-๙)', 'Activated dual-OCR validation', 'Improved character segmentation'],
        suggestions: ['Optimize table detection', 'Enhanced government seal recognition'],
        accuracy_gain: 5.7,
        processing_time: '52s'
      }
    },
    {
      round: 3,
      status: 'running' as const,
      accuracy: 87.1,
      improvements: ['Dictionary enhancement', 'Deskew correction'],
      duration: undefined,
      improvementDetails: {
        preprocessing: ['Applied automatic deskew correction', 'Enhanced page border detection'],
        ocr_settings: ['Loaded Thai government terms dictionary', 'Improved word-level validation'],
        suggestions: ['Fine-tune character spacing', 'Optimize signature area detection'],
        accuracy_gain: 2.9,
        processing_time: 'In progress...'
      }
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

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollingInterval.current) {
        clearInterval(pollingInterval.current);
      }
    };
  }, []);

  const handleFileSelect = async (file: File) => {
    if (!file) {
      // Reset state when file is removed
      setSelectedFile(undefined);
      setIsProcessing(false);
      setProcessingCompleted(false);
      setCurrentDocId(null);
      setCurrentAccuracy(0);
      setCurrentRound(1);
      setFinalMarkdown('');
      setProcessingRounds([]);
      if (pollingInterval.current) {
        clearInterval(pollingInterval.current);
        pollingInterval.current = null;
      }
      return;
    }

    console.log('Processing document:', file.name);
    setSelectedFile(file);
    
    try {
      setIsProcessing(true);
      setProcessingCompleted(false);
      setCurrentAccuracy(0);
      setCurrentRound(1);
      
      // Upload the file and start processing
      const uploadResponse = await apiClient.uploadDocument(file);
      setCurrentDocId(uploadResponse.doc_id);
      
      toast({
        title: 'Upload successful',
        description: `${file.name} uploaded successfully. Processing started.`
      });
      
      // Start polling for status updates
      startPolling(uploadResponse.doc_id);
      
    } catch (error) {
      console.error('Upload failed:', error);
      toast({
        title: 'Upload failed',
        description: error instanceof Error ? error.message : 'Failed to upload file',
        variant: 'destructive'
      });
      setIsProcessing(false);
    }
  };

  const startPolling = (docId: string) => {
    // Clear any existing polling
    if (pollingInterval.current) {
      clearInterval(pollingInterval.current);
    }
    
    // Poll every 2 seconds for status updates
    pollingInterval.current = setInterval(async () => {
      try {
        const status = await apiClient.getProcessingStatus(docId);
        updateUIFromStatus(status);
        
        // If processing is complete, get the final document
        if (status.status === 'completed') {
          clearInterval(pollingInterval.current!);
          pollingInterval.current = null;
          
          try {
            const document = await apiClient.getDocument(docId);
            setFinalMarkdown(document.extracted_content);
            setProcessingRounds(document.processing_rounds);
            setProcessingCompleted(true);
            setIsProcessing(false);
            
            toast({
              title: 'Processing complete!',
              description: `Document processed with ${document.final_accuracy.toFixed(1)}% accuracy in ${document.rounds_completed} rounds.`,
              variant: document.target_achieved ? 'default' : 'destructive'
            });
          } catch (error) {
            console.error('Failed to get final document:', error);
            toast({
              title: 'Error retrieving document',
              description: 'Processing completed but failed to retrieve final result.',
              variant: 'destructive'
            });
          }
        } else if (status.status === 'error') {
          clearInterval(pollingInterval.current!);
          pollingInterval.current = null;
          setIsProcessing(false);
          
          toast({
            title: 'Processing failed',
            description: status.message,
            variant: 'destructive'
          });
        }
        
      } catch (error) {
        console.error('Failed to get processing status:', error);
        // Continue polling on API errors, but show a warning
      }
    }, 2000);
  };

  const updateUIFromStatus = (status: ProcessingStatusResponse) => {
    setCurrentAccuracy(status.accuracy);
    setCurrentRound(status.current_round);
    
    // Update agent statuses based on processing stage
    if (status.status === 'extracting') {
      setExtractorStatus('running');
      setVerifierStatus('idle');
    } else if (status.status === 'verifying') {
      setExtractorStatus('completed');
      setVerifierStatus('running');
    } else if (status.status === 'tuning') {
      setExtractorStatus('completed');
      setVerifierStatus('completed');
    } else if (status.status === 'completed') {
      setExtractorStatus('completed');
      setVerifierStatus('completed');
    } else if (status.status === 'error') {
      setExtractorStatus('error');
      setVerifierStatus('error');
    }
    
    // Notify parent component
    onStatusChange?.(status);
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
            <div className="flex justify-center mt-4">
              <button
                onClick={() => {
                  setDemoMode(true);
                  setProcessingCompleted(true);
                  setCurrentAccuracy(87.1);
                  setCurrentRound(3);
                  setFinalMarkdown(sampleMarkdown);
                  setProcessingRounds(mockRounds);
                  setSelectedFile(new File(['demo'], 'sample-document.pdf', { type: 'application/pdf' }));
                  setExtractorStatus('completed');
                  setVerifierStatus('completed');
                }}
                className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
                data-testid="button-demo-mode"
              >
                View Demo Results
              </button>
            </div>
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
                threshold={97}
                size="lg"
              />
            </CardContent>
          </Card>
          
          {/* Agent Status */}
          <div className="space-y-4">
            <AgentStatusCard
              type="extractor"
              status={extractorStatus}
              progress={extractorStatus === 'running' ? 50 : 100}
              message={extractorStatus === 'running' ? 'Processing Thai text and numerals...' : 
                      extractorStatus === 'completed' ? 'Successfully extracted content' : ''}
              confidence={extractorStatus === 'completed' ? 0.92 : undefined}
              lastRun={extractorStatus === 'completed' ? '2 minutes ago' : undefined}
            />
            
            <AgentStatusCard
              type="verifier"
              status={verifierStatus}
              progress={verifierStatus === 'running' ? 50 : 100}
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
            rounds={processingRounds.length > 0 ? processingRounds.map(round => ({
              round: round.round,
              status: round.round < currentRound ? 'completed' as const : 
                     round.round === currentRound && isProcessing ? 'running' as const : 'pending' as const,
              accuracy: round.accuracy || 0,
              improvements: round.improvements || round.improvements_applied || [],
              duration: round.duration || (round.processing_time ? '30s' : undefined),
              improvementDetails: round.improvementDetails
            })) : [
              {
                round: 1,
                status: currentRound > 1 ? 'completed' as const : isProcessing ? 'running' as const : 'pending' as const,
                accuracy: currentRound > 1 ? currentAccuracy : 0,
                improvements: [],
                duration: currentRound > 1 ? '30s' : undefined
              }
            ]}
            currentRound={currentRound}
            targetAccuracy={97}
          />
        </div>
        
        {/* Right Column - Document Preview with Tabs */}
        <div className="lg:col-span-1">
          {processingCompleted && finalMarkdown ? (
            <Tabs defaultValue="markdown" className="h-full flex flex-col">
              <div className="flex-shrink-0 p-4 pb-0">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="markdown" data-testid="tab-markdown">
                    Markdown View
                  </TabsTrigger>
                  <TabsTrigger value="fields" data-testid="tab-fields">
                    Field View
                  </TabsTrigger>
                </TabsList>
              </div>
              
              <div className="flex-1 min-h-0">
                <TabsContent value="markdown" className="h-full m-0 p-4 pt-2">
                  <MarkdownPreview 
                    markdown={finalMarkdown}
                    accuracy={currentAccuracy}
                    rounds={currentRound}
                    filename={selectedFile?.name?.replace(/\.[^/.]+$/, '.md') || 'document.md'}
                  />
                </TabsContent>
                
                <TabsContent value="fields" className="h-full m-0 p-4 pt-2">
                  <FieldSeparatedView
                    markdown={finalMarkdown}
                    filename={selectedFile?.name?.replace(/\.[^/.]+$/, '.json') || 'document.json'}
                    accuracy={currentAccuracy}
                  />
                </TabsContent>
              </div>
            </Tabs>
          ) : (
            <Card className="h-full flex items-center justify-center" data-testid="card-preview-placeholder">
              <CardContent className="text-center space-y-3">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto">
                  <span className="text-2xl text-muted-foreground">📄</span>
                </div>
                <div>
                  <h3 className="font-medium">Document Preview</h3>
                  <p className="text-sm text-muted-foreground">
                    {isProcessing ? 'Processing document...' : 'Document preview will appear here'}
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