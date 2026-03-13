import { supabase } from './supabase';

interface CertificateData {
  certificateId: string;
  companyName: string;
  plasticWeight: number;
  creditsCount: number;
  recyclerName: string;
  nftTokenId?: string;
  verificationDate: string;
  eventDate: string;
}

export const generateCertificateHTML = (data: CertificateData): string => {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Plastic Credit Certificate - ${data.certificateId}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: 'Arial', sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 40px;
      min-height: 100vh;
    }
    
    .certificate {
      max-width: 800px;
      margin: 0 auto;
      background: white;
      padding: 60px;
      border-radius: 20px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
      position: relative;
      overflow: hidden;
    }
    
    .certificate::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 10px;
      background: linear-gradient(90deg, #667eea 0%, #764ba2 50%, #667eea 100%);
    }
    
    .header {
      text-align: center;
      margin-bottom: 40px;
      padding-bottom: 30px;
      border-bottom: 2px solid #667eea;
    }
    
    .logo {
      font-size: 36px;
      font-weight: bold;
      color: #667eea;
      margin-bottom: 10px;
    }
    
    .title {
      font-size: 32px;
      color: #333;
      margin: 20px 0;
      font-weight: bold;
    }
    
    .subtitle {
      font-size: 18px;
      color: #666;
    }
    
    .content {
      margin: 40px 0;
      line-height: 1.8;
      color: #444;
    }
    
    .company-name {
      font-size: 28px;
      color: #667eea;
      font-weight: bold;
      text-align: center;
      margin: 20px 0;
    }
    
    .details {
      background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
      padding: 30px;
      border-radius: 15px;
      margin: 30px 0;
    }
    
    .detail-row {
      display: flex;
      justify-content: space-between;
      margin: 15px 0;
      padding: 10px 0;
      border-bottom: 1px solid #ddd;
    }
    
    .detail-row:last-child {
      border-bottom: none;
    }
    
    .detail-label {
      font-weight: bold;
      color: #555;
    }
    
    .detail-value {
      color: #333;
      font-weight: 600;
    }
    
    .highlight {
      background: #667eea;
      color: white;
      padding: 20px;
      border-radius: 10px;
      text-align: center;
      margin: 30px 0;
    }
    
    .highlight-value {
      font-size: 48px;
      font-weight: bold;
      margin: 10px 0;
    }
    
    .nft-section {
      background: linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%);
      padding: 20px;
      border-radius: 10px;
      margin: 30px 0;
    }
    
    .nft-title {
      font-size: 18px;
      font-weight: bold;
      color: #d35400;
      margin-bottom: 10px;
    }
    
    .nft-id {
      font-family: 'Courier New', monospace;
      background: rgba(255, 255, 255, 0.5);
      padding: 10px;
      border-radius: 5px;
      word-break: break-all;
      font-size: 14px;
    }
    
    .footer {
      margin-top: 50px;
      padding-top: 30px;
      border-top: 2px solid #667eea;
      text-align: center;
      color: #666;
      font-size: 14px;
    }
    
    .verification {
      display: flex;
      justify-content: space-between;
      margin-top: 40px;
    }
    
    .signature-line {
      width: 45%;
      text-align: center;
    }
    
    .signature-line hr {
      border: none;
      border-top: 2px solid #333;
      margin: 40px 0 10px 0;
    }
    
    .qr-placeholder {
      width: 100px;
      height: 100px;
      margin: 20px auto;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-weight: bold;
    }
    
    @media print {
      body {
        background: white;
        padding: 0;
      }
      
      .certificate {
        box-shadow: none;
        max-width: none;
      }
    }
  </style>
</head>
<body>
  <div class="certificate">
    <div class="header">
      <div class="logo">🌍 FLUXAVA</div>
      <div class="title">PLASTIC CREDIT CERTIFICATE</div>
      <div class="subtitle">Extended Producer Responsibility Compliance</div>
    </div>
    
    <div class="content">
      <p style="text-align: center; font-size: 18px; margin-bottom: 20px;">
        This is to certify that
      </p>
      
      <div class="company-name">${data.companyName}</div>
      
      <p style="text-align: center; font-size: 16px; margin: 20px 0;">
        has successfully offset their plastic footprint through the purchase and retirement of
      </p>
      
      <div class="highlight">
        <div>Plastic Credits Purchased</div>
        <div class="highlight-value">${data.creditsCount.toFixed(2)}</div>
        <div>Representing ${data.plasticWeight.toFixed(2)} kg of recycled plastic</div>
      </div>
      
      <div class="details">
        <div class="detail-row">
          <span class="detail-label">Certificate ID:</span>
          <span class="detail-value">${data.certificateId}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Recycler:</span>
          <span class="detail-value">${data.recyclerName}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Recycling Event Date:</span>
          <span class="detail-value">${new Date(data.eventDate).toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Verification Date:</span>
          <span class="detail-value">${new Date(data.verificationDate).toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Plastic Weight:</span>
          <span class="detail-value">${data.plasticWeight.toFixed(2)} kg</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Credits Count:</span>
          <span class="detail-value">${data.creditsCount.toFixed(2)}</span>
        </div>
      </div>
      
      ${data.nftTokenId ? `
      <div class="nft-section">
        <div class="nft-title">🔗 Blockchain Verification</div>
        <div>
          <strong>NFT Token ID:</strong>
          <div class="nft-id">${data.nftTokenId}</div>
        </div>
        <div style="margin-top: 15px; font-size: 13px; color: #666;">
          This certificate is backed by a non-fungible token (NFT) on the Aptos blockchain,
          ensuring permanent, tamper-proof verification of the recycling event.
        </div>
      </div>
      ` : ''}
      
      <div class="qr-placeholder">
        QR CODE
      </div>
      
      <div class="verification">
        <div class="signature-line">
          <hr />
          <div>Authorized Signatory</div>
          <div style="font-size: 12px; color: #999;">Fluxava Platform</div>
        </div>
        <div class="signature-line">
          <hr />
          <div>Verification Stamp</div>
          <div style="font-size: 12px; color: #999;">Digital Signature</div>
        </div>
      </div>
    </div>
    
    <div class="footer">
      <p><strong>Fluxava - Making Plastic Recycling Profitable, Verifiable, and Investable</strong></p>
      <p style="margin-top: 10px;">
        This certificate is issued by Fluxava's verified recycling infrastructure platform.
        <br>
        For verification, visit: fluxava.io/verify/${data.certificateId}
      </p>
      <p style="margin-top: 20px; font-size: 12px; color: #999;">
        Generated on ${new Date().toLocaleDateString('en-US', { 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        })}
      </p>
    </div>
  </div>
</body>
</html>
  `;
};

export const downloadCertificateAsPDF = async (data: CertificateData) => {
  try {
    // Generate HTML
    const htmlContent = generateCertificateHTML(data);
    
    // Create a new window for printing
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      throw new Error('Failed to open print window. Please allow popups.');
    }
    
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    
    // Wait for content to load, then print
    printWindow.onload = () => {
      printWindow.focus();
      printWindow.print();
    };
    
    return true;
  } catch (error) {
    console.error('Error generating certificate:', error);
    throw error;
  }
};

export const downloadCertificateAsHTML = (data: CertificateData) => {
  const htmlContent = generateCertificateHTML(data);
  const blob = new Blob([htmlContent], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Fluxava-Certificate-${data.certificateId}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
