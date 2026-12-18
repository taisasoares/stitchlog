import { Eye, EyeOff } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { fonts, radius } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';
import { AppText } from './AppText';

interface Props extends TextInputProps {
  label: string;
  error?: string;
  help?: string;
  password?: boolean;
}

export function TextField({ label, error, help, password, style, ...input }: Props) {
  const { colors } = useTheme();
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <View
        style={[
          styles.box,
          { backgroundColor: colors.bgField, borderColor: error ? colors.borderError : focused ? colors.borderFocus : colors.border },
        ]}
      >
        <TextInput
          {...input}
          accessibilityLabel={label}
          autoCapitalize={password ? 'none' : input.autoCapitalize}
          autoCorrect={password ? false : input.autoCorrect}
          onBlur={(event) => {
            setFocused(false);
            input.onBlur?.(event);
          }}
          onFocus={(event) => {
            setFocused(true);
            input.onFocus?.(event);
          }}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={password && !visible}
          style={[styles.input, { color: colors.text }, style]}
        />
        {password && (
          <Pressable
            accessibilityLabel={visible ? 'Ocultar senha' : 'Mostrar senha'}
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => setVisible((current) => !current)}
            style={styles.toggle}
          >
            <Icon color={colors.textMuted} size={20} />
          </Pressable>
        )}
      </View>
      {error ? (
        <AppText accessibilityRole="alert" variant="error">{error}</AppText>
      ) : (
        help && <AppText variant="muted" style={{ fontSize: 13 }}>{help}</AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  box: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.md },
  input: { flex: 1, minHeight: 48, paddingHorizontal: 14, fontSize: 16, fontFamily: fonts.regular },
  toggle: { paddingHorizontal: 14, height: 48, justifyContent: 'center' },
});
