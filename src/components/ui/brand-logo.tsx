import { Image } from 'expo-image';

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return compact
    ? <Image source={require('@/assets/brand/logo-dark.png')} style={{ width: 136, height: 36 }} contentFit="contain" accessibilityLabel="MinhaObra" />
    : <Image source={require('@/assets/brand/logo-stacked.png')} style={{ width: '100%', maxWidth: 246, aspectRatio: 690 / 635 }} contentFit="contain" accessibilityLabel="MinhaObra" />;
}
