/**
 * lib/face-analysis.ts
 *
 * Browser-only facial expression analysis using face-api.js.
 * Runs entirely client-side — no frames/video ever leave the device.
 *
 * Usage:
 *   const stop = await startFaceAnalysis(videoEl, (result) => { ... });
 *   stop(); // clean up
 */

'use client';

export interface FaceExpressionResult {
  dominantEmotion: string;
  confidence: number;                  // 0–1
  expressions: Record<string, number>; // raw scores for all expressions
  expressionVariability: number;       // how much expressions shift over time (0–1)
  neutralDominance: number;            // fraction of time neutral (0–1)
  emotionalResponsiveness: number;     // inverse of neutralDominance (0–1)
  frameCount: number;
}

// Rolling window of expression snapshots for variability calculation
const HISTORY_SIZE = 10;
const POLL_INTERVAL_MS = 3000;

type StopFn = () => void;

// Lazy-load face-api.js to avoid SSR issues
let faceapi: typeof import('face-api.js') | null = null;

async function loadFaceApi() {
  if (faceapi) return faceapi;
  faceapi = await import('face-api.js');
  return faceapi;
}

/**
 * Load the model weights from /models/ (already in public/).
 * Safe to call multiple times — face-api.js is idempotent.
 */
export async function loadFaceModels(): Promise<boolean> {
  try {
    const api = await loadFaceApi();
    const MODEL_URL = '/models';
    await Promise.all([
      api.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
      api.nets.faceExpressionNet.loadFromUri(MODEL_URL),
    ]);
    console.log('[FaceAnalysis] Models loaded successfully');
    return true;
  } catch (err) {
    console.error('[FaceAnalysis] Failed to load models:', err);
    return false;
  }
}

/**
 * Start polling the video element for facial expressions.
 * Returns a stop function — call it to clean up the interval.
 *
 * @param videoEl  - The <video> element showing the webcam feed
 * @param onResult - Callback invoked every POLL_INTERVAL_MS with latest result
 */
export async function startFaceAnalysis(
  videoEl: HTMLVideoElement,
  onResult: (result: FaceExpressionResult) => void,
): Promise<StopFn> {
  const api = await loadFaceApi();
  const options = new api.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 });

  const expressionHistory: Record<string, number>[] = [];
  let frameCount = 0;
  let stopped = false;

  const poll = async () => {
    if (stopped) return;
    if (videoEl.readyState < 2) return; // not ready

    try {
      const detection = await api.detectSingleFace(videoEl, options).withFaceExpressions();
      if (!detection) return;

      const expressions = detection.expressions as unknown as Record<string, number>;
      frameCount++;

      // Dominant emotion
      let dominantEmotion = 'neutral';
      let maxScore = 0;
      for (const [emotion, score] of Object.entries(expressions)) {
        if (score > maxScore) { maxScore = score; dominantEmotion = emotion; }
      }

      // Rolling history for variability
      expressionHistory.push({ ...expressions });
      if (expressionHistory.length > HISTORY_SIZE) expressionHistory.shift();

      // Variability: std dev of dominant emotion scores over history
      const dominantScores = expressionHistory.map(h => h[dominantEmotion] ?? 0);
      const mean = dominantScores.reduce((a, b) => a + b, 0) / dominantScores.length;
      const variance = dominantScores.reduce((a, b) => a + (b - mean) ** 2, 0) / dominantScores.length;
      const expressionVariability = Math.min(Math.sqrt(variance) * 3, 1); // scale to 0–1

      // Neutral dominance
      const neutralScores = expressionHistory.map(h => h['neutral'] ?? 0);
      const neutralDominance = neutralScores.reduce((a, b) => a + b, 0) / neutralScores.length;
      const emotionalResponsiveness = 1 - neutralDominance;

      onResult({
        dominantEmotion,
        confidence: maxScore,
        expressions,
        expressionVariability,
        neutralDominance,
        emotionalResponsiveness,
        frameCount,
      });
    } catch (err) {
      // Silent — detection can fail on frames with bad lighting, partial face, etc.
      console.debug('[FaceAnalysis] Frame skipped:', err);
    }
  };

  const intervalId = setInterval(poll, POLL_INTERVAL_MS);

  // Return stop function
  return () => {
    stopped = true;
    clearInterval(intervalId);
    console.log('[FaceAnalysis] Stopped');
  };
}

/**
 * Map face-api.js emotion labels → our internal emotion labels
 * face-api uses: happy, sad, angry, fearful, disgusted, surprised, neutral
 * our NLP uses:  joy, sadness, anger, fear, anxiety, neutral, ...
 */
export function mapFaceApiEmotion(faceEmotion: string): string {
  const MAP: Record<string, string> = {
    happy:     'joy',
    sad:       'sadness',
    angry:     'anger',
    fearful:   'fear',
    disgusted: 'anger',
    surprised: 'anxiety',
    neutral:   'neutral',
  };
  return MAP[faceEmotion] ?? 'neutral';
}

/**
 * Merge text-detected emotion and facial-detected emotion.
 * Text gets 70% weight, facial gets 30%.
 */
export function mergeEmotions(
  textEmotion: string,
  textSentiment: number,
  facialResult: FaceExpressionResult | null,
): { emotion: string; sentiment: number; mismatch: boolean } {
  if (!facialResult || facialResult.confidence < 0.4) {
    return { emotion: textEmotion, sentiment: textSentiment, mismatch: false };
  }

  const facialEmotion = mapFaceApiEmotion(facialResult.dominantEmotion);
  const mismatch = facialEmotion !== textEmotion && facialEmotion !== 'neutral';

  // Simple weighted fusion: if face and text agree, boost confidence; if mismatch, flag it
  const fusedEmotion = mismatch
    ? textEmotion  // text wins — what users say > what their face shows (may be masking)
    : facialEmotion;

  // Facial sentiment contribution (positive = joy/hope, negative = sad/angry/fear)
  const POSITIVE_FACE = ['happy'];
  const NEGATIVE_FACE = ['sad', 'angry', 'fearful', 'disgusted'];
  const facialSentimentScore = POSITIVE_FACE.includes(facialResult.dominantEmotion)
    ? facialResult.confidence
    : NEGATIVE_FACE.includes(facialResult.dominantEmotion)
      ? -facialResult.confidence
      : 0;

  const fusedSentiment = textSentiment * 0.7 + facialSentimentScore * 0.3;

  return { emotion: fusedEmotion, sentiment: fusedSentiment, mismatch };
}
