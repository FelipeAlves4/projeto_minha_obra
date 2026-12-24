import { Image } from 'expo-image';

export function BrandLogo({ compact=false }: { compact?: boolean }) {
  return compact
    ? <Image source={require('@/assets/brand/logo-dark.png')} style={{width:148,height:36}} contentFit="contain" accessibilityLabel="MinhaObra" />
    : <Image source={require('@/assets/brand/wordmark-dark.png')} style={{width:240,height:48}} contentFit="contain" accessibilityLabel="MinhaObra" />;
}
