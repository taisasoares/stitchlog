import { NamedItem } from '../named-catalog/named-item';

export class Material extends NamedItem {}

export class RecipeMaterial {
  constructor(
    public readonly id: number,
    public readonly name: string,
    public readonly quantity: number | null,
    public readonly notes: string | null,
    public readonly position: number,
  ) {}
}
