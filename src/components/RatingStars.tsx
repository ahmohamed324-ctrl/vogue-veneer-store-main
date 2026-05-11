import { Star, StarHalf } from "lucide-react";

export function RatingStars({
  value,
  count,
  size = 14,
}: {
  value: number;
  count?: number;
  size?: number;
}) {
  const full = Math.floor(value);
  const half = value - full >= 0.5;
  return (
    <div className="flex items-center gap-1">
      <div className="flex" aria-label={`Rated ${value} out of 5`}>
        {Array.from({ length: 5 }).map((_, i) => {
          if (i < full)
            return (
              <Star
                key={i}
                className="fill-rating text-rating"
                style={{ width: size, height: size }}
              />
            );
          if (i === full && half)
            return (
              <StarHalf
                key={i}
                className="fill-rating text-rating"
                style={{ width: size, height: size }}
              />
            );
          return <Star key={i} className="text-rating/40" style={{ width: size, height: size }} />;
        })}
      </div>
      {count !== undefined && <span className="text-xs text-muted-foreground">({count})</span>}
    </div>
  );
}
