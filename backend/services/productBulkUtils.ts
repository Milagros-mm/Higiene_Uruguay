export interface BulkProductAssignmentInput {
  categoryId?: string | null;
  subCategoryId?: string | null;
  brandId?: string | null;
  isBulk?: boolean;
}

export interface BulkProductUpdateData {
  categoryId?: string | null;
  subCategoryId?: string | null;
  brandId?: string | null;
  isBulk?: boolean;
}

/**
 * Builds the Prisma update payload for bulk product classification.
 * Only fields explicitly provided (including `null` to clear) are included.
 * When `categoryId` changes and `subCategoryId` is omitted, `subCategoryId` is cleared
 * so products are never left pointing to a subcategory from a different category.
 */
export function buildBulkProductUpdatePayload(
  input: BulkProductAssignmentInput,
): BulkProductUpdateData {
  const data: BulkProductUpdateData = {};

  if (input.categoryId !== undefined) {
    data.categoryId = input.categoryId;
    if (input.subCategoryId === undefined) {
      data.subCategoryId = null;
    }
  }

  if (input.subCategoryId !== undefined) {
    data.subCategoryId = input.subCategoryId;
  }

  if (input.brandId !== undefined) {
    data.brandId = input.brandId;
  }

  if (input.isBulk !== undefined) {
    data.isBulk = input.isBulk;
  }

  return data;
}
