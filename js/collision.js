/**
 * Collision detection & geometric occlusion helpers.
 * Handles circle-vs-AABB resolution, containment clamping, and ray-vs-AABB line-of-sight.
 */
export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function resolveCircleAABB(circle, rect) {
  const closestX = clamp(circle.x, rect.x, rect.x + rect.w);
  const closestY = clamp(circle.y, rect.y, rect.y + rect.h);
  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= circle.r * circle.r) return false;

  const dist = Math.sqrt(distSq);
  if (dist > 0.0001) {
    const overlap = circle.r - dist;
    circle.x += (dx / dist) * overlap;
    circle.y += (dy / dist) * overlap;
  } else {
    // Center is inside the box: push out along nearest edge
    const left = circle.x - rect.x;
    const right = rect.x + rect.w - circle.x;
    const top = circle.y - rect.y;
    const bottom = rect.y + rect.h - circle.y;
    const minEdge = Math.min(left, right, top, bottom);
    if (minEdge === left) circle.x = rect.x - circle.r;
    else if (minEdge === right) circle.x = rect.x + rect.w + circle.r;
    else if (minEdge === top) circle.y = rect.y - circle.r;
    else circle.y = rect.y + rect.h + circle.r;
  }
  return true;
}

export function clampCircleToWorld(circle, width, height) {
  circle.x = clamp(circle.x, circle.r, width - circle.r);
  circle.y = clamp(circle.y, circle.r, height - circle.r);
}

export function circlesOverlap(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const rSum = a.r + b.r;
  return dx * dx + dy * dy <= rSum * rSum;
}

/**
 * Liang–Barsky / slab test: returns true if segment AB intersects rect.
 */
export function segmentIntersectsAABB(ax, ay, bx, by, rect) {
  const dx = bx - ax;
  const dy = by - ay;
  let tMin = 0;
  let tMax = 1;

  const checks = [
    [-dx, ax - rect.x],
    [dx, rect.x + rect.w - ax],
    [-dy, ay - rect.y],
    [dy, rect.y + rect.h - ay],
  ];

  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-8) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > tMax) return false;
        if (r > tMin) tMin = r;
      } else {
        if (r < tMin) return false;
        if (r < tMax) tMax = r;
      }
    }
  }
  return tMin <= tMax;
}

export function isLineOccluded(ax, ay, bx, by, obstacles) {
  for (const obs of obstacles) {
    if (segmentIntersectsAABB(ax, ay, bx, by, obs)) return true;
  }
  return false;
}
