import wikipediaLinks from '@/data/wikipedia-links.json';

interface WikipediaLinksMap {
  places: Record<string, string>;
  dishes: Record<string, string>;
}

const LINKS = wikipediaLinks as WikipediaLinksMap;

export function getPlaceWikipediaUrl(slug: string): string | null {
  return LINKS.places[slug] ?? null;
}

export function getDishWikipediaUrl(stateCode: string, diet: 'veg' | 'nonveg'): string | null {
  return LINKS.dishes[`${stateCode.toUpperCase()}-${diet}`] ?? null;
}
