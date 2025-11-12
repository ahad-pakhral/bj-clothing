
import type { SelectOption, OptionType } from '@/types';
import { placeholderCategoriesData, placeholderCollectionsData, placeholderDropsData } from '@/lib/placeholder-data';

// --- MOCK SERVICE ---
// This service uses placeholder data and does not connect to a database.
// It is largely superseded by the individual entity services but kept for structural reference.

export async function getOptions(optionType: OptionType): Promise<SelectOption[]> {
  console.log(`[MOCK] Getting options for: ${optionType}`);
  let data: { id: string; name: string }[] = [];

  switch (optionType) {
    case 'productCategories':
      data = placeholderCategoriesData;
      break;
    case 'productCollections':
      data = placeholderCollectionsData;
      break;
    case 'productDrops':
      data = placeholderDropsData;
      break;
    default:
      return Promise.resolve([]);
  }

  const options = data.map(item => ({ id: item.id, name: item.name }));
  return Promise.resolve(options);
}

export async function addOption(optionType: OptionType, name: string): Promise<SelectOption> {
    if (!name || name.trim() === '') {
        throw new Error('Option name cannot be empty.');
    }
    console.log(`[MOCK] Adding option to ${optionType} with name: ${name}`);

    const newOption: SelectOption = {
        id: `mock_${optionType}_${Date.now()}`,
        name: name.trim(),
    };
    // This mock function does not persist the data.
    console.log("New option (not persisted):", newOption);

    return Promise.resolve(newOption);
}
