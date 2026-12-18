import { Image } from 'expo-image';
import { ImagePlus } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { formatFileSize } from '@web/domain/format';

import { AppText } from '../../../components/ui/AppText';
import { Button } from '../../../components/ui/Button';
import { notify } from '../../../services/notify';
import { radius, spacing } from '../../../theme/tokens';
import { useTheme } from '../../../theme/useTheme';
import { RecipeCover } from '../RecipeCover';
import { pickCover, type PickedImage } from './prepareImage';

interface Props {
  recipeId: number | null;
  file: PickedImage | null;
  removed: boolean;
  onChange: (file: PickedImage | null) => void;
  onRemovedChange: (removed: boolean) => void;
  disabled?: boolean;
}

export function CoverPicker({ recipeId, file, removed, onChange, onRemovedChange, disabled }: Props) {
  const { colors } = useTheme();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [hasSaved, setHasSaved] = useState(false);
  const showSaved = recipeId !== null && !removed && !file;

  async function choose() {
    setError('');
    setBusy(true);
    try {
      const picked = await pickCover();
      if (!picked) return;
      if ('error' in picked) {
        setError(picked.error);
        return;
      }
      onRemovedChange(false);
      onChange(picked);
    } catch {
      notify.error('Não foi possível abrir suas fotos.');
    } finally {
      setBusy(false);
    }
  }

  const hasImage = Boolean(file) || (showSaved && hasSaved);

  return (
    <View style={{ gap: spacing.sm }}>
      <AppText variant="label">Imagem de capa <AppText variant="muted">(opcional)</AppText></AppText>
      <View style={[styles.frame, { backgroundColor: colors.bgSubtle, borderColor: error ? colors.borderError : colors.border }]}>
        {file ? (
          <Image accessibilityLabel="Pré-visualização da capa da receita" contentFit="cover" source={{ uri: file.uri }} style={styles.fill} />
        ) : showSaved ? (
          <RecipeCover alt="Capa atual da receita" onStatus={setHasSaved} recipeId={recipeId} style={styles.fill} />
        ) : null}
        {!hasImage && (
          <View pointerEvents="none" style={styles.placeholder}>
            <ImagePlus color={colors.textMuted} size={36} />
            <AppText variant="muted">Nenhuma imagem</AppText>
          </View>
        )}
      </View>

      {file ? (
        <AppText variant="muted" style={{ fontSize: 13 }}>{file.name} ({formatFileSize(file.size)})</AppText>
      ) : (
        <AppText variant="muted" style={{ fontSize: 13 }}>JPEG, PNG ou WebP, com até 5 MB. Fotos HEIC e muito grandes são ajustadas automaticamente.</AppText>
      )}
      {error !== '' && <AppText accessibilityRole="alert" variant="error">{error}</AppText>}
      {removed && <AppText accessibilityRole="alert" variant="muted">A imagem será removida ao salvar.</AppText>}

      <View style={styles.actions}>
        <View style={{ flex: 1 }}>
          <Button disabled={disabled} label={hasImage ? 'Trocar imagem' : 'Escolher imagem'} loading={busy} onPress={() => void choose()} variant="secondary" />
        </View>
        {file && (
          <View style={{ flex: 1 }}>
            <Button disabled={disabled} label="Descartar" onPress={() => onChange(null)} variant="link" />
          </View>
        )}
        {!file && showSaved && hasSaved && (
          <View style={{ flex: 1 }}>
            <Button disabled={disabled} label="Remover" onPress={() => onRemovedChange(true)} variant="link" />
          </View>
        )}
        {removed && (
          <View style={{ flex: 1 }}>
            <Button disabled={disabled} label="Desfazer" onPress={() => onRemovedChange(false)} variant="link" />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { aspectRatio: 16 / 10, overflow: 'hidden', borderRadius: radius.lg, borderWidth: 1 },
  fill: { width: '100%', height: '100%' },
  placeholder: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  actions: { flexDirection: 'row', gap: spacing.sm },
});
