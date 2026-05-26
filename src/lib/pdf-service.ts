/**
 * PDF Service for generating reports with Anytime branding
 */

interface PDFConfig {
  title: string;
  filename: string;
  filters?: { label: string; value: string }[];
  summary?: { label: string; value: string }[];
  tableHead: string[][];
  tableBody: any[][];
  tableFoot?: any[][];
  gasInfo?: string;
  orientation?: "p" | "l";
}

/**
 * Loads an image from a URL and returns an HTMLImageElement
 */
async function loadLogoImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = url;
    img.onload = () => resolve(img);
    img.onerror = () => {
      console.warn("Failed to load logo from:", url);
      resolve(null);
    };
  });
}

export async function generateReportPDF(config: PDFConfig) {

  try {
    // Dynamic imports to avoid SSR issues and potential bundle conflicts
    const jsPDFModule = await import("jspdf");
    const autoTableModule = await import("jspdf-autotable");
    
    // Handle different export patterns (common in jspdf/autotable)
    const jsPDF = jsPDFModule.default || jsPDFModule.jsPDF || jsPDFModule;
    const autoTable = autoTableModule.default || autoTableModule;

    const doc = new jsPDF(config.orientation || "p", "mm", "a4");
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();

    // --- DECORATIVE HEADER (Green Banner) ---
    try {
      // Dark corner decoration (Top Left)
      doc.setFillColor(114, 191, 68); // Anytime Green
      doc.triangle(0, 0, 120, 0, 0, 30, "F");
      
      // Light corner decoration (Top Right)
      doc.setFillColor(160, 210, 130); // Lighter Green
      doc.triangle(pageW, 0, 70, 0, pageW, 25, "F");
      
      // Subtle top line
      doc.setDrawColor(114, 191, 68);
      doc.setLineWidth(0.5);
      doc.line(0, 0, pageW, 0);
    } catch (decoErr) {
      console.warn("Decoration failed", decoErr);
    }

    let currentY = 25; // Base start for title if no logo

    // 1. Header with Logo (Load from URL - CENTERED)
    try {
      const logoImg = await loadLogoImage("/logo.png");
      if (logoImg) {
        let logoW = 153; // Target width in mm
        let logoH = (logoImg.height * logoW) / logoImg.width;
        
        // Safety: Cap the logo height to 85mm to prevent it from dominating the page
        const maxHeight = 85;
        if (logoH > maxHeight) {
          const ratio = maxHeight / logoH;
          logoH = maxHeight;
          logoW = logoW * ratio;
        }

        const xPos = (pageW - logoW) / 2;
        const logoY = 15;
        doc.addImage(logoImg, "PNG", xPos, logoY, logoW, logoH);
        
        // Calculate next content Y based on where the logo ends + margin
        currentY = logoY + logoH + 12; 
      }
    } catch (logoErr) {
      console.warn("Logo add failed, continuing without logo", logoErr);
    }
    
    // 2. Title Section
    doc.setFontSize(18);
    doc.setTextColor(30, 30, 30);
    doc.text(config.title, pageW / 2, currentY, { align: "center" });
    currentY += 8;

    // 3. Filters Section
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    if (config.filters && config.filters.length > 0) {
      const filterText = config.filters.map(f => `${f.label}: ${f.value}`).join(" | ");
      doc.text(filterText, pageW / 2, currentY, { align: "center" });
      currentY += 6;
    }
    doc.text(`Gerado em: ${new Date().toLocaleString("pt-BR")}`, pageW / 2, currentY, { align: "center" });
    currentY += 15;

    // 4. Summary Cards (if provided)
    if (config.summary && config.summary.length > 0) {
      try {
        doc.setFillColor(248, 248, 252);
        doc.rect(14, currentY, pageW - 28, 20, "F");
        
        const summary = config.summary;
        const colWidth = (pageW - 28) / summary.length;
        summary.forEach((item, i) => {
          const xPos = 14 + (i * colWidth) + (colWidth / 2);
          doc.setFontSize(8);
          doc.setTextColor(110, 110, 110);
          doc.text(item.label, xPos, currentY + 7, { align: "center" });
          
          doc.setFontSize(11);
          doc.setTextColor(20, 20, 20);
          doc.text(item.value, xPos, currentY + 14, { align: "center" });
          
          // Divider line
          if (i < summary.length - 1) {
            doc.setDrawColor(220, 220, 230);
            doc.setLineWidth(0.2);
            doc.line(14 + (i + 1) * colWidth, currentY + 4, 14 + (i + 1) * colWidth, currentY + 16);
          }
        });
        currentY += 28;
      } catch (sumErr) {
        console.warn("Summary section failed", sumErr);
        currentY += 5;
      }
    }

    // 5. Table using autoTable
    try {
      autoTable(doc, {
        startY: currentY,

        head: config.tableHead,
        body: config.tableBody,
        foot: config.tableFoot,
        styles: { fontSize: 8, cellPadding: 3, halign: "left" },
        headStyles: { 
          fillColor: [114, 191, 68], // Anytime Green (Substituted from Purple)
          textColor: 255, 
          fontStyle: "bold" 
        },
        footStyles: { 
          fillColor: [88, 89, 91], // Anytime Gray (Substituted from Black)
          textColor: 255, 
          fontStyle: "bold" 
        },
        alternateRowStyles: { fillColor: [248, 248, 252] },
        margin: { left: 14, right: 14 },
      });
    } catch (tableErr) {
      console.error("AutoTable failed", tableErr);
      doc.text("Erro ao gerar tabela de dados.", 14, currentY + 10);
    }

    // 6. Footer (Global for all pages)
    const finalY = (doc as any).lastAutoTable?.finalY || currentY + 50;
    
    if (config.gasInfo) {
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text(config.gasInfo, 14, finalY + 10);
    }

    const totalPages = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        
        // Horizontal line in footer
        doc.setDrawColor(230, 230, 230);
        doc.setLineWidth(0.5);
        doc.line(14, pageH - 18, pageW - 14, pageH - 18);

        doc.setFontSize(8);
        doc.setTextColor(160, 160, 160);
        doc.text(
          `Página ${i} de ${totalPages}`,
          pageW - 14,
          pageH - 10,
          { align: "right" }
        );
        doc.text(
          "Anytime Soluções em Tecnologia - Sistema de Gestão Interna",
          14,
          pageH - 10
        );
    }

    doc.save(config.filename);
    return true;
  } catch (err) {
    console.error("CRITICAL ERROR in PDF SERVICE:", err);
    throw err;
  }
}
