// Web stand-in for the player: the camera attention check (VisionCamera, ML Kit) only exists on phones, and the web
// build is only for looking at the screens while developing. Ads are watched in the app.
import { Modal, Text, View } from 'react-native';
import type { WatchAd } from '@/types/api';
import { Button } from './ui';

export default function AdPlayer({ ad, onClose }: { ad: WatchAd; onClose: () => void }) {
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 items-center justify-center bg-black/70 p-6">
        <View className="w-full max-w-sm gap-4 rounded-2xl bg-surface p-5">
          <Text className="text-lg font-semibold text-text">{ad.title}</Text>
          <Text className="text-sm text-text-muted">Ads play in the rAiads app on your phone, with the camera check.</Text>
          <Button onPress={onClose}>Close</Button>
        </View>
      </View>
    </Modal>
  );
}
