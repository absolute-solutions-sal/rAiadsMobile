// The video's own picture (one frame, made by the server at upload: ads.thumbnail_src), like the picture Windows shows
// for the file. Used instead of a logo on the Watch list, Home and the player. No picture yet: a play icon.
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { View } from 'react-native';
import { MAIN_API_URL } from '@/lib/config';
import { useTheme } from '@/theme/ThemeProvider';

const SIZES = { sm: { box: 'h-10 w-14 rounded-lg', icon: 14 }, md: { box: 'h-14 w-20 rounded-xl', icon: 18 }, lg: { box: 'h-16 w-24 rounded-xl', icon: 22 } };

export default function VideoThumb({ src, size = 'md' }: { src: string | null | undefined; size?: keyof typeof SIZES }) {
  const { colors } = useTheme();
  const [broken, setBroken] = useState(false);
  const s = SIZES[size];
  return (
    <View className={`${s.box} items-center justify-center overflow-hidden border border-border bg-surface-muted`}>
      {src && !broken ? (
        <>
          <Image source={{ uri: `${MAIN_API_URL}${src}` }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={150} onError={() => setBroken(true)} />
          {/* A small play mark on the picture, so it reads as a video */}
          <View className="absolute size-6 items-center justify-center rounded-full bg-black/55">
            <Ionicons name="play" size={12} color="#ffffff" />
          </View>
        </>
      ) : (
        <Ionicons name="play" size={s.icon} color={colors.primary} />
      )}
    </View>
  );
}
