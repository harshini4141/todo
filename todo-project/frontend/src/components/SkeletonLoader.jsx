import React from "react";

export default function SkeletonLoader() {
  return (
    <div className="skeleton-grid" aria-hidden="true">
      <div className="skeleton-card" />
      <div className="skeleton-card" />
      <div className="skeleton-card" />
    </div>
  );
}
