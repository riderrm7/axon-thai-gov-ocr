import ProcessingDashboard from '../ProcessingDashboard';
import { ProcessingStatus } from '@shared/schema';

export default function ProcessingDashboardExample() {
  const handleStatusChange = (status: ProcessingStatus) => {
    console.log('Processing status updated:', status);
  };

  return (
    <div className="min-h-screen bg-background">
      <ProcessingDashboard onStatusChange={handleStatusChange} />
    </div>
  );
}