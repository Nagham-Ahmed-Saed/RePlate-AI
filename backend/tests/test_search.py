
import unittest
from types import SimpleNamespace

from app.ai.search import _bfs, _ucs, _astar, run


class SearchAlgorithmsTests(unittest.TestCase):

    def setUp(self):
        # A graph where the shortest path by edges is not
        # the same as the shortest path by distance.
        self.graph = {
            "p1": {"p2": 1, "r1": 10},
            "p2": {"p1": 1, "r1": 1},
            "r1": {"p1": 10, "p2": 1},
        }

        self.locations = {
            "p1": {"latitude": 30.0, "longitude": 31.0},
            "p2": {"latitude": 30.0, "longitude": 31.01},
            "r1": {"latitude": 30.0, "longitude": 31.02},
        }

    def test_bfs_finds_path_with_fewest_edges(self):
        result = _bfs(self.graph, "p1", "r1")

        self.assertEqual(result["path"], ["p1", "r1"])
        self.assertEqual(result["path_cost"], 10)
        self.assertEqual(result["explored_nodes"], 3)

    def test_ucs_finds_lowest_cost_path(self):
        result = _ucs(self.graph, "p1", "r1")

        self.assertEqual(result["path"], ["p1", "p2", "r1"])
        self.assertEqual(result["path_cost"], 2)

    def test_astar_finds_path(self):
        result = _astar(self.graph, self.locations, "p1", "r1")

        self.assertEqual(result["path"], ["p1", "p2", "r1"])
        self.assertAlmostEqual(result["path_cost"], 2, places=2)

        for step in result["steps"]:
            self.assertIn("heuristic", step)
            self.assertIn("total", step)

    def test_run_returns_expected_result_structure(self):
        context = SimpleNamespace(
            locations=self.locations,
            providers=[{"id": 1}, {"id": 2}],
            recipients=[{"id": 1}],
            results={},
        )

        result = run(context)

        self.assertIn("bfs", result)
        self.assertIn("ucs", result)
        self.assertIn("astar", result)
        self.assertIn("bestPath", result)

        for algorithm in ("bfs", "ucs", "astar"):
            item = result[algorithm]

            self.assertIn("path", item)
            self.assertIn("path_cost", item)
            self.assertIn("explored_nodes", item)
            self.assertIn("steps", item)

            self.assertIsInstance(item["path"], list)
            self.assertIsInstance(item["explored_nodes"], int)
            self.assertIsInstance(item["steps"], list)

    def test_run_returns_none_without_valid_provider_or_recipient(self):
        context = SimpleNamespace(
            locations={},
            providers=[],
            recipients=[],
            results={},
        )

        self.assertIsNone(run(context))


if __name__ == "__main__":
    unittest.main()
