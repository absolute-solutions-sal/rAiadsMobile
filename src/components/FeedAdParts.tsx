// The parts of a feed page that every platform shows (no camera code here, so the web stand-in can use them too)
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { MAIN_API_URL } from '@/lib/config';
import { formatPoints, formatSeconds } from '@/lib/format';
import { PALETTES } from '@/theme/colors';
import type { WatchAd } from '@/types/api';

const c = PALETTES.dark;

// The ad's picture, filling the page (what every page shows before it plays)
export function FeedPoster({ ad, children }: { ad: WatchAd; children?: ReactNode }) {
  return (
    <View className="flex-1 items-center justify-center bg-black">
      {ad.thumbnail_src ? (
        <Image source={{ uri: `${MAIN_API_URL}${ad.thumbnail_src}` }} style={{ position: 'absolute', width: '100%', height: '100%', opacity: 0.55 }} contentFit="cover" blurRadius={8} />
      ) : null}
      {children}
    </View>
  );
}

// The advertiser, the title and what it pays, over the top of the page
export function FeedHeader({ ad }: { ad: WatchAd }) {
  const boosted = ad.multiplier > 1;
  return (
    <View pointerEvents="none" className="absolute left-0 right-0 top-0 flex-row items-start justify-between gap-3 px-4 pt-3">
      <View className="flex-1">
        <Text numberOfLines={1} className="text-base font-bold text-white" style={{ textShadowColor: '#000', textShadowRadius: 6 }}>
          {ad.company_name}
        </Text>
        <Text numberOfLines={2} className="text-sm text-white/85" style={{ textShadowColor: '#000', textShadowRadius: 6 }}>
          {ad.title} · {formatSeconds(ad.duration_seconds)}
        </Text>
      </View>
      <View className={`flex-row items-center gap-1 rounded-full px-3 py-1.5 ${boosted ? 'bg-accent' : 'bg-primary'}`}>
        <Ionicons name={boosted ? 'flash' : 'sparkles'} size={14} color={boosted ? c['accent-fg'] : c['primary-fg']} />
        <Text className={`text-sm font-bold ${boosted ? 'text-accent-fg' : 'text-primary-fg'}`}>
          +{formatPoints(ad.reward_amount)}
          {boosted ? ` · ${ad.multiplier}×` : ''}
        </Text>
      </View>
    </View>
  );
}

