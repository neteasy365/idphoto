import * as faceapi from 'face-api.js';

let modelsLoaded = false;

// Load face-api models
export async function loadModels() {
    if (modelsLoaded) return;

    const MODEL_URL = '/models';

    await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL)
    ]);

    modelsLoaded = true;
}

// Detect face in image
export async function detectFace(imageElement) {
    await loadModels();

    const detection = await faceapi
        .detectSingleFace(imageElement, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks();

    return detection;
}

// Calculate ID photo crop area based on face detection
// Standard ID photo: face should be about 60-70% of photo height
// Head should have margin at top, chin/shoulders visible at bottom
export function calculateCropArea(detection, imageWidth, imageHeight, targetWidth, targetHeight) {
    if (!detection) {
        // If no face detected, center crop
        return centerCrop(imageWidth, imageHeight, targetWidth, targetHeight);
    }

    const box = detection.detection.box;

    // Get face dimensions and center
    const faceCenterX = box.x + box.width / 2;
    const faceTop = box.y;
    const faceBottom = box.y + box.height;
    const faceHeight = box.height;

    // Target aspect ratio
    const targetRatio = targetWidth / targetHeight;

    // For ID photos, the face (from chin to top of head) should be about 60-70% of total height
    // The detected "face" box typically covers forehead to chin
    // We need extra space above for hair/head top
    // And space below for neck (reduced to minimize shirt visibility)
    const headTopMargin = faceHeight * 1.1;  // Much more space above for complete hair visibility
    const chinBottomMargin = faceHeight * 0.3; // Less space below chin to reduce shirt

    // Calculate total crop height
    const cropHeight = faceHeight + headTopMargin + chinBottomMargin;
    const cropWidth = cropHeight * targetRatio;

    // Calculate crop position
    // Top of crop should be above the face to include hair
    const cropTop = faceTop - headTopMargin;
    const cropLeft = faceCenterX - cropWidth / 2;

    // Clamp to image bounds
    let x = Math.max(0, Math.min(cropLeft, imageWidth - cropWidth));
    let y = Math.max(0, Math.min(cropTop, imageHeight - cropHeight));
    let width = Math.min(cropWidth, imageWidth);
    let height = Math.min(cropHeight, imageHeight);

    // If crop area is larger than image, scale down
    if (width > imageWidth) {
        width = imageWidth;
        height = width / targetRatio;
    }
    if (height > imageHeight) {
        height = imageHeight;
        width = height * targetRatio;
    }

    // Recalculate position after size adjustment to keep face centered
    x = Math.max(0, Math.min(faceCenterX - width / 2, imageWidth - width));

    // Position vertically: face should be in upper-middle portion
    // Face center should be at about 40% from top of the photo
    const desiredFaceCenterY = height * 0.4;
    const actualFaceCenterY = (box.y + box.height / 2) - y;
    const yOffset = actualFaceCenterY - desiredFaceCenterY;
    y = Math.max(0, Math.min(y + yOffset, imageHeight - height));

    return { x, y, width, height };
}

// Fallback center crop
function centerCrop(imageWidth, imageHeight, targetWidth, targetHeight) {
    const targetRatio = targetWidth / targetHeight;
    const imageRatio = imageWidth / imageHeight;

    let cropWidth, cropHeight;

    if (imageRatio > targetRatio) {
        cropHeight = imageHeight;
        cropWidth = cropHeight * targetRatio;
    } else {
        cropWidth = imageWidth;
        cropHeight = cropWidth / targetRatio;
    }

    return {
        x: (imageWidth - cropWidth) / 2,
        y: (imageHeight - cropHeight) / 2,
        width: cropWidth,
        height: cropHeight
    };
}
