import React from 'react';
import ReactDOM from 'react-dom/client';
import { Workshop, User, CertificateTemplate, CertificateFieldConfig, Subscription } from '../types';
import { formatArabicDate } from '../utils';
import { loadScripts } from '../utils/scriptLoader';
import { saveFileWithPicker } from '../utils/downloadUtils';


declare const jspdf: any;
declare const html2canvas: any;

/**
 * DEFAULT CERTIFICATE TEMPLATE (Dr. Hope Design)
 */
export const NEW_CERTIFICATE_TEMPLATE: CertificateTemplate = {
  imageDataUrl: '/الشهادة-01 (2).jpg',
  imageWidth: 2000,
  imageHeight: 1414,
  fields: [
    { id: 'main_title', text: 'شهادة حضور', x: 1000, y: 390, fontSize: 105, fontWeight: 700, color: '#FFFFFF', textAlign: 'center', fontFamily: "'Noto Sans Arabic'", maxWidth: 1600 },
    { id: 'user_congrats', text: 'نبارك لـ {{USER_NAME}}', x: 1000, y: 670, fontSize: 52, fontWeight: 700, color: '#FFFFFF', textAlign: 'center', fontFamily: "'Noto Sans Arabic'", maxWidth: 1600 },
    { id: 'workshop_participation', text: 'حضورها ورشة {{WORKSHOP_TITLE}}', x: 1000, y: 760, fontSize: 45, fontWeight: 700, color: '#FFFFFF', textAlign: 'center', fontFamily: "'Noto Sans Arabic'", maxWidth: 1600 },
    { id: 'instructor_info', text: 'تقديم {{INSTRUCTOR_NAME}}', x: 1000, y: 840, fontSize: 40, fontWeight: 700, color: '#FFFFFF', textAlign: 'center', fontFamily: "'Noto Sans Arabic'", maxWidth: 1600 },
    { id: 'instructor_title', text: 'مستشار فن إدارة الذات والحياة', x: 1000, y: 910, fontSize: 34, fontWeight: 700, color: '#FFFFFF', textAlign: 'center', fontFamily: "'Noto Sans Arabic'", maxWidth: 1600 },
    { id: 'date', text: '{{WORKSHOP_DATE}}', x: 1000, y: 1050, fontSize: 34, fontWeight: 700, color: '#FFFFFF', textAlign: 'center', fontFamily: "'Noto Sans Arabic'", maxWidth: 1000 },
    { id: 'location', text: '{{WORKSHOP_LOCATION}}', x: 1000, y: 1110, fontSize: 34, fontWeight: 700, color: '#FFFFFF', textAlign: 'center', fontFamily: "'Noto Sans Arabic'", maxWidth: 1000 },
  ],
};

/**
 * Normalizes instructor name and processes template placeholders.
 */
export const getProcessedCertificateTemplate = (workshop: Workshop) => {
  let instructorName = workshop.instructor || 'أمل بنت فلاح العتيبي';

  // Normalize "د." to "الدكتورة" if it's Dr. Hope (handling with/without hamza)
  const isHope = instructorName.includes('أمل') || instructorName.includes('امل') || instructorName.toLowerCase().includes('hope');

  if (isHope) {
    // Remove existing "د." variations first
    instructorName = instructorName.replace(/^د[\.\s]+/, '');
    // Then prepend "الدكتورة"
    if (!instructorName.includes('الدكتورة')) {
      instructorName = 'الدكتورة ' + instructorName;
    }
  }

  return {
    ...NEW_CERTIFICATE_TEMPLATE,
    fields: NEW_CERTIFICATE_TEMPLATE.fields.map(field => {
      if (field.text.includes('{{INSTRUCTOR_NAME}}')) {
        return { ...field, text: field.text.replace('{{INSTRUCTOR_NAME}}', instructorName) };
      }
      return field;
    })
  };
};

interface DynamicCertificateRendererProps {
  template: CertificateTemplate;
  workshop: Workshop;
  user: User;
  subscription?: Subscription;
}

const TextField: React.FC<{ config: CertificateFieldConfig; text: string; template: CertificateTemplate }> = ({ config, text, template }) => {
  const style: React.CSSProperties = {
    position: 'absolute',
    top: `${(config.y / template.imageHeight) * 100}%`,
    left: `${(config.x / template.imageWidth) * 100}%`,
    transform: 'translateX(-50%)',
    width: `${(config.maxWidth / template.imageWidth) * 100}%`,
    // Use container query units (cqw) to make font size responsive to the container width
    fontSize: `calc((${config.fontSize} / ${template.imageWidth}) * 100cqw)`,
    fontFamily: config.fontFamily,
    fontWeight: config.fontWeight,
    color: config.color,
    textAlign: config.textAlign,
    whiteSpace: 'pre-wrap',
    wordWrap: 'break-word',
    direction: 'rtl',
    padding: '0 5px',
    lineHeight: 1.3,
  };

  return <div style={style}>{text}</div>;
};

const DynamicCertificateRenderer: React.FC<DynamicCertificateRendererProps> = ({ template, workshop, user, subscription }) => {
  // Defensive check for required props
  if (!template || !workshop || !user) {
    return <div className="text-white p-4 text-center">بيانات غير مكتملة</div>;
  }

  // --- Date Logic (Robust Selection) ---
  const getDisplayDate = (): string => {
    try {
      // Priority 1: Use workshop creation date from subscription (created_at)
      // The user specifically requested this (sub.workshop.created_at)
      const apiData = (subscription as any)?.apiData;
      const apiCreatedAt = apiData?.workshop?.created_at || apiData?.created_at;

      if (apiCreatedAt && typeof apiCreatedAt === 'string') {
        const hasArabic = /[\u0600-\u06FF]/.test(apiCreatedAt);
        const hasSpace = apiCreatedAt.includes(' ');
        if (hasArabic || hasSpace) {
          return apiCreatedAt; // It's likely already formatted (e.g., "29 ديسمبر 2025")
        }
        const formatted = formatArabicDate(apiCreatedAt);
        if (formatted) return formatted;
      }

      // Priority 2: Use date_range from subscription API data
      if (apiData?.workshop?.date_range) {
        return apiData.workshop.date_range;
      }

      // Priority 3: Use recording.availability (pre-formatted "متاح من ...")
      if (workshop.recordings && workshop.recordings.length > 0) {
        const firstRec = workshop.recordings[0];
        if (firstRec.availability) {
          return firstRec.availability.replace(/^متاح من\s+/i, '');
        }
      }

      // Priority 4: Use recording access overrides
      if (subscription?.recordingAccessOverrides && workshop.recordings && workshop.recordings.length > 0) {
        const firstRec = workshop.recordings[0];
        const override = subscription.recordingAccessOverrides[firstRec.url];
        if (override?.accessStartDate) {
          const start = formatArabicDate(override.accessStartDate);
          const end = override.accessEndDate ? formatArabicDate(override.accessEndDate) : '';
          return end ? `من ${start} إلى ${end}` : start;
        }
      }

      // Priority 5: Fallback to recording original dates
      if (workshop.recordings && workshop.recordings.length > 0) {
        const firstRec = workshop.recordings[0];
        if (firstRec.accessStartDate) {
          const start = formatArabicDate(firstRec.accessStartDate);
          const end = firstRec.accessEndDate ? formatArabicDate(firstRec.accessEndDate) : '';
          return end ? `من ${start} إلى ${end}` : start;
        }
      }

      // Priority 6: Absolute fallback to workshop dates
      if (workshop.startDate) {
        const start = formatArabicDate(workshop.startDate);
        const end = workshop.endDate ? formatArabicDate(workshop.endDate) : '';
        return end ? `من ${start} إلى ${end}` : start;
      }
    } catch (err) {
    }
    return '';
  };

  const workshopDate = getDisplayDate();

  // --- Location Logic ---
  const getDisplayLocation = (): string => {
    try {
      let loc = workshop.location === 'حضوري' && workshop.city
        ? `${workshop.city}, ${workshop.country || ''}`
        : `${workshop.location || ''}`;

      if (workshop.hotelName) {
        loc = `${workshop.hotelName}, ${loc}`;
      }
      return loc;
    } catch (err) {
      return workshop.location || '';
    }
  };

  const workshopLocation = getDisplayLocation();

  const replacePlaceholders = (text: string): string => {
    return text
      .replace(/\{\{USER_NAME\}\}/g, user.fullName)
      .replace(/\{\{WORKSHOP_TITLE\}\}/g, workshop.title)
      .replace(/\{\{WORKSHOP_DATE\}\}/g, workshopDate)
      .replace(/\{\{WORKSHOP_LOCATION\}\}/g, workshopLocation);
  };

  return (
    <div style={{
      width: '100%',
      aspectRatio: `${template.imageWidth} / ${template.imageHeight}`,
      position: 'relative',
      containerType: 'inline-size', // Enables container query units for children
    }}>
      <img
        src={template.imageDataUrl}
        alt="Certificate Background"
        style={{ width: '100%', height: '100%', position: 'absolute', top: 0, left: 0, objectFit: 'fill' }}
      />
      {template.fields.map(field => (
        <TextField
          key={field.id}
          config={field}
          text={replacePlaceholders(field.text)}
          template={template}
        />
      ))}
    </div>
  );
};

export const generateCertificate = async (template: CertificateTemplate, workshop: Workshop, user: User, subscription?: Subscription) => {
  try {
    // Load required libraries on demand
    await loadScripts(['jspdf', 'html2canvas']);
  } catch (error) {
    alert('حدث خطأ أثناء تحميل مكتبات إنشاء الشهادة. يرجى التأكد من اتصال الإنترنت والمحاولة مرة أخرى.');
    return;
  }

  const certificateElement = document.createElement('div');
  // Render at the template's original size for best quality
  certificateElement.style.width = `${template.imageWidth}px`;
  certificateElement.style.height = `${template.imageHeight}px`;
  certificateElement.style.position = 'fixed';
  certificateElement.style.left = '-2000px'; // Render completely off-screen
  certificateElement.style.top = '0';
  document.body.appendChild(certificateElement);

  const root = ReactDOM.createRoot(certificateElement);
  root.render(React.createElement(DynamicCertificateRenderer, { template, workshop, user, subscription }));

  await new Promise(resolve => setTimeout(resolve, 500));

  try {
    const canvas = await html2canvas(certificateElement, {
      scale: 1, // Render 1:1 with the element size
      useCORS: true,
      backgroundColor: null,
      width: template.imageWidth,
      height: template.imageHeight,
    });
    const imgData = canvas.toDataURL('image/png');

    const { jsPDF } = jspdf;
    const isLandscape = template.imageWidth > template.imageHeight;
    const orientation = isLandscape ? 'landscape' : 'portrait';

    const pdf = new jsPDF({ orientation, unit: 'px', format: [template.imageWidth, template.imageHeight] });
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    
    const fileName = `Certificate-${user.fullName.replace(/\s/g, '_')}.pdf`;
    const pdfBlob = pdf.output('blob');
    return await saveFileWithPicker(pdfBlob, fileName);



  } catch (error) {
    alert("حدث خطأ أثناء إنشاء ملف الشهادة. يرجى المحاولة مرة أخرى.");
  } finally {
    root.unmount();
    document.body.removeChild(certificateElement);
  }
};

/**
 * High-level helper to generate a certificate for a user and workshop.
 */
export const generateUserWorkshopCertificate = async (user: User, workshop: Workshop, subscription?: Subscription) => {
  // Create a modified workshop object
  // Determine display location based on rules (Consistent with CertificateModal)
  let displayLocation = workshop.location;
  const typeCheck = workshop.type_label || workshop.location || '';

  if (typeCheck.includes('أونلاين') || typeCheck.includes('مسجلة')) {
    displayLocation = 'أونلاين' as any;
  } else if (typeCheck.includes('حضوري')) {
    displayLocation = ([workshop.country, workshop.city].filter(Boolean).join(' - ') || 'حضوري') as any;
    if (!displayLocation && workshop.address) {
      displayLocation = workshop.address.split(',')[0].trim() as any;
    }
  }

  const enhancedWorkshop = {
    ...workshop,
    location: displayLocation as any
  };

  const template = getProcessedCertificateTemplate(workshop);

  try {
    const saved = await generateCertificate(template, enhancedWorkshop as Workshop, user, subscription);
    return { success: true, saved };
  } catch (error) {
    return { success: false, saved: false, error };
  }

};

export default DynamicCertificateRenderer;
