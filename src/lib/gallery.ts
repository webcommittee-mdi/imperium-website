// The Gallery tabs, in the order they are written in pages.json.
import { pages } from './content';

export const categories = Object.entries(pages.gallery.categories as Record<string, string>);
