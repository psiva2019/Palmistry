import { PALM_LINE_NAMES, type HandSide, type PalmGeometry, type PalmLine, type PalmLineId, type PalmPoint } from "@/lib/palm";

export type Landmark = { x: number; y: number; z: number };

export function getHandSide(category?: string): HandSide {
  const mediaPipeSide = category?.toLowerCase();
  if (mediaPipeSide === "left") return "வலது கை";
  if (mediaPipeSide === "right") return "இடது கை";
  return "வலது கை";
}

export type HandLandmarkerLike = {
  detect: (image: HTMLImageElement | HTMLCanvasElement) => {
    landmarks?: Landmark[][];
    handedness?: Array<Array<{ categoryName?: string }>>;
  };
};

type CropResult = { dataUrl: string; geometry: PalmGeometry };
type SegmentationPredictor = (canvas: HTMLCanvasElement) => Promise<Record<string, PalmPoint[]>>;

const CROP_SIZE = 384;
const PALM_ANCHORS = [0, 1, 5, 9, 13, 17];

function lerpPoint(a: PalmPoint, b: PalmPoint, t: number): PalmPoint {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

export function detectPalmLines(landmarks: Landmark[]): PalmGeometry["lines"] {
  const at = (index: number): PalmPoint => ({ x: landmarks[index].x, y: landmarks[index].y });
  const wrist = at(0);
  const thumbCmc = at(1);
  const thumbWeb = at(2);
  const indexMcp = at(5);
  const middleMcp = at(9);
  const ringMcp = at(13);
  const pinkyMcp = at(17);

  // Use anatomical landmark interpolation so left/right hands and tilted palms map accurately.
  const radialJunction = lerpPoint(indexMcp, thumbWeb, 0.4);

  const paths: Array<{ id: PalmLineId; points: PalmPoint[] }> = [
    {
      id: "life",
      points: [
        lerpPoint(indexMcp, thumbWeb, 0.42),
        lerpPoint(thumbWeb, middleMcp, 0.38),
        lerpPoint(thumbCmc, ringMcp, 0.36),
        lerpPoint(thumbCmc, wrist, 0.55),
        lerpPoint(wrist, thumbCmc, 0.18),
      ],
    },
    {
      id: "head",
      points: [
        radialJunction,
        lerpPoint(lerpPoint(indexMcp, middleMcp, 0.5), wrist, 0.28),
        lerpPoint(lerpPoint(middleMcp, ringMcp, 0.55), wrist, 0.36),
        lerpPoint(pinkyMcp, wrist, 0.42),
      ],
    },
    {
      id: "heart",
      points: [
        lerpPoint(pinkyMcp, wrist, 0.16),
        lerpPoint(ringMcp, wrist, 0.15),
        lerpPoint(middleMcp, wrist, 0.13),
        lerpPoint(lerpPoint(middleMcp, indexMcp, 0.65), wrist, 0.1),
      ],
    },
    {
      id: "fate",
      points: [
        lerpPoint(wrist, lerpPoint(thumbCmc, pinkyMcp, 0.5), 0.14),
        lerpPoint(wrist, middleMcp, 0.35),
        lerpPoint(wrist, middleMcp, 0.6),
        lerpPoint(wrist, middleMcp, 0.82),
      ],
    },
  ];

  return paths.map((line) => ({
    ...line,
    nameTa: PALM_LINE_NAMES[line.id].ta,
    nameEn: PALM_LINE_NAMES[line.id].en,
    color: PALM_LINE_NAMES[line.id].color,
    points: line.points.map((point) => ({ x: Math.max(0, Math.min(1, point.x)), y: Math.max(0, Math.min(1, point.y)) })),
  }));
}

function measureQuality(image: HTMLImageElement | HTMLCanvasElement, tiltDegrees: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("இந்த உலாவியில் படத்தைச் செயலாக்க முடியவில்லை.");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const pixels = context.getImageData(0, 0, 64, 64).data;
  let brightness = 0;
  let sharpness = 0;
  for (let y = 1; y < 63; y += 1) {
    for (let x = 1; x < 63; x += 1) {
      const index = (y * 64 + x) * 4;
      const gray = (pixel: number) => (pixels[pixel] * 0.299 + pixels[pixel + 1] * 0.587 + pixels[pixel + 2] * 0.114);
      brightness += gray(index);
      sharpness += Math.abs(4 * gray(index) - gray(index - 4) - gray(index + 4) - gray(index - 256) - gray(index + 256));
    }
  }
  return { brightness: brightness / (62 * 62), sharpness: sharpness / (62 * 62), tiltDegrees };
}

export function createPalmCrop(image: HTMLImageElement | HTMLCanvasElement, landmarks: Landmark[]): CropResult {
  const canvas = document.createElement("canvas");
  canvas.width = CROP_SIZE;
  canvas.height = CROP_SIZE;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("இந்த உலாவியில் படத்தைச் செயலாக்க முடியவில்லை.");

  const sourceWidth = image instanceof HTMLImageElement ? image.naturalWidth : image.width;
  const sourceHeight = image instanceof HTMLImageElement ? image.naturalHeight : image.height;
  const points = landmarks.map(({ x, y }) => ({ x: x * sourceWidth, y: y * sourceHeight }));
  const center = {
    x: points[0].x,
    y: points[0].y,
  };
  const wrist = points[0];
  const middle = points[9];
  const angle = -Math.atan2(middle.y - wrist.y, middle.x - wrist.x) - Math.PI / 2;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const rotated = PALM_ANCHORS.map((index) => {
    const dx = points[index].x - center.x;
    const dy = points[index].y - center.y;
    return { x: cos * dx - sin * dy, y: sin * dx + cos * dy };
  });
  const minX = Math.min(...rotated.map((point) => point.x));
  const maxX = Math.max(...rotated.map((point) => point.x));
  const minY = Math.min(...rotated.map((point) => point.y));
  const maxY = Math.max(...rotated.map((point) => point.y));
  const padding = Math.max(maxX - minX, maxY - minY) * 0.16;
  const side = Math.max(maxX - minX, maxY - minY) + padding * 2;
  const scale = CROP_SIZE / side;
  const offsetX = (minX + maxX) / 2;
  const offsetY = (minY + maxY) / 2;
  context.setTransform(
    scale * cos, scale * sin, -scale * sin, scale * cos,
    CROP_SIZE / 2 - scale * cos * center.x + scale * sin * center.y - scale * offsetX,
    CROP_SIZE / 2 - scale * sin * center.x - scale * cos * center.y - scale * offsetY,
  );
  context.drawImage(image, 0, 0, sourceWidth, sourceHeight);
  context.setTransform(1, 0, 0, 1, 0, 0);

  const tiltDegrees = Math.atan2(middle.x - wrist.x, wrist.y - middle.y) * 180 / Math.PI;
  const quality = measureQuality(canvas, tiltDegrees);
  const pixels = context.getImageData(0, 0, CROP_SIZE, CROP_SIZE);
  enhanceCreases(pixels);
  context.putImageData(pixels, 0, 0);

  const croppedLandmarks = landmarks.map((landmark) => {
    const px = landmark.x * sourceWidth - center.x;
    const py = landmark.y * sourceHeight - center.y;
    return {
      x: (scale * (cos * px - sin * py - offsetX) + CROP_SIZE / 2) / CROP_SIZE,
      y: (scale * (sin * px + cos * py - offsetY) + CROP_SIZE / 2) / CROP_SIZE,
      z: landmark.z,
    };
  });
  const geometryLines = traceCreases(pixels, detectPalmLines(croppedLandmarks));
  return {
    dataUrl: canvas.toDataURL("image/jpeg", 0.9),
    geometry: { cropWidth: CROP_SIZE, cropHeight: CROP_SIZE, lines: geometryLines, quality },
  };
}

function traceCreases(image: ImageData, paths: PalmGeometry["lines"]): PalmGeometry["lines"] {
  const { data, width, height } = image;
  const gray = new Float32Array(width * height);
  for (let index = 0; index < gray.length; index += 1) {
    const offset = index * 4;
    gray[index] = data[offset] * 0.299 + data[offset + 1] * 0.587 + data[offset + 2] * 0.114;
  }
  const sample = (x: number, y: number) => gray[
    Math.max(0, Math.min(height - 1, Math.round(y))) * width
      + Math.max(0, Math.min(width - 1, Math.round(x)))
  ];

  return paths.map((line) => {
    const base: PalmPoint[] = [];
    for (let segment = 0; segment < line.points.length - 1; segment += 1) {
      const start = line.points[segment];
      const end = line.points[segment + 1];
      for (let step = 0; step < 12; step += 1) {
        const ratio = step / 12;
        base.push({ x: start.x + (end.x - start.x) * ratio, y: start.y + (end.y - start.y) * ratio });
      }
    }
    base.push(line.points[line.points.length - 1]);
    const normals = base.map((point, index) => {
      const previous = base[Math.max(0, index - 1)];
      const next = base[Math.min(base.length - 1, index + 1)];
      const dx = (next.x - previous.x) * width;
      const dy = (next.y - previous.y) * height;
      const magnitude = Math.hypot(dx, dy) || 1;
      return { nx: -dy / magnitude, ny: dx / magnitude, px: point.x * width, py: point.y * height };
    });

    const rawOffsets = normals.map(({ nx, ny, px, py }) => {
      let bestOffset = 0;
      let bestScore = -Infinity;
      for (let offset = -10; offset <= 10; offset += 2) {
        const x = px + nx * offset;
        const y = py + ny * offset;
        const center = sample(x, y);
        const contrast = (
          sample(x + nx * 4, y + ny * 4)
          + sample(x - nx * 4, y - ny * 4)
          + sample(x + nx * 7, y + ny * 7)
          + sample(x - nx * 7, y - ny * 7)
        ) / 4 - center;
        // Slight penalty for drifting far from the anatomical prior
        const score = contrast - Math.abs(offset) * 0.25;
        if (score > bestScore) {
          bestScore = score;
          bestOffset = offset;
        }
      }
      return bestScore >= 4 ? bestOffset : 0;
    });

    // Smooth normal offsets so the traced crease stays continuous without zig-zags
    let smoothedOffsets = rawOffsets;
    for (let pass = 0; pass < 3; pass += 1) {
      smoothedOffsets = smoothedOffsets.map((val, idx, arr) => {
        const prev = arr[Math.max(0, idx - 1)];
        const next = arr[Math.min(arr.length - 1, idx + 1)];
        return (prev + val * 2 + next) / 4;
      });
    }

    const refined = normals.map(({ nx, ny, px, py }, index) => {
      const offset = smoothedOffsets[index];
      const rawX = Number.isFinite(px + nx * offset) ? (px + nx * offset) / width : 0.5;
      const rawY = Number.isFinite(py + ny * offset) ? (py + ny * offset) / height : 0.5;
      return {
        x: Math.max(0, Math.min(1, rawX)),
        y: Math.max(0, Math.min(1, rawY)),
      };
    });
    return { ...line, points: refined };
  });
}

function enhanceCreases(image: ImageData) {
  const { data, width, height } = image;
  const tileCount = 8;
  const tileWidth = width / tileCount;
  const tileHeight = height / tileCount;
  const tileArea = tileWidth * tileHeight;
  const gray = new Float32Array(width * height);
  for (let index = 0; index < gray.length; index += 1) {
    const offset = index * 4;
    gray[index] = data[offset] * 0.299 + data[offset + 1] * 0.587 + data[offset + 2] * 0.114;
  }

  const lookupTables: Uint8Array[][] = [];
  for (let tileY = 0; tileY < tileCount; tileY += 1) {
    lookupTables[tileY] = [];
    for (let tileX = 0; tileX < tileCount; tileX += 1) {
      const histogram = new Uint32Array(256);
      const startX = tileX * tileWidth;
      const startY = tileY * tileHeight;
      for (let y = startY; y < startY + tileHeight; y += 1) {
        for (let x = startX; x < startX + tileWidth; x += 1) {
          histogram[Math.min(255, Math.max(0, Math.round(gray[y * width + x])))] += 1;
        }
      }
      const clipLimit = Math.max(1, Math.floor(2.2 * tileArea / 256));
      let excess = 0;
      for (let bin = 0; bin < 256; bin += 1) {
        if (histogram[bin] > clipLimit) {
          excess += histogram[bin] - clipLimit;
          histogram[bin] = clipLimit;
        }
      }
      const eachBin = Math.floor(excess / 256);
      const remainder = excess - eachBin * 256;
      for (let bin = 0; bin < 256; bin += 1) histogram[bin] += eachBin + (bin < remainder ? 1 : 0);
      const lut = new Uint8Array(256);
      let cumulative = 0;
      for (let bin = 0; bin < 256; bin += 1) {
        cumulative += histogram[bin];
        lut[bin] = Math.min(255, Math.round(cumulative * 255 / tileArea));
      }
      lookupTables[tileY][tileX] = lut;
    }
  }

  for (let y = 0; y < height; y += 1) {
    const tilePositionY = Math.max(0, Math.min(tileCount - 1, y / tileHeight - 0.5));
    const tileY0 = Math.floor(tilePositionY);
    const tileY1 = Math.min(tileCount - 1, tileY0 + 1);
    const blendY = tilePositionY - tileY0;
    for (let x = 0; x < width; x += 1) {
      const tilePositionX = Math.max(0, Math.min(tileCount - 1, x / tileWidth - 0.5));
      const tileX0 = Math.floor(tilePositionX);
      const tileX1 = Math.min(tileCount - 1, tileX0 + 1);
      const blendX = tilePositionX - tileX0;
      const intensity = Math.min(255, Math.max(0, Math.round(gray[y * width + x])));
      const top = lookupTables[tileY0][tileX0][intensity] * (1 - blendX)
        + lookupTables[tileY0][tileX1][intensity] * blendX;
      const bottom = lookupTables[tileY1][tileX0][intensity] * (1 - blendX)
        + lookupTables[tileY1][tileX1][intensity] * blendX;
      const claheValue = top * (1 - blendY) + bottom * blendY;
      const origGray = gray[y * width + x];
      const blendedGray = Math.round(claheValue * 0.68 + origGray * 0.32);
      const offset = (y * width + x) * 4;
      const ratio = origGray > 8 ? blendedGray / origGray : 1;
      const tint = (channel: number) => Math.min(255, Math.max(0, Math.round(channel * ratio * 0.45 + blendedGray * 0.55)));
      data[offset] = tint(data[offset]);
      data[offset + 1] = tint(data[offset + 1]);
      data[offset + 2] = tint(data[offset + 2]);
      data[offset + 3] = 255;
    }
  }
}

export async function optionallyRefineLines(
  crop: HTMLCanvasElement,
  lines: PalmLine[],
  predictor?: SegmentationPredictor,
): Promise<PalmLine[]> {
  if (!predictor) return lines;
  const result = await predictor(crop);
  return lines.map((line) => {
    const points = result[line.id];
    return points?.length ? { ...line, points } : line;
  });
}

export function cropHand(image: HTMLImageElement | HTMLCanvasElement, detector: HandLandmarkerLike) {
  const result = detector.detect(image);
  const landmarks = result.landmarks?.[0];
  if (!landmarks || landmarks.length < 21) return null;
  const crop = createPalmCrop(image, landmarks);
  const category = result.handedness?.[0]?.[0]?.categoryName?.toLowerCase();
  return { ...crop, landmarks, handSide: getHandSide(category) };
}
