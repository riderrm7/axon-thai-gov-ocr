import { useState } from 'react';
import Header from '@/components/Header';
import ProcessingDashboard from '@/components/ProcessingDashboard';
import { ProcessingStatus } from '@shared/schema';

export default function Home() {
  const [systemStatus, setSystemStatus] = useState<'idle' | 'processing' | 'completed' | 'error'>('idle');
  const [finalAccuracy, setFinalAccuracy] = useState<number | undefined>();

  const handleProcessingStatusChange = (status: ProcessingStatus) => {
    console.log('System status updated:', status);
    
    if (status.status === 'extracting' || status.status === 'verifying') {
      setSystemStatus('processing');
    } else if (status.status === 'completed') {
      setSystemStatus('completed');
      setFinalAccuracy(status.accuracy);
    } else if (status.status === 'error') {
      setSystemStatus('error');
    } else {
      setSystemStatus('idle');
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header status={systemStatus} accuracy={finalAccuracy} />
      <main>
        <ProcessingDashboard onStatusChange={handleProcessingStatusChange} />
      </main>
    </div>
  );
}