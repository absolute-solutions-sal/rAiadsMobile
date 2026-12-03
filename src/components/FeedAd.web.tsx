// Web stand-in for a feed page: the camera attention check (VisionCamera, ML Kit) only exists on phones, and the web
// build is only for looking at the screens while developing. Ads are watched in the app.
import { Text, View } from 'react-native';
import { FeedHeader, FeedPoster } from './FeedAdParts';
import type { WatchAd } from '@/types/api';

export { FeedHeader, FeedPoster };

export default function FeedAd({ ad }: { ad: WatchAd; onEarned: (earned: unknown) => void; onRetry: () => void }) {
  return (
    <View className="flex-1">
      <FeedPoster ad={ad}>
        <View className="mx-8 rounded-2xl bg-black/70 px-5 py-4">
          <Text className="text-center text-sm text-white">Ads play in the rAiads app on your phone, with the camera check.</Text>
        </View>
      </FeedPoster>
      <FeedHeader ad={ad} />
    </View>
  );
}
