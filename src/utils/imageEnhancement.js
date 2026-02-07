// Apply brightness adjustment
export function adjustBrightness(imageData, value) {
    const data = imageData.data;
    const factor = value / 100; // -100 to 100 mapped to -1 to 1

    for (let i = 0; i < data.length; i += 4) {
        data[i] = clamp(data[i] + 255 * factor);     // R
        data[i + 1] = clamp(data[i + 1] + 255 * factor); // G
        data[i + 2] = clamp(data[i + 2] + 255 * factor); // B
    }

    return imageData;
}

// Apply contrast adjustment
export function adjustContrast(imageData, value) {
    const data = imageData.data;
    const factor = (259 * (value + 255)) / (255 * (259 - value));

    for (let i = 0; i < data.length; i += 4) {
        data[i] = clamp(factor * (data[i] - 128) + 128);
        data[i + 1] = clamp(factor * (data[i + 1] - 128) + 128);
        data[i + 2] = clamp(factor * (data[i + 2] - 128) + 128);
    }

    return imageData;
}

// Shadow reduction using local histogram equalization approximation
export function reduceShadows(imageData, strength = 50) {
    const data = imageData.data;
    const width = imageData.width;
    const height = imageData.height;
    const factor = strength / 100;

    // Convert to grayscale to find dark areas
    const luminance = new Float32Array(width * height);
    for (let i = 0; i < luminance.length; i++) {
        const idx = i * 4;
        luminance[i] = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
    }

    // Find average luminance
    let avgLum = 0;
    for (let i = 0; i < luminance.length; i++) {
        avgLum += luminance[i];
    }
    avgLum /= luminance.length;

    // Lift shadows while preserving highlights
    for (let i = 0; i < luminance.length; i++) {
        const idx = i * 4;
        const lum = luminance[i];

        // Only boost dark areas (shadow regions)
        if (lum < avgLum) {
            const shadowAmount = 1 - (lum / avgLum);
            const boost = shadowAmount * factor * 80; // Max boost of 80

            data[idx] = clamp(data[idx] + boost);
            data[idx + 1] = clamp(data[idx + 1] + boost);
            data[idx + 2] = clamp(data[idx + 2] + boost);
        }
    }

    return imageData;
}

// Face-specific brightness boost
export function boostFaceBrightness(canvas, ctx, faceRegion, amount = 30) {
    if (!faceRegion) return;

    const { x, y, width, height } = faceRegion;

    // Get face region image data with some padding
    const padding = Math.min(width, height) * 0.2;
    const fx = Math.max(0, x - padding);
    const fy = Math.max(0, y - padding);
    const fw = Math.min(canvas.width - fx, width + padding * 2);
    const fh = Math.min(canvas.height - fy, height + padding * 2);

    const imageData = ctx.getImageData(fx, fy, fw, fh);
    const data = imageData.data;

    // Apply brightness boost to face region
    const factor = amount / 100;
    for (let i = 0; i < data.length; i += 4) {
        data[i] = clamp(data[i] + 255 * factor);
        data[i + 1] = clamp(data[i + 1] + 255 * factor);
        data[i + 2] = clamp(data[i + 2] + 255 * factor);
    }

    ctx.putImageData(imageData, fx, fy);
}

// Apply all enhancements
export function enhanceImage(canvas, options = {}) {
    const {
        brightness = 0,
        contrast = 0,
        shadowReduction = 50
    } = options;

    const ctx = canvas.getContext('2d');
    let imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

    // Apply enhancements in order
    if (shadowReduction > 0) {
        imageData = reduceShadows(imageData, shadowReduction);
    }

    if (brightness !== 0) {
        imageData = adjustBrightness(imageData, brightness);
    }

    if (contrast !== 0) {
        imageData = adjustContrast(imageData, contrast);
    }

    ctx.putImageData(imageData, 0, 0);
    return canvas;
}

// Clamp value to 0-255
function clamp(value) {
    return Math.max(0, Math.min(255, Math.round(value)));
}
