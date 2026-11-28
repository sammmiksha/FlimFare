import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Camera, RefreshCw, SwitchCamera, Trash2, Upload, X } from 'lucide-react';
import { audioManager } from '../utils/audioManager';
import { POSES, POSE_COUNT, PHOTOS_PER_STRIP } from './config';
import MusicToggle from './MusicToggle';

const MAX_PHOTO_DIM = 1600;
const hasCameraApi = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

const newPhotoId = () =>
  (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

const describeCameraError = (err) => {
  switch (err?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Camera access was blocked. Allow the camera in your browser settings, or upload photos instead.';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No camera was found on this device. You can upload up to 8 photos instead.';
    case 'NotReadableError':
      return 'Your camera is busy in another app. Close it and retry, or upload photos instead.';
    default:
      return 'The camera could not be started. You can retry or upload photos instead.';
  }
};

// Decodes an uploaded file and stores it as a bounded-size JPEG data URL.
const readPhotoFile = (file) =>
  new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, MAX_PHOTO_DIM / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * k);
      canvas.height = Math.round(img.height * k);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve({ id: newPhotoId(), src: canvas.toDataURL('image/jpeg', 0.92), width: canvas.width, height: canvas.height });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });

const MistletoeCapture = ({ photos, onPhotosChange, music, musicOn, onToggleMusic, onExit, onContinue }) => {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const camRequestRef = useRef(0);
  const runRef = useRef(0);
  const timersRef = useRef(new Set());
  const facingRef = useRef('user');
  const fileInputRef = useRef(null);
  const uploadTargetRef = useRef(null);

  const [camState, setCamState] = useState(hasCameraApi ? 'starting' : 'error');
  const [camError, setCamError] = useState(
    hasCameraApi ? '' : 'Camera access needs a secure (HTTPS) connection and a supported browser. You can upload photos instead.'
  );
  const [facing, setFacing] = useState('user');
  const [canSwitch, setCanSwitch] = useState(false);
  const [running, setRunning] = useState(false);
  const [countdown, setCountdown] = useState(null);
  const [activeSlot, setActiveSlot] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [flashKey, setFlashKey] = useState(0);
  const [uploading, setUploading] = useState(false);

  const filledCount = photos.filter(Boolean).length;

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const startCamera = useCallback(async (mode) => {
    const requestId = ++camRequestRef.current;
    stopStream();
    if (!hasCameraApi) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: mode }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false
      });
      if (requestId !== camRequestRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        video.play().catch(() => {});
      }
      setCamState('live');
      setCamError('');
      const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
      if (requestId === camRequestRef.current) {
        setCanSwitch(devices.filter((d) => d.kind === 'videoinput').length > 1);
      }
    } catch (err) {
      if (requestId !== camRequestRef.current) return;
      console.warn('Mistletoe camera error:', err);
      setCamState('error');
      setCamError(describeCameraError(err));
    }
  }, [stopStream]);

  const clearTimers = () => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current.clear();
  };

  // Camera lifecycle: start on mount; stop stream and any running countdown on leave.
  useEffect(() => {
    startCamera(facingRef.current);
    const timers = timersRef.current;
    return () => {
      camRequestRef.current += 1;
      runRef.current += 1;
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
      stopStream();
    };
  }, [startCamera, stopStream]);

  const sleep = (ms) =>
    new Promise((resolve) => {
      const t = setTimeout(() => {
        timersRef.current.delete(t);
        resolve();
      }, Math.max(0, ms));
      timersRef.current.add(t);
    });

  const captureFrame = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return null;
    const k = Math.min(1, MAX_PHOTO_DIM / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * k);
    canvas.height = Math.round(video.videoHeight * k);
    const ctx = canvas.getContext('2d');
    if (facingRef.current === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return { id: newPhotoId(), src: canvas.toDataURL('image/jpeg', 0.92), width: canvas.width, height: canvas.height };
  };

  // Countdown + capture for each slot in order. With music playing, every count
  // and the shutter land on the beat (two beats per count).
  const runSequence = async (slots) => {
    if (running || camState !== 'live' || slots.length === 0) return;
    const runId = ++runRef.current;
    const alive = () => runRef.current === runId;
    setRunning(true);
    setSelectedSlot(null);

    for (let k = 0; k < slots.length; k++) {
      const slot = slots[k];
      setActiveSlot(slot);
      const step = music.playing ? music.beatMs * 2 : 1000;
      if (music.playing) {
        await sleep(music.msUntilNextBeat());
        if (!alive()) return;
      }
      for (const count of [3, 2, 1]) {
        setCountdown(count);
        music.chime(count);
        await sleep(step);
        if (!alive()) return;
      }
      setCountdown(null);
      const shot = captureFrame();
      if (shot) {
        audioManager.playClick();
        music.chime('snap');
        setFlashKey((n) => n + 1);
        onPhotosChange((prev) => {
          const next = [...prev];
          next[slot] = shot;
          return next;
        });
      }
      if (k < slots.length - 1) {
        await sleep(step * 1.5);
        if (!alive()) return;
      }
    }
    setRunning(false);
    setActiveSlot(null);
  };

  const cancelSequence = () => {
    runRef.current += 1;
    clearTimers();
    setRunning(false);
    setCountdown(null);
    setActiveSlot(null);
  };

  const startChallenge = () => {
    if (filledCount === POSE_COUNT) {
      if (!window.confirm('Reshoot all 8 poses? Your current photos will be replaced.')) return;
      runSequence(Array.from({ length: POSE_COUNT }, (_, i) => i));
      return;
    }
    const empty = photos.map((p, i) => (p ? null : i)).filter((i) => i !== null);
    runSequence(empty);
  };

  const switchCamera = () => {
    if (running) return;
    const next = facingRef.current === 'user' ? 'environment' : 'user';
    facingRef.current = next;
    setFacing(next);
    setCamState('starting');
    startCamera(next);
  };

  const retryCamera = () => {
    setCamState('starting');
    setCamError('');
    startCamera(facingRef.current);
  };

  const openUpload = (target) => {
    uploadTargetRef.current = target;
    fileInputRef.current?.click();
  };

  const handleFiles = async (e) => {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    e.target.value = '';
    if (files.length === 0) return;
    const target = uploadTargetRef.current;
    uploadTargetRef.current = null;

    setUploading(true);
    const loaded = (await Promise.all(files.slice(0, POSE_COUNT).map(readPhotoFile))).filter(Boolean);
    setUploading(false);
    if (loaded.length === 0) {
      window.alert('Those files could not be read as images. Please try JPG or PNG photos.');
      return;
    }

    onPhotosChange((prev) => {
      const next = [...prev];
      if (target !== null) {
        next[target] = loaded[0];
        return next;
      }
      // Fill empty frames first, then replace from the start of the sheet.
      const order = [
        ...prev.map((p, i) => (p ? null : i)).filter((i) => i !== null),
        ...prev.map((p, i) => (p ? i : null)).filter((i) => i !== null)
      ];
      loaded.forEach((photo, i) => {
        next[order[i]] = photo;
      });
      return next;
    });
    setSelectedSlot(null);
  };

  const removeSlot = (slot) => {
    onPhotosChange((prev) => {
      const next = [...prev];
      next[slot] = null;
      return next;
    });
    setSelectedSlot(null);
  };

  const challengeLabel =
    filledCount === 0
      ? 'Start 8-Pose Challenge'
      : filledCount === POSE_COUNT
        ? 'Reshoot All 8'
        : `Shoot ${POSE_COUNT - filledCount} Remaining`;

  return (
    <div className="mt-screen mt-capture">
      <header className="mt-header">
        <button type="button" className="mt-icon-btn" onClick={onExit} disabled={running}>
          <ArrowLeft size={18} />
          <span>Exit</span>
        </button>
        <div className="mt-title">
          <span className="mt-title-kicker">Christmas Edition</span>
          <h2>Mistletoe Photobooth</h2>
        </div>
        <MusicToggle on={musicOn} onToggle={onToggleMusic} />
      </header>

      <div className="mt-capture-body">
        <section className="mt-mirror-col">
          <div className="mt-mirror">
            <div className="mt-mirror-glass">
              <video
                ref={videoRef}
                className={`mt-video ${facing === 'user' ? 'is-mirrored' : ''}`}
                autoPlay
                playsInline
                muted
              />
              {camState === 'starting' && (
                <div className="mt-cam-message">
                  <Camera size={28} />
                  <p>Waking up the camera…</p>
                  <small>Allow camera access when your browser asks.</small>
                </div>
              )}
              {camState === 'error' && (
                <div className="mt-cam-message">
                  <Camera size={28} />
                  <p>{camError}</p>
                  <div className="mt-cam-message-actions">
                    {hasCameraApi && (
                      <button type="button" className="btn-outline" onClick={retryCamera}>
                        <RefreshCw size={16} /> Retry
                      </button>
                    )}
                    <button type="button" className="btn-gold" onClick={() => openUpload(null)}>
                      <Upload size={16} /> Upload photos
                    </button>
                  </div>
                </div>
              )}
              {camState === 'live' && <div className="mt-frame-guide" />}
              {running && activeSlot !== null && (
                <div className="mt-pose-banner">
                  <strong>Pose {activeSlot + 1}/{POSE_COUNT}</strong>
                  <span>{POSES[activeSlot]}</span>
                </div>
              )}
              {countdown !== null && (
                <div className="mt-countdown">
                  <span key={`${activeSlot}-${countdown}`}>{countdown}</span>
                </div>
              )}
              {flashKey > 0 && <div key={flashKey} className="mt-flash" />}
            </div>
            {canSwitch && camState !== 'error' && (
              <button
                type="button"
                className="mt-switch-cam"
                onClick={switchCamera}
                disabled={running}
                title="Switch front / rear camera"
              >
                <SwitchCamera size={18} />
              </button>
            )}
          </div>

          <div className="mt-progress" aria-live="polite">
            <div className="mt-progress-bar">
              <span style={{ width: `${(filledCount / POSE_COUNT) * 100}%` }} />
            </div>
            <span className="mt-progress-label">
              {running && activeSlot !== null ? `Capturing ${activeSlot + 1}/${POSE_COUNT}` : `${filledCount}/${POSE_COUNT} poses`}
            </span>
          </div>

          <div className="mt-capture-actions">
            {running ? (
              <button type="button" className="btn-outline" onClick={cancelSequence}>
                <X size={16} /> Stop
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="btn-gold mt-primary"
                  onClick={startChallenge}
                  disabled={camState !== 'live'}
                >
                  <Camera size={18} /> {challengeLabel}
                </button>
                <button type="button" className="btn-outline" onClick={() => openUpload(null)} disabled={uploading}>
                  <Upload size={16} /> {uploading ? 'Loading…' : 'Upload up to 8'}
                </button>
              </>
            )}
          </div>
        </section>

        <section className="mt-sheet-col">
          <div className="mt-sheet-head">
            <h3>Contact Sheet</h3>
            <span>Tap a frame to retake or replace it</span>
          </div>
          <div className="mt-sheet">
            {[0, 1].map((strip) => (
              <div key={strip} className="mt-sheet-strip">
                <span className="mt-sheet-label">Strip {strip + 1}</span>
                {Array.from({ length: PHOTOS_PER_STRIP }, (_, j) => {
                  const slot = strip * PHOTOS_PER_STRIP + j;
                  const photo = photos[slot];
                  return (
                    <button
                      type="button"
                      key={slot}
                      className={`mt-slot ${activeSlot === slot ? 'is-active' : ''} ${selectedSlot === slot ? 'is-selected' : ''}`}
                      onClick={() => !running && setSelectedSlot(selectedSlot === slot ? null : slot)}
                      disabled={running}
                      title={POSES[slot]}
                    >
                      {photo ? <img src={photo.src} alt={`Pose ${slot + 1}`} /> : <span className="mt-slot-empty">{POSES[slot]}</span>}
                      <span className="mt-slot-num">{slot + 1}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          {selectedSlot !== null && !running && (
            <div className="mt-slot-actions">
              <span>Frame {selectedSlot + 1}</span>
              <button type="button" className="btn-outline" onClick={() => runSequence([selectedSlot])} disabled={camState !== 'live'}>
                <Camera size={14} /> {photos[selectedSlot] ? 'Retake' : 'Shoot'}
              </button>
              <button type="button" className="btn-outline" onClick={() => openUpload(selectedSlot)}>
                <Upload size={14} /> {photos[selectedSlot] ? 'Replace' : 'Upload'}
              </button>
              {photos[selectedSlot] && (
                <button type="button" className="btn-outline mt-danger" onClick={() => removeSlot(selectedSlot)}>
                  <Trash2 size={14} /> Remove
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            className="btn-gold mt-continue"
            onClick={onContinue}
            disabled={filledCount === 0 || running}
          >
            <span>{filledCount === POSE_COUNT ? 'Preview My Strips' : `Preview Strips (${filledCount}/${POSE_COUNT})`}</span>
            <ArrowRight size={18} />
          </button>
        </section>
      </div>

      <input ref={fileInputRef} type="file" accept="image/*" multiple hidden onChange={handleFiles} />
    </div>
  );
};

export default MistletoeCapture;
