import colors from '@/constants/colors';

/**
 * The app currently uses the light palette regardless of device appearance.
 * The dark palette remains available for a future in-app appearance setting.
 */
export function useColors() {
  return { ...colors.light, radius: colors.radius };
}
