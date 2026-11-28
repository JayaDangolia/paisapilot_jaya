import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import jsQR from 'jsqr';
import QRCode from 'qrcode';
import {
  AlertCircle,
  ArrowLeft,
  AtSign,
  Camera,
  Flashlight,
  ImageUp,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEMO_UPI_QR_PAYLOAD, parseUntrustedUpiInput } from '../utils/upiParser';
import { BottomSheet } from '../components/BottomSheet';

export const ScanPayPage: React.FC = () => {
  const navigate = useNavigate();
  const { startScanPayment } = useApp();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStatus, setCameraStatus] = useState<'idle' | 'requesting' | 'denied' | 'unavailable'>('idle');
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [demoQrUrl, setDemoQrUrl] = useState<string>('');

  // Manual UPI sheet state
  const [manualSheetOpen, setManualSheetOpen] = useState(false);
  const [manualUpiId, setManualUpiId] = useState('');
  const [manualName, setManualName] = useState('');
  const [manualAmount, setManualAmount] = useState('');

  useEffect(() => {
    QRCode.toDataURL(DEMO_UPI_QR_PAYLOAD, {
      width: 240,
      margin: 1,
      color: { dark: '#17231D', light: '#FFFFFF' },
    })
      .then(setDemoQrUrl)
      .catch(() => {});

    return () => {
      stopCamera();
    };
  }, []);

  const stopCamera = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setCameraActive(false);
    setTorchOn(false);
    setTorchSupported(false);
  };

  const handleDecodedPayload = (raw: string, source: 'qr' | 'manual' | 'demo') => {
    const parsed = parseUntrustedUpiInput(raw, source);
    if (!parsed.valid) {
      setErrorMsg(parsed.error ?? 'Invalid QR code.');
      return;
    }
    stopCamera();
    setErrorMsg(null);
    startScanPayment({
      payeeName: parsed.payeeName,
      upiId: parsed.upiId,
      amount: parsed.amount,
      note: parsed.note,
      categoryId: parsed.suggestedCategoryId,
      rawSource: source,
      idempotencyKey: `qr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    });
    navigate('/scan/preview');
  };

  const scanVideoFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !streamRef.current) return;

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth || 320;
      canvas.height = video.videoHeight || 320;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert',
        });
        if (code && code.data) {
          handleDecodedPayload(code.data, 'qr');
          return;
        }
      }
    }
    rafRef.current = requestAnimationFrame(scanVideoFrame);
  };

  const startCamera = async () => {
    setErrorMsg(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraStatus('unavailable');
      setErrorMsg(
        'Camera access requires a supported secure browser (HTTPS). Use Upload QR, Enter UPI ID, or Try Demo QR below.'
      );
      return;
    }

    try {
      setCameraStatus('requesting');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const track = stream.getVideoTracks()[0];
      const caps = track?.getCapabilities?.() as MediaTrackCapabilities & { torch?: boolean };
      setTorchSupported(Boolean(caps?.torch));
      setCameraActive(true);
      setCameraStatus('idle');
      rafRef.current = requestAnimationFrame(scanVideoFrame);
    } catch (err) {
      stopCamera();
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraStatus('denied');
        setErrorMsg(
          'Camera permission was denied. You can still upload a QR image from gallery, enter a UPI ID, or test the Demo QR.'
        );
      } else {
        setCameraStatus('unavailable');
        setErrorMsg(
          'No live camera found on this device. Upload a QR image, enter a UPI ID, or tap Try Demo QR.'
        );
      }
    }
  };

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    try {
      const next = !torchOn;
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      // torch constraint unsupported
    }
  };

  const handleUploadQrFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setErrorMsg('Could not read uploaded image.');
          return;
        }
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height);
        if (decoded && decoded.data) {
          handleDecodedPayload(decoded.data, 'qr');
        } else {
          setErrorMsg('No valid QR code detected in the selected image.');
        }
      };
      img.onerror = () => setErrorMsg('Unsupported image file.');
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = manualUpiId.trim();
    const amt = Number(manualAmount);
    const payload =
      manualAmount.trim() && Number.isFinite(amt) && amt > 0
        ? `upi://pay?pa=${encodeURIComponent(cleanId)}&pn=${encodeURIComponent(
            manualName.trim() || cleanId.split('@')[0]
          )}&am=${Math.round(amt)}&cu=INR`
        : cleanId;

    const parsed = parseUntrustedUpiInput(payload, 'manual');
    if (!parsed.valid) {
      setErrorMsg(parsed.error ?? 'Enter a valid UPI ID (e.g. merchant@upi).');
      return;
    }
    setManualSheetOpen(false);
    stopCamera();
    startScanPayment({
      payeeName: manualName.trim() || parsed.payeeName,
      upiId: parsed.upiId,
      amount: parsed.amount,
      categoryId: parsed.suggestedCategoryId,
      rawSource: 'manual',
      idempotencyKey: `qr-man-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    });
    navigate('/scan/preview');
  };

  return (
    <div className="min-h-full bg-[#0F1412] text-white flex flex-col justify-between p-4 pb-6 space-y-4">
      {/* Top Scanner Bar */}
      <header className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            stopCamera();
            navigate(-1);
          }}
          className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-white hover:bg-white/10"
          aria-label="Close scanner"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="text-center">
          <h1 className="text-sm font-semibold tracking-tight">Scan &amp; Pay</h1>
          <p className="text-[10px] text-[#91EFBC]">Budget-aware UPI demo</p>
        </div>

        <button
          type="button"
          onClick={torchSupported ? toggleTorch : startCamera}
          disabled={cameraActive && !torchSupported}
          className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-white hover:bg-white/10 disabled:opacity-40"
          aria-label={torchSupported ? 'Toggle flashlight' : 'Start camera'}
          title={torchSupported ? 'Flashlight' : 'Camera'}
        >
          {torchSupported ? (
            <Flashlight className={`w-5 h-5 ${torchOn ? 'text-[#91EFBC]' : ''}`} />
          ) : (
            <Camera className="w-5 h-5" />
          )}
        </button>
      </header>

      {/* Camera Viewfinder / Standee Preview */}
      <div className="flex-1 flex flex-col items-center justify-center gap-4 py-2">
        <div className="relative w-full max-w-[290px] aspect-square rounded-3xl bg-[#18221D] border border-white/10 overflow-hidden flex items-center justify-center shadow-2xl">
          <video
            ref={videoRef}
            playsInline
            muted
            className={`absolute inset-0 w-full h-full object-cover ${
              cameraActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          />
          <canvas ref={canvasRef} className="hidden" />

          {!cameraActive && (
            <div className="flex flex-col items-center justify-center p-5 text-center space-y-2.5">
              {demoQrUrl ? (
                <div className="bg-white rounded-2xl p-3 shadow-md">
                  <div className="text-[9px] font-bold tracking-wider uppercase text-[#103E32] mb-1">
                    Demo Merchant Standee
                  </div>
                  <img
                    src={demoQrUrl}
                    alt="Demo merchant UPI QR"
                    className="w-32 h-32 mx-auto"
                  />
                  <div className="text-[10px] font-semibold text-[#17231D] mt-1">
                    Sharma General Store • ₹450
                  </div>
                </div>
              ) : (
                <QrCode className="w-16 h-16 text-[#91EFBC]" />
              )}
              <button
                type="button"
                onClick={startCamera}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Camera className="w-3.5 h-3.5 text-[#91EFBC]" />
                {cameraStatus === 'requesting' ? 'Requesting camera...' : 'Enable Camera Scanner'}
              </button>
            </div>
          )}

          {/* Animated Scanning Corner Brackets */}
          <span className="pointer-events-none absolute top-4 left-4 w-7 h-7 border-t-[3px] border-l-[3px] border-[#91EFBC] rounded-tl-xl" />
          <span className="pointer-events-none absolute top-4 right-4 w-7 h-7 border-t-[3px] border-r-[3px] border-[#91EFBC] rounded-tr-xl" />
          <span className="pointer-events-none absolute bottom-4 left-4 w-7 h-7 border-b-[3px] border-l-[3px] border-[#91EFBC] rounded-bl-xl" />
          <span className="pointer-events-none absolute bottom-4 right-4 w-7 h-7 border-b-[3px] border-r-[3px] border-[#91EFBC] rounded-br-xl" />
        </div>

        <p className="text-xs text-[#C7D7CE] text-center">
          Align any UPI QR code inside the frame, upload from gallery, or try the demo QR.
        </p>

        {errorMsg && (
          <div className="w-full rounded-xl bg-[#FF785E]/15 border border-[#FF785E]/40 px-3.5 py-2.5 text-xs text-[#FFB4A5] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Bottom Controls: Try Demo QR, Upload QR, Enter UPI ID */}
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={() => handleDecodedPayload(DEMO_UPI_QR_PAYLOAD, 'demo')}
          className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#006B45] hover:bg-[#103E32] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-lg"
        >
          <QrCode className="w-4 h-4 text-[#91EFBC]" />
          <span>Try Demo QR (Sharma General Store • ₹450)</span>
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[46px] px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold flex items-center justify-center gap-2"
          >
            <ImageUp className="w-4 h-4 text-[#91EFBC]" />
            Upload QR
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleUploadQrFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setManualSheetOpen(true);
            }}
            className="min-h-[46px] px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold flex items-center justify-center gap-2"
          >
            <AtSign className="w-4 h-4 text-[#91EFBC]" />
            Enter UPI ID
          </button>
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[10px] text-[#C7D7CE] pt-1">
          <ShieldCheck className="w-3.5 h-3.5 text-[#91EFBC]" />
          <span>Functional QR decoding • Simulated payment preview (no NPCI/bank execution)</span>
        </div>
      </div>

      {/* Enter UPI ID Manually Sheet */}
      <BottomSheet
        open={manualSheetOpen}
        onClose={() => setManualSheetOpen(false)}
        title="Enter UPI ID"
        subtitle="Preview monthly budget impact before confirming demo payment"
      >
        <form onSubmit={handleManualSubmit} className="space-y-3 text-[#17231D]">
          <label className="block">
            <span className="text-xs font-semibold text-[#68746D]">Merchant / Receiver UPI ID</span>
            <input
              type="text"
              value={manualUpiId}
              onChange={(e) => setManualUpiId(e.target.value)}
              placeholder="e.g. sharmastore@upi"
              className="mt-1 w-full min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3.5 text-sm"
              required
            />
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="text-xs font-semibold text-[#68746D]">Merchant name</span>
              <input
                type="text"
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                placeholder="Optional"
                className="mt-1 w-full min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#68746D]">Amount (₹)</span>
              <input
                type="number"
                min={1}
                value={manualAmount}
                onChange={(e) => setManualAmount(e.target.value)}
                placeholder="Optional"
                className="mt-1 w-full min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3 text-sm font-bold tabular-nums"
              />
            </label>
          </div>
          <button
            type="submit"
            className="w-full min-h-[46px] rounded-xl bg-[#103E32] text-white text-sm font-semibold"
          >
            Continue to Payment Preview
          </button>
        </form>
      </BottomSheet>
    </div>
  );
};
