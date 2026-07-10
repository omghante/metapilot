"""
ROLLBACKX — Blast Radius Engine.

BFS-based dependency walker that determines the scope of services
affected when a specific service fails. Uses the MetaPilot dependency
graph to compute blast radius and topological recovery order.

When Redis goes down:
  blast_radius = {api, celery_worker, celery_beat, websocket, whatsapp_webhook}
  recovery_order = [redis, celery_beat, websocket, celery_worker, api, whatsapp_webhook]

This tells ops: "Fix Redis FIRST, then restart services in this order."

Adapted from: ROLLBACKX Algorithm (Dependency-Aware Rollback)
Original: Java — rollbackx.core.BlastRadiusComputer (BFS forward walk)
Ported to: Python — for MetaPilot health monitoring

Usage:
    from core.health.blast_radius import BlastRadiusEngine

    engine = BlastRadiusEngine()
    affected = engine.compute({'redis'})
    # → {'api', 'celery_worker', 'celery_beat', 'websocket', 'whatsapp_webhook'}

    recovery = engine.topological_recovery_order(affected | {'redis'})
    # → ['redis', 'celery_beat', 'websocket', 'celery_worker', 'api', 'whatsapp_webhook']
"""

import logging
from collections import defaultdict, deque
from typing import Dict, List, Set

logger = logging.getLogger(__name__)


# ──────────────────────────────────────────────────────
#  MetaPilot Dependency Graph
# ──────────────────────────────────────────────────────

# Forward dependencies: service → [services it DEPENDS ON]
DEPENDENCY_GRAPH: Dict[str, List[str]] = {
    'api': ['redis', 'postgres'],
    'celery_worker': ['redis', 'postgres'],
    'celery_beat': ['redis'],
    'websocket': ['redis'],
    'whatsapp_webhook': ['api', 'redis'],
}


class BlastRadiusEngine:
    """
    BFS-based blast radius computer for service dependency analysis.

    Given a set of failed services, computes all downstream services
    that will be affected. Also computes the correct recovery order
    using reverse topological sort.
    """

    def __init__(self, dependency_graph: Dict[str, List[str]] = None):
        """
        Initialize blast radius engine.

        Args:
            dependency_graph: Custom dependency graph.
                              Defaults to MetaPilot's graph.
        """
        self.forward_deps = dependency_graph or DEPENDENCY_GRAPH

        # Build reverse graph: service → [services that DEPEND ON it]
        self.reverse_deps: Dict[str, List[str]] = defaultdict(list)
        for service, deps in self.forward_deps.items():
            for dep in deps:
                self.reverse_deps[dep].append(service)

    # ──────────────────────────────────────────────
    #  Main API: compute()
    # ──────────────────────────────────────────────

    def compute(self, failed_services: Set[str]) -> Set[str]:
        """
        Compute blast radius — all services affected by failures.

        Uses BFS forward walk on the REVERSE dependency graph.
        If Redis is down, finds all services that depend on Redis
        (directly or transitively).

        Args:
            failed_services: Set of service names that are DOWN.

        Returns:
            Set of all affected service names (excluding the failed ones).
        """
        affected: Set[str] = set()

        for failed in failed_services:
            bfs_result = self._bfs_forward(failed)
            affected.update(bfs_result)

        # Remove the originally failed services from the blast radius
        affected -= failed_services

        logger.info(
            'ROLLBACKX blast radius: %s failed → %s affected',
            failed_services, affected or 'none'
        )

        return affected

    def _bfs_forward(self, start: str) -> Set[str]:
        """
        BFS walk on reverse dependency graph from a failed service.

        Finds all services that transitively depend on `start`.

        Args:
            start: Name of the failed service.

        Returns:
            Set of all services reachable from `start` via reverse deps.
        """
        visited: Set[str] = set()
        queue: deque = deque([start])

        while queue:
            current = queue.popleft()
            if current in visited:
                continue
            visited.add(current)

            # Find services that depend on current
            for dependent in self.reverse_deps.get(current, []):
                if dependent not in visited:
                    queue.append(dependent)

        return visited

    # ──────────────────────────────────────────────
    #  Recovery Order
    # ──────────────────────────────────────────────

    def topological_recovery_order(self, affected: Set[str]) -> List[str]:
        """
        Compute recovery order via reverse topological sort.

        Services with fewer dependencies are recovered first.
        This ensures that when a service starts, all its dependencies
        are already running.

        Args:
            affected: Set of all affected services (including failed).

        Returns:
            List of service names in recovery order (fix first → last).
        """
        if not affected:
            return []

        # Build in-degree map (only for affected services)
        in_degree: Dict[str, int] = {s: 0 for s in affected}

        for service in affected:
            deps = self.forward_deps.get(service, [])
            for dep in deps:
                if dep in affected:
                    in_degree[service] += 1

        # Kahn's algorithm for topological sort
        queue: deque = deque()
        for service, degree in in_degree.items():
            if degree == 0:
                queue.append(service)

        order: List[str] = []
        while queue:
            current = queue.popleft()
            order.append(current)

            # Reduce in-degree for dependents
            for dependent in self.reverse_deps.get(current, []):
                if dependent in in_degree:
                    in_degree[dependent] -= 1
                    if in_degree[dependent] == 0:
                        queue.append(dependent)

        # Add any remaining (cycle detection — shouldn't happen)
        remaining = affected - set(order)
        if remaining:
            logger.warning('ROLLBACKX: Circular dependency detected: %s', remaining)
            order.extend(sorted(remaining))

        return order

    # ──────────────────────────────────────────────
    #  Utilities
    # ──────────────────────────────────────────────

    def get_dependency_graph(self) -> dict:
        """Get the dependency graph as a dict."""
        return {
            'forward': dict(self.forward_deps),
            'reverse': dict(self.reverse_deps),
        }

    def __repr__(self) -> str:
        return (
            f'BlastRadiusEngine(services={len(self.forward_deps)}, '
            f'edges={sum(len(v) for v in self.forward_deps.values())})'
        )
