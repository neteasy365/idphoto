import { useState } from 'react';

// Preset ID photo sizes (name key, width mm, height mm)
const PRESET_SIZES = [
    { id: 'passport', nameKey: 'passport', width: 35, height: 45 },
    { id: 'residence', nameKey: 'residence', width: 30, height: 40 },
    { id: 'mynumber', nameKey: 'mynumber', width: 35, height: 45 },
    { id: 'resume', nameKey: 'resume', width: 30, height: 40 },
    { id: 'license', nameKey: 'license', width: 24, height: 30 },
    { id: 'visa', nameKey: 'visa', width: 45, height: 45 },
    { id: 'us_visa', nameKey: 'usVisa', width: 51, height: 51 },
    { id: 'china_visa', nameKey: 'chinaVisa', width: 33, height: 48 },
];

export default function SizeSelector({ selectedSizes, onSizesChange, t }) {
    const [customWidth, setCustomWidth] = useState('');
    const [customHeight, setCustomHeight] = useState('');
    const [activeTab, setActiveTab] = useState('preset');

    const handlePresetClick = (preset) => {
        const existingIndex = selectedSizes.findIndex(s => s.id === preset.id);

        if (existingIndex >= 0) {
            // Toggle off
            const newSizes = selectedSizes.filter(s => s.id !== preset.id);
            onSizesChange(newSizes);
        } else {
            // Add with quantity 1
            onSizesChange([...selectedSizes, { ...preset, name: t(preset.nameKey), quantity: 1 }]);
        }
    };

    const handleQuantityChange = (sizeId, delta) => {
        const newSizes = selectedSizes.map(s => {
            if (s.id === sizeId) {
                const newQty = Math.max(1, Math.min(10, s.quantity + delta));
                return { ...s, quantity: newQty };
            }
            return s;
        });
        onSizesChange(newSizes);
    };

    const handleRemoveSize = (sizeId) => {
        onSizesChange(selectedSizes.filter(s => s.id !== sizeId));
    };

    const handleAddCustom = () => {
        const width = parseInt(customWidth);
        const height = parseInt(customHeight);

        if (width > 0 && height > 0 && width <= 100 && height <= 150) {
            const customId = `custom_${Date.now()}`;
            onSizesChange([
                ...selectedSizes,
                {
                    id: customId,
                    name: `${t('custom')} (${width}×${height})`,
                    width,
                    height,
                    quantity: 1,
                    isCustom: true
                }
            ]);
            setCustomWidth('');
            setCustomHeight('');
        }
    };

    return (
        <div className="panel fade-in">
            <h2 className="panel-title">{t('selectSize')}</h2>

            {/* Tabs */}
            <div className="tabs">
                <button
                    className={`tab ${activeTab === 'preset' ? 'active' : ''}`}
                    onClick={() => setActiveTab('preset')}
                >
                    {t('preset')}
                </button>
                <button
                    className={`tab ${activeTab === 'custom' ? 'active' : ''}`}
                    onClick={() => setActiveTab('custom')}
                >
                    {t('custom')}
                </button>
            </div>

            {/* Preset Sizes */}
            {activeTab === 'preset' && (
                <div className="size-grid">
                    {PRESET_SIZES.map((preset) => {
                        const isSelected = selectedSizes.some(s => s.id === preset.id);
                        return (
                            <div
                                key={preset.id}
                                className={`size-card ${isSelected ? 'active' : ''}`}
                                onClick={() => handlePresetClick(preset)}
                            >
                                <div className="size-card-name">{t(preset.nameKey)}</div>
                                <div className="size-card-dimensions">
                                    {preset.width} × {preset.height} mm
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Custom Size Input */}
            {activeTab === 'custom' && (
                <div style={{ display: 'flex', gap: 'var(--space-md)', alignItems: 'flex-end' }}>
                    <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                        <label className="form-label">{t('width')}</label>
                        <input
                            type="number"
                            className="form-input"
                            placeholder="35"
                            min="10"
                            max="100"
                            value={customWidth}
                            onChange={(e) => setCustomWidth(e.target.value)}
                        />
                    </div>
                    <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                        <label className="form-label">{t('height')}</label>
                        <input
                            type="number"
                            className="form-input"
                            placeholder="45"
                            min="10"
                            max="150"
                            value={customHeight}
                            onChange={(e) => setCustomHeight(e.target.value)}
                        />
                    </div>
                    <button
                        className="btn btn-primary"
                        onClick={handleAddCustom}
                        disabled={!customWidth || !customHeight}
                    >
                        {t('add')}
                    </button>
                </div>
            )}

            {/* Selected Sizes */}
            {selectedSizes.length > 0 && (
                <div className="selected-sizes">
                    <h3 style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', marginTop: 'var(--space-lg)', marginBottom: 'var(--space-sm)' }}>
                        {t('selectedSizes')}
                    </h3>
                    {selectedSizes.map((size) => (
                        <div key={size.id} className="selected-size-item">
                            <div className="selected-size-info">
                                <span className="selected-size-name">{size.name}</span>
                                <span className="selected-size-dims">{size.width}×{size.height}mm</span>
                            </div>
                            <div className="quantity-selector">
                                <button
                                    className="quantity-btn"
                                    onClick={() => handleQuantityChange(size.id, -1)}
                                >
                                    −
                                </button>
                                <span className="quantity-value">{size.quantity}</span>
                                <button
                                    className="quantity-btn"
                                    onClick={() => handleQuantityChange(size.id, 1)}
                                >
                                    +
                                </button>
                                <button
                                    className="btn-icon"
                                    onClick={() => handleRemoveSize(size.id)}
                                    style={{ marginLeft: 'var(--space-sm)' }}
                                >
                                    ✕
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
