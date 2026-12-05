import React, { useEffect, useRef, useState } from 'react';
import { CameraScannerModal } from './CameraScannerModal';

interface BarcodeScannerInputProps {
  onScanBarcode: (barcode: string) => Promise<void> | void;
  isScanning: boolean;
}

export const BarcodeScannerInput: React.FC<BarcodeScannerInputProps> = ({
  onScanBarcode,
  isScanning,
}) => {
  const [barcodeValue, setBarcodeValue] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const triggerScan = async (rawValue: string) => {
    const cleaned = rawValue.trim();
    if (!cleaned) return;
    setBarcodeValue('');
    await onScanBarcode(cleaned);
    inputRef.current?.focus();
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await triggerScan(barcodeValue);
  };

  return (
    <div className="panel scanner-panel">
      <div className="panel-header">
        <h2>Barcode Lookup & Scanner</h2>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => setCameraOpen(true)}
          disabled={isScanning}
        >
          Open Camera Scanner
        </button>
      </div>

      <p className="hint-text">
        Scan with a USB/HID barcode wedge scanner (sends Enter automatically) or type a barcode and press Enter.
      </p>

      <form onSubmit={handleFormSubmit} className="scanner-form">
        <input
          ref={inputRef}
          type="text"
          className="input input-lg"
          placeholder="Scan or enter barcode (e.g., 8901000000011)..."
          value={barcodeValue}
          onChange={(e) => setBarcodeValue(e.target.value)}
          disabled={isScanning}
          autoComplete="off"
        />
        <button type="submit" className="btn btn-primary btn-lg" disabled={isScanning}>
          {isScanning ? 'Looking up...' : 'Add by Barcode'}
        </button>
      </form>

      <div className="quick-barcodes">
        <span className="muted-label">Sample Barcodes:</span>
        {[
          { code: '8901000000011', label: 'Sourdough' },
          { code: '8901000000028', label: 'Cold Brew' },
          { code: '8901000000042', label: 'Whole Milk' },
          { code: '8901000000066', label: 'Olive Oil' },
        ].map((sample) => (
          <button
            key={sample.code}
            type="button"
            className="chip-btn"
            onClick={() => triggerScan(sample.code)}
            disabled={isScanning}
          >
            {sample.label} ({sample.code})
          </button>
        ))}
      </div>

      <CameraScannerModal
        isOpen={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onBarcodeDetected={(code) => {
          void triggerScan(code);
        }}
      />
    </div>
  );
};