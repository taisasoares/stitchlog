import { Heart } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '../../theme/useTheme';

interface Props {
  disabled: boolean;
  isFavorite: boolean;
  onToggle: () => void;
  title: string;
}

export function FavoriteButton({ disabled, isFavorite, onToggle, title }: Props) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityLabel={isFavorite ? `Remover ${title} dos favoritos` : `Favoritar ${title}`}
      accessibilityRole="button"
      accessibilityState={{ selected: isFavorite, disabled }}
      disabled={disabled}
      hitSlop={6}
      onPress={onToggle}
      style={[styles.button, { backgroundColor: colors.bgOverlay, opacity: disabled ? 0.6 : 1 }]}
    >
      <Heart color={isFavorite ? colors.textError : colors.text} fill={isFavorite ? colors.textError : 'none'} size={22} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
