import MarkdownPreview from '../MarkdownPreview';
import { TooltipProvider } from '@/components/ui/tooltip';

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

export default function MarkdownPreviewExample() {
  return (
    <TooltipProvider>
      <div className="h-96 p-6">
        <MarkdownPreview 
          markdown={sampleMarkdown}
          accuracy={91.2}
          rounds={4}
          filename="government-document.md"
        />
      </div>
    </TooltipProvider>
  );
}