interface CategoryBadgeProps {
  category: string;
}

export const CategoryBadge = ({ category }: CategoryBadgeProps) => (
  <span className={`badge badge--${category.toLowerCase()}`}>{category}</span>
);
