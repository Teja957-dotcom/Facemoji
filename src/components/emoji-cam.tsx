
'use client';

import * as React from 'react';
import * as faceapi from 'face-api.js';
import {
  Camera,
  CameraOff,
  Download,
  LoaderCircle,
  AlertCircle,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import type { Emotion, EmotionEmojiMap } from '@/lib/types';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';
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

const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';

export default function EmojiCam({
  onDetectionChange,
  emojiMap,
  videoRef,
  detectionState,
  startVideo,
  stopVideo,
  hasCameraPermission,
}: {
  onDetectionChange: (faces: FaceDetection[], state: DetectionState) => void;
  emojiMap: EmotionEmojiMap;
  videoRef: React.RefObject<HTMLVideoElement>;
  detectionState: DetectionState;
  startVideo: () => void;
  stopVideo: () => void;
  hasCameraPermission: boolean | undefined;
}) {
  const [detectedFaces, setDetectedFaces] = React.useState<FaceDetection[]>([]);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const handleVideoPlay = React.useCallback(async () => {
    if (!videoRef.current || !containerRef.current) return;
    const video = videoRef.current;
    const container = containerRef.current;

    const displaySize = {
        width: container.clientWidth,
        height: container.clientHeight,
    };
    faceapi.matchDimensions(container, displaySize);

    const detections = await faceapi
        .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions())
        .withFaceExpressions();
    
    const resizedDetections = faceapi.resizeResults(detections, displaySize);

    if (resizedDetections.length > 0) {
        const faces = resizedDetections.map(d => {
            const dominantEmotion = Object.entries(d.expressions).reduce((a, b) => b[1] > a[1] ? b : a)[0] as Emotion;
            return { ...d, dominantEmotion };
        });
        setDetectedFaces(faces);
        onDetectionChange(faces, 'running');
    } else {
        setDetectedFaces([]);
        onDetectionChange([], 'running');
    }

  }, [videoRef, onDetectionChange]);

  React.useEffect(() => {
    let intervalId: NodeJS.Timeout;
    if (detectionState === 'running') {
        intervalId = setInterval(handleVideoPlay, 300);
    }
    return () => {
        if(intervalId) clearInterval(intervalId);
    }
  }, [detectionState, handleVideoPlay]);

  return (
    <div ref={containerRef} className="relative h-full w-full bg-secondary rounded-lg overflow-hidden shadow-lg">
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="absolute h-full w-full object-cover"
        style={{ transform: 'scaleX(-1)' }}
      />
      {detectedFaces.map((face, i) => (
        <div
          key={i}
          className="pointer-events-none absolute transition-all duration-200"
          style={{
            left: face.detection.box.x,
            top: face.detection.box.y,
            width: face.detection.box.width,
            height: face.detection.box.height,
          }}
        >
          <span
            className="flex h-full w-full items-center justify-center text-5xl drop-shadow-lg sm:text-7xl"
            style={{ fontSize: face.detection.box.width * 0.6, transform: 'scaleX(-1)' }}
          >
            {emojiMap[face.dominantEmotion]}
          </span>
        </div>
      ))}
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
        </div>
      )}

      {detectionState === 'error' && hasCameraPermission !== false && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/90 p-4 text-center">
          <AlertCircle className="h-12 w-12 text-destructive" />
          <h3 className="mt-4 text-lg font-semibold">An Error Occurred</h3>
          <p className="mt-2 text-sm text-muted-foreground">Could not start camera.</p>
          <Button onClick={startVideo} className="mt-6">
            Try Again
          </Button>
        </div>
      )}

      {detectionState === 'running' && detectedFaces.length > 0 && (
        <div className="animate-in fade-in absolute bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-80 rounded-lg bg-card/80 p-4 shadow-lg backdrop-blur-sm">
          <div className="mb-2 flex items-center gap-2">
            <Users className="text-primary" />
            <h4 className="font-semibold">Emotion Analysis</h4>
            <Badge variant="secondary" className="ml-auto">
              {detectedFaces.length} Face(s)
            </Badge>
          </div>
          <div className="space-y-2">
              {Object.entries(detectedFaces[0].expressions)
                .sort(([, a], [, b]) => b - a)
                .map(([emotion, score]) => (
                  <div key={emotion}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="capitalize text-muted-foreground">
                        {emotion}
                      </span>
                      <span className="font-medium">
                        {(score * 100).toFixed(1)}%
                      </span>
                    </div>
                    <Progress value={score * 100} className="h-2" />
                  </div>
                ))}
            </div>
        </div>
      )}
    </div>
  );
}
