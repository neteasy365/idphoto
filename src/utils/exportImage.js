import { L_SIZE_PX } from './layoutCalculator';

// Generate final print image at 600 DPI
export function generatePrintImage(processedImage, layoutItems, format = 'jpeg') {
    return new Promise((resolve, reject) => {
        const canvas = document.createElement('canvas');
        canvas.width = L_SIZE_PX.width;
        canvas.height = L_SIZE_PX.height;
        const ctx = canvas.getContext('2d');

        // Fill white background
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Load processed image
        const img = new Image();
        img.onload = () => {
            // Draw each photo according to layout
            for (const item of layoutItems) {
                // Calculate source and destination dimensions to preserve aspect ratio (cover mode)
                const srcAspect = img.width / img.height;
                const dstAspect = item.width / item.height;

                let srcX = 0, srcY = 0, srcW = img.width, srcH = img.height;

                if (srcAspect > dstAspect) {
                    // Source is wider - crop horizontally
                    srcW = img.height * dstAspect;
                    srcX = (img.width - srcW) / 2;
                } else if (srcAspect < dstAspect) {
                    // Source is taller - crop vertically
                    srcH = img.width / dstAspect;
                    srcY = (img.height - srcH) / 2;
                }

                ctx.drawImage(
                    img,
                    srcX, srcY, srcW, srcH,
                    item.x, item.y, item.width, item.height
                );

                // Draw subtle border
                ctx.strokeStyle = '#cccccc';
                ctx.lineWidth = 1;
                ctx.strokeRect(item.x, item.y, item.width, item.height);
            }

            // Convert to blob
            const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
            const quality = format === 'png' ? 1 : 0.95;

            canvas.toBlob((blob) => {
                resolve(blob);
            }, mimeType, quality);
        };

        img.onerror = reject;

        if (typeof processedImage === 'string') {
            img.src = processedImage;
        } else if (processedImage instanceof Blob) {
            img.src = URL.createObjectURL(processedImage);
        } else {
            img.src = processedImage;
        }
    });
}

// Download blob as file
export function downloadBlob(blob, filename) {
    // Ensure the blob has the correct MIME type based on filename extension
    const extension = filename.split('.').pop().toLowerCase();
    const mimeType = extension === 'png' ? 'image/png' : 'image/jpeg';

    // Create a new blob with explicit MIME type if needed
    const typedBlob = blob.type === mimeType ? blob : new Blob([blob], { type: mimeType });

    const url = URL.createObjectURL(typedBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';

    // For iOS Safari compatibility
    if (navigator.userAgent.match(/iPhone|iPad|iPod/i)) {
        // Open in new tab for iOS
        window.open(url, '_blank');
    } else {
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }

    // Clean up after a delay
    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);
}

// Generate preview canvas for layout
export function generateLayoutPreview(processedImageUrl, layoutItems, scale) {
    const canvas = document.createElement('canvas');
    canvas.width = L_SIZE_PX.width * scale;
    canvas.height = L_SIZE_PX.height * scale;
    const ctx = canvas.getContext('2d');

    // White background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            // Draw scaled photos
            for (const item of layoutItems) {
                // Calculate source dimensions to preserve aspect ratio (cover mode)
                const srcAspect = img.width / img.height;
                const dstAspect = item.width / item.height;

                let srcX = 0, srcY = 0, srcW = img.width, srcH = img.height;

                if (srcAspect > dstAspect) {
                    // Source is wider - crop horizontally
                    srcW = img.height * dstAspect;
                    srcX = (img.width - srcW) / 2;
                } else if (srcAspect < dstAspect) {
                    // Source is taller - crop vertically
                    srcH = img.width / dstAspect;
                    srcY = (img.height - srcH) / 2;
                }

                ctx.drawImage(
                    img,
                    srcX, srcY, srcW, srcH,
                    item.x * scale, item.y * scale,
                    item.width * scale, item.height * scale
                );

                ctx.strokeStyle = '#cccccc';
                ctx.lineWidth = 1;
                ctx.strokeRect(
                    item.x * scale, item.y * scale,
                    item.width * scale, item.height * scale
                );
            }

            resolve(canvas);
        };
        img.src = processedImageUrl;
    });
}
