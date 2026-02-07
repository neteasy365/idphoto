import { useState, useCallback } from 'react';
import PhotoUploader from './components/PhotoUploader';
import ImageEditor from './components/ImageEditor';
import SizeSelector from './components/SizeSelector';
import LayoutPreview from './components/LayoutPreview';
import ExportPanel from './components/ExportPanel';
import { getTranslation } from './utils/i18n';
import './index.css';

const LANGUAGES = [
  { code: 'ja', label: '日本語' },
  { code: 'en', label: 'English' },
  { code: 'zh', label: '中文' }
];

function App() {
  const [language, setLanguage] = useState('ja');
  const [imageData, setImageData] = useState(null);
  const [processedImageUrl, setProcessedImageUrl] = useState(null);
  const [selectedSizes, setSelectedSizes] = useState([]);
  const [layoutItems, setLayoutItems] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);

  // Translation helper
  const t = useCallback((key) => getTranslation(language, key), [language]);

  const handleImageSelect = useCallback((data) => {
    setImageData(data);
    setProcessedImageUrl(null);
  }, []);

  const handleProcessedImage = useCallback((url, detection) => {
    setProcessedImageUrl(url);
  }, []);

  const handleSizesChange = useCallback((sizes) => {
    setSelectedSizes(sizes);
  }, []);

  const handleLayoutChange = useCallback((items) => {
    setLayoutItems(items);
  }, []);

  return (
    <div className="app">
      {/* Language Selector */}
      <div className="language-selector" style={{
        position: 'fixed',
        top: 'var(--space-md)',
        right: 'var(--space-md)',
        zIndex: 100,
        display: 'flex',
        gap: 'var(--space-xs)',
        background: 'var(--glass-bg)',
        backdropFilter: 'blur(12px)',
        padding: 'var(--space-xs)',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--glass-border)'
      }}>
        {LANGUAGES.map(lang => (
          <button
            key={lang.code}
            onClick={() => setLanguage(lang.code)}
            style={{
              padding: 'var(--space-xs) var(--space-sm)',
              fontSize: '0.8rem',
              fontWeight: language === lang.code ? 600 : 400,
              background: language === lang.code ? 'var(--primary)' : 'transparent',
              color: language === lang.code ? 'white' : 'var(--text-secondary)',
              border: 'none',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            {lang.label}
          </button>
        ))}
      </div>

      <header className="app-header">
        <h1 className="app-title">📸 {t('appTitle')}</h1>
        <p className="app-subtitle">{t('appSubtitle')}</p>
      </header>

      <main className="main-layout">
        {/* Left Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xl)' }}>
          {!imageData ? (
            <PhotoUploader onImageSelect={handleImageSelect} t={t} />
          ) : (
            <ImageEditor
              imageData={imageData}
              onProcessedImage={handleProcessedImage}
              onProcessingState={setIsProcessing}
              t={t}
            />
          )}

          <SizeSelector
            selectedSizes={selectedSizes}
            onSizesChange={handleSizesChange}
            t={t}
          />
        </div>

        {/* Right Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xl)' }}>
          <LayoutPreview
            processedImageUrl={processedImageUrl}
            selectedSizes={selectedSizes}
            onLayoutChange={handleLayoutChange}
            t={t}
          />

          <ExportPanel
            processedImageUrl={processedImageUrl}
            layoutItems={layoutItems}
            disabled={isProcessing}
            t={t}
          />

          {/* Reset Button */}
          {imageData && (
            <button
              className="btn btn-secondary"
              style={{ width: '100%' }}
              onClick={() => {
                setImageData(null);
                setProcessedImageUrl(null);
                setSelectedSizes([]);
                setLayoutItems([]);
              }}
            >
              {t('reset')}
            </button>
          )}
        </div>
      </main>

      <footer style={{
        textAlign: 'center',
        marginTop: 'var(--space-2xl)',
        padding: 'var(--space-lg)',
        color: 'var(--text-muted)',
        fontSize: '0.8rem'
      }}>
        <p>{t('footer1')}</p>
        <p style={{ marginTop: 'var(--space-sm)' }}>{t('footer2')}</p>
      </footer>
    </div>
  );
}

export default App;
