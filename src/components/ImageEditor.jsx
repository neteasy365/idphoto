import { useState, useEffect, useRef, useCallback } from 'react';
import { detectFace, calculateCropArea } from '../utils/faceDetection';
import { removeImageBackground, compositeWithBackground } from '../utils/backgroundRemoval';
import { enhanceImage } from '../utils/imageEnhancement';

const BACKGROUND_COLORS = [
    '#FFFFFF', // White
    '#E8F4FD', // Light Blue
    '#87CEEB', // Sky Blue
    '#4169E1', // Royal Blue
    '#F5F5F5', // Light Gray
    '#D3D3D3', // Gray
    '#FFE4E1', // Misty Rose
    '#E6E6FA', // Lavender
    '#98FB98', // Pale Green
    '#FFF8DC', // Cornsilk
    '#FF6B6B', // Coral Red
    '#800020', // Burgundy
];

// Standard ID photo aspect ratio (3:4 for most passport/ID photos)
const ID_PHOTO_RATIO = 35 / 45; // width / height

export default function ImageEditor({
    imageData,
    onProcessedImage,
    onProcessingState,
    t // translation function
}) {
    const [selectedColor, setSelectedColor] = useState('#FFFFFF');
    const [brightness, setBrightness] = useState(0);
    const [contrast, setContrast] = useState(0);
    const [shadowReduction, setShadowReduction] = useState(0);
    const [isProcessing, setIsProcessing] = useState(false);
    const [processingStep, setProcessingStep] = useState('');
    const [processingProgress, setProcessingProgress] = useState(0);
    const [processedImageUrl, setProcessedImageUrl] = useState(null);
    const [faceDetection, setFaceDetection] = useState(null);
    const [originalImage, setOriginalImage] = useState(null);
    const [croppedBlob, setCroppedBlob] = useState(null);
    const [backgroundRemovedBlob, setBackgroundRemovedBlob] = useState(null);

    // Manual crop adjustment controls
    const [cropZoom, setCropZoom] = useState(100); // 50-200%
    const [cropOffsetY, setCropOffsetY] = useState(0); // -50 to 50 (vertical position)
    const [baseCropArea, setBaseCropArea] = useState(null);

    // Load original image when imageData changes
    useEffect(() => {
        if (imageData?.dataUrl) {
            const img = new Image();
            img.onload = () => {
                setOriginalImage(img);
                setProcessedImageUrl(null);
                setCroppedBlob(null);
                setBackgroundRemovedBlob(null);
                setBaseCropArea(null);
                // Reset sliders
                setBrightness(0);
                setContrast(0);
                setShadowReduction(0);
                setCropZoom(100);
                setCropOffsetY(0);
            };
            img.src = imageData.dataUrl;
        }
    }, [imageData]);

    // Crop image based on face detection with manual adjustments
    const cropImageToFace = useCallback(async (img, detection, zoom = 100, offsetY = 0) => {
        return new Promise((resolve, reject) => {
            // Calculate base crop area for ID photo (3:4 aspect ratio)
            const targetWidth = 35;
            const targetHeight = 45;
            let cropArea = calculateCropArea(detection, img.width, img.height, targetWidth, targetHeight);

            // Store base crop area for later adjustments
            if (!baseCropArea) {
                setBaseCropArea({ ...cropArea });
            }

            // Apply zoom (100 = normal, <100 = zoom out/more visible, >100 = zoom in/less visible)
            const zoomFactor = 100 / zoom;
            const newWidth = cropArea.width * zoomFactor;
            const newHeight = cropArea.height * zoomFactor;

            // Center the zoom change
            const centerX = cropArea.x + cropArea.width / 2;
            const centerY = cropArea.y + cropArea.height / 2;

            cropArea.width = newWidth;
            cropArea.height = newHeight;
            cropArea.x = centerX - newWidth / 2;
            cropArea.y = centerY - newHeight / 2;

            // Apply vertical offset (negative = move crop up = face moves down, positive = move crop down = face moves up)
            const maxOffset = cropArea.height * 0.5;
            cropArea.y -= (offsetY / 50) * maxOffset;

            // Clamp to image bounds
            cropArea.x = Math.max(0, Math.min(cropArea.x, img.width - cropArea.width));
            cropArea.y = Math.max(0, Math.min(cropArea.y, img.height - cropArea.height));

            // Ensure we don't exceed image dimensions
            if (cropArea.width > img.width) {
                cropArea.width = img.width;
                cropArea.x = 0;
            }
            if (cropArea.height > img.height) {
                cropArea.height = img.height;
                cropArea.y = 0;
            }

            // Create canvas to crop the image
            const canvas = document.createElement('canvas');
            const outputWidth = 600; // High resolution output
            const outputHeight = outputWidth / ID_PHOTO_RATIO;
            canvas.width = outputWidth;
            canvas.height = outputHeight;

            const ctx = canvas.getContext('2d');

            // Draw cropped portion of original image
            ctx.drawImage(
                img,
                cropArea.x, cropArea.y, cropArea.width, cropArea.height,
                0, 0, outputWidth, outputHeight
            );

            // Convert to blob
            canvas.toBlob((blob) => {
                if (blob) {
                    resolve(blob);
                } else {
                    reject(new Error('Failed to create blob'));
                }
            }, 'image/png', 1);
        });
    }, [baseCropArea]);

    // Apply image enhancements using canvas
    const applyEnhancements = useCallback(async (blob) => {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);

                // Apply manual enhancements from sliders
                enhanceImage(canvas, {
                    brightness,
                    contrast,
                    shadowReduction
                });

                resolve(canvas.toDataURL('image/png'));
            };
            img.src = URL.createObjectURL(blob);
        });
    }, [brightness, contrast, shadowReduction]);

    // Process image (face detection -> crop -> background removal)
    const processImage = useCallback(async () => {
        if (!originalImage || !imageData?.file) return;

        setIsProcessing(true);
        onProcessingState?.(true);

        try {
            // Step 1: Face detection
            setProcessingStep(t('detectingFace'));
            setProcessingProgress(10);

            const detection = await detectFace(originalImage);
            setFaceDetection(detection);

            // Step 2: Crop image to face area for ID photo
            setProcessingStep(t('croppingFace') || 'Cropping face...');
            setProcessingProgress(20);

            const croppedImageBlob = await cropImageToFace(originalImage, detection, cropZoom, cropOffsetY);
            setCroppedBlob(croppedImageBlob);

            // Step 3: Background removal on cropped image
            setProcessingStep(t('removingBg'));
            setProcessingProgress(30);

            const bgRemovedBlob = await removeImageBackground(croppedImageBlob, (progress, key) => {
                setProcessingProgress(30 + progress * 0.5);
            });
            setBackgroundRemovedBlob(bgRemovedBlob);

            // Step 4: Apply background color
            setProcessingStep(t('applyingBg'));
            setProcessingProgress(85);

            const compositedBlob = await compositeWithBackground(bgRemovedBlob, selectedColor);
            const enhancedUrl = await applyEnhancements(compositedBlob);

            setProcessedImageUrl(enhancedUrl);
            onProcessedImage?.(enhancedUrl, detection);

            setProcessingStep(t('complete'));
            setProcessingProgress(100);

            setTimeout(() => {
                setProcessingStep('');
                setProcessingProgress(0);
            }, 1000);

        } catch (error) {
            console.error('Processing error:', error);
            setProcessingStep(t('error'));
        } finally {
            setIsProcessing(false);
            onProcessingState?.(false);
        }
    }, [originalImage, imageData, selectedColor, cropImageToFace, cropZoom, cropOffsetY, applyEnhancements, t, onProcessedImage, onProcessingState]);

    // Re-crop with new zoom/position settings
    const reprocessWithCropSettings = useCallback(async () => {
        if (!originalImage || !faceDetection) return;

        setIsProcessing(true);

        try {
            setProcessingStep(t('croppingFace') || 'Cropping face...');
            const croppedImageBlob = await cropImageToFace(originalImage, faceDetection, cropZoom, cropOffsetY);
            setCroppedBlob(croppedImageBlob);

            setProcessingStep(t('removingBg'));
            const bgRemovedBlob = await removeImageBackground(croppedImageBlob, () => { });
            setBackgroundRemovedBlob(bgRemovedBlob);

            setProcessingStep(t('applyingBg'));
            const compositedBlob = await compositeWithBackground(bgRemovedBlob, selectedColor);
            const enhancedUrl = await applyEnhancements(compositedBlob);

            setProcessedImageUrl(enhancedUrl);
            onProcessedImage?.(enhancedUrl, faceDetection);
            setProcessingStep('');
        } catch (error) {
            console.error('Reprocess error:', error);
        } finally {
            setIsProcessing(false);
        }
    }, [originalImage, faceDetection, cropZoom, cropOffsetY, selectedColor, cropImageToFace, applyEnhancements, t, onProcessedImage]);

    // Apply color/enhancement changes (using cached background-removed image)
    const applyChanges = useCallback(async (newColor) => {
        if (!backgroundRemovedBlob) return;

        setIsProcessing(true);

        try {
            const compositedBlob = await compositeWithBackground(backgroundRemovedBlob, newColor || selectedColor);
            const enhancedUrl = await applyEnhancements(compositedBlob);
            setProcessedImageUrl(enhancedUrl);
            onProcessedImage?.(enhancedUrl, faceDetection);
        } finally {
            setIsProcessing(false);
        }
    }, [backgroundRemovedBlob, selectedColor, applyEnhancements, faceDetection, onProcessedImage]);

    // Debounced slider change handler for color/enhancement
    const sliderTimeoutRef = useRef(null);
    const handleSliderChange = useCallback(() => {
        if (sliderTimeoutRef.current) {
            clearTimeout(sliderTimeoutRef.current);
        }
        sliderTimeoutRef.current = setTimeout(() => {
            if (backgroundRemovedBlob) {
                applyChanges(selectedColor);
            }
        }, 300);
    }, [backgroundRemovedBlob, selectedColor, applyChanges]);

    useEffect(() => {
        handleSliderChange();
    }, [brightness, contrast, shadowReduction]);

    const handleColorSelect = (color) => {
        setSelectedColor(color);
        if (backgroundRemovedBlob) {
            applyChanges(color);
        }
    };

    return (
        <div className="panel fade-in">
            <h2 className="panel-title">{t('imageEditor')}</h2>

            {/* Preview - Fixed aspect ratio */}
            <div className="image-preview" style={{
                marginBottom: 'var(--space-lg)',
                minHeight: '200px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'column',
                padding: 'var(--space-md)'
            }}>
                {processedImageUrl ? (
                    <img
                        src={processedImageUrl}
                        alt="Processed"
                        style={{
                            maxWidth: '100%',
                            maxHeight: '400px',
                            width: 'auto',
                            height: 'auto',
                            objectFit: 'contain'
                        }}
                    />
                ) : originalImage ? (
                    <img
                        src={imageData.dataUrl}
                        alt="Original"
                        style={{
                            maxWidth: '100%',
                            maxHeight: '400px',
                            width: 'auto',
                            height: 'auto',
                            objectFit: 'contain',
                            opacity: 0.7
                        }}
                    />
                ) : (
                    <p style={{ color: 'var(--text-muted)' }}>{t('uploadPhoto')}</p>
                )}

                {/* Processing indicator */}
                {isProcessing && processingStep && (
                    <div style={{
                        marginTop: 'var(--space-md)',
                        textAlign: 'center',
                        color: 'var(--text-secondary)'
                    }}>
                        <div className="spinner" style={{ margin: '0 auto var(--space-sm)', width: 24, height: 24, borderWidth: 2 }} />
                        <p style={{ fontSize: '0.85rem' }}>{processingStep}</p>
                    </div>
                )}
            </div>

            {/* Progress */}
            {processingProgress > 0 && processingProgress < 100 && (
                <div className="progress-bar" style={{ marginBottom: 'var(--space-lg)' }}>
                    <div className="progress-fill" style={{ width: `${processingProgress}%` }} />
                </div>
            )}

            {/* Process Button */}
            {originalImage && !backgroundRemovedBlob && (
                <button
                    className="btn btn-primary"
                    style={{ width: '100%', marginBottom: 'var(--space-lg)' }}
                    onClick={processImage}
                    disabled={isProcessing}
                >
                    {isProcessing ? t('processing') : t('processPhoto')}
                </button>
            )}

            {/* Manual Crop Adjustment - Show after processing */}
            {backgroundRemovedBlob && (
                <>
                    {/* Crop Zoom Slider */}
                    <div className="form-group">
                        <label className="form-label">{t('cropZoom') || '拡大/縮小'}</label>
                        <div className="slider-container">
                            <input
                                type="range"
                                className="slider"
                                min="50"
                                max="150"
                                value={cropZoom}
                                onChange={(e) => setCropZoom(Number(e.target.value))}
                            />
                            <span className="slider-value">{cropZoom}%</span>
                        </div>
                    </div>

                    {/* Crop Vertical Position Slider */}
                    <div className="form-group">
                        <label className="form-label">{t('cropPosition') || '上下位置'}</label>
                        <div className="slider-container">
                            <input
                                type="range"
                                className="slider"
                                min="-50"
                                max="50"
                                value={cropOffsetY}
                                onChange={(e) => setCropOffsetY(Number(e.target.value))}
                            />
                            <span className="slider-value">{cropOffsetY > 0 ? `+${cropOffsetY}` : cropOffsetY}</span>
                        </div>
                    </div>

                    {/* Apply Crop Changes Button */}
                    <button
                        className="btn btn-secondary"
                        style={{ width: '100%', marginBottom: 'var(--space-lg)' }}
                        onClick={reprocessWithCropSettings}
                        disabled={isProcessing}
                    >
                        {t('applyCrop') || '📐 クロップを適用'}
                    </button>
                </>
            )}

            {/* Background Color - Only show after processing */}
            {backgroundRemovedBlob && (
                <>
                    <div className="form-group">
                        <label className="form-label">{t('selectBgColor')}</label>
                        <div className="color-grid">
                            {BACKGROUND_COLORS.map((color) => (
                                <div
                                    key={color}
                                    className={`color-swatch ${selectedColor === color ? 'active' : ''}`}
                                    style={{ backgroundColor: color }}
                                    onClick={() => handleColorSelect(color)}
                                />
                            ))}
                        </div>
                        <div style={{ display: 'flex', gap: 'var(--space-sm)', alignItems: 'center' }}>
                            <input
                                type="color"
                                value={selectedColor}
                                onChange={(e) => handleColorSelect(e.target.value)}
                                style={{ width: '40px', height: '32px', border: 'none', background: 'none', cursor: 'pointer' }}
                            />
                            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{t('customColor')}</span>
                        </div>
                    </div>

                    {/* Brightness Slider */}
                    <div className="form-group">
                        <label className="form-label">{t('brightness')}</label>
                        <div className="slider-container">
                            <input
                                type="range"
                                className="slider"
                                min="-50"
                                max="50"
                                value={brightness}
                                onChange={(e) => setBrightness(Number(e.target.value))}
                            />
                            <span className="slider-value">{brightness > 0 ? `+${brightness}` : brightness}</span>
                        </div>
                    </div>

                    {/* Contrast Slider */}
                    <div className="form-group">
                        <label className="form-label">{t('contrast')}</label>
                        <div className="slider-container">
                            <input
                                type="range"
                                className="slider"
                                min="-50"
                                max="50"
                                value={contrast}
                                onChange={(e) => setContrast(Number(e.target.value))}
                            />
                            <span className="slider-value">{contrast > 0 ? `+${contrast}` : contrast}</span>
                        </div>
                    </div>

                    {/* Shadow Reduction Slider */}
                    <div className="form-group">
                        <label className="form-label">{t('shadowReduction')}</label>
                        <div className="slider-container">
                            <input
                                type="range"
                                className="slider"
                                min="0"
                                max="100"
                                value={shadowReduction}
                                onChange={(e) => setShadowReduction(Number(e.target.value))}
                            />
                            <span className="slider-value">{shadowReduction}%</span>
                        </div>
                    </div>

                    {/* Reprocess button */}
                    <button
                        className="btn btn-secondary"
                        style={{ width: '100%' }}
                        onClick={processImage}
                        disabled={isProcessing}
                    >
                        {t('reprocess')}
                    </button>
                </>
            )}
        </div>
    );
}
