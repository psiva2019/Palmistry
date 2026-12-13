"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import NextImage from "next/image";
import type { HandLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";
import { PALM_LINE_NAMES, type HandSide, type PalmGeometry, type PalmLine, type PalmLineId, type PalmPoint } from "@/lib/palm";
import { createPalmCrop, detectPalmLines, getHandSide } from "@/lib/vision";
import type { Landmark } from "@/lib/vision";
import { useAppLocale } from "@/components/LocaleProvider";

type Props = {
  onPalmReady: (image: string, handSide: HandSide, geometry: PalmGeometry) => void;
  onPalmCleared: () => void;
  busy: boolean;
};

type Detector = HandLandmarker & {
  detectForVideo: (video: HTMLVideoElement, timestamp: number) => {
    landmarks?: Landmark[][];
    handedness?: Array<Array<{ categoryName?: string }>>;
  };
};

const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm";

export default function PalmScanner({ onPalmReady, onPalmCleared, busy }: Props) {
  const { locale } = useAppLocale();
  const isEnglish = locale === "en";
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const detectorRef = useRef<Detector | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const frameRef = useRef<number | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [handDetected, setHandDetected] = useState(false);
  const [status, setStatus] = useState(isEnglish ? "Choose a clear photo of your palm." : "உள்ளங்கையைத் தெளிவாகக் காட்டும் படத்தைத் தேர்வு செய்யுங்கள்.");
  const [visionReady, setVisionReady] = useState(false);
  const [visionFailed, setVisionFailed] = useState(false);
  const [detectorAttempt, setDetectorAttempt] = useState(0);
  const [handSide, setHandSide] = useState<HandSide | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [geometry, setGeometry] = useState<PalmGeometry | null>(null);
  const [qualityNote, setQualityNote] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [mirrored, setMirrored] = useState(true);
  const [showRagai, setShowRagai] = useState(true);
  const [activeLineId, setActiveLineId] = useState<PalmLineId | null>(null);
  const mirroredRef = useRef(true);
  const showRagaiRef = useRef(true);
  const activeLineIdRef = useRef<PalmLineId | null>(null);

  useEffect(() => {
    mirroredRef.current = mirrored;
  }, [mirrored]);

  useEffect(() => {
    showRagaiRef.current = showRagai;
  }, [showRagai]);

  useEffect(() => {
    activeLineIdRef.current = activeLineId;
  }, [activeLineId]);

  useEffect(() => {
    let active = true;
    let detector: Detector | null = null;
    async function initialize() {
      setVisionReady(false);
      setVisionFailed(false);
      try {
        const vision = await import("@mediapipe/tasks-vision");
        const resolver = await (vision.FilesetResolver as typeof FilesetResolver).forVisionTasks(WASM_URL);
        const options = {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: "GPU" as const },
          runningMode: "VIDEO" as const,
          numHands: 1,
          minHandDetectionConfidence: 0.55,
          minHandPresenceConfidence: 0.55,
          minTrackingConfidence: 0.55,
        };
        try {
          detector = await (vision.HandLandmarker as typeof HandLandmarker).createFromOptions(resolver, options) as Detector;
        } catch {
          detector = await (vision.HandLandmarker as typeof HandLandmarker).createFromOptions(resolver, {
            ...options,
            baseOptions: { modelAssetPath: MODEL_URL, delegate: "CPU" },
          }) as Detector;
        }
        if (active) {
          detectorRef.current = detector;
          setVisionReady(true);
          setStatus("படத்தைத் தேர்வு செய்யலாம் அல்லது கேமராவைத் தொடங்கலாம்.");
        } else {
          detector.close();
        }
      } catch (error) {
        console.error("Hand landmark initialization failed:", error);
        if (active) {
          setVisionFailed(true);
          setStatus("கை கண்டறிதல் ஏற்றப்படவில்லை. இணைய இணைப்பைச் சரிபார்த்து மீண்டும் முயலுங்கள்.");
        }
      }
    }
    void initialize();
    return () => {
      active = false;
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      detectorRef.current?.close();
    };
  }, [detectorAttempt]);

  const updateOverlay = useCallback((landmarks?: Landmark[]) => {
    const canvas = overlayRef.current;
    const video = videoRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || !video) return;
    const width = video.clientWidth;
    const height = video.clientHeight;
    if (!width || !height) return;
    canvas.width = width * window.devicePixelRatio;
    canvas.height = height * window.devicePixelRatio;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.scale(window.devicePixelRatio, window.devicePixelRatio);
    context.clearRect(0, 0, width, height);
    if (!landmarks || landmarks.length < 21) return;

    const videoWidth = video.videoWidth || width;
    const videoHeight = video.videoHeight || height;
    const scale = Math.max(width / videoWidth, height / videoHeight);
    const offsetX = (width - videoWidth * scale) / 2;
    const offsetY = (height - videoHeight * scale) / 2;
    const isMirrored = mirroredRef.current;
    const project = (point: PalmPoint) => {
      const rawX = offsetX + point.x * videoWidth * scale;
      return {
        x: isMirrored ? width - rawX : rawX,
        y: offsetY + point.y * videoHeight * scale,
      };
    };

    context.fillStyle = "rgba(183, 244, 208, 0.72)";
    for (const point of landmarks) {
      const p = project(point);
      context.beginPath();
      context.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
      context.fill();
    }

    const groups = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 10, 11, 12], [9, 13, 14, 15, 16], [13, 17, 18, 19, 20], [0, 17]];
    context.strokeStyle = "rgba(183, 244, 208, 0.35)";
    context.lineWidth = 1.1;
    for (const group of groups) {
      context.beginPath();
      group.forEach((index, pointIndex) => {
        const p = project(landmarks[index]);
        if (pointIndex === 0) context.moveTo(p.x, p.y);
        else context.lineTo(p.x, p.y);
      });
      context.stroke();
    }

    if (!showRagaiRef.current) return;

    const palmLines = detectPalmLines(landmarks);
    const focused = activeLineIdRef.current;

    for (const line of palmLines) {
      const projected = line.points.map(project);
      if (projected.length < 2) continue;
      const isFocused = focused === null || focused === line.id;

      context.save();
      context.beginPath();
      context.moveTo(projected[0].x, projected[0].y);
      for (let i = 1; i < projected.length - 1; i += 1) {
        const midX = (projected[i].x + projected[i + 1].x) / 2;
        const midY = (projected[i].y + projected[i + 1].y) / 2;
        context.quadraticCurveTo(projected[i].x, projected[i].y, midX, midY);
      }
      const last = projected[projected.length - 1];
      context.lineTo(last.x, last.y);

      context.lineCap = "round";
      context.lineJoin = "round";
      context.strokeStyle = line.color;
      context.globalAlpha = focused === null ? 0.94 : isFocused ? 1 : 0.25;
      context.lineWidth = focused === line.id ? 4.8 : 3.2;
      context.shadowColor = "rgba(0, 0, 0, 0.55)";
      context.shadowBlur = isFocused ? 6 : 2;
      context.stroke();
      context.restore();

      if (isFocused) {
        const anchor = projected[Math.floor(projected.length / 2)];
        const label = line.nameTa;
        context.save();
        context.font = "600 11px sans-serif";
        const textWidth = context.measureText(label).width;
        const boxX = Math.max(6, Math.min(width - textWidth - 18, anchor.x - textWidth / 2 - 6));
        const boxY = Math.max(6, anchor.y - 20);
        context.fillStyle = "rgba(15, 24, 19, 0.78)";
        context.beginPath();
        context.roundRect(boxX, boxY, textWidth + 12, 18, 9);
        context.fill();
        context.fillStyle = line.color;
        context.fillText(label, boxX + 6, boxY + 13);
        context.restore();
      }
    }
  }, []);

  const startCamera = useCallback(async () => {
    if (!detectorRef.current) {
      setStatus("கை கண்டறிதல் இன்னும் ஏற்றப்படுகிறது.");
      return;
    }
    if (!window.isSecureContext) {
      setStatus("நேரடி கேமராவிற்கு HTTPS அல்லது localhost தேவை. மொபைலில் கீழே உள்ள “படம் எடு / தேர்வு” பொத்தானைப் பயன்படுத்துங்கள்.");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("இந்த உலாவியில் நேரடி கேமரா கிடைக்கவில்லை. கீழே உள்ள கேமரா/படத் தேர்வைப் பயன்படுத்துங்கள்.");
      return;
    }
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      const trackFacing = stream.getVideoTracks()[0]?.getSettings().facingMode;
      setMirrored(trackFacing !== "environment");
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraOn(true);
        setStatus("உங்கள் உள்ளங்கையை கேமராவிற்கு நேராக காட்டவும்.");
      } else {
        stream.getTracks().forEach((track) => track.stop());
      }
    } catch (error) {
      stream?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      const reason = error instanceof DOMException && error.name === "NotAllowedError"
        ? "கேமரா அனுமதி மறுக்கப்பட்டது. உலாவி அமைப்புகளில் அனுமதிக்கவும் அல்லது புகைப்படத்தைத் தேர்வு செய்யவும்."
        : error instanceof DOMException && error.name === "NotFoundError"
          ? "கேமரா கண்டறியப்படவில்லை. புகைப்படத்தைத் தேர்வு செய்யவும்."
          : "கேமராவைத் திறக்க முடியவில்லை. HTTPS அல்லது localhost வழியாகத் திறந்து, புகைப்படத்தைத் தேர்வு செய்யவும்.";
      setStatus(reason);
    }
  }, []);

  useEffect(() => {
    if (!cameraOn) return;
    let lastDetection = 0;
    const tick = (timestamp: number) => {
      const video = videoRef.current;
      const detector = detectorRef.current;
      if (video && detector && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && timestamp - lastDetection > 100) {
        lastDetection = timestamp;
        const result = detector.detectForVideo(video, timestamp);
        const landmarks = result.landmarks?.[0];
        setHandDetected(Boolean(landmarks));
        if (landmarks) {
          setStatus("நன்றாக உள்ளது! உள்ளங்கையை நிலையாக வைத்துப் படம் எடுக்கவும்.");
          const label = result.handedness?.[0]?.[0]?.categoryName;
          setHandSide(getHandSide(label));
        } else {
          setStatus("உங்கள் உள்ளங்கையை கேமராவிற்கு நேராக காட்டவும்.");
        }
        updateOverlay(landmarks);
      }
      frameRef.current = requestAnimationFrame(tick);
    };
    frameRef.current = requestAnimationFrame(tick);
    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    };
  }, [cameraOn, updateOverlay]);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraOn(false);
    setHandDetected(false);
  }, []);

  const processImage = useCallback(async (image: HTMLImageElement | HTMLCanvasElement) => {
    const detector = detectorRef.current;
    if (!detector) {
      setStatus("கை கண்டறிதல் இன்னும் ஏற்றப்படவில்லை. சில நொடிகளில் மீண்டும் முயலுங்கள்.");
      return;
    }
    onPalmCleared();
    setPhotoUrl(null);
    setGeometry(null);
    setWorking(true);
    setQualityNote(null);
    try {
      await detector.setOptions({ runningMode: "IMAGE" });
      let detection: ReturnType<HandLandmarker["detect"]>;
      try {
        detection = detector.detect(image);
      } finally {
        await detector.setOptions({ runningMode: "VIDEO" });
      }
      const landmarks = detection.landmarks?.[0];
      if (!landmarks || landmarks.length < 21) {
        setStatus("உள்ளங்கை தெளிவாகத் தெரியவில்லை. உள்ளங்கைப் பகுதி மட்டும் உள்ள படத்தை முயலுங்கள்.");
        return;
      }
      const crop = createPalmCrop(image, landmarks);
      setGeometry(crop.geometry);
      const category = detection.handedness?.[0]?.[0]?.categoryName;
      const detectedSide = getHandSide(category);
      setHandSide(detectedSide);
      setPhotoUrl(crop.dataUrl);
      const { brightness, sharpness } = crop.geometry.quality;
      const warnings = [];
      if (brightness < 45) warnings.push("வெளிச்சம் குறைவாக உள்ளது");
      if (brightness > 225) warnings.push("படம் மிகையாக வெளிச்சமாக உள்ளது");
      if (sharpness < 2) warnings.push("படம் சற்றுத் தெளிவற்றுள்ளது");
      if (Math.abs(crop.geometry.quality.tiltDegrees) > 18) warnings.push("உள்ளங்கை சாய்ந்துள்ளது; நேராகக் காட்டுங்கள்");
      setQualityNote(warnings.length ? warnings.join(" · ") : "படத் தரம் நன்றாக உள்ளது");
      setStatus("உள்ளங்கை ரேகைகள் குறிக்கப்பட்டுள்ளன. உங்கள் வாசிப்பைத் தொடங்கலாம்.");
      onPalmReady(crop.dataUrl, detectedSide, crop.geometry);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "படத்தைச் செயலாக்க முடியவில்லை.");
    } finally {
      setWorking(false);
    }
  }, [onPalmCleared, onPalmReady]);

  const capture = useCallback(() => {
    const video = videoRef.current;
    if (!video || !handDetected) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      setStatus("படத்தைச் செயலாக்க முடியவில்லை. மீண்டும் முயலுங்கள்.");
      return;
    }
    context.drawImage(video, 0, 0);
    stopCamera();
    void processImage(canvas);
  }, [handDetected, processImage, stopCamera]);

  const onFileSelected = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    onPalmCleared();
    setPhotoUrl(null);
    setGeometry(null);
    if (!file.type.startsWith("image/")) {
      setStatus("JPG, PNG அல்லது WebP படத்தைத் தேர்வு செய்யுங்கள்.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setStatus("படம் 10 MB-ஐ விடக் குறைவாக இருக்க வேண்டும்.");
      return;
    }
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      void processImage(image);
      URL.revokeObjectURL(url);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      setStatus("படத்தைத் திறக்க முடியவில்லை. வேறு படத்தைத் தேர்வு செய்யுங்கள்.");
    };
    image.src = url;
  }, [onPalmCleared, processImage]);

  return (
    <section aria-labelledby="scanner-title" className="rounded-3xl border border-[#e7e2d6] bg-white p-4 shadow-sm sm:p-7">
      <div className="mb-4 sm:mb-5">
        <p className="mb-1 text-xs font-bold tracking-widest text-[#237b58]">{isEnglish ? "Step 1 · Photo" : "படி 1 · படம்"}</p>
        <h2 id="scanner-title" className="text-lg font-bold sm:text-xl">{isEnglish ? "Capture or choose your palm photo" : "உங்கள் உள்ளங்கையைப் படம் எடுக்கவும்"}</h2>
        <p className="mt-2 text-sm text-[#6d7268]">{isEnglish ? "Take or choose a clear photo of your whole palm in good light." : "உள்ளங்கை முழுவதும் தெரியும் வகையில் நல்ல வெளிச்சத்தில் படம் எடுக்கவும்."}</p>
      </div>

      <div className={`palm-grid relative flex items-center justify-center overflow-hidden rounded-2xl bg-[#f0f3eb] ${cameraOn ? "min-h-[min(62vh,32rem)]" : "aspect-square max-h-[34rem] min-h-64"}`}>
        <video ref={videoRef} className={`absolute inset-0 h-full w-full object-cover ${cameraOn ? "block" : "hidden"} ${mirrored ? "-scale-x-100" : ""}`} playsInline muted aria-label="நேரடி கேமரா காட்சி" />
        {cameraOn && <canvas ref={overlayRef} className="pointer-events-none absolute inset-0" />}
        {!cameraOn && photoUrl && (
          <div className="relative m-3 aspect-square w-full max-w-[320px] overflow-hidden rounded-2xl bg-[#eee8dc]">
            {/* The crop is produced locally in the browser; it is sent only after consent. */}
            <NextImage src={photoUrl} alt="செயலாக்கப்பட்ட உள்ளங்கைப் படம்" width={384} height={384} unoptimized className="h-full w-full object-cover" />
            {showRagai && <PalmOverlay lines={geometry?.lines ?? []} activeLineId={activeLineId} />}
          </div>
        )}
        {!cameraOn && !photoUrl && (
          <div className="max-w-xs px-6 py-10 text-center">
            <div className="mx-auto mb-4 grid h-20 w-20 place-items-center rounded-full bg-white text-4xl shadow-sm" aria-hidden="true">🖐🏽</div>
            <p className="font-semibold text-[#333a31]">{isEnglish ? "Keep the whole palm visible" : "உள்ளங்கை முழுவதும் படத்தில் இருக்கட்டும்"}</p>
            <p className="mt-2 text-sm text-[#6d7268]">{isEnglish ? "Internet access is required for hand detection." : "கை கண்டறிதலுக்கு இணைய இணைப்பு தேவை."}</p>
          </div>
        )}
        {cameraOn && (
          <div className="pointer-events-none absolute inset-x-0 top-1/2 mx-auto aspect-[0.8] w-[56%] max-w-56 -translate-y-1/2 rounded-[45%] border-2 border-dashed border-white/80 shadow-[0_0_0_999px_rgba(13,28,21,.14)]" aria-hidden="true" />
        )}
      </div>

      <p role="status" aria-live="polite" className="mt-4 min-h-6 text-sm font-medium text-[#315843]">{status}</p>
      {visionFailed && (
        <button type="button" onClick={() => setDetectorAttempt((attempt) => attempt + 1)} className="mt-2 rounded-lg border border-[#d9ded6] px-3 py-2 text-sm font-semibold text-[#315843]">
          கை கண்டறிதலை மீண்டும் ஏற்று
        </button>
      )}
      {qualityNote && <p className={`mt-1 text-xs ${qualityNote.includes("குறைவாக") || qualityNote.includes("தெளிவற்ற") ? "text-amber-700" : "text-[#6d7268]"}`}>{qualityNote}</p>}
      {handSide && <p className="mt-1 text-sm text-[#6d7268]">கண்டறிந்த கை: <strong>{handSide}</strong></p>}

      {(cameraOn || photoUrl) && (
        <div className="mt-3 rounded-2xl border border-[#e7e2d6] bg-[#faf8f3] p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#15583d]">{isEnglish ? "Line highlights" : "ரேகை வண்ணக் குறிப்பு (Ragai Highlight)"}</span>
            <button
              type="button"
              onClick={() => setShowRagai((prev) => !prev)}
              className="rounded-full border border-[#d9ded6] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#315843] hover:bg-[#f0f3eb]"
            >
              {showRagai ? (isEnglish ? "Hide" : "மறை") : (isEnglish ? "Show" : "காட்டு")}
            </button>
          </div>
          {showRagai && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setActiveLineId(null)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  activeLineId === null
                    ? "bg-[#237b58] text-white"
                    : "border border-[#d9ded6] bg-white text-[#41483f] hover:bg-[#f0f3eb]"
                }`}
              >
                {isEnglish ? "All" : "அனைத்தும்"}
              </button>
              {(Object.keys(PALM_LINE_NAMES) as PalmLineId[]).map((id) => {
                const info = PALM_LINE_NAMES[id];
                const selected = activeLineId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveLineId(selected ? null : id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                      selected
                        ? "border-transparent text-white shadow-sm"
                        : "border-[#d9ded6] bg-white text-[#41483f] hover:bg-[#f0f3eb]"
                    }`}
                    style={selected ? { backgroundColor: info.color } : undefined}
                  >
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: selected ? "#ffffff" : info.color }} />
                    <span>{isEnglish ? info.en : info.ta}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3 sm:mt-5 sm:flex sm:flex-wrap">
        {!cameraOn ? (
          <button type="button" onClick={() => void startCamera()} disabled={!visionReady || busy || working} className="min-h-12 rounded-xl bg-[#237b58] px-3 py-3 text-sm font-bold text-white transition hover:bg-[#15583d] disabled:cursor-not-allowed disabled:opacity-50 sm:px-5">
            {visionReady ? (isEnglish ? "📷 Open camera" : "📷 கேமராவைத் திற") : (isEnglish ? "Loading hand detection…" : "கை கண்டறிதல் ஏற்றப்படுகிறது…")}
          </button>
        ) : (
          <>
            <button type="button" onClick={capture} disabled={!handDetected || busy || working} className="min-h-12 rounded-xl bg-[#237b58] px-3 py-3 text-sm font-bold text-white transition hover:bg-[#15583d] disabled:cursor-not-allowed disabled:opacity-50 sm:px-5">{isEnglish ? "Take photo" : "படம் எடு"}</button>
            <button type="button" onClick={stopCamera} className="min-h-12 rounded-xl border border-[#d9ded6] px-3 py-3 text-sm font-semibold text-[#4c554a] sm:px-5">{isEnglish ? "Stop" : "நிறுத்து"}</button>
          </>
        )}
        <label className={`flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-[#d9ded6] px-3 py-3 text-center text-sm font-semibold text-[#4c554a] transition hover:bg-[#f7f8f4] ${busy || working || !visionReady ? "pointer-events-none opacity-50" : ""}`}>
          {isEnglish ? "📷 Take / choose photo" : "📷 படம் எடு / தேர்வு"}
          <input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="sr-only" onChange={onFileSelected} disabled={busy || working || !visionReady} />
        </label>
        <label className={`flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-[#d9ded6] px-3 py-3 text-center text-sm font-semibold text-[#4c554a] transition hover:bg-[#f7f8f4] sm:hidden ${busy || working || !visionReady ? "pointer-events-none opacity-50" : ""}`}>
          {isEnglish ? "Upload photo" : "படத்தைப் பதிவேற்று"}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onFileSelected} disabled={busy || working || !visionReady} />
        </label>
      </div>
      {working && <p className="mt-3 text-sm text-[#6d7268]">{isEnglish ? "Processing photo…" : "படம் செயலாக்கப்படுகிறது…"}</p>}
    </section>
  );
}

function toSmoothSvgPath(points: PalmPoint[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const midX = (points[i].x + points[i + 1].x) / 2;
    const midY = (points[i].y + points[i + 1].y) / 2;
    d += ` Q ${points[i].x} ${points[i].y} ${midX} ${midY}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x} ${last.y}`;
  return d;
}

export function PalmOverlay({ lines, activeLineId = null }: { lines: PalmLine[]; activeLineId?: PalmLineId | null }) {
  return (
    <svg viewBox="0 0 1 1" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" aria-label="உள்ளங்கை ரேகைகளின் காட்சிக் குறிப்பு">
      {lines.map((line) => {
        const isFocused = activeLineId === null || activeLineId === line.id;
        return (
          <path
            key={line.id}
            d={toSmoothSvgPath(line.points)}
            fill="none"
            stroke={line.color}
            strokeWidth={activeLineId === line.id ? "0.015" : "0.01"}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={activeLineId === null ? 0.94 : isFocused ? 1 : 0.25}
            style={{ filter: isFocused ? "drop-shadow(0 0 0.008px rgba(0,0,0,0.65))" : undefined }}
          />
        );
      })}
    </svg>
  );
}
