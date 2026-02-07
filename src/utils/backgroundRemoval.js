import { removeBackground } from '@imgly/background-removal';

// Remove background from image
export async function removeImageBackground(imageBlob, onProgress) {
    try {
        const result = await removeBackground(imageBlob, {
            progress: (key, current, total) => {
                if (onProgress) {
                    const progress = Math.round((current / total) * 100);
                    onProgress(progress, key);
                }
            },
            output: {
                format: 'image/png',
                quality: 1
            }
        });

        return result;
    } catch (error) {
        console.error('Background removal error:', error);
        throw error;
    }
}

// Apply new background color to transparent image
export function applyBackgroundColor(canvas, ctx, color) {
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    // Parse color
    const rgb = parseColor(color);

    // Create new canvas with background
    const newCanvas = document.createElement('canvas');
    newCanvas.width = canvas.width;
    newCanvas.height = canvas.height;
    const newCtx = newCanvas.getContext('2d');

    // Fill background
    newCtx.fillStyle = color;
    newCtx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw original image on top
    newCtx.drawImage(canvas, 0, 0);

    return newCanvas;
}

// Parse color string to RGB
function parseColor(color) {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const data = ctx.getImageData(0, 0, 1, 1).data;
    return { r: data[0], g: data[1], b: data[2] };
}

// Blend foreground with new background
export function compositeWithBackground(foregroundBlob, backgroundColor) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');

            // Fill background color
            ctx.fillStyle = backgroundColor;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Draw foreground
            ctx.drawImage(img, 0, 0);

            canvas.toBlob(resolve, 'image/png');
        };
        img.onerror = reject;
        img.src = URL.createObjectURL(foregroundBlob);
    });
}
