import React, { useEffect, useRef, useState } from 'react';

interface CameraScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBarcodeDetected: (barcode: string) => void;
}

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
}

declare global {
  interface Window {
    BarcodeDetector?: new (options?: { formats?: string[] }) => BarcodeDetectorLike;
  }
}

export const CameraScannerModal: React.FC<CameraScannerModalProps> = ({
  isOpen,
  onClose,
  onBarcodeDetected,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let cancelled = false;
    setErrorMsg(null);

    const stopCamera = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };

    const startCamera = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setErrorMsg(
          'Camera API is unavailable in this browser context. Enter or paste a barcode below.'
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        if (window.BarcodeDetector) {
          const detector = new window.BarcodeDetector({
            formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'qr_code'],
          });

          const scanFrame = async () => {
            if (cancelled) return;
            if (videoRef.current && videoRef.current.readyState >= 2) {
              try {
                const barcodes = await detector.detect(videoRef.current);
                const match = barcodes.find((b) => b.rawValue && b.rawValue.trim().length > 0);
                if (match?.rawValue) {
                  stopCamera();
                  onBarcodeDetected(match.rawValue.trim());
                  onClose();
                  return;
                }
              } catch {
                // Continue scanning next frame
              }
            }
            rafRef.current = requestAnimationFrame(scanFrame);
          };

          rafRef.current = requestAnimationFrame(scanFrame);
        } else {
          setErrorMsg(
            'Native browser BarcodeDetector is not supported here; use manual barcode entry below.'
          );
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to access camera.';
        setErrorMsg(`Camera error: ${msg}`);
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [isOpen, onBarcodeDetected, onClose]);

  if (!isOpen) {
    return null;
  }

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    onBarcodeDetected(manualCode.trim());
    setManualCode('');
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Camera Barcode Scanner">
      <div className="modal-card">
        <div className="modal-header">
          <h3>Camera Barcode Scanner</h3>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="camera-preview-box">
          <video ref={videoRef} className="camera-video" playsInline muted />
        </div>

        {errorMsg && <div className="alert alert-warning">{errorMsg}</div>}

        <form onSubmit={handleManualSubmit} className="inline-form">
          <input
            type="text"
            className="input"
            placeholder="Type or paste barcode value..."
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            Scan Code
          </button>
        </form>
      </div>
    </div>
  );
};