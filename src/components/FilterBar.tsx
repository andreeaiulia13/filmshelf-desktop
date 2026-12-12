import { ALL_CATEGORIES, SORT_OPTIONS, isSortCriterion, type SortCriterion } from '../utils/filters';

interface FilterBarProps {
  categories: string[];
  category: string;
  search: string;
  sortBy: SortCriterion;
  reversed: boolean;
  onCategoryChange: (category: string) => void;
  onSearchChange: (search: string) => void;
  onSortChange: (sortBy: SortCriterion) => void;
  onToggleReverse: () => void;
}

export const FilterBar = ({
  categories,
  category,
  search,
  sortBy,
  reversed,
  onCategoryChange,
  onSearchChange,
  onSortChange,
  onToggleReverse,
}: FilterBarProps) => (
  <section className="filters" aria-label="Filters and sorting">
    <label className="filters__field">
      <span>Search by name</span>
      <input
        type="search"
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder="e.g. Interstellar"
      />
    </label>
    <label className="filters__field">
      <span>Category</span>
      <select value={category} onChange={(event) => onCategoryChange(event.target.value)}>
        <option value={ALL_CATEGORIES}>All</option>
        {categories.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
    </label>
    <label className="filters__field">
      <span>Sort</span>
      <select
        value={sortBy}
        onChange={(event) => {
          if (isSortCriterion(event.target.value)) {
            onSortChange(event.target.value);
          }
        }}
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
    <button
      type="button"
      className="button button--secondary filters__reverse"
      onClick={onToggleReverse}
      aria-pressed={reversed}
    >
      ⇅ Reverse order
    </button>
  </section>
);
