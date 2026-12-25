import os
import statistics
import unittest
from fastapi.testclient import TestClient
from app.main import app, query

@unittest.skipUnless(os.getenv("DATABASE_URL"), "Set DATABASE_URL to a seeded PostgreSQL database")
class DatabaseIntegration(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_counts_and_links(self):
        stats = self.client.get("/api/v1/stats").json()
        self.assertGreater(stats["collected"], stats["advert_links"])
        self.assertLess(stats["properties"], stats["advert_links"])
        self.assertGreater(stats["example"]["advert_count"], 1)
        self.assertEqual(len(stats["example"]["adverts"]), stats["example"]["advert_count"])
        homes = self.client.get("/api/v1/homes").json()["listings"]
        self.assertEqual(len(homes), len({h["property_id"] for h in homes}))
        for home in homes:
            self.assertEqual(home["advert_count"], len(home["adverts"]))

    def test_benchmark_uses_one_price_per_property(self):
        segment = query("""SELECT area, bedrooms, property_type, currency
            FROM comparable_properties GROUP BY area, bedrooms, property_type, currency
            HAVING count(*)>=5 ORDER BY count(*) DESC LIMIT 1""")[0]
        rows = query("""SELECT price_amount FROM comparable_properties WHERE area=%s
            AND bedrooms=%s AND property_type=%s AND currency=%s""",
            tuple(segment[k] for k in ("area","bedrooms","property_type","currency")))
        response = self.client.get("/api/v1/benchmarks", params=segment)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["count"], len(rows))
        self.assertAlmostEqual(data["median"], statistics.median(float(r["price_amount"]) for r in rows))
        self.assertEqual(len({r["property_id"] for r in data["examples"]}),len(data["examples"]))

    def test_insufficient_data_and_endpoints(self):
        r = self.client.get("/api/v1/benchmarks",params={"area":"Unknown area","bedrooms":2,"property_type":"house"})
        self.assertEqual(r.json()["status"],"not_enough_data")
        self.assertIsNone(r.json()["median"])
        for endpoint in ("/health","/api/v1/sources/status","/api/v1/areas?bedrooms=2&property_type=apartment"):
            self.assertEqual(self.client.get(endpoint).status_code,200)

    def test_merged_segment_counts_the_property_once(self):
        group = query("""SELECT area, bedrooms, property_type, currency FROM comparable_properties
            WHERE advert_count>1 LIMIT 1""")[0]
        params = tuple(group[k] for k in ("area","bedrooms","property_type","currency"))
        groups = query("""SELECT price_amount FROM comparable_properties WHERE area=%s
            AND bedrooms=%s AND property_type=%s AND currency=%s""",params)
        adverts = query("""SELECT count(*) AS n FROM adverts WHERE eligible AND area=%s
            AND bedrooms=%s AND property_type=%s AND currency=%s""",params)[0]["n"]
        self.assertGreater(adverts,len(groups))
        result = self.client.get("/api/v1/benchmarks",params=group).json()
        self.assertEqual(result["count"],len(groups))
        if len(groups)>=5:
            self.assertAlmostEqual(result["median"],statistics.median(float(r["price_amount"]) for r in groups))
            self.assertAlmostEqual(result["average"],statistics.mean(float(r["price_amount"]) for r in groups))
