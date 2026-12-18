import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View, type ImageStyle } from 'react-native';

import { useAuth } from '../../auth/useAuth';
import { AppText } from '../../components/ui/AppText';
import { API_URL } from '../../services/apiClient';
import { getStoredToken } from '../../services/authStorage';
import { useCoverVersion } from '../../services/coverVersion';
import { useTheme } from '../../theme/useTheme';

interface Props {
  recipeId: number;
  alt?: string;
  style?: ImageStyle;
  onStatus?: (loaded: boolean) => void;
}

export function RecipeCover({ recipeId, alt, style, onStatus }: Props) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const version = useCoverVersion(recipeId);
  const [failedVersion, setFailedVersion] = useState<number | null>(null);
  const failed = failedVersion === version;
  const token = getStoredToken();

  if (failed || !token) {
    return (
      <View accessibilityLabel={alt} style={[styles.fallback, { backgroundColor: colors.bgSubtle }, style]}>
        <AppText style={{ color: colors.textMuted }} variant="label">StitchLog</AppText>
      </View>
    );
  }
  return (
    <Image
      accessibilityLabel={alt}
      contentFit="cover"
      onError={() => {
        setFailedVersion(version);
        onStatus?.(false);
      }}
      onLoad={() => onStatus?.(true)}
      source={{
        uri: `${API_URL}/recipes/${recipeId}/image`,
        headers: { Authorization: `Bearer ${token}` },
        cacheKey: `cover-${user?.id ?? 0}-${recipeId}-${version}`,
      }}
      style={[styles.image, { backgroundColor: colors.bgSubtle }, style]}
    />
  );
}

const styles = StyleSheet.create({
  image: { width: '100%' },
  fallback: { width: '100%', alignItems: 'center', justifyContent: 'center' },
});
