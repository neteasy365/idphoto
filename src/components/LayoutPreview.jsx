import { useEffect, useMemo, useRef, useState } from 'react';
import { L_SIZE_PX, calculateOptimalLayout, getPreviewScale } from '../utils/layoutCalculator';

export default function LayoutPreview({
    processedImageUrl,
    selectedSizes,
    onLayoutChange,
    t
}) {
    const containerRef = useRef(null);
    const [containerWidth, setContainerWidth] = useState(300);

    // Calculate layout
    const layoutItems = useMemo(() => {
        if (!selectedSizes.length) return [];
        return calculateOptimalLayout(selectedSizes);
    }, [selectedSizes]);

    // Update container width on resize
    useEffect(() => {
        const updateWidth = () => {
            if (containerRef.current) {
                setContainerWidth(containerRef.current.clientWidth);
            }
        };

        updateWidth();
        window.addEventListener('resize', updateWidth);
        return () => window.removeEventListener('resize', updateWidth);
    }, []);

    // Notify parent of layout changes
    useEffect(() => {
        onLayoutChange?.(layoutItems);
    }, [layoutItems, onLayoutChange]);

    const scale = getPreviewScale(containerWidth);
    const canvasHeight = L_SIZE_PX.height * scale;

    return (
        <div className="panel fade-in">
            <h2 className="panel-title">{t('layoutPreview')}</h2>

            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 'var(--space-md)' }}>
                {t('layoutDesc')}
            </p>

            <div ref={containerRef} style={{ width: '100%' }}>
                <div
                    className="layout-canvas"
                    style={{
                        width: containerWidth,
                        height: canvasHeight,
                        position: 'relative'
                    }}
                >
                    {/* White paper background */}
                    <div style={{
                        position: 'absolute',
                        inset: 0,
                        background: '#ffffff',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.3)'
                    }} />

                    {/* Layout items */}
                    {layoutItems.map((item, index) => (
                        <div
                            key={index}
                            className="layout-photo"
                            style={{
                                left: item.x * scale,
                                top: item.y * scale,
                                width: item.width * scale,
                                height: item.height * scale,
                                backgroundImage: processedImageUrl ? `url(${processedImageUrl})` : undefined,
                                backgroundColor: processedImageUrl ? undefined : '#e8e8e8',
                                border: '1px solid #ccc'
                            }}
                        />
                    ))}

                    {/* Empty state */}
                    {layoutItems.length === 0 && (
                        <div style={{
                            position: 'absolute',
                            inset: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#aaa',
                            fontSize: '0.9rem'
                        }}>
                            {t('selectSizePrompt')}
                        </div>
                    )}
                </div>
            </div>

            {/* Layout info */}
            {layoutItems.length > 0 && (
                <div style={{
                    marginTop: 'var(--space-md)',
                    padding: 'var(--space-sm) var(--space-md)',
                    background: 'var(--bg-tertiary)',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '0.85rem',
                    color: 'var(--text-secondary)'
                }}>
                    <strong style={{ color: 'var(--text-primary)' }}>{layoutItems.length}</strong> {t('photosOnSheet')}
                </div>
            )}
        </div>
    );
}
