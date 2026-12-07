export interface Material {
  id: number
  name: string
}

export interface RecipeMaterial {
  id: number
  name: string
  quantity: number | null
  notes: string | null
  position: number
}
