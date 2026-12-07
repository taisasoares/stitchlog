import { Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import { getAuthenticatedUserId } from '../http/auth-user';
import { isPositiveId, parseId } from '../http/ids';
import { FIELD_LIMITS } from '../limits';
import { NamedCatalogController, NamedCatalogUseCases } from '../named-catalog/named-catalog.controller';
import { RecipeMaterialWriteData } from './materials.repository';
import { MaterialsService } from './materials.service';
import { parseRecipeMaterialData } from './recipe-material.validation';

type MaterialsUseCases = NamedCatalogUseCases & Pick<
  MaterialsService,
  'listRecipeMaterials' | 'attachMaterialToRecipe' | 'updateRecipeMaterial' | 'detachMaterialFromRecipe'
>;

export class MaterialsController extends NamedCatalogController<MaterialsUseCases> {
  constructor(service: MaterialsUseCases = new MaterialsService()) {
    super(service, {
      resource: 'material',
      maxNameLength: FIELD_LIMITS.materialName,
      invalidData: () => new AppError(
        'Um nome de material válido é obrigatório.',
        400,
        'INVALID_MATERIAL_DATA',
      ),
    });
  }

  getRecipeMaterials = async (req: Request, res: Response): Promise<void> => {
    const materials = await this.service.listRecipeMaterials(
      parseId(req.params.recipeId, 'recipe'),
      getAuthenticatedUserId(req),
    );
    res.json(materials);
  };

  attachToRecipe = async (req: Request, res: Response): Promise<void> => {
    const { materialId, data } = this.validateAttachInput(req.body);
    const material = await this.service.attachMaterialToRecipe(
      parseId(req.params.recipeId, 'recipe'),
      materialId,
      getAuthenticatedUserId(req),
      data,
    );
    res.status(201).json(material);
  };

  updateRecipeMaterial = async (req: Request, res: Response): Promise<void> => {
    const material = await this.service.updateRecipeMaterial(
      parseId(req.params.recipeId, 'recipe'),
      parseId(req.params.materialId, 'material'),
      getAuthenticatedUserId(req),
      this.validateRecipeMaterialInput(req.body),
    );
    res.json(material);
  };

  detachFromRecipe = async (req: Request, res: Response): Promise<void> => {
    await this.service.detachMaterialFromRecipe(
      parseId(req.params.recipeId, 'recipe'),
      parseId(req.params.materialId, 'material'),
      getAuthenticatedUserId(req),
    );
    res.status(204).send();
  };

  private validateAttachInput(body: unknown): { materialId: number; data: RecipeMaterialWriteData } {
    if (!body || typeof body !== 'object') throw this.invalidRecipeMaterialDataError();
    const { materialId } = body as Record<string, unknown>;
    if (!isPositiveId(materialId)) {
      throw this.invalidRecipeMaterialDataError();
    }
    return { materialId, data: this.validateRecipeMaterialInput(body) };
  }

  private validateRecipeMaterialInput(body: unknown): RecipeMaterialWriteData {
    const data = parseRecipeMaterialData(body);
    if (!data) throw this.invalidRecipeMaterialDataError();
    return data;
  }

  private invalidRecipeMaterialDataError(): AppError {
    return new AppError(
      'Os dados da associação entre receita e material são inválidos.',
      400,
      'INVALID_RECIPE_MATERIAL_DATA',
    );
  }
}
