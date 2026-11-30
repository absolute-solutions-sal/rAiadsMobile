// The front camera with face detection, built ONCE. Don't use the library's <Camera> wrapper: its
// useFaceDetectorOutput memoises on a new options object each render, so every re-render of the player (progress bar,
// 4x/s) rebuilt the detector, detection stalled, and the attention check paused the ad every ~2 s (2026-11-25).
import { memo, useEffect, useMemo, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { Camera as VisionCamera, type CameraDevice } from 'react-native-vision-camera';
import { createFaceDetectorOutput, type Face } from 'react-native-vision-camera-face-detector';

interface Props {
  device: CameraDevice;
  isActive: boolean;
  onFaces: (faces: Face[]) => void;
  onError: (error: Error) => void;
}

export const FaceCamera = memo(function FaceCamera({ device, isActive, onFaces, onError }: Props) {
  // Latest callbacks without rebuilding the detector
  const facesRef = useRef(onFaces);
  const errorRef = useRef(onError);
  useEffect(() => {
    facesRef.current = onFaces;
    errorRef.current = onError;
  });

  const output = useMemo(
    () =>
      createFaceDetectorOutput({
        onFacesDetected: (faces) => facesRef.current(faces),
        onError: (error) => errorRef.current(error),
        outputResolution: 'preview',
        cameraFacing: 'front',
        performanceMode: 'fast',
        runClassifications: true,
        runLandmarks: false,
        runContours: false,
        trackingEnabled: true,
        minFaceSize: 0.1,
      }),
    [],
  );
  const outputs = useMemo(() => [output], [output]);

  return <VisionCamera style={StyleSheet.absoluteFill} device={device} isActive={isActive} outputs={outputs} onError={(e) => errorRef.current(e)} />;
});
