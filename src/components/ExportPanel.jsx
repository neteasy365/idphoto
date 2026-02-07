import { useState } from 'react';
import { generatePrintImage, downloadBlob } from '../utils/exportImage';

export default function ExportPanel({
    processedImageUrl,
    layoutItems,
    disabled,
    t
}) {
    const [format, setFormat] = useState('jpeg');
    const [isExporting, setIsExporting] = useState(false);

    const handleExport = async () => {
        if (!processedImageUrl || !layoutItems.length) return;

        setIsExporting(true);

        try {
            const blob = await generatePrintImage(processedImageUrl, layoutItems, format);
            const timestamp = new Date().toISOString().slice(0, 10);
            const filename = `idphoto_L_${timestamp}.${format === 'png' ? 'png' : 'jpg'}`;
            downloadBlob(blob, filename);
        } catch (error) {
            console.error('Export error:', error);
        } finally {
            setIsExporting(false);
        }
    };

    const canExport = processedImageUrl && layoutItems?.length > 0 && !disabled;

    return (
        <div className="panel fade-in">
            <h2 className="panel-title">{t('export')}</h2>

            {/* Format Selection */}
            <div className="form-group">
                <label className="form-label">{t('fileFormat')}</label>
                <div className="export-options">
                    <div
                        className={`export-option ${format === 'jpeg' ? 'active' : ''}`}
                        onClick={() => setFormat('jpeg')}
                    >
                        <div style={{ fontWeight: 600, marginBottom: '2px' }}>JPEG</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {t('smallerFile')}
                        </div>
                    </div>
                    <div
                        className={`export-option ${format === 'png' ? 'active' : ''}`}
                        onClick={() => setFormat('png')}
                    >
                        <div style={{ fontWeight: 600, marginBottom: '2px' }}>PNG</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {t('highQuality')}
                        </div>
                    </div>
                </div>
            </div>

            {/* Export Info */}
            <div style={{
                padding: 'var(--space-md)',
                background: 'var(--bg-tertiary)',
                borderRadius: 'var(--radius-md)',
                marginBottom: 'var(--space-lg)',
                fontSize: '0.85rem'
            }}>
                <div style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-sm)' }}>
                    {t('outputSettings')}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span>{t('resolution')}</span>
                    <span style={{ color: 'var(--accent)' }}>600 DPI</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span>{t('paperSize')}</span>
                    <span>L (89×127mm)</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>{t('photoCount')}</span>
                    <span>{layoutItems?.length || 0}</span>
                </div>
            </div>

            {/* Export Button */}
            <button
                className="btn btn-primary"
                style={{ width: '100%', padding: 'var(--space-md)' }}
                onClick={handleExport}
                disabled={!canExport || isExporting}
            >
                {isExporting ? (
                    <>
                        <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />
                        {t('exporting')}
                    </>
                ) : (
                    t('download')
                )}
            </button>

            {!canExport && (
                <p style={{
                    fontSize: '0.8rem',
                    color: 'var(--text-muted)',
                    textAlign: 'center',
                    marginTop: 'var(--space-md)'
                }}>
                    {t('exportPrompt')}
                </p>
            )}
        </div>
    );
}
