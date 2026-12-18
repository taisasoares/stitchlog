import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { MAX_RECIPE_IMAGE_SIZE, RECIPE_IMAGE_TYPES } from '@shared/limits';

export interface PickedImage {
  uri: string;
  name: string;
  type: string;
  size: number;
}

const ALLOWED = RECIPE_IMAGE_TYPES as readonly string[];
const ATTEMPTS = [
  { width: 2400, compress: 0.85 },
  { width: 1800, compress: 0.75 },
  { width: 1400, compress: 0.6 },
  { width: 1000, compress: 0.5 },
];

function sizeOf(uri: string): number {
  return new File(uri).size;
}

function nameFor(type: string, original?: string | null): string {
  const extension = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
  const base = (original ?? 'capa').replace(/\.[^.]+$/, '') || 'capa';
  return `${base}.${extension}`;
}

export async function pickCover(): Promise<PickedImage | null | { error: string }> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return { error: 'Permita o acesso às fotos nos Ajustes do iPhone para escolher a capa.' };

  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1, allowsMultipleSelection: false });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;

  try {
    let uri = asset.uri;
    let type = asset.mimeType ?? '';
    let size = asset.fileSize ?? sizeOf(uri);

    if (!ALLOWED.includes(type) || size > MAX_RECIPE_IMAGE_SIZE) {
      for (const attempt of ATTEMPTS) {
        const context = ImageManipulator.manipulate(asset.uri);
        if (asset.width > attempt.width) context.resize({ width: attempt.width });
        const rendered = await context.renderAsync();
        const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: attempt.compress });
        uri = saved.uri;
        type = 'image/jpeg';
        size = sizeOf(uri);
        if (size <= MAX_RECIPE_IMAGE_SIZE) break;
      }
    }

    if (size === 0) return { error: 'O arquivo está vazio.' };
    if (size > MAX_RECIPE_IMAGE_SIZE) return { error: `A imagem deve possuir no máximo ${MAX_RECIPE_IMAGE_SIZE / (1024 * 1024)} MB.` };
    return { uri, name: nameFor(type, asset.fileName), type, size };
  } catch {
    return { error: 'Não foi possível preparar essa imagem. Escolha outra.' };
  }
}
