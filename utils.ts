import { Workshop, User, CertificateTemplate, Package, SubscriptionStatus } from './types';
import { loadScripts } from './utils/scriptLoader';

export const TIMEZONE_LABEL_AR = '(بتوقيت دولة الإمارات العربية المتحدة)';
export const EXCLUSIVE_WORKSHOP_MESSAGE = 'هذه الورشة حصرية ومتاحة لمستخدمين محددين فقط.';

export function hasActiveWorkshopSubscription(user: User | null, workshopId: number): boolean {
    return user?.subscriptions.some(sub =>
        Number(sub.workshopId) === Number(workshopId) &&
        sub.isApproved &&
        (sub.status === SubscriptionStatus.ACTIVE || sub.status === SubscriptionStatus.COMPLETED) &&
        !sub.isExpired &&
        !sub.isPayItForwardDonation
    ) ?? false;
}

// هل يظهر زر «مشاهدة الورشة» على بطاقة ورشة مسجّلة: اشتراك فعّال غير موقوف، والورشة داخل فترة المشاهدة.
// إن وُجدت تسجيلات بتواريخ بداية/نهاية نشترط أن يكون أحدها متاحًا اليوم (مع مراعاة تاريخ المشتركة الخاص)، وإلا يكفي الاشتراك غير المنتهي.
export function canWatchRecordedWorkshop(user: User | null, workshop: Workshop): boolean {
    if (!user || !workshop?.isRecorded) return false;
    const sub = user.subscriptions.find(sb =>
        Number(sb.workshopId) === Number(workshop.id) &&
        sb.isApproved &&
        (sb.status === SubscriptionStatus.ACTIVE || sb.status === SubscriptionStatus.COMPLETED) &&
        !sb.isExpired && !sb.isSuspended &&
        !sb.isPayItForwardDonation
    );
    if (!sub) return false;
    const recs = Array.isArray(workshop.recordings) ? workshop.recordings : [];
    const dated = recs.filter(r => r && (r.accessStartDate || r.accessEndDate || sub.recordingAccessOverrides?.[r.url]));
    if (dated.length === 0) return true;
    const now = new Date();
    return recs.some(r => {
        const ov = sub.recordingAccessOverrides?.[r.url];
        const sStr = ov?.accessStartDate || r.accessStartDate;
        const eStr = ov?.accessEndDate || r.accessEndDate;
        const start = sStr ? new Date(sStr) : null;
        const end = eStr ? new Date(eStr) : null;
        if (start) start.setHours(0, 0, 0, 0);
        if (end) end.setHours(23, 59, 59, 999);
        if (start && now < start) return false;
        if (end && now > end) return false;
        return true;
    });
}

declare const jspdf: any;
declare const html2canvas: any;

/**
 * Formats a YYYY-MM-DD date string or a full ISO string into a localized Arabic date string.
 * e.g., "2024-08-25" -> "٢٥ أغسطس ٢٠٢٤"
 * e.g., "2024-08-25T10:00:00Z" -> "٢٥ أغسطس ٢٠٢٤"
 */
export const formatArabicDate = (dateString: string | undefined): string => {
  if (!dateString) return '';

  // new Date() can handle both "YYYY-MM-DD" (as UTC midnight) and full ISO strings.
  const date = new Date(dateString);

  // Check for validity. An invalid date string (e.g., from an empty field) results in `NaN`.
  if (isNaN(date.getTime())) {

    return ''; // Return empty string for invalid dates to prevent crashes.
  }

  return new Intl.DateTimeFormat('ar-u-nu-latn', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC' // Use UTC to ensure the date part is displayed consistently regardless of user's timezone.
  }).format(date);
};

/**
 * Formats a HH:mm time string (assumed to be in UTC) into a localized Arabic time string in UAE timezone with AM/PM.
 * e.g., "19:00" UTC -> "١١:٠٠ PM"
 */
export const formatArabicTime = (timeString: string | undefined): string => {
  if (!timeString) return '';

  const cleanTime = timeString.toLowerCase().trim();
  let isPM = cleanTime.includes('pm') || cleanTime.includes('مساءً');
  let isAM = cleanTime.includes('am') || cleanTime.includes('صباحاً');

  const match = cleanTime.match(/(\d{1,2}):(\d{2})/);
  if (!match) return timeString;

  let hours = parseInt(match[1], 10);
  const minutes = match[2];

  // If no AM/PM indicator, infer from hours (24h format input)
  if (!isPM && !isAM) {
    if (hours >= 12) {
      isPM = true;
      if (hours > 12) hours -= 12;
    } else {
      isAM = true;
      if (hours === 0) hours = 12;
    }
  } else {
    // Normalize hours to 12-hour format if needed
    if (hours > 12) hours -= 12;
    else if (hours === 0) hours = 12;
  }

  const period = isPM ? 'مساءً' : 'صباحاً';
  return `${hours.toString().padStart(2, '0')}:${minutes} ${period}`;
};

/**
 * Formats time display for workshops (start_time and optional end_time).
 * If both exist: "من 04:00 مساءً إلى 08:00 مساءً"
 * If only start exists: "الساعة 04:00 مساءً"
 */
export const formatWorkshopTimeDisplay = (startTime?: string, endTime?: string): string | null => {
  if (!startTime || !startTime.trim()) return null;
  const formattedStart = formatArabicTime(startTime);
  if (endTime && endTime.trim()) {
    const formattedEnd = formatArabicTime(endTime);
    return `من ${formattedStart} إلى ${formattedEnd}`;
  }
  return `الساعة ${formattedStart}`;
};

/**
 * Builds a "multi-timezone" line for a workshop start time.
 * Kuwait / Saudi / Qatar / Bahrain are UTC+3, UAE / Oman are UTC+4.
 * Returns null when the workshop country or time can't be understood, so nothing is shown.
 */
export const formatMultiZoneTimeLine = (startTime?: string, country?: string): string | null => {
  if (!startTime || !country) return null;
  const c = country.trim();
  const plus3 = ['الكويت', 'السعودية', 'المملكة العربية السعودية', 'قطر', 'البحرين'];
  const plus4 = ['الإمارات', 'الإمارات العربية المتحدة', 'عمان', 'سلطنة عمان'];
  let base: number;
  if (plus3.some(n => c.includes(n))) base = 3;
  else if (plus4.some(n => c.includes(n))) base = 4;
  else return null;

  const t = startTime.toLowerCase().trim();
  const m = t.match(/(\d{1,2}):(\d{2})/);
  if (!m) return null;
  let h = parseInt(m[1], 10);
  const min = m[2];
  const pm = t.includes('pm') || t.includes('مساء');
  const am = t.includes('am') || t.includes('صباح');
  if (pm && h < 12) h += 12;
  if (am && h === 12) h = 0;

  const fmt = (hour24: number) => {
    const hh = ((hour24 % 24) + 24) % 24;
    const period = hh >= 12 ? 'م' : 'ص';
    const h12 = hh % 12 === 0 ? 12 : hh % 12;
    return `${h12}:${min} ${period}`;
  };
  const kuwait = h + (3 - base);
  const uae = h + (4 - base);
  return `الكويت والسعودية والبحرين وقطر ${fmt(kuwait)} · الإمارات وعمان ${fmt(uae)}`;
};

/**
 * Returns formatted timezone label according to the country.
 */
export const formatWorkshopTimezone = (country?: string): string => {
  if (!country || !country.trim()) {
    return TIMEZONE_LABEL_AR;
  }
  const cleanCountry = country.trim();
  if (cleanCountry.includes('دولة') || cleanCountry.includes('المملكة') || cleanCountry.includes('سلطنة')) {
    return `(بتوقيت ${cleanCountry})`;
  }
  if (cleanCountry === 'الكويت') {
    return '(بتوقيت دولة الكويت)';
  }
  if (cleanCountry === 'الإمارات' || cleanCountry === 'الإمارات العربية المتحدة') {
    return '(بتوقيت دولة الإمارات العربية المتحدة)';
  }
  if (cleanCountry === 'السعودية') {
    return '(بتوقيت المملكة العربية السعودية)';
  }
  if (cleanCountry === 'قطر') {
    return '(بتوقيت دولة قطر)';
  }
  if (cleanCountry === 'البحرين') {
    return '(بتوقيت مملكة البحرين)';
  }
  if (cleanCountry === 'عمان') {
    return '(بتوقيت سلطنة عمان)';
  }
  return `(بتوقيت ${cleanCountry})`;
};

/**
 * Formats workshop address from Big to Small (الدولة -> المدينة -> التفاصيل/الفندق/القاعة).
 */
export const formatWorkshopAddress = (workshop: {
  address?: string;
  city?: string;
  country?: string;
  hotelName?: string;
  hallName?: string;
  location?: string;
  application?: string;
}): string => {
  if (workshop.location === 'أونلاين') {
    return workshop.application ? `أونلاين عبر ${workshop.application}` : 'أونلاين';
  }
  if (workshop.location === 'مسجلة') {
    return [workshop.country].filter(Boolean).join(' ، ') || 'مسجلة';
  }

  if (workshop.address && workshop.address.trim()) {
    const rawParts = workshop.address
      .split(/[,،]/)
      .map(p => p.trim())
      .filter(p => p.length > 0);

    if (rawParts.length > 1) {
      const firstPart = rawParts[0];
      const lastPart = rawParts[rawParts.length - 1];

      // Check if address is in Small-to-Big order (e.g. ends with Country/City while first part is not Country)
      const isSmallToBig = Boolean(
        (workshop.country && lastPart.includes(workshop.country) && !firstPart.includes(workshop.country)) ||
        (workshop.city && lastPart.includes(workshop.city) && !firstPart.includes(workshop.city)) ||
        (!workshop.country && !workshop.city)
      );

      const orderedParts = isSmallToBig ? [...rawParts].reverse() : rawParts;

      // Remove consecutive duplicates (e.g. "الكويت", "الكويت")
      const deduped: string[] = [];
      for (const part of orderedParts) {
        if (deduped.length === 0 || deduped[deduped.length - 1] !== part) {
          deduped.push(part);
        }
      }
      return deduped.join(' ، ');
    }
    return workshop.address.trim();
  }

  const parts = [
    workshop.country,
    workshop.city && workshop.city !== workshop.country ? workshop.city : null,
    workshop.hotelName,
    workshop.hallName
  ].filter((s): s is string => !!s && s.trim().length > 0);

  return parts.join(' ، ') || workshop.location || '';
};


/**
 * Checks if a workshop has started or ended (should be hidden from upcoming listings).
 */
export const isWorkshopExpired = (workshop: Workshop): boolean => {
  if (workshop.isRecorded) {
    return false; // Recorded workshops don't expire from the main listing.
  }

  const startDateString = workshop.startDate;
  if (!startDateString) {
    return false; // If there's no date, it cannot be expired.
  }

  // Parse the full start date and time
  const startDateTime = parseWorkshopDateTime(workshop.startDate, workshop.startTime);
  if (isNaN(startDateTime.getTime())) {
    return false;
  }

  const now = new Date();

  // If there's an end date, use it for expiration
  if (workshop.endDate) {
    const endDateTime = parseWorkshopDateTime(workshop.endDate, workshop.endTime || '23:59');
    if (!isNaN(endDateTime.getTime())) {
      return now > endDateTime;
    }
  }

  // Fallback: If no end date, allow it to show for 24 hours after it starts
  // This ensures a "Live" workshop doesn't disappear the second it begins.
  const twentyFourHoursAfterStart = new Date(startDateTime.getTime() + (24 * 60 * 60 * 1000));
  return now > twentyFourHoursAfterStart;
};

/**
 * Checks if a package discount/offer is currently active (not expired).
 */
export const isPackageOfferActive = (pkg?: Package | null): boolean => {
  if (pkg?.isOffer !== undefined) {
    return pkg.isOffer && Number.isFinite(pkg.discountPrice) && pkg.discountPrice! >= 0;
  }
  if (!pkg || pkg.discountPrice === undefined || pkg.discountPrice === null || pkg.discountPrice <= 0) {
    return false;
  }

  // If discountPrice is not less than the regular price, it's not an active discount
  if (pkg.price !== undefined && pkg.discountPrice >= pkg.price) {
    return false;
  }

  // Check expiration date if present
  if (pkg.availability?.endDate) {
    const endDateStr = String(pkg.availability.endDate).trim();
    if (!endDateStr) return true;

    let endDateTime: number;
    if (/^\d{4}-\d{2}-\d{2}$/.test(endDateStr)) {
      const [year, month, day] = endDateStr.split('-').map(Number);
      // Valid until the end of that day (23:59:59.999)
      const d = new Date(year, month - 1, day, 23, 59, 59, 999);
      endDateTime = d.getTime();
    } else {
      const parsed = new Date(endDateStr);
      if (!isNaN(parsed.getTime())) {
        if (endDateStr.includes('T') || endDateStr.includes(' ')) {
          endDateTime = parsed.getTime();
        } else {
          parsed.setHours(23, 59, 59, 999);
          endDateTime = parsed.getTime();
        }
      } else {
        return true;
      }
    }

    const now = Date.now();
    if (now > endDateTime) {
      return false; // Offer has expired
    }
  }

  return true;
};

/**
 * Returns the effective price for a package (discount price if offer is active, otherwise regular price).
 */
export const getPackageEffectivePrice = (pkg?: Package | null, fallbackPrice: number = 0): number => {
  if (!pkg) return fallbackPrice;
  if (isPackageOfferActive(pkg)) {
    return pkg.discountPrice!;
  }
  return pkg.price ?? fallbackPrice;
};

/**
 * A package has group pricing when the dashboard enabled it and gave it a valid price.
 */
export const hasGroupPricing = (pkg?: Package | null): boolean => {
  return !!pkg && pkg.groupEnabled === true && typeof pkg.groupPrice === 'number' && pkg.groupPrice > 0 && Number.isInteger(pkg.groupMinSeats) && pkg.groupMinSeats! >= 2;
};

/**
 * Exact configured group size. Invalid or absent sizes cannot be booked.
 */
export const getGroupMinSeats = (pkg?: Package | null): number => {
  const min = Number(pkg?.groupMinSeats);
  return Number.isInteger(min) && min >= 2 ? min : 0;
};

/**
 * Per-person group price uses its own discount under the shared offer flag.
 */
export const getGroupEffectivePrice = (pkg?: Package | null): number | null => {
  if (!hasGroupPricing(pkg)) return null;
  if (isPackageOfferActive({ ...pkg!, price: pkg!.groupPrice!, discountPrice: pkg!.groupDiscountPrice })) {
    return pkg!.groupDiscountPrice!;
  }
  return pkg!.groupPrice!;
};

/**
 * Converts a string containing Arabic numerals to a string with English numerals.
 */
export const toEnglishDigits = (str: string): string => {
  if (!str) return '';
  return str.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d).toString());
};

/**
 * Normalizes a phone number string by removing spaces, dashes, and leading '00' or '+',
 * and also handles the leading zero in the national number part for specific countries.
 * e.g., "+971 050-123-4567" -> "971501234567"
 * e.g., "00966501234567" -> "966501234567"
 */
export const normalizePhoneNumber = (phone: string): string => {
  if (!phone) return '';
  // Remove spaces, dashes, parentheses to get a clean string of digits and maybe a leading +
  let normalized = phone.replace(/[\s-()]/g, '');

  // Remove leading '00' or '+' to get just the digits
  if (normalized.startsWith('+')) {
    normalized = normalized.substring(1);
  } else if (normalized.startsWith('00')) {
    normalized = normalized.substring(2);
  }

  // Now `normalized` is a string of digits, e.g., '9710501234567' or '971501234567'

  // Heuristic for Gulf countries: if number starts with country code + 0, remove the 0.
  const prefixes = ['971', '966', '974', '965', '973', '968'];
  for (const prefix of prefixes) {
    if (normalized.startsWith(prefix + '0')) {
      return prefix + normalized.substring(prefix.length + 1);
    }
  }

  return normalized;
};

/**
 * Converts a file to a Base64 data URL.
 */
export const fileToDataUrl = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

/**
 * Calculates a human-readable "time since" string.
 */
export const timeSince = (dateString: string): string => {
  const date = new Date(dateString);
  const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
  let interval = seconds / 31536000;
  if (interval > 1) return `قبل ${Math.floor(interval)} سنة`;
  interval = seconds / 2592000;
  if (interval > 1) return `قبل ${Math.floor(interval)} شهر`;
  interval = seconds / 86400;
  if (interval > 1) return `قبل ${Math.floor(interval)} يوم`;
  interval = seconds / 3600;
  if (interval > 1) return `قبل ${Math.floor(interval)} ساعة`;
  interval = seconds / 60;
  if (interval > 1) return `قبل ${Math.floor(interval)} دقيقة`;
  return 'الآن';
};

/**
 * Generates a PDF from an HTML string and triggers a direct download.
 * @param htmlContent The full HTML string to convert.
 * @param filename The desired filename for the downloaded PDF.
 * @param orientation The page orientation.
 */
export const downloadHtmlAsPdf = async (htmlContent: string, filename: string = 'report.pdf', orientation: 'portrait' | 'landscape' = 'landscape') => {
  try {
    // Load required libraries on demand
    await loadScripts(['jspdf', 'html2canvas']);
  } catch (error) {
    alert('حدث خطأ أثناء تحميل مكتبات إنشاء ملف PDF. يرجى التأكد من اتصال الإنترنت والمحاولة مرة أخرى.');
    return;
  }

  // Render element invisibly WITHIN the viewport to force browser rendering
  const tempContainer = document.createElement('div');
  tempContainer.style.position = 'fixed';
  tempContainer.style.top = '0';
  tempContainer.style.left = '0';
  tempContainer.style.width = orientation === 'landscape' ? '297mm' : '210mm'; // A4 size
  tempContainer.style.zIndex = '-1';
  tempContainer.style.opacity = '0';
  tempContainer.style.background = 'white';
  document.body.appendChild(tempContainer);
  tempContainer.innerHTML = htmlContent;

  const contentElement = tempContainer.firstElementChild as HTMLElement;
  if (!contentElement) {
    document.body.removeChild(tempContainer);
    return;
  }

  try {
    // Wait for all images to be fully decoded
    const images = Array.from(contentElement.getElementsByTagName('img'));
    const imageLoadPromises = images.map(img => {
      if (img.complete && img.decode) {
        return img.decode().catch(() => { }); // Already loaded, just decode. Catch errors.
      }
      return new Promise<void>((resolve) => {
        img.onload = () => {
          if (img.decode) {
            img.decode().then(resolve).catch(resolve); // Decode after load
          } else {
            resolve();
          }
        };
        img.onerror = () => resolve(); // Don't block on broken images
      });
    });

    // Also wait for fonts to be ready
    const fontPromise = (document as any).fonts ? (document as any).fonts.ready : Promise.resolve();

    await Promise.all([...imageLoadPromises, fontPromise]);

    // Force a reflow. This can sometimes help ensure layout is calculated.
    contentElement.getBoundingClientRect();

    // Wait for two animation frames. This gives the browser more time to paint complex elements like SVGs
    // after images have loaded and decoded. It's a more robust way to wait than a fixed timeout.
    await new Promise(resolve => requestAnimationFrame(resolve));
    await new Promise(resolve => requestAnimationFrame(resolve));

    const canvas = await html2canvas(contentElement, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
    });
    const imgData = canvas.toDataURL('image/png');

    const { jsPDF } = jspdf;
    const pdf = new jsPDF({ orientation, unit: 'px', format: 'a4', hotfixes: ['px_scaling'] });

    const imgWidth = canvas.width;
    const imgHeight = canvas.height;
    const pageHeight = pdf.internal.pageSize.height;
    const pageWidth = pdf.internal.pageSize.width;

    const ratio = pageWidth / imgWidth;
    const scaledImgHeight = imgHeight * ratio;

    let heightLeft = scaledImgHeight;
    let position = 0;

    pdf.addImage(imgData, 'PNG', 0, position, pageWidth, scaledImgHeight);
    heightLeft -= pageHeight;

    while (heightLeft > 0) {
      position -= pageHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, pageWidth, scaledImgHeight);
      heightLeft -= pageHeight;
    }

    pdf.save(filename);
  } catch (error) {

    alert("حدث خطأ أثناء إنشاء ملف PDF. قد يكون بسبب صورة معطوبة أو مشكلة في الشبكة. يرجى المحاولة مرة أخرى.");
  } finally {
    document.body.removeChild(tempContainer);
  }
};

/**
 * Lexicon for Arabic months to their numeric representation (0-11 for Date constructor).
 */
const ARABIC_MONTHS: Record<string, number> = {
  'يناير': 0, 'فبراير': 1, 'مارس': 2, 'أبريل': 3, 'مايو': 4, 'يونيو': 5,
  'يوليو': 6, 'أغسطس': 7, 'سبتمبر': 8, 'أكتوبر': 9, 'نوفمبر': 10, 'ديسمبر': 11,
  'جانفي': 0, 'فيفري': 1, 'مارس_': 2, 'أفريل': 3, 'ماي': 4, 'جوان': 5,
  'جويلية': 6, 'أوت': 7, 'سبتمبر_': 8, 'أكتوبر_': 9, 'نوفمبر_': 10, 'ديسمبر_': 11
};

/**
 * Parses an Arabic date string like "23 ديسمبر 2025" into a Date object.
 */
const parseSingleArabicDate = (dateStr: string): Date | null => {
  if (!dateStr) return null;
  const parts = dateStr.trim().split(/\s+/);
  if (parts.length < 3) return null;

  const day = parseInt(toEnglishDigits(parts[0]), 10);
  const monthName = parts[1];
  const year = parseInt(toEnglishDigits(parts[2]), 10);

  const month = ARABIC_MONTHS[monthName];
  if (month === undefined || isNaN(day) || isNaN(year)) return null;

  return new Date(Date.UTC(year, month, day));
};

/**
 * Parses an Arabic date range string like "23 ديسمبر 2025 الى 24 يناير 2026"
 * into a pair of startDate and endDate.
 */
export const parseArabicDateRange = (range: string | undefined): { startDate: string; endDate?: string } => {
  const now = new Date();
  const fallbackDate = now.toISOString().split('T')[0];
  const fallback = { startDate: fallbackDate };
  if (!range) return fallback;

  try {
    const cleanedRange = range.replace(/ـ/g, '').replace(/[\u064B-\u065F]/g, ''); // Remove Tatweel and Harakat
    const separators = [' الى ', ' إلى ', ' - ', ' – '];
    let parts: string[] = [];

    for (const sep of separators) {
      if (cleanedRange.includes(sep)) {
        parts = cleanedRange.split(sep);
        break;
      }
    }

    if (parts.length === 2) {
      const startStr = parts[0].trim();
      const endStr = parts[1].trim();

      const startDate = parseSingleArabicDate(startStr);
      const endDate = parseSingleArabicDate(endStr);

      if (startDate && endDate) {
        return {
          startDate: startDate.toISOString().split('T')[0],
          endDate: endDate.toISOString().split('T')[0]
        };
      } else if (startDate) {
        return { startDate: startDate.toISOString().split('T')[0] };
      }
    } else {
      // Might be a single date
      const singleDate = parseSingleArabicDate(cleanedRange);
      if (singleDate) {
        return { startDate: singleDate.toISOString().split('T')[0] };
      }
    }
  } catch (error) {

  }

  return { startDate: '' }; // RETURN EMPTY STRING, NOT FALLBACK DATE
};

/**
 * Parses a date and time string into a valid Date object.
 * Handles Various formats and assumes UAE timezone.
 */
export const parseWorkshopDateTime = (dateStr: string, timeStr?: string): Date => {
  // Return early if no date
  if (!dateStr) return new Date(0);

  const cleanTime = (timeStr || '00:00').toLowerCase().trim();
  const isPM = cleanTime.includes('pm') || cleanTime.includes('مساءً');
  const isAM = cleanTime.includes('am') || cleanTime.includes('صباحاً');

  const timeMatch = cleanTime.match(/(\d{1,2}):(\d{2})/);
  let hours = 0;
  let minutes = 0;

  if (timeMatch) {
    hours = parseInt(timeMatch[1], 10);
    minutes = parseInt(timeMatch[2], 10);
    if (isPM && hours !== 12) hours += 12;
    else if (isAM && hours === 12) hours = 0;
  }

  // workshop.startDate is YYYY-MM-DD
  const [year, month, day] = dateStr.split('-').map(Number);

  // Create Date in local context (browser/server timezone)
  // To be truly precise about UAE, we'd need more logic, but this is better than what was there.
  return new Date(year, month - 1, day, hours, minutes);
};

/**
 * Converts common video platform links (YouTube, Vimeo, Google Drive) into their embeddable iframe counterparts.
 */
export const getEmbedUrl = (url: string | undefined): string => {
  if (!url) return '';

  let embedUrl = url;

  // YouTube
  if (url.includes('youtube.com/watch?v=')) {
    embedUrl = url.replace('youtube.com/watch?v=', 'youtube.com/embed/');
  } else if (url.includes('youtu.be/')) {
    embedUrl = url.replace('youtu.be/', 'youtube.com/embed/');
  }

  // Vimeo
  if (url.includes('vimeo.com/') && !url.includes('player.vimeo.com')) {
    const vimeoId = url.split('/').pop();
    embedUrl = `https://player.vimeo.com/video/${vimeoId}`;
  }

  // Google Drive
  if (url.includes('drive.google.com')) {
    if (url.includes('/view')) {
      embedUrl = url.replace('/view', '/preview');
    } else if (url.includes('/file/d/')) {
      const parts = url.split('/');
      const idIndex = parts.indexOf('d') + 1;
      if (idIndex > 0 && idIndex < parts.length) {
        const fileId = parts[idIndex];
        embedUrl = `https://drive.google.com/file/d/${fileId}/preview`;
      }
    }
  }

  // Dailymotion
  if (url.includes('dailymotion.com/video/') || url.includes('dai.ly/')) {
    const videoId = url.split('/').pop()?.split('?')[0];
    if (videoId) {
      embedUrl = `https://www.dailymotion.com/embed/video/${videoId}`;
    }
  }

  // Facebook (simplistic check for video links)
  if (url.includes('facebook.com/') && url.includes('/videos/')) {
    embedUrl = `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=0&width=560`;
  }

  // Handle YouTube Shorts
  if (url.includes('youtube.com/shorts/')) {
    embedUrl = url.replace('youtube.com/shorts/', 'youtube.com/embed/');
  }

  return embedUrl;
};

/**
 * Normalizes Arabic text for robust comparison.
 * Removes Tatweel, Harakat, normalizes Alef and Teh Marbuta.
 */
export const normalizeArabicText = (text: string): string => {
  if (!text) return '';
  return text
    .replace(/ـ/g, '')
    .replace(/[\u064B-\u065F]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
};


/**
 * Workshop-level offer info for the listing cards (no prices are shown on cards).
 * Returns null when there is no active offer.
 */
export const getWorkshopCardOffer = (w: {
  is_offer?: boolean; offer_price?: number | null; offer_percent?: number | null;
  offer_expiry_date?: string | null; offer_occasion?: string | null; price?: number;
}): { occasion: string | null; percent: number | null; daysLeft: number | null } | null => {
  const hasOffer = w.is_offer === true || (typeof w.offer_price === 'number' && w.offer_price > 0);
  if (!hasOffer) return null;
  let daysLeft: number | null = null;
  if (w.offer_expiry_date) {
    const end = new Date(w.offer_expiry_date).getTime();
    if (!isNaN(end)) {
      if (end < Date.now()) return null;
      daysLeft = Math.max(1, Math.ceil((end - Date.now()) / 86400000));
    }
  }
  let percent: number | null = typeof w.offer_percent === 'number' && w.offer_percent > 0 ? Math.round(w.offer_percent) : null;
  if (percent === null && typeof w.offer_price === 'number' && w.price && w.price > 0 && w.offer_price < w.price) {
    percent = Math.round((1 - w.offer_price / w.price) * 100);
  }
  return { occasion: w.offer_occasion || null, percent, daysLeft };
};

/** Turns a teaser URL into something a <video> or <iframe> can play. */
export const getTeaserEmbed = (url?: string | null): { kind: 'video' | 'iframe'; src: string } | null => {
  if (!url || !url.trim()) return null;
  const u = url.trim();
  let m = u.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{6,})/);
  if (m) return { kind: 'iframe', src: `https://www.youtube.com/embed/${m[1]}` };
  m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (m) return { kind: 'iframe', src: `https://player.vimeo.com/video/${m[1]}` };
  return { kind: 'video', src: u };
};


/**
 * Detects in-app browsers (WhatsApp, Instagram, Facebook, Snapchat, TikTok, Line...)
 * which often block pop-ups and third-party frames.
 */
export const isInAppBrowser = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  return /FBAN|FBAV|Instagram|Snapchat|TikTok|Line\/|WhatsApp|MicroMessenger|Twitter/i.test(navigator.userAgent || '');
};

export const PENDING_PAYMENT_KEY = 'nawaya_payment_redirect';

/** Returns the URL only if it is a normal web link (blocks javascript:, data:, etc.). */
export const safeExternalUrl = (url?: string | null): string => {
  const u = (url || '').trim();
  return /^https?:\/\//i.test(u) ? u : '#';
};

export const markPaymentRedirect = (): void => {
  try { localStorage.setItem(PENDING_PAYMENT_KEY, String(Date.now())); } catch (e) { /* ignore */ }
};
