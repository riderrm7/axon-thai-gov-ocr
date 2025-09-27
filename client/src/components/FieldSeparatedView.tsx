import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Copy, Download, FileText, Calendar, Hash, MapPin, User, Building } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

interface ExtractedField {
  label: string;
  value: string;
  type: 'text' | 'date' | 'number' | 'reference' | 'address' | 'person' | 'organization';
  confidence?: number;
}

interface FieldSeparatedViewProps {
  markdown: string;
  filename: string;
  accuracy: number;
}

export default function FieldSeparatedView({ markdown, filename, accuracy }: FieldSeparatedViewProps) {
  const { toast } = useToast();

  // Parse markdown to extract structured fields
  const extractedFields = parseMarkdownToFields(markdown);

  const getFieldIcon = (type: ExtractedField['type']) => {
    switch (type) {
      case 'date': return <Calendar className="w-4 h-4" />;
      case 'number': case 'reference': return <Hash className="w-4 h-4" />;
      case 'address': return <MapPin className="w-4 h-4" />;
      case 'person': return <User className="w-4 h-4" />;
      case 'organization': return <Building className="w-4 h-4" />;
      default: return <FileText className="w-4 h-4" />;
    }
  };

  const getFieldColor = (type: ExtractedField['type']) => {
    const colors = {
      date: 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-950 dark:border-blue-800 dark:text-blue-200',
      number: 'bg-green-50 border-green-200 text-green-800 dark:bg-green-950 dark:border-green-800 dark:text-green-200',
      reference: 'bg-purple-50 border-purple-200 text-purple-800 dark:bg-purple-950 dark:border-purple-800 dark:text-purple-200',
      address: 'bg-orange-50 border-orange-200 text-orange-800 dark:bg-orange-950 dark:border-orange-800 dark:text-orange-200',
      person: 'bg-indigo-50 border-indigo-200 text-indigo-800 dark:bg-indigo-950 dark:border-indigo-800 dark:text-indigo-200',
      organization: 'bg-red-50 border-red-200 text-red-800 dark:bg-red-950 dark:border-red-800 dark:text-red-200',
      text: 'bg-gray-50 border-gray-200 text-gray-800 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-200'
    };
    return colors[type];
  };

  const copyField = (value: string, label: string) => {
    navigator.clipboard.writeText(value);
    toast({
      title: 'Copied to clipboard',
      description: `${label} copied successfully`
    });
  };

  const exportData = () => {
    const data = extractedFields.map(field => ({
      field: field.label,
      value: field.value,
      type: field.type,
      confidence: field.confidence
    }));
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename.replace(/\.[^/.]+$/, '_fields.json');
    a.click();
    URL.revokeObjectURL(url);
    
    toast({
      title: 'Data exported',
      description: 'Field data exported as JSON file'
    });
  };

  return (
    <Card className="h-full" data-testid="card-field-separated-view">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Extracted Fields
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {extractedFields.length} fields
            </Badge>
            <Button 
              size="sm" 
              variant="outline" 
              onClick={exportData}
              data-testid="button-export-fields"
            >
              <Download className="w-3 h-3 mr-1" />
              Export
            </Button>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Structured data extracted with {accuracy.toFixed(1)}% accuracy
        </p>
      </CardHeader>
      
      <CardContent className="space-y-4 max-h-96 overflow-y-auto">
        {extractedFields.map((field, index) => (
          <div key={index} className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {getFieldIcon(field.type)}
                <span className="text-sm font-medium text-muted-foreground">
                  {field.label}
                </span>
                {field.confidence && (
                  <Badge variant="secondary" className="text-xs">
                    {(field.confidence * 100).toFixed(0)}%
                  </Badge>
                )}
              </div>
              <Button
                size="icon"
                variant="ghost"
                className="h-6 w-6"
                onClick={() => copyField(field.value, field.label)}
                data-testid={`button-copy-field-${index}`}
              >
                <Copy className="w-3 h-3" />
              </Button>
            </div>
            
            <div 
              className={`p-3 rounded-md border ${getFieldColor(field.type)}`}
              data-testid={`field-${index}`}
            >
              <p className="text-sm font-medium break-words">
                {field.value}
              </p>
            </div>
            
            {index < extractedFields.length - 1 && <Separator />}
          </div>
        ))}
        
        {extractedFields.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No structured fields detected</p>
            <p className="text-xs">Try processing a document with clear structure</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Helper function to clean markdown formatting from text
function cleanMarkdownText(text: string): string {
  return text
    // Remove markdown formatting
    .replace(/\*\*([^*]+)\*\*/g, '$1')  // Bold text
    .replace(/\*([^*]+)\*/g, '$1')      // Italic text
    .replace(/`([^`]+)`/g, '$1')        // Code text
    .replace(/~~([^~]+)~~/g, '$1')      // Strikethrough
    .replace(/#{1,6}\s*/g, '')          // Headers
    .replace(/^\s*[-*+]\s+/gm, '')      // Unordered list markers
    .replace(/^\s*\d+\.\s+/gm, '')      // Ordered list markers
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')  // Links
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1') // Images
    .replace(/\|([^|]+)\|/g, '$1')      // Table cells
    .replace(/^\s*[|>]\s*/gm, '')       // Table and blockquote markers
    .replace(/\s+/g, ' ')               // Multiple spaces to single
    .trim();
}

// Helper function to parse markdown and extract structured fields
function parseMarkdownToFields(markdown: string): ExtractedField[] {
  const fields: ExtractedField[] = [];
  
  // Document number/reference patterns with better capture groups
  const refPattern = /(?:(?:\*\*)?(?:ที่|เลขที่|หมายเลข)(?:\*\*)?\s*)([^\n]+)/gi;
  let refMatch;
  while ((refMatch = refPattern.exec(markdown)) !== null) {
    const value = cleanMarkdownText(refMatch[1]);
    if (value && value.length > 2) {
      fields.push({
        label: 'เลขที่เอกสาร / Document Number',
        value,
        type: 'reference',
        confidence: 0.9
      });
    }
  }

  // Date patterns with better capture
  const datePattern = /(?:(?:\*\*)?(?:ลงวันที่|วันที่|ณ วันที่)(?:\*\*)?\s*)([^\n]+)/gi;
  let dateMatch;
  while ((dateMatch = datePattern.exec(markdown)) !== null) {
    const value = cleanMarkdownText(dateMatch[1]);
    if (value && value.length > 3) {
      fields.push({
        label: 'วันที่ / Date',
        value,
        type: 'date',
        confidence: 0.85
      });
    }
  }

  // Subject patterns with better capture
  const subjectPattern = /(?:(?:\*\*)?(?:เรื่อง|หัวข้อ)(?:\*\*)?\s*)([^\n]+)/gi;
  let subjectMatch;
  while ((subjectMatch = subjectPattern.exec(markdown)) !== null) {
    const value = cleanMarkdownText(subjectMatch[1]);
    if (value && value.length > 3) {
      fields.push({
        label: 'เรื่อง / Subject',
        value,
        type: 'text',
        confidence: 0.88
      });
    }
  }

  // Recipient patterns with better capture
  const recipientPattern = /(?:(?:\*\*)?(?:เรียน|ถึง)(?:\*\*)?\s*)([^\n]+)/gi;
  let recipientMatch;
  while ((recipientMatch = recipientPattern.exec(markdown)) !== null) {
    const value = cleanMarkdownText(recipientMatch[1]);
    if (value && value.length > 2) {
      fields.push({
        label: 'ผู้รับ / Recipient',
        value,
        type: 'person',
        confidence: 0.82
      });
    }
  }

  // Organization patterns with better capture
  const orgPattern = /((?:กระทรวง|กรม|องค์การ|หน่วยงาน)[^\n,]+)/gi;
  let orgMatch;
  while ((orgMatch = orgPattern.exec(markdown)) !== null) {
    const value = cleanMarkdownText(orgMatch[1]);
    if (value && value.length > 5) {
      fields.push({
        label: 'หน่วยงาน / Organization',
        value,
        type: 'organization',
        confidence: 0.75
      });
    }
  }

  // Signature patterns with better capture
  const signaturePattern = /(?:ลงชื่อ|ลงนาม)\s*\n?\s*\(([^)]+)\)/gi;
  let signatureMatch;
  while ((signatureMatch = signaturePattern.exec(markdown)) !== null) {
    const value = cleanMarkdownText(signatureMatch[1]);
    if (value && value.length > 2) {
      fields.push({
        label: 'ผู้ลงนาม / Signatory',
        value,
        type: 'person',
        confidence: 0.8
      });
    }
  }

  // Phone number patterns with better validation
  const phonePattern = /(?:โทร|โทรศัพท์|Tel)\s*[:.]?\s*([\d\s\-()]+)/gi;
  let phoneMatch;
  while ((phoneMatch = phonePattern.exec(markdown)) !== null) {
    const value = cleanMarkdownText(phoneMatch[1]).replace(/[^0-9\-()]/g, '');
    if (value && value.length >= 8) {
      fields.push({
        label: 'หมายเลขโทรศัพท์ / Phone Number',
        value,
        type: 'number',
        confidence: 0.78
      });
    }
  }

  // Address patterns with better capture and validation
  const addressPattern = /(?:ที่อยู่|สถานที่)\s*([^\n]+)|(?:แขวง|เขต|จังหวัด|อำเภอ|ตำบล)([^\n,]+)/gi;
  const addressParts: string[] = [];
  let addressMatch;
  while ((addressMatch = addressPattern.exec(markdown)) !== null) {
    const captured = addressMatch[1] || addressMatch[2];
    if (captured) {
      const cleaned = cleanMarkdownText(captured);
      if (cleaned.length > 3) {
        addressParts.push(cleaned);
      }
    }
  }
  
  if (addressParts.length > 0) {
    const combinedAddress = addressParts.join(' ').trim();
    if (combinedAddress.length > 15) {
      fields.push({
        label: 'ที่อยู่ / Address',
        value: combinedAddress,
        type: 'address',
        confidence: 0.7
      });
    }
  }

  // Remove duplicate fields based on similar values
  const uniqueFields = fields.filter((field, index, arr) => {
    return !arr.slice(0, index).some(prevField => 
      prevField.label === field.label && 
      prevField.value.toLowerCase() === field.value.toLowerCase()
    );
  });

  return uniqueFields;
}