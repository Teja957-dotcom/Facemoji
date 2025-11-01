'use client';

import * as React from 'react';
import * as faceapi from 'face-api.js';
import {
  Camera,
  AlertCircle,
  LoaderCircle,
} from 'lucide-react';
import type { Emotion } from '@/lib/types';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';

export type DetectionState =
  | 'idle'
  | 'loading_models'
  | 'initializing'
  | 'running'
  | 'stopped'
  | 'error';

export type FaceDetection = {
  detection: faceapi.Detection;
  expressions: faceapi.FaceExpressions;
  dominantEmotion: Emotion;
};

// Custom logic to determine dominant emotion, prioritizing fear over surprise.
function getDominantEmotion(expressions: faceapi.FaceExpressions): Emotion {
  const scores = Object.entries(expressions) as [Emotion, number][];
  
  const surpriseScore = expressions.surprised;
  const fearScore = expressions.fearful;

  // If surprise is the highest, check if fear is also significant.
  // This helps prevent surprise from always winning over a less confident but present fear.
  if (surpriseScore > fearScore && surpriseScore > 0.7) {
    if (fearScore > 0.2) { // If fear has a notable presence, prefer fear.
      return 'fearful';
    }
  }

  // Default to the emotion with the highest score.
  const dominantEmotion = scores.reduce((a, b) => b[1] > a[1] ? b : a)[0];
  return dominantEmotion;
}


export default function EmojiCam({
  onDetectionChange,
  videoRef,
  detectionState,
  hasCameraPermission,
  isDetecting,
}: {
  onDetectionChange: (faces: FaceDetection[]) => void;
  videoRef: React.RefObject<HTMLVideoElement>;
  detectionState: DetectionState;
  hasCameraPermission: boolean | undefined;
  isDetecting: boolean;
}) {
  const animationFrameRef = React.useRef<number>();
  const isDetectingRef = React.useRef<boolean>(false);
  const emotionHistory = React.useRef<Emotion[]>([]);

  const runDetection = React.useCallback(async () => {
    if (isDetectingRef.current || !videoRef.current || videoRef.current.paused || videoRef.current.ended || !isDetecting) {
      animationFrameRef.current = requestAnimationFrame(runDetection);
      return;
    }
  
    isDetectingRef.current = true;
    
    const video = videoRef.current;
    
    const detections = await faceapi
        .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions({ scoreThreshold: 0.5 }))
        .withFaceExpressions();
    
    if (detections.length > 0) {
      const primaryDetection = detections[0];
      const currentEmotion = getDominantEmotion(primaryDetection.expressions);

      // Temporal smoothing: only confirm emotion if it's consistent.
      emotionHistory.current.push(currentEmotion);
      if (emotionHistory.current.length > 5) {
        emotionHistory.current.shift();
      }

      const consistentEmotion = emotionHistory.current.every(e => e === currentEmotion);

      if (consistentEmotion && emotionHistory.current.length === 5) {
        const faces: FaceDetection[] = detections.map(d => {
            const dominantEmotion = getDominantEmotion(d.expressions);
            return { ...d, dominantEmotion };
        });
        onDetectionChange(faces);
        emotionHistory.current = []; // Reset history after a successful detection
      }
    } else {
        emotionHistory.current = []; // Clear history if no face is detected
    }
    
    isDetectingRef.current = false;
    animationFrameRef.current = requestAnimationFrame(runDetection);
  }, [videoRef, onDetectionChange, isDetecting]);


  React.useEffect(() => {
    if (detectionState === 'running' && isDetecting && !animationFrameRef.current) {
      isDetectingRef.current = false;
      emotionHistory.current = [];
      animationFrameRef.current = requestAnimationFrame(runDetection);
    } else if ((detectionState !== 'running' || !isDetecting) && animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = undefined;
    }
    
    return () => {
        if(animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
        }
    }
  }, [detectionState, isDetecting, runDetection]);

  return (
    <div className="relative h-full w-full bg-secondary rounded-lg overflow-hidden shadow-lg">
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="absolute h-full w-full object-cover"
        style={{ transform: 'scaleX(-1)' }}
      />
      
      {(detectionState === 'stopped' || detectionState === 'loading_models' || detectionState === 'initializing' || hasCameraPermission === false) && (
         <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/90 p-4 text-center">
            {detectionState === 'loading_models' && (
              <>
                <LoaderCircle className="h-12 w-12 animate-spin text-primary" />
                <p className="mt-4 text-lg text-muted-foreground">Loading AI models...</p>
              </>
            )}
            {detectionState === 'initializing' && (
              <>
                <LoaderCircle className="h-12 w-12 animate-spin text-primary" />
                <p className="mt-4 text-lg text-muted-foreground">Initializing camera...</p>
              </>
            )}
            {hasCameraPermission === false && (
                <Alert variant="destructive" className="max-w-md">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Camera Access Denied</AlertTitle>
                    <AlertDescription>
                    Please enable camera permissions in your browser settings to use
                    this feature.
                    </AlertDescription>
                </Alert>
            )}
            {detectionState === 'stopped' && hasCameraPermission !== false && (
                <div className='flex flex-col items-center justify-center'>
                    <Camera className="h-16 w-16 text-muted-foreground/50 mb-4" />
                    <h3 className="text-xl font-semibold">Camera is off</h3>
                    <p className="text-muted-foreground">Press the "Start Camera" button to begin.</p>
                </div>
            )}
        </div>
      )}

      {detectionState === 'error' && hasCameraPermission !== false && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/90 p-4 text-center">
          <AlertCircle className="h-12 w-12 text-destructive" />
          <h3 className="mt-4 text-lg font-semibold">An Error Occurred</h3>
          <p className="mt-2 text-sm text-muted-foreground">Could not start camera.</p>
        </div>
      )}
    </div>
  );
}
