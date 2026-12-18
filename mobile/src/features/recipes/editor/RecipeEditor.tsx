import { router, useNavigation, usePreventRemove } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FIELD_LIMITS } from '@shared/limits';
import { isRecipeDifficulty, RECIPE_DIFFICULTIES } from '@web/types/recipe';
import { toFormValues, validate, valuesChanged, type FormErrors, type FormValues } from '@web/features/recipes/editor/recipeFormValues';

import { useAuth } from '../../../auth/useAuth';
import { AppText } from '../../../components/ui/AppText';
import { Button } from '../../../components/ui/Button';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { CreateOptionDialog } from '../../../components/ui/CreateOptionDialog';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Screen } from '../../../components/ui/Screen';
import { SelectField } from '../../../components/ui/SelectField';
import { Spinner } from '../../../components/ui/Spinner';
import { TextField } from '../../../components/ui/TextField';
import { notify } from '../../../services/notify';
import { spacing } from '../../../theme/tokens';
import { useTheme } from '../../../theme/useTheme';
import { RecipeContentEditor } from '../../content/editor/RecipeContentEditor';
import { RecipeMaterialsEditor } from '../../materials/RecipeMaterialsEditor';
import { CoverPicker } from './CoverPicker';
import type { PickedImage } from './prepareImage';
import { TagPicker } from './TagPicker';
import { useRecipeEditorData, type RecipeEditorData } from './useRecipeEditorData';
import { materialsPayload, useRecipeSave, type AfterSave } from './useRecipeSave';

type LeaveAction = { type: string };
type Navigator = { dispatch: (action: LeaveAction) => void };

export function RecipeEditor({ recipeId, invalid = false }: { recipeId: number | null; invalid?: boolean }) {
  const { colors } = useTheme();
  const data = useRecipeEditorData(recipeId, invalid);

  if (data.loading) return <View style={[styles.fill, { backgroundColor: colors.bgPage }]}><Spinner /></View>;
  if (data.loadError || (recipeId !== null && !data.saved.values)) {
    return (
      <View style={[styles.fill, { backgroundColor: colors.bgPage }]}>
        <ErrorState message={data.loadError || 'Receita não encontrada.'} onRetry={invalid ? undefined : data.retry} />
        <Button label="Voltar" onPress={() => router.back()} variant="link" />
      </View>
    );
  }
  return <EditorBody data={data} recipeId={recipeId} />;
}

function EditorBody({ data, recipeId }: { data: RecipeEditorData; recipeId: number | null }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation() as Navigator;
  const { keepWork } = useAuth();
  const { categories, tags, saved, materials, content } = data;

  const [values, setValues] = useState<FormValues>(() => toFormValues(saved.values ?? undefined));
  const [errors, setErrors] = useState<FormErrors>({});
  const [tagIds, setTagIds] = useState<number[]>(saved.tagIds);
  const [image, setImage] = useState<PickedImage | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [dialog, setDialog] = useState<'categoria' | 'tag' | null>(null);
  const [destination, setDestination] = useState<AfterSave | null>(null);
  const [pendingLeave, setPendingLeave] = useState<LeaveAction | null>(null);
  const [leaveAction, setLeaveAction] = useState<LeaveAction | null>(null);

  const contentDirty = JSON.stringify(content) !== JSON.stringify(saved.content.content);
  const { save, saving, saveError } = useRecipeSave(recipeId, data, contentDirty, setDestination);

  const savedValues = toFormValues(saved.values ?? undefined);
  const dirty =
    image !== null ||
    removeImage ||
    valuesChanged(values, savedValues) ||
    tagIds.length !== saved.tagIds.length ||
    tagIds.some((id) => !saved.tagIds.includes(id)) ||
    contentDirty ||
    JSON.stringify(materialsPayload(materials)) !== JSON.stringify(materialsPayload(saved.materials));

  useEffect(() => (dirty ? keepWork() : undefined), [dirty, keepWork]);

  usePreventRemove(dirty && destination === null && leaveAction === null, ({ data: event }) => setPendingLeave(event.action));

  useEffect(() => {
    if (!destination) return;
    if (destination.to === 'back') router.back();
    else if (destination.to === 'details') router.replace(`/recipes/${destination.recipeId}`);
    else router.replace(`/recipes/${destination.recipeId}/edit`);
  }, [destination]);

  useEffect(() => {
    if (leaveAction) navigation.dispatch(leaveAction);
  }, [leaveAction, navigation]);

  function update(field: keyof FormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function submit() {
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      notify.error('Revise os campos destacados.');
      return;
    }
    if (!isRecipeDifficulty(values.difficulty)) return;
    await save({
      image,
      removeImage,
      tagIds,
      recipe: {
        title: values.title.trim(),
        description: values.description.trim() || null,
        difficulty: values.difficulty,
        categoryId: values.categoryId ? Number(values.categoryId) : null,
      },
    });
  }

  return (
    <View style={[styles.fill, { backgroundColor: colors.bgPage }]}>
      <Screen contentStyle={{ gap: spacing.lg }} top={false}>
        {saveError !== '' && <AppText accessibilityRole="alert" variant="error">{saveError}</AppText>}
        <View pointerEvents={saving ? 'none' : 'auto'} style={{ gap: spacing.lg, opacity: saving ? 0.6 : 1 }}>
          <View style={{ gap: spacing.lg }}>
            <AppText variant="heading">Informações da receita</AppText>
            <TextField
              error={errors.title}
              help={`${values.title.length}/${FIELD_LIMITS.recipeTitle}. Use um nome claro e fácil de reconhecer.`}
              label="Título *"
              maxLength={FIELD_LIMITS.recipeTitle}
              onChangeText={(value) => update('title', value)}
              placeholder="Ex.: Bolsa de crochê para o verão"
              value={values.title}
            />
            <SelectField
              action={{ label: 'Adicionar nova categoria', onSelect: () => setDialog('categoria') }}
              label="Categoria (opcional)"
              onChange={(value) => update('categoryId', value)}
              options={[{ label: 'Sem categoria', value: '' }, ...categories.map((category) => ({ label: category.name, value: String(category.id) }))]}
              placeholder="Sem categoria"
              value={values.categoryId}
              variant="field"
            />
            <SelectField
              error={errors.difficulty}
              label="Dificuldade *"
              onChange={(value) => update('difficulty', value)}
              options={RECIPE_DIFFICULTIES.map((difficulty) => ({ label: difficulty, value: difficulty }))}
              placeholder="Selecione a dificuldade"
              value={values.difficulty}
              variant="field"
            />
            <TagPicker onChange={setTagIds} onRequestCreate={() => setDialog('tag')} selectedIds={tagIds} tags={tags} />
            <TextField
              help={`${values.description.length}/${FIELD_LIMITS.recipeDescription}`}
              label="Descrição (opcional)"
              maxLength={FIELD_LIMITS.recipeDescription}
              multiline
              onChangeText={(value) => update('description', value)}
              placeholder="Descreva o resultado, os detalhes e o que torna esta receita especial."
              style={{ minHeight: 140, paddingTop: 12, textAlignVertical: 'top' }}
              value={values.description}
            />
          </View>

          <CoverPicker disabled={saving} file={image} onChange={setImage} onRemovedChange={setRemoveImage} recipeId={recipeId} removed={removeImage} />
          <RecipeMaterialsEditor items={materials} onChange={data.setMaterials} />
          <RecipeContentEditor content={content} onChange={data.setContent} />
        </View>
      </Screen>

      <View style={[styles.footer, { backgroundColor: colors.bgPage, borderColor: colors.borderCard, paddingBottom: insets.bottom + spacing.sm }]}>
        <Button label={recipeId === null ? 'Criar receita' : 'Salvar alterações'} loading={saving} onPress={() => void submit()} />
      </View>

      <CreateOptionDialog
        label="categoria"
        masculine={false}
        maxLength={FIELD_LIMITS.categoryName}
        onClose={() => setDialog(null)}
        onSave={async (name) => update('categoryId', String((await data.addCategory(name)).id))}
        open={dialog === 'categoria'}
      />
      <CreateOptionDialog
        label="tag"
        masculine={false}
        maxLength={FIELD_LIMITS.tagName}
        onClose={() => setDialog(null)}
        onSave={async (name) => {
          const tag = await data.addTag(name);
          setTagIds((current) => (current.includes(tag.id) ? current : [...current, tag.id]));
        }}
        open={dialog === 'tag'}
      />
      <ConfirmDialog
        confirmLabel="Sair sem salvar"
        message="As alterações que ainda não foram salvas serão perdidas."
        onCancel={() => setPendingLeave(null)}
        onConfirm={() => {
          setLeaveAction(pendingLeave);
          setPendingLeave(null);
        }}
        open={pendingLeave !== null}
        title="Sair sem salvar?"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, borderTopWidth: 1 },
});
