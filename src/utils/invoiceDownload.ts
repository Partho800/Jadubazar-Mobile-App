import { Alert } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { API_BASE_URL, API_SECRET_KEY } from '../api/config';
import { storage } from '../storage/storage';

export interface InvoiceItem {
  name: string;
  quantity: number;
  price: number;
  total?: number;
}

export interface InvoiceData {
  orderNumber?: string;
  id?: string;
  createdAt?: string;
  date?: string;
  customer?: {
    name?: string;
    phone?: string;
  };
  deliveryAddress?: string;
  items?: InvoiceItem[];
  pricing?: {
    subTotal?: number;
    deliveryCharge?: number;
    discount?: number;
    grandTotal?: number;
  };
  payment?: {
    method?: string;
    status?: string;
  };
  helpline?: string;
  hotline?: string;
  supportPhone?: string;
}

/**
 * Builds clean, printable HTML for the official JaduBazar Cash Memo / Invoice
 * Styled with Brand Yellow / Amber theme (#F59E0B / #D97706)
 * Top header: English only ("JaduBazar")
 * Helpline: Dynamically populated from API
 */
function buildInvoiceHtml(data: InvoiceData, isBangla: boolean): string {
  const orderNum = data.orderNumber || data.id || 'N/A';
  const cleanOrderNum = String(orderNum).replace(/^#/, '');
  const dateStr = data.createdAt || data.date
    ? new Date(data.createdAt || data.date!).toLocaleString('en-GB')
    : new Date().toLocaleDateString('en-GB');
  const customerName = data.customer?.name || 'Valued Customer';
  const customerPhone = data.customer?.phone || 'N/A';
  const address = data.deliveryAddress || 'Dhaka, Bangladesh';
  const items = Array.isArray(data.items) ? data.items : [];
  const subtotal = data.pricing?.subTotal ?? 0;
  const deliveryFee = data.pricing?.deliveryCharge ?? 0;
  const discount = data.pricing?.discount ?? 0;
  const grandTotal = data.pricing?.grandTotal ?? (subtotal + deliveryFee - discount);
  const paymentMethod = data.payment?.method || 'Cash On Delivery';
  const paymentStatus = data.payment?.status || 'PENDING';
  const helplineNumber = data.helpline || data.hotline || data.supportPhone || '+880 1735-404000';

  const rows = items
    .map((it, idx) => {
      const itemTotal = it.total ?? Number(it.price || 0) * Number(it.quantity || 1);
      return `
      <tr>
        <td style="padding: 10px 12px; border-bottom: 1px solid #FEF3C7; text-align: center; color: #78350F;">${idx + 1}</td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #FEF3C7; font-weight: 600; color: #1E293B;">${it.name || 'Product Item'}</td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #FEF3C7; text-align: center; color: #451A03;">${it.quantity || 1}</td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #FEF3C7; text-align: right; color: #451A03;">৳${Number(Number(it.price || 0)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #FEF3C7; text-align: right; font-weight: 700; color: #B45309;">৳${Number(itemTotal).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
      </tr>
    `;
    })
    .join('');

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
      <title>Invoice #${cleanOrderNum}</title>
      <style>
        @page { size: A4; margin: 15mm; }
        * { box-sizing: border-box; }
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
          color: #0F172A;
          margin: 0;
          padding: 24px;
          background: #FFFFFF;
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          border-bottom: 3px solid #F59E0B;
          padding-bottom: 16px;
          margin-bottom: 20px;
        }
        .logo-box h1 {
          margin: 0;
          font-size: 28px;
          font-weight: 900;
          color: #D97706;
          letter-spacing: 0.5px;
          text-transform: uppercase;
        }
        .logo-box p {
          margin: 4px 0 0 0;
          font-size: 12px;
          font-weight: 600;
          color: #92400E;
          letter-spacing: 0.5px;
        }
        .invoice-meta {
          text-align: right;
        }
        .invoice-meta h2 {
          margin: 0;
          font-size: 22px;
          font-weight: 900;
          color: #0F172A;
          letter-spacing: 1px;
        }
        .invoice-meta p {
          margin: 3px 0 0;
          font-size: 13px;
          font-weight: 800;
          color: #D97706;
        }
        .badge {
          display: inline-block;
          background: #FEF3C7;
          color: #B45309;
          border: 1px solid #FCD34D;
          font-weight: 800;
          font-size: 11px;
          padding: 4px 10px;
          border-radius: 6px;
          margin-top: 5px;
          text-transform: uppercase;
        }
        .details-grid {
          display: flex;
          justify-content: space-between;
          background: #FFFBEB;
          border-radius: 12px;
          padding: 14px 18px;
          margin-bottom: 20px;
          border: 1px solid #FDE68A;
        }
        .details-col h4 {
          margin: 0 0 6px 0;
          font-size: 11px;
          font-weight: 800;
          text-transform: uppercase;
          color: #92400E;
          letter-spacing: 0.5px;
        }
        .details-col p {
          margin: 0 0 3px 0;
          font-size: 13px;
          font-weight: 600;
          color: #1E293B;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20px;
          font-size: 13px;
        }
        th {
          background: #FEF3C7;
          color: #92400E;
          font-size: 11px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          padding: 10px 12px;
          border-bottom: 2px solid #F59E0B;
        }
        .totals-section {
          display: flex;
          justify-content: flex-end;
          margin-top: 10px;
        }
        .totals-table {
          width: 280px;
          font-size: 13px;
        }
        .totals-row {
          display: flex;
          justify-content: space-between;
          padding: 5px 0;
          color: #78350F;
          font-weight: 600;
        }
        .grand-total-row {
          display: flex;
          justify-content: space-between;
          padding: 10px 0;
          border-top: 2px solid #F59E0B;
          border-bottom: 2px solid #F59E0B;
          margin-top: 6px;
          font-size: 17px;
          font-weight: 900;
          color: #B45309;
        }
        .footer-note {
          margin-top: 36px;
          padding-top: 16px;
          border-top: 1px dashed #FCD34D;
          text-align: center;
          font-size: 12px;
          color: #78350F;
        }
        .helpline-box {
          margin-top: 6px;
          display: inline-block;
          background: #FEF3C7;
          border: 1px solid #FCD34D;
          padding: 6px 14px;
          border-radius: 8px;
          font-weight: 800;
          color: #B45309;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="logo-box">
          <h1>JaduBazar</h1>
          <p>Online Marketplace & Quick Commerce Delivery</p>
        </div>
        <div class="invoice-meta">
          <h2>INVOICE</h2>
          <p>#${cleanOrderNum}</p>
          <div class="badge">${paymentStatus}</div>
        </div>
      </div>

      <div class="details-grid">
        <div class="details-col">
          <h4>CUSTOMER DETAILS</h4>
          <p>${customerName}</p>
          <p style="font-size: 12px; color: #475569;">${customerPhone}</p>
        </div>
        <div class="details-col" style="max-width: 50%;">
          <h4>DELIVERY ADDRESS</h4>
          <p style="font-weight: 500; font-size: 12px; line-height: 1.4;">${address}</p>
        </div>
        <div class="details-col" style="text-align: right;">
          <h4>ORDER DATE</h4>
          <p style="font-size: 12px;">${dateStr}</p>
          <p style="font-size: 11px; color: #78350F; margin-top: 4px;">Method: <b>${paymentMethod}</b></p>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th style="width: 40px; text-align: center;">#</th>
            <th style="text-align: left;">Item Description</th>
            <th style="width: 60px; text-align: center;">Qty</th>
            <th style="width: 100px; text-align: right;">Unit Price</th>
            <th style="width: 110px; text-align: right;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${rows || '<tr><td colspan="5" style="text-align: center; padding: 20px; color: #94A3B8;">No items listed</td></tr>'}
        </tbody>
      </table>

      <div class="totals-section">
        <div class="totals-table">
          <div class="totals-row">
            <span>Subtotal:</span>
            <span style="color: #1E293B;">৳${Number(subtotal).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
          <div class="totals-row">
            <span>Delivery Fee:</span>
            <span style="color: #1E293B;">৳${Number(deliveryFee).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
          ${
            discount > 0
              ? `
          <div class="totals-row" style="color: #059669;">
            <span>Discount:</span>
            <span>-৳${Number(discount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>`
              : ''
          }
          <div class="grand-total-row">
            <span>Total Payable:</span>
            <span>৳${Number(grandTotal).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
        </div>
      </div>

      <div class="footer-note">
        <p>This is a system generated official receipt from JaduBazar Platform. Thank you for shopping with us!</p>
        <div class="helpline-box">
          Helpline: ${helplineNumber} | Email: support@jadubazar.com
        </div>
      </div>
    </body>
    </html>
  `;
}

/**
 * Downloads or views the official PDF invoice for an order.
 * Fetches authenticated data from backend (including dynamic helpline number),
 * compiles a real PDF via expo-print, and presents the native iOS/Android save/share dialog.
 */
export async function downloadOrderInvoicePdf(
  orderIdentifier: string | number,
  isBangla: boolean = true,
  fallbackOrderData?: InvoiceData
): Promise<void> {
  try {
    if (!orderIdentifier && !fallbackOrderData) {
      Alert.alert(
        isBangla ? 'অর্ডার নম্বর অনুপস্থিত' : 'Order ID Missing',
        isBangla
          ? 'ইনভয়েস ডাউনলোড করার জন্য কোনো অর্ডার পাওয়া যায়নি।'
          : 'No order identifier found to download invoice.'
      );
      return;
    }

    const cleanId = String(orderIdentifier || fallbackOrderData?.orderNumber || fallbackOrderData?.id)
      .replace(/^#/, '')
      .trim();
    let invoiceData: InvoiceData | null = fallbackOrderData || null;
    let apiHelpline = fallbackOrderData?.helpline || fallbackOrderData?.hotline || fallbackOrderData?.supportPhone;

    // Fetch secure invoice & helpline data from API with authentication headers
    try {
      const token = (await storage.getItem('auth_token')) || storage.getItemSync('auth_token');
      const secret = API_SECRET_KEY || process.env.EXPO_PUBLIC_API_SECRET || process.env.API_SECRET_KEY || '';
      const baseUrl = API_BASE_URL.replace(/\/+$/, '');

      const headers: Record<string, string> = {
        Accept: 'application/json',
      };
      if (secret) headers['x-api-secret'] = secret;
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${baseUrl}/orders/${encodeURIComponent(cleanId)}/invoice?format=json`, {
        method: 'GET',
        headers,
      });

      if (res.ok) {
        const json = await res.json();
        const serverHelpline =
          json?.helpline ||
          json?.hotline ||
          json?.supportPhone ||
          json?.support_phone ||
          json?.phone ||
          json?.contact?.phone ||
          json?.support?.phone ||
          json?.invoice?.helpline ||
          json?.invoice?.hotline ||
          json?.invoice?.supportPhone ||
          json?.order?.helpline;

        if (serverHelpline) {
          apiHelpline = String(serverHelpline);
        }

        if (!invoiceData || !invoiceData.items || invoiceData.items.length === 0) {
          if (json?.invoice) {
            invoiceData = json.invoice;
          } else if (json?.order) {
            invoiceData = json.order;
          } else if (json?.data) {
            invoiceData = json.data;
          }
        }
      }
    } catch (e) {
      console.warn('[InvoiceDownload] Authenticated fetch failed, proceeding with local order data:', e);
    }

    // Prepare final invoice object
    const finalData: InvoiceData = {
      orderNumber: cleanId,
      createdAt: invoiceData?.createdAt || invoiceData?.date,
      customer: invoiceData?.customer,
      deliveryAddress: invoiceData?.deliveryAddress,
      items: invoiceData?.items || [],
      pricing: invoiceData?.pricing,
      payment: invoiceData?.payment,
      helpline: apiHelpline || invoiceData?.helpline || '+880 1735-404000',
    };

    // 1. Generate HTML template with Brand Yellow styling and English-only JaduBazar top logo
    const html = buildInvoiceHtml(finalData, isBangla);

    // 2. Compile to native PDF file via expo-print
    const { uri } = await Print.printToFileAsync({
      html,
      base64: false,
    });

    // 3. Open native device save/share dialog via expo-sharing
    const isAvailable = await Sharing.isAvailableAsync();
    if (isAvailable) {
      await Sharing.shareAsync(uri, {
        UTI: '.pdf',
        mimeType: 'application/pdf',
        dialogTitle: isBangla ? `ইনভয়েস #${cleanId} ডাউনলোড` : `Download Invoice #${cleanId}`,
      });
    } else {
      // Direct print dialog fallback
      await Print.printAsync({ html });
    }
  } catch (error: any) {
    console.error('[InvoiceDownload] Error generating PDF invoice:', error);
    Alert.alert(
      isBangla ? 'ডাউনলোড ব্যর্থ হয়েছে' : 'Download Failed',
      isBangla
        ? 'ইনভয়েস PDF তৈরি করতে সমস্যা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।'
        : 'Failed to generate PDF invoice. Please try again later.'
    );
  }
}
