import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, StopCircle, AlertCircle, RefreshCw, Check, Sparkles } from 'lucide-react';

export default function ScannerComponent({ onScanSuccess, activeSession }) {
  const [isScanning, setIsScanning] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const qrCodeInstanceRef = useRef(null);
  const scannerId = "qr-camera-stream";

  const startScanner = async () => {
    setCameraError(null);
    try {
      // Clear any existing instance
      if (qrCodeInstanceRef.current) {
        await stopScanner();
      }

      const instance = new Html5Qrcode(scannerId);
      qrCodeInstanceRef.current = instance;

      await instance.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: (width, height) => {
            const size = Math.min(width, height) * 0.7;
            return { width: size, height: size };
          }
        },
        (decodedText) => {
          onScanSuccess(decodedText);
          stopScanner();
        },
        (errorMessage) => {
          // Keep scanning, silent debug messages
        }
      );
      setIsScanning(true);
    } catch (err) {
      console.error("Camera startup error:", err);
      setCameraError(
        "Camera initialization failed. This is typical when camera permissions are blocked by the browser in preview iframes. Please try opening the app in a new tab or use the simulation buttons below."
      );
      setIsScanning(false);
    }
  };

  const stopScanner = async () => {
    if (qrCodeInstanceRef.current && qrCodeInstanceRef.current.isScanning) {
      try {
        await qrCodeInstanceRef.current.stop();
      } catch (err) {
        console.error("Failed to stop scanner:", err);
      }
    }
    qrCodeInstanceRef.current = null;
    setIsScanning(false);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (qrCodeInstanceRef.current) {
        stopScanner();
      }
    };
  }, []);

  return (
    <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 shadow-xl text-slate-100">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-sans text-base font-semibold text-slate-100 flex items-center space-x-2">
          <Camera className="h-5 w-5 text-emerald-400" />
          <span>Real-Time Webcam QR Scanner</span>
        </h3>
        {isScanning && (
          <span className="flex items-center space-x-1.5 bg-rose-500/10 text-rose-400 px-2.5 py-1 rounded-full text-xs font-mono font-medium animate-pulse">
            <span className="h-1.5 w-1.5 bg-rose-500 rounded-full"></span>
            <span>Camera Active</span>
          </span>
        )}
      </div>

      {/* Target Scanner Container */}
      <div className="relative aspect-video w-full max-w-md mx-auto bg-slate-950 rounded-xl overflow-hidden border border-slate-800 flex flex-col items-center justify-center min-h-[220px]">
        
        {/* HTML5 QrCode Stream Container */}
        <div id={scannerId} className="absolute inset-0 w-full h-full object-cover"></div>

        {/* Overlay Target UI */}
        {isScanning && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
            {/* Holographic guide lines */}
            <div className="w-48 h-48 border-2 border-emerald-400 rounded-lg relative flex items-center justify-center animate-pulse">
              <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-emerald-400 -mt-1 -ml-1"></div>
              <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-emerald-400 -mt-1 -mr-1"></div>
              <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-emerald-400 -mb-1 -ml-1"></div>
              <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-emerald-400 -mb-1 -mr-1"></div>
              
              {/* Dynamic scanning line */}
              <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent absolute animate-[bounce_2s_infinite]"></div>
            </div>
            <div className="absolute bottom-4 text-center bg-slate-950/80 backdrop-blur-sm border border-slate-800 text-[11px] font-mono text-emerald-400 px-3 py-1 rounded">
              Position active session QR in target frame
            </div>
          </div>
        )}

        {/* Not Scanning placeholder */}
        {!isScanning && (
          <div className="flex flex-col items-center justify-center p-6 text-center space-y-4 z-25 relative">
            <div className="bg-slate-900 p-4 rounded-full border border-slate-800 text-slate-500">
              <Camera className="h-8 w-8" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-300">Camera Scanner is Off</p>
              <p className="text-xs text-slate-500 mt-1 max-w-[280px]">
                Initiate the camera stream to scan attendance QR codes physically.
              </p>
            </div>
            <button
              onClick={startScanner}
              className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-sans text-xs font-semibold px-5 py-2.5 rounded-xl shadow-lg shadow-emerald-500/20 transition-all flex items-center space-x-2"
            >
              <Camera className="h-4 w-4" />
              <span>Start Camera Scanner</span>
            </button>
          </div>
        )}
      </div>

      {/* Stop Scan Button */}
      {isScanning && (
        <div className="mt-4 flex justify-center">
          <button
            onClick={stopScanner}
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-sans text-xs font-medium px-4 py-2 rounded-xl transition-all flex items-center space-x-2"
          >
            <StopCircle className="h-4 w-4 text-rose-400" />
            <span>Turn Off Camera</span>
          </button>
        </div>
      )}

      {/* Error notification */}
      {cameraError && (
        <div className="mt-4 bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 text-amber-300 text-xs flex items-start space-x-3">
          <AlertCircle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-semibold block">Camera Blocked or Disabled</span>
            <p className="leading-relaxed text-slate-400">{cameraError}</p>
          </div>
        </div>
      )}
    </div>
  );
}
