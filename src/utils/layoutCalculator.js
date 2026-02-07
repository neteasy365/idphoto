// L-size paper dimensions in mm
export const L_SIZE = {
  width: 89,
  height: 127
};

// DPI for print quality
export const PRINT_DPI = 600;

// Convert mm to pixels at print DPI
export function mmToPx(mm) {
  return Math.round((mm / 25.4) * PRINT_DPI);
}

// Convert pixels to mm at print DPI
export function pxToMm(px) {
  return (px * 25.4) / PRINT_DPI;
}

// L-size in pixels at 600 DPI
export const L_SIZE_PX = {
  width: mmToPx(L_SIZE.width),   // ~2102 px
  height: mmToPx(L_SIZE.height)  // ~3000 px
};

// Calculate how many photos fit on L-size paper
export function calculateLayout(photoSizes) {
  const layoutItems = [];
  const usedSpace = []; // Track used rectangular regions
  
  const margin = mmToPx(2); // 2mm margin
  const gap = mmToPx(1);    // 1mm gap between photos
  
  const canvasWidth = L_SIZE_PX.width - margin * 2;
  const canvasHeight = L_SIZE_PX.height - margin * 2;
  
  // Sort photos by height (largest first) for better packing
  const sortedPhotos = [...photoSizes].sort((a, b) => {
    const areaA = mmToPx(a.width) * mmToPx(a.height) * a.quantity;
    const areaB = mmToPx(b.width) * mmToPx(b.height) * b.quantity;
    return areaB - areaA;
  });
  
  // Simple shelf-based packing algorithm
  let currentY = margin;
  let currentX = margin;
  let rowHeight = 0;
  
  for (const size of sortedPhotos) {
    const photoWidth = mmToPx(size.width);
    const photoHeight = mmToPx(size.height);
    
    for (let i = 0; i < size.quantity; i++) {
      // Check if photo fits in current row
      if (currentX + photoWidth > L_SIZE_PX.width - margin) {
        // Move to next row
        currentY += rowHeight + gap;
        currentX = margin;
        rowHeight = 0;
      }
      
      // Check if photo fits vertically
      if (currentY + photoHeight > L_SIZE_PX.height - margin) {
        // No more space
        break;
      }
      
      layoutItems.push({
        x: currentX,
        y: currentY,
        width: photoWidth,
        height: photoHeight,
        sizeId: size.id,
        sizeName: size.name
      });
      
      currentX += photoWidth + gap;
      rowHeight = Math.max(rowHeight, photoHeight);
    }
  }
  
  return layoutItems;
}

// Calculate optimal arrangement trying different orderings
export function calculateOptimalLayout(photoSizes) {
  // For now, use the simple layout
  // Could be extended with more sophisticated bin-packing algorithms
  return calculateLayout(photoSizes);
}

// Get layout preview scale for display
export function getPreviewScale(containerWidth) {
  return containerWidth / L_SIZE_PX.width;
}
