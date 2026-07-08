import { useRef, useState, useCallback, useEffect } from 'react';

// Dynamically import face-api to avoid SSR issues
let faceapi = null;

async function loadFaceApi() {
  if (!faceapi) {
    faceapi = await import('face-api.js');
  }
  return faceapi;
}

const MODEL_URL = '/models';

let modelsLoaded = false;
let modelsLoading = false;
let modelLoadPromise = null;

async function ensureModels() {
  if (modelsLoaded) return true;
  if (modelsLoading) return modelLoadPromise;

  modelsLoading = true;
  const fa = await loadFaceApi();

  modelLoadPromise = Promise.all([
    fa.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
    fa.nets.faceLandmark68TinyNet.loadFromUri(MODEL_URL),
    fa.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
  ])
    .then(() => {
      modelsLoaded = true;
      modelsLoading = false;
      console.log('✓ face-api.js models loaded');
      return true;
    })
    .catch((err) => {
      modelsLoading = false;
      console.error('Failed to load face-api models:', err);
      return false;
    });

  return modelLoadPromise;
}

export function useFaceRecognition() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const intervalRef = useRef(null);
  const canvasRef = useRef(null);

  const [modelsReady, setModelsReady] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [faceDetected, setFaceDetected] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);

  // Load models on mount
  useEffect(() => {
    ensureModels().then(setModelsReady);
    return () => stopCamera();
  }, []);

  const startCamera = useCallback(async (videoElement) => {
    if (!videoElement) return false;
    stopCameraInternal();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      videoElement.srcObject = stream;
      streamRef.current = stream;
      await videoElement.play();
      setCameraActive(true);
      setCameraError(null);
      return true;
    } catch (err) {
      const msg =
        err.name === 'NotAllowedError'
          ? 'Camera permission denied. Please allow camera access.'
          : err.name === 'NotFoundError'
          ? 'No camera found on this device.'
          : 'Could not start camera: ' + err.message;
      setCameraError(msg);
      setCameraActive(false);
      return false;
    }
  }, []);

  const stopCameraInternal = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
    setFaceDetected(false);
  };

  const stopCamera = useCallback(stopCameraInternal, []);

  // Detect faces in the current video frame
  const detectFaces = useCallback(async (videoElement) => {
    if (!modelsReady || !videoElement || !videoElement.videoWidth) return null;
    try {
      const fa = await loadFaceApi();
      const options = new fa.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 });
      const detections = await fa.detectAllFaces(videoElement, options)
        .withFaceLandmarks(true)
        .withFaceDescriptors();
      setFaceDetected(detections.length > 0);
      return detections;
    } catch {
      return null;
    }
  }, [modelsReady]);

  // Get face descriptor from current frame (for matching)
  const getFaceDescriptor = useCallback(async (videoElement) => {
    if (!modelsReady || !videoElement || !videoElement.videoWidth) return null;
    try {
      const fa = await loadFaceApi();
      const options = new fa.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 });
      const result = await fa.detectSingleFace(videoElement, options)
        .withFaceLandmarks(true)
        .withFaceDescriptor();
      if (!result) return null;
      return Array.from(result.descriptor);
    } catch {
      return null;
    }
  }, [modelsReady]);

  // Capture face image as JPEG blob
  const captureFaceImage = useCallback((videoElement, size = 300) => {
    if (!videoElement || !videoElement.videoWidth) return null;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const vw = videoElement.videoWidth;
    const vh = videoElement.videoHeight;
    const s = Math.min(vw, vh);
    const sx = (vw - s) / 2;
    const sy = (vh - s) / 2;
    ctx.drawImage(videoElement, sx, sy, s, s, 0, 0, size, size);
    return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
  }, []);

  // Start continuous scan (for kiosk auto-recognition)
  const startContinuousScan = useCallback(
    (videoElement, onMatch, apiCall, intervalMs = 3000) => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      let scanning = false;
      intervalRef.current = setInterval(async () => {
        if (scanning) return;
        scanning = true;
        try {
          const descriptor = await getFaceDescriptor(videoElement);
          if (descriptor) {
            const result = await apiCall(descriptor);
            if (result?.data?.matched) {
              onMatch(result.data);
            }
          }
        } catch {
          // silent fail
        } finally {
          scanning = false;
        }
      }, intervalMs);
    },
    [getFaceDescriptor]
  );

  const stopContinuousScan = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  return {
    videoRef,
    canvasRef,
    modelsReady,
    cameraActive,
    cameraError,
    faceDetected,
    isCapturing,
    setIsCapturing,
    startCamera,
    stopCamera,
    detectFaces,
    getFaceDescriptor,
    captureFaceImage,
    startContinuousScan,
    stopContinuousScan,
  };
}
