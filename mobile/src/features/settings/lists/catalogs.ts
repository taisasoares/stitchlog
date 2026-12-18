import { FolderOpen, Package, Tags, type LucideIcon } from 'lucide-react-native';
import { FIELD_LIMITS } from '@shared/limits';

import { createCategory, deleteCategory, listCategories, reorderCategories, updateCategory } from '../../../services/categoriesApi';
import { createMaterial, deleteMaterial, listMaterials, reorderMaterials, updateMaterial } from '../../../services/materialsApi';
import { createTag, deleteTag, listTags, reorderTags, updateTag } from '../../../services/tagsApi';

export interface CatalogItem {
  id: number;
  name: string;
}

export interface Catalog {
  key: 'categories' | 'tags' | 'materials';
  title: string;
  label: string;
  masculine: boolean;
  maxLength: number;
  icon: LucideIcon;
  emptyText: string;
  deleteWarning: string;
  list: (signal: AbortSignal) => Promise<CatalogItem[]>;
  create: (name: string) => Promise<CatalogItem>;
  update: (id: number, name: string) => Promise<CatalogItem>;
  remove: (id: number) => Promise<void>;
  reorder: (ids: number[]) => Promise<void>;
}

export const CATALOGS: Catalog[] = [
  {
    key: 'categories',
    title: 'Categorias',
    label: 'categoria',
    masculine: false,
    maxLength: FIELD_LIMITS.categoryName,
    icon: FolderOpen,
    emptyText: 'Nenhuma categoria cadastrada.',
    deleteWarning: 'As receitas desta categoria ficarão como “Sem categoria”.',
    list: listCategories,
    create: createCategory,
    update: updateCategory,
    remove: deleteCategory,
    reorder: reorderCategories,
  },
  {
    key: 'tags',
    title: 'Tags',
    label: 'tag',
    masculine: false,
    maxLength: FIELD_LIMITS.tagName,
    icon: Tags,
    emptyText: 'Nenhuma tag cadastrada.',
    deleteWarning: 'A tag será retirada das receitas que a usam. As receitas não são excluídas.',
    list: listTags,
    create: createTag,
    update: updateTag,
    remove: deleteTag,
    reorder: reorderTags,
  },
  {
    key: 'materials',
    title: 'Materiais',
    label: 'material',
    masculine: true,
    maxLength: FIELD_LIMITS.materialName,
    icon: Package,
    emptyText: 'Nenhum material cadastrado.',
    deleteWarning: 'Só é possível excluir um material que não esteja em nenhuma receita.',
    list: listMaterials,
    create: createMaterial,
    update: updateMaterial,
    remove: deleteMaterial,
    reorder: reorderMaterials,
  },
];
