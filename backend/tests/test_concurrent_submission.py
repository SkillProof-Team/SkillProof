"""Real HTTP concurrent save and submission checks across three accounts against SQLite."""

import socket
import threading
import time
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory

import httpx
import uvicorn

from app.config import Settings
from app.main import create_app
from app.role_baselines import DEFAULT_BASELINE_WEIGHT

CONTENT = Path(__file__).resolve().parents[1] / "app" / "content"
PASSWORD = "concurrent-submit-password-2026"


class ConcurrentSubmissionTests(unittest.TestCase):
    def setUp(self):
        directory = Path(self.enterContext(TemporaryDirectory()))
        self.settings = Settings(
            database_path=directory / "concurrent.sqlite3",
            content_dir=CONTENT,
            environment="development",
            cookie_secure=False,
            origin=None,
            allowed_hosts=("127.0.0.1", "localhost"),
        )
        app = create_app(self.settings)
        listener = socket.socket()
        listener.bind(("127.0.0.1", 0))
        server = uvicorn.Server(uvicorn.Config(app, log_level="error", lifespan="on"))
        thread = threading.Thread(target=server.run, kwargs={"sockets": [listener]}, daemon=True)

        def stop():
            server.should_exit = True
            thread.join(5)
            listener.close()
            self.assertFalse(thread.is_alive(), "HTTP server did not stop")

        self.addCleanup(stop)
        thread.start()
        deadline = time.monotonic() + 5
        while not server.started and thread.is_alive() and time.monotonic() < deadline:
            time.sleep(0.01)
        self.assertTrue(server.started, "HTTP server failed to start")
        self.base_url = f"http://127.0.0.1:{listener.getsockname()[1]}"

    def test_three_accounts_save_and_submit_same_role_concurrently(self):
        clients = [
            self.enterContext(httpx.Client(base_url=self.base_url, timeout=10, trust_env=False))
            for _ in range(3)
        ]
        self.assertEqual(clients[0].get("/api/health").json(), {"Status": "ok"})

        accounts = []
        for idx, client in enumerate(clients, start=1):
            reg = client.post(
                "/api/auth/register",
                json={
                    "email": f"concurrent-{idx}@example.com",
                    "name": f"并发测试用户{idx}",
                    "password": PASSWORD,
                },
            )
            self.assertEqual(reg.status_code, 201, reg.text)
            headers = {"X-CSRF-Token": reg.json()["csrfToken"]}
            if idx == 1:
                baseline_res = client.get("/api/roles/backend/population")
                self.assertEqual(baseline_res.status_code, 200, baseline_res.text)
                baseline = baseline_res.json()
                self.assertEqual(baseline["sampleCount"], 0)
                self.assertEqual(baseline["source"], "preset")

            created = client.post("/api/attempts", json={"roleId": "backend"}, headers=headers)
            self.assertEqual(created.status_code, 200, created.text)
            attempt = created.json()
            self.assertEqual(len(attempt["questions"]), 18)

            answers = {}
            for q_idx, question in enumerate(attempt["questions"]):
                opt_ids = [opt["id"] for opt in question["options"]]
                if question["type"] == "multiple":
                    answers[question["id"]] = opt_ids[:2]
                else:
                    answers[question["id"]] = [opt_ids[(q_idx + idx - 1) % len(opt_ids)]]
            accounts.append((idx, client, headers, attempt["id"], answers))

        save_barrier = threading.Barrier(3, timeout=10)
        submit_barrier = threading.Barrier(3, timeout=10)

        def save_and_submit(item):
            idx, client, headers, attempt_id, answers = item
            save_barrier.wait()
            saved = client.put(
                f"/api/attempts/{attempt_id}/answers",
                json={"answers": answers, "expectedVersion": 0},
                headers=headers,
            )
            self.assertEqual(saved.status_code, 200, f"account {idx} save: {saved.text}")
            self.assertEqual(saved.json()["answersVersion"], 1)

            submit_barrier.wait()
            submitted = client.post(f"/api/attempts/{attempt_id}/submit", headers=headers)
            self.assertEqual(submitted.status_code, 200, f"account {idx} submit: {submitted.text}")
            report_summary = submitted.json()
            self.assertEqual(report_summary["id"], attempt_id)
            self.assertEqual(len(report_summary["dimensions"]), 6)

            report = client.get(f"/api/reports/{attempt_id}")
            self.assertEqual(report.status_code, 200, f"account {idx} report: {report.text}")
            self.assertEqual(report.json()["id"], attempt_id)
            self.assertEqual(len(report.json()["dimensions"]), 6)

            review = client.get(f"/api/attempts/{attempt_id}/review")
            self.assertEqual(review.status_code, 200, f"account {idx} review: {review.text}")
            review_questions = review.json()["questions"]
            self.assertEqual(len(review_questions), 18)
            # Verify each question's saved answer matches what was sent
            for q in review_questions:
                qid = q["id"]
                expected = answers[qid]
                actual = q.get("selected", [])
                self.assertEqual(
                    sorted(actual), sorted(expected),
                    f"account {idx} question {qid}: saved {actual} != sent {expected}"
                )
            return report_summary["id"]

        with ThreadPoolExecutor(max_workers=3) as pool:
            report_ids = list(pool.map(save_and_submit, accounts))

        self.assertEqual(len(set(report_ids)), 3)

        after_res = clients[0].get("/api/roles/backend/population")
        self.assertEqual(after_res.status_code, 200, after_res.text)
        after = after_res.json()
        self.assertEqual(after["sampleCount"], 3)
        self.assertEqual(after["source"], "weighted")
        self.assertEqual(after["weight"], DEFAULT_BASELINE_WEIGHT)
