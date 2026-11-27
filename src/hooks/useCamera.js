import { useEffect, useRef, useState } from 'react';

function cameraError(err) {
  switch (err?.name) {
    case 'NotAllowedError':
      return 'Camera access was blocked. Allow it in your browser settings, then reload.';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No camera was found on this device.';
    case 'NotReadableError':
      return 'The camera is busy in another app. Close it and reload.';
    default:
      return 'Could not start the camera.';
  }
}

// facing: 'environment' (back camera) or 'user' (front camera)
export function useCamera(facing) {
  const videoRef = useRef(null);
  const [status, setStatus] = useState('starting');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('error');
      setError('This browser cannot use the camera. Open the site over https in Chrome, Safari or Edge.');
      return undefined;
    }

    let stream = null;
    let cancelled = false;
    setStatus('starting');

    navigator.mediaDevices
      .getUserMedia({
        audio: false,
        video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 720 } },
      })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((track) => track.stop());
          return undefined;
        }
        stream = s;
        videoRef.current.srcObject = s;
        return videoRef.current.play();
      })
      .then(() => {
        if (!cancelled) setStatus('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        setStatus('error');
        setError(cameraError(err));
      });

    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [facing]);

  return { videoRef, status, error };
}