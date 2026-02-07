import { useState, useCallback } from 'react';

export default function PhotoUploader({ onImageSelect, t }) {
    const [isDragging, setIsDragging] = useState(false);

    const handleDragOver = useCallback((e) => {
        e.preventDefault();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e) => {
        e.preventDefault();
        setIsDragging(false);
    }, []);

    const handleDrop = useCallback((e) => {
        e.preventDefault();
        setIsDragging(false);

        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith('image/')) {
            processFile(file);
        }
    }, []);

    const handleFileInput = useCallback((e) => {
        const file = e.target.files[0];
        if (file) {
            processFile(file);
        }
    }, []);

    const processFile = (file) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            onImageSelect({
                file,
                dataUrl: e.target.result
            });
        };
        reader.readAsDataURL(file);
    };

    return (
        <div className="panel fade-in">
            <h2 className="panel-title">{t('uploadPhoto')}</h2>

            <label
                className={`upload-zone ${isDragging ? 'dragging' : ''}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
            >
                <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileInput}
                    style={{ display: 'none' }}
                />
                <div className="upload-icon">📷</div>
                <p className="upload-text">{t('uploadText')}</p>
                <p className="upload-hint">{t('uploadHint')}</p>
            </label>
        </div>
    );
}
