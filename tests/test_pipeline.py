"""Stdlib unit and ffmpeg integration tests for ZR_Studio_Automation pipeline."""

from __future__ import annotations

import importlib.util
import io
import json
import os
import shutil
import stat
import subprocess
import sys
import tempfile
import types
import unittest
import urllib.request
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))


def _install_publish_stubs() -> None:
    if "requests" not in sys.modules:
        requests = types.ModuleType("requests")

        class _Resp:
            ok = True
            status_code = 200
            text = ""

            def json(self):
                return {}

        requests.Response = _Resp
        requests.get = lambda *a, **kw: _Resp()
        requests.post = lambda *a, **kw: _Resp()
        requests.put = lambda *a, **kw: _Resp()
        requests.delete = lambda *a, **kw: _Resp()
        sys.modules["requests"] = requests
    if "google.oauth2.credentials" not in sys.modules:
        google = sys.modules.setdefault("google", types.ModuleType("google"))
        oauth2 = sys.modules.setdefault("google.oauth2", types.ModuleType("google.oauth2"))
        creds = types.ModuleType("google.oauth2.credentials")
        creds.Credentials = object
        oauth2.credentials = creds
        google.oauth2 = oauth2
        sys.modules["google.oauth2.credentials"] = creds
    if "googleapiclient.discovery" not in sys.modules:
        gapi = sys.modules.setdefault("googleapiclient", types.ModuleType("googleapiclient"))
        disc = types.ModuleType("googleapiclient.discovery")
        disc.build = lambda *a, **kw: None
        http = types.ModuleType("googleapiclient.http")
        http.MediaFileUpload = object
        gapi.discovery = disc
        gapi.http = http
        sys.modules["googleapiclient.discovery"] = disc
        sys.modules["googleapiclient.http"] = http


_install_publish_stubs()
from tools import build_voiceover, notify_telegram, publish_all, quality_gate  # noqa: E402

MAKE_VO_PATH = ROOT / ".agents" / "skills" / "zr-motion" / "scripts" / "make_voiceover.py"
spec_vo = importlib.util.spec_from_file_location("make_voiceover", MAKE_VO_PATH)
assert spec_vo and spec_vo.loader
make_voiceover = importlib.util.module_from_spec(spec_vo)
spec_vo.loader.exec_module(make_voiceover)

RENDER_VIDEO_PATH = ROOT / ".agents" / "skills" / "zr-animation" / "scripts" / "render_video.py"
spec_rv = importlib.util.spec_from_file_location("render_video", RENDER_VIDEO_PATH)
assert spec_rv and spec_rv.loader
render_video = importlib.util.module_from_spec(spec_rv)
spec_rv.loader.exec_module(render_video)


class PublishAllTests(unittest.TestCase):
    def test_default_gh_staging_repo_is_zr_reels_staging(self):
        src = (ROOT / "tools" / "publish_all.py").read_text(encoding="utf-8")
        self.assertIn('"zamallrock/zr-reels-staging"', src)
        self.assertNotIn('"zamallrock/reels-staging"', src)

    def test_publish_instagram_resumable_without_r2(self):
        class _Resp:
            def __init__(self, payload=None):
                self.ok = True
                self.status_code = 200
                self.text = ""
                self._payload = payload or {}

            def json(self):
                return self._payload

        def _run_case(cover_url):
            posts = []
            gets = []

            def fake_post(url, headers=None, data=None, json=None, timeout=60):
                posts.append((url, dict(headers or {}), data))
                if url.endswith("/media"):
                    return _Resp({"id": "cid-1", "uri": "https://rupload.facebook.com/ig-api-upload/v21.0/cid-1"})
                if "rupload.facebook.com" in url:
                    return _Resp({"success": True})
                if url.endswith("/media_publish"):
                    return _Resp({"id": "mid-1"})
                raise AssertionError(f"Unexpected POST URL: {url}")

            def fake_get(url, params=None, timeout=30):
                gets.append((url, dict(params or {})))
                if url.endswith("/cid-1"):
                    return _Resp({"status_code": "FINISHED"})
                if url.endswith("/mid-1"):
                    return _Resp({"permalink": "https://www.instagram.com/reel/test123/"})
                raise AssertionError(f"Unexpected GET URL: {url}")

            with tempfile.TemporaryDirectory() as td:
                vid = Path(td) / "final.mp4"
                vid.write_bytes(b"fake-mp4-bytes")
                with (
                    mock.patch.dict(os.environ, {"META_ACCESS_TOKEN": "meta-tok-test"}, clear=False),
                    mock.patch.object(publish_all.requests, "post", side_effect=fake_post),
                    mock.patch.object(publish_all.requests, "get", side_effect=fake_get),
                ):
                    result = publish_all.publish_instagram(
                        vid, "Caption uji", cover_url=cover_url, ig_id="17841400000000000"
                    )
            return result, posts, gets

        cover = "https://raw.githubusercontent.com/zamallrock/zr-reels-staging/main/staging/test.jpg"
        res_cov, posts_cov, _ = _run_case(cover)
        self.assertEqual(posts_cov[0][2]["upload_type"], "resumable")
        self.assertEqual(posts_cov[0][2]["cover_url"], cover)
        self.assertNotIn("thumb_offset", posts_cov[0][2])
        self.assertIn("rupload.facebook.com", posts_cov[1][0])
        self.assertTrue(posts_cov[2][0].endswith("/media_publish"))
        self.assertIn("(+ cover)", res_cov)

        res_no_cov, posts_no_cov, _ = _run_case(None)
        self.assertEqual(posts_no_cov[0][2]["upload_type"], "resumable")
        self.assertEqual(posts_no_cov[0][2]["thumb_offset"], "100")
        self.assertNotIn("cover_url", posts_no_cov[0][2])
        self.assertNotIn("(+ cover)", res_no_cov)

        for rel in ("tools/publish_all.py", "requirements.txt", ".env.example"):
            text = (ROOT / rel).read_text(encoding="utf-8")
            self.assertNotIn("boto3", text, f"unexpected boto3 in {rel}")
            self.assertNotIn("R2_", text, f"unexpected R2_ in {rel}")

    def test_tiktok_chunk_plan_single_and_multi(self):
        mb = 1024 * 1024
        self.assertEqual(publish_all._plan_tiktok_chunks(40 * mb), [(0, 40 * mb - 1)])
        self.assertEqual(publish_all._plan_tiktok_chunks(64 * mb), [(0, 64 * mb - 1)])

        for size_mb in (70, 150):
            total = size_mb * mb
            chunks = publish_all._plan_tiktok_chunks(total)
            self.assertGreaterEqual(len(chunks), 2)
            self.assertEqual(chunks[0][0], 0)
            self.assertEqual(chunks[-1][1], total - 1)
            for i, (s, e) in enumerate(chunks):
                clen = e - s + 1
                self.assertGreaterEqual(clen, 5 * mb)
                self.assertLessEqual(clen, 64 * mb)
                if i > 0:
                    self.assertEqual(s, chunks[i - 1][1] + 1)

    def test_tiktok_chunked_upload_sends_contiguous_ranges(self):
        mb = 1024 * 1024
        fake_size = 70 * mb
        ranges: list[str] = []
        lengths: list[int] = []
        init_payloads: list[dict] = []

        class _Resp:
            def __init__(self, payload=None):
                self.ok = True
                self.status_code = 200
                self.text = ""
                self._payload = payload or {}

            def json(self):
                return self._payload

        def fake_post(url, headers=None, json=None, data=None, timeout=60):
            init_payloads.append(json or {})
            return _Resp({"data": {"upload_url": "https://example.invalid/up", "publish_id": "pub-1"}})

        def fake_put(url, headers=None, data=None, timeout=180):
            ranges.append(headers["Content-Range"])
            lengths.append(int(headers["Content-Length"]))
            return _Resp({})

        class _FakeStat:
            st_size = fake_size

        class _FakePath:
            def stat(self):
                return _FakeStat()

            def __fspath__(self):
                return "/tmp/fake.mp4"

        class _FakeFile:
            def __enter__(self):
                return self

            def __exit__(self, *args):
                return False

            def seek(self, pos):
                self.pos = pos

            def read(self, n):
                return b"x" * 4  # lightweight stub payload

        with (
            mock.patch.dict(os.environ, {"TIKTOK_ACCESS_TOKEN": "tok-test", "TIKTOK_PUBLISH_MODE": "inbox"}, clear=False),
            mock.patch.object(publish_all.requests, "post", side_effect=fake_post),
            mock.patch.object(publish_all.requests, "put", side_effect=fake_put),
            mock.patch("builtins.open", return_value=_FakeFile()),
        ):
            res = publish_all.publish_tiktok(_FakePath(), "Test caption")

        self.assertIn("pub-1", res)
        self.assertEqual(init_payloads[0]["source_info"]["total_chunk_count"], 2)
        self.assertEqual(init_payloads[0]["source_info"]["chunk_size"], 32 * mb)
        self.assertEqual(
            ranges,
            [
                f"bytes 0-{32 * mb - 1}/{fake_size}",
                f"bytes {32 * mb}-{fake_size - 1}/{fake_size}",
            ],
        )
        self.assertEqual(sum(lengths), fake_size)

    def test_tiktok_refresh_token_persists_0600_without_printing_value(self):
        secret_new = "rt_rotated_SUPERSECRET_999"
        with tempfile.TemporaryDirectory() as td:
            fake_root = Path(td)
            stderr_buf = io.StringIO()
            stdout_buf = io.StringIO()

            class _Resp:
                ok = True
                status_code = 200
                text = ""

                def json(self):
                    return {"access_token": "at_new_123", "refresh_token": secret_new}

            with (
                mock.patch.object(publish_all, "ROOT", fake_root),
                mock.patch.dict(
                    os.environ,
                    {
                        "TIKTOK_REFRESH_TOKEN": "rt_old_111",
                        "TIKTOK_CLIENT_KEY": "ck",
                        "TIKTOK_CLIENT_SECRET": "cs",
                    },
                    clear=False,
                ),
                mock.patch.object(publish_all.requests, "post", return_value=_Resp()),
                mock.patch("sys.stderr", stderr_buf),
                mock.patch("sys.stdout", stdout_buf),
            ):
                tok = publish_all.get_tiktok_access_token()
                self.assertEqual(tok, "at_new_123")
                tok_file = fake_root / "out" / ".tiktok_refresh_token"
                self.assertTrue(tok_file.is_file())
                self.assertEqual(tok_file.read_text(encoding="utf-8").strip(), secret_new)
                if os.name == "posix":
                    self.assertEqual(stat.S_IMODE(tok_file.stat().st_mode), 0o600)
                self.assertEqual(publish_all._load_tiktok_refresh_token(), secret_new)
                self.assertNotIn(secret_new, stderr_buf.getvalue())
                self.assertNotIn(secret_new, stdout_buf.getvalue())

    def test_append_history_atomic_and_deduplicates(self):
        with tempfile.TemporaryDirectory() as td:
            hpath = Path(td) / "history.json"
            ep = {"date": "2026-12-29", "topic": "Topik Uji"}
            qc = {"duration_sec": 30.5}
            publish_all.append_history(
                hpath,
                "motion",
                ep,
                qc,
                {"youtube": {"ok": True, "detail": "url1"}, "instagram": {"ok": True, "skipped": True, "detail": "skip"}},
            )
            publish_all.append_history(
                hpath,
                "motion",
                ep,
                qc,
                {"youtube": {"ok": True, "skipped": True, "detail": "skip"}, "instagram": {"ok": True, "detail": "url2"}},
            )
            data = json.loads(hpath.read_text(encoding="utf-8"))
            self.assertEqual(len(data["episodes"]), 1)
            pub = data["episodes"][0]["publish"]
            self.assertEqual(pub["youtube"]["detail"], "url1")
            self.assertEqual(pub["instagram"]["detail"], "url2")
            leftovers = [p.name for p in Path(td).iterdir() if ".tmp." in p.name]
            self.assertEqual(leftovers, [])

    def test_append_history_persists_cta_style(self):
        with tempfile.TemporaryDirectory() as td:
            hpath = Path(td) / "history.json"
            publish_all.append_history(
                hpath,
                "motion",
                {"date": "2026-12-30", "topic": "Rotasi CTA", "outro": {"cta_style": "comment_trigger"}},
                {"duration_sec": 35.0},
                {"youtube": {"ok": True, "detail": "url1"}},
            )
            data = json.loads(hpath.read_text(encoding="utf-8"))
            self.assertEqual(data["episodes"][0]["cta_style"], "comment_trigger")

            publish_all.append_history(
                hpath,
                "animation",
                {"date": "2026-12-30", "topic": "Rotasi Animasi", "cta_style": "share_friend"},
                {"duration_sec": 30.0},
                {"youtube": {"ok": True, "detail": "url2"}},
            )
            data = json.loads(hpath.read_text(encoding="utf-8"))
            self.assertEqual(data["episodes"][1]["cta_style"], "share_friend")

            # Merging an existing episode updates cta_style cleanly
            publish_all.append_history(
                hpath,
                "motion",
                {"date": "2026-12-30", "topic": "Rotasi CTA", "outro": {"cta_style": "next_episode"}},
                {"duration_sec": 35.5},
                {"instagram": {"ok": True, "detail": "url3"}},
            )
            data = json.loads(hpath.read_text(encoding="utf-8"))
            self.assertEqual(len(data["episodes"]), 2)
            self.assertEqual(data["episodes"][0]["cta_style"], "next_episode")

    def test_youtube_metadata_limit(self):
        long_title = "Judul sangat panjang sekali tentang AI Agent dan automasi workflow cloud modern harian yang keren banget #Shorts #AI #Tech #Automation #Extra"
        title, desc, tags = publish_all.build_youtube_metadata(
            {"youtube_title": long_title, "youtube_description": "Deskripsi #AI", "youtube_tags": ["agent", "ai"]}
        )
        self.assertLessEqual(len(title), 98)
        self.assertIn("#Shorts", title)
        self.assertIn("agent", tags)
        self.assertEqual(desc, "Deskripsi #AI")

    def test_publish_all_dry_run_cli_stdlib_only(self):
        with tempfile.TemporaryDirectory() as td:
            td_p = Path(td)
            ep = td_p / "ep.json"
            vid = td_p / "v.mp4"
            thumb = td_p / "t.jpg"
            hist = td_p / "history.json"
            ep.write_text(json.dumps({"date": "2026-12-29", "topic": "Dry Run Stdlib", "captions": {}}), encoding="utf-8")
            vid.write_bytes(b"mp4")
            thumb.write_bytes(b"jpg")
            env = dict(os.environ)
            env["DRY_RUN"] = "true"
            proc = subprocess.run(
                [
                    sys.executable,
                    str(ROOT / "tools" / "publish_all.py"),
                    "--mode", "motion",
                    "--episode", str(ep),
                    "--video", str(vid),
                    "--thumbnail", str(thumb),
                    "--history", str(hist),
                    "--no-notify",
                ],
                env=env,
                capture_output=True,
                text=True,
                check=True,
            )
            rep = json.loads(proc.stdout)
            self.assertTrue(rep["dry_run"])
            self.assertEqual(rep["publish"]["youtube"]["detail"], "DRY_RUN_OK (+ thumbnail)")
            self.assertEqual(rep["publish"]["instagram"]["detail"], "DRY_RUN_OK (+ thumbnail)")
            self.assertEqual(rep["publish"]["facebook"]["detail"], "DRY_RUN_OK (+ thumbnail)")
            self.assertEqual(rep["publish"]["tiktok"]["detail"], "DRY_RUN_OK")
            self.assertEqual(rep["publish"]["threads"]["detail"], "DRY_RUN_OK")
            self.assertFalse(hist.exists())
            out_rep = ROOT / "out" / "motion" / "publish_report.json"
            if out_rep.exists():
                out_rep.unlink()

    def test_truncate_threads_caption_respects_500_char_limit(self):
        short = "Halo dunia #AI"
        self.assertEqual(publish_all._truncate_threads_caption(short, 500), short)
        long_text = ("AI Agent modern membuat kerja harian jauh lebih ringkas dan cepat " * 12).strip()
        self.assertGreater(len(long_text), 500)
        trimmed = publish_all._truncate_threads_caption(long_text, 500)
        self.assertLessEqual(len(trimmed), 500)
        self.assertTrue(trimmed.endswith("..."))

    def test_zernio_resolve_upload_and_publish_tiktok_and_threads(self):
        class _Resp:
            def __init__(self, payload=None, ok=True, status_code=200):
                self.ok = ok
                self.status_code = status_code
                self.text = json.dumps(payload or {})
                self._payload = payload or {}

            def json(self):
                return self._payload

        posts_sent = []
        puts_sent = []
        poll_count = {"n": 0}

        def fake_get(url, headers=None, timeout=30):
            if url.endswith("/accounts"):
                return _Resp({
                    "accounts": [
                        {"_id": "tt_acc_1", "platform": "tiktok", "isActive": True},
                        {"_id": "th_acc_2", "platform": "threads", "isActive": True},
                        {"_id": "inactive_tt", "platform": "tiktok", "isActive": False},
                    ]
                })
            if "/posts/post_th_async" in url:
                poll_count["n"] += 1
                if poll_count["n"] == 1:
                    return _Resp({"post": {"_id": "post_th_async", "status": "processing", "platforms": []}})
                return _Resp({
                    "post": {
                        "_id": "post_th_async",
                        "status": "published",
                        "platforms": [
                            {
                                "platform": "threads",
                                "status": "published",
                                "platformPostUrl": "https://www.threads.com/@zamallrock/post/abc123",
                            }
                        ],
                    }
                })
            raise AssertionError(f"Unexpected GET: {url}")

        def fake_post(url, headers=None, json=None, data=None, timeout=90):
            if url.endswith("/media/presign"):
                return _Resp({
                    "uploadUrl": "https://storage.example.invalid/put-here",
                    "publicUrl": "https://media.zernio.com/temp/test.mp4",
                })
            if url.endswith("/posts"):
                posts_sent.append(json)
                plat = json["platforms"][0]["platform"]
                if plat == "tiktok":
                    return _Resp(
                        {
                            "post": {
                                "_id": "post_tt_1",
                                "status": "published",
                                "platforms": [
                                    {
                                        "platform": "tiktok",
                                        "status": "published",
                                        "platformPostUrl": "https://www.tiktok.com/@zamallrock/video/12345",
                                    }
                                ],
                            }
                        },
                        status_code=201,
                    )
                return _Resp({"post": {"_id": "post_th_async", "status": "processing", "platforms": []}}, status_code=202)
            raise AssertionError(f"Unexpected POST: {url}")

        def fake_put(url, headers=None, data=None, timeout=300):
            puts_sent.append((url, dict(headers or {})))
            return _Resp({}, status_code=200)

        with tempfile.TemporaryDirectory() as td:
            vid = Path(td) / "final.mp4"
            vid.write_bytes(b"mp4-binary-test")
            with (
                mock.patch.dict(os.environ, {"ZERNIO_TIKTOK_ACCOUNT_ID": "", "ZERNIO_THREADS_ACCOUNT_ID": ""}, clear=False),
                mock.patch.object(publish_all.requests, "get", side_effect=fake_get),
                mock.patch.object(publish_all.requests, "post", side_effect=fake_post),
                mock.patch.object(publish_all.requests, "put", side_effect=fake_put),
                mock.patch.object(publish_all.time, "sleep", return_value=None),
            ):
                accs = publish_all.resolve_zernio_accounts("sk_test_key")
                self.assertEqual(accs, {"tiktok": "tt_acc_1", "threads": "th_acc_2"})

                pub_url = publish_all.upload_zernio_media(vid, "sk_test_key")
                self.assertEqual(pub_url, "https://media.zernio.com/temp/test.mp4")
                self.assertEqual(len(puts_sent), 1)
                self.assertNotIn("Authorization", puts_sent[0][1])

                tt_url = publish_all.publish_zernio_platform("tiktok", accs["tiktok"], pub_url, "Caption TikTok #AI", "sk_test_key")
                self.assertEqual(tt_url, "https://www.tiktok.com/@zamallrock/video/12345")
                tt_spec = posts_sent[0]["platforms"][0]["platformSpecificData"]
                self.assertEqual(tt_spec["privacyLevel"], "PUBLIC_TO_EVERYONE")
                self.assertTrue(tt_spec["contentPreviewConfirmed"])
                self.assertTrue(tt_spec["expressConsentGiven"])

                long_th = ("Caption Threads panjang sekali " * 25).strip()
                th_url = publish_all.publish_zernio_platform("threads", accs["threads"], pub_url, long_th, "sk_test_key")
                self.assertEqual(th_url, "https://www.threads.com/@zamallrock/post/abc123")
                self.assertLessEqual(len(posts_sent[1]["content"]), 500)
                self.assertEqual(poll_count["n"], 2)

    def test_format_report_includes_threads_and_env_example_has_zernio(self):
        rep_txt = notify_telegram.format_report({
            "mode": "motion",
            "dry_run": False,
            "topic": "Topik Zernio",
            "publish": {
                "youtube": {"ok": True, "detail": "https://youtube.com/shorts/1"},
                "instagram": {"ok": True, "detail": "https://www.instagram.com/reel/1/"},
                "facebook": {"ok": True, "skipped": True, "detail": "skip"},
                "tiktok": {"ok": True, "detail": "https://www.tiktok.com/@zamallrock/video/1"},
                "threads": {"ok": True, "detail": "https://www.threads.com/@zamallrock/post/1"},
            },
        })
        self.assertIn("<b>TIKTOK:</b>", rep_txt)
        self.assertIn("<b>THREADS:</b>", rep_txt)
        env_ex = (ROOT / ".env.example").read_text(encoding="utf-8")
        self.assertIn("ZERNIO_API_KEY=", env_ex)


class MakeVoiceoverTests(unittest.TestCase):
    def test_collect_keys_orders_and_dedupes(self):
        with mock.patch.dict(
            os.environ,
            {
                "GEMINI_API_KEY": "k1",
                "GEMINI_API_KEY_1": "k1",
                "GEMINI_API_KEY_2": "k2",
                "GEMINI_API_KEY_10": "k10",
                "GEMINI_API_KEYS": "k2,k3",
            },
            clear=True,
        ):
            keys = make_voiceover.collect_keys({"GEMINI_API_KEY_3": "k3_env"})
        self.assertEqual(keys, ["k1", "k2", "k3_env", "k10", "k3"])

    def test_env_overrides_dotenv_for_voice_and_model(self):
        src = MAKE_VO_PATH.read_text(encoding="utf-8")
        self.assertIn('os.environ.get("VO_VOICE") or env_vars.get("VO_VOICE")', src)
        self.assertIn('os.environ.get("VO_MODEL") or env_vars.get("VO_MODEL")', src)

    def test_extract_gemini_keys_supports_aiza_and_aq_prefixes(self):
        aiza_key = "AIza" + "AbCdEfGhIjKlMnOpQrStUvWxYz01234567"
        aq_key = "AQ." + "Ab8RN6L_testKey-0123456789abcdefghijklm.op"
        short_invalid = "AIza12345 AQ.short"
        msg = f"coba key {aiza_key} atau {aq_key} dan abaikan {short_invalid}"
        self.assertEqual(build_voiceover.extract_gemini_keys_from_text(msg), [aiza_key, aq_key])

    def test_sentence_first_dp_aligns_short_sentence_without_drift(self):
        script = (
            "Capek nulis prompt panjang yang sama setiap kali buka chat baru? "
            "Di sinilah Agent Skills bikin kerja AI jauh lebih praktis. "
            "Konsepnya sederhana. "
            "Aturan kerja, contoh referensi, dan skrip pendukung disimpan rapi dalam satu folder skill modular. "
            "Saat kamu kasih tugas tertentu, AI Agent cuma membaca file skill yang memang relevan saja. "
            "Konteks chat tetap ringan dan fokus, nggak penuh aturan yang lagi nggak dipakai. "
            "Hasilnya, alur kerja jadi konsisten di setiap proyek, dari penulisan kode sampai pengecekan kualitas. "
            "Sekali bikin foldernya, AI Agent kamu siap pakai ulang kapan saja, tanpa perlu dijelaskan ulang dari nol."
        )
        segs = [
            (0.000, 3.248),
            (3.728, 7.152),
            (7.657, 8.538),
            (8.854, 14.914),
            (15.304, 19.978),
            (20.491, 23.859),
            (24.382, 27.073),
            (27.470, 29.862),
            (30.263, 36.080),
        ]
        clauses = build_voiceover._split_clauses(script.split())
        pairs = build_voiceover._assign_clauses_to_segments(clauses, segs)
        self.assertEqual(len(pairs), 9)
        self.assertEqual(" ".join(pairs[2][0]), "Konsepnya sederhana.")
        self.assertTrue(" ".join(pairs[3][0]).startswith("Aturan kerja,"))
        self.assertTrue(" ".join(pairs[4][0]).startswith("Saat kamu kasih tugas"))
        self.assertTrue(" ".join(pairs[5][0]).startswith("Konteks chat tetap"))
        self.assertTrue(" ".join(pairs[6][0]).startswith("Hasilnya,"))
        self.assertTrue(" ".join(pairs[7][0]).startswith("dari penulisan kode"))
        self.assertTrue(" ".join(pairs[8][0]).startswith("Sekali bikin foldernya,"))

    def test_reconcile_aligned_segments_preserves_exact_script_tokens(self):
        script = "Konteks chat tetap ringan, nggak penuh aturan AI."
        words = script.split()
        segs = [(0.0, 2.0), (2.4, 4.5)]
        raw_asr = [
            {"index": 0, "text": "Konteks chat tetap ringan"},
            {"index": 1, "text": "enggak penuh aturan EI"},
        ]
        rec = build_voiceover._reconcile_aligned_segments(words, raw_asr, segs)
        self.assertIsNotNone(rec)
        assert rec is not None
        self.assertEqual([w for ws, _ in rec for w in ws], words)
        self.assertEqual(rec[0][0], ["Konteks", "chat", "tetap", "ringan,"])
        self.assertEqual(rec[1][0], ["nggak", "penuh", "aturan", "AI."])

    def test_caption_lines_never_cross_sentence_or_silence_and_avoid_orphans(self):
        timings = [
            ("Capek", 0.0, 0.3),
            ("nulis", 0.3, 0.6),
            ("prompt", 0.6, 0.9),
            ("panjang", 0.9, 1.3),
            ("tiap", 1.3, 1.6),
            ("hari?", 1.6, 1.9),
            # 0.5s pause between sentence 1 and sentence 2
            ("Konsepnya", 2.4, 2.8),
            ("sederhana.", 2.8, 3.2),
        ]
        lines = build_voiceover.build_caption_lines_from_timings(timings, 3.5, fps=30)
        texts = [" ".join(t["text"] for t in ln["tokens"]) for ln in lines]
        # 6-word sentence splits without leaving 1-word orphan "hari?", and never merges with "Konsepnya"
        self.assertTrue(all(len(ln["tokens"]) >= 2 for ln in lines), f"orphan line found: {texts}")
        self.assertEqual(texts[-1], "Konsepnya sederhana.")
        self.assertGreater(lines[-1]["startFrame"], lines[-2]["endFrame"])

        # SceneCaptions.tsx must not fall back to last line during pauses
        sc_src = (ROOT / "zr_engine" / "src" / "shared" / "SceneCaptions.tsx").read_text(encoding="utf-8")
        self.assertNotIn("frame < lines[0].startFrame\n        ? lines[0]\n        : lines[lines.length - 1]", sc_src)
        self.assertIn("isTrailingHold", sc_src)

    def test_detect_voice_synced_outro_variants_and_fallbacks(self):
        base = [
            ("Capek", 0.0, 0.4),
            ("nulis", 0.4, 0.8),
            ("prompt", 0.8, 1.3),
            ("panjang", 1.3, 1.8),
            ("setiap", 1.8, 2.3),
            ("hari?", 2.3, 2.8),
            ("Skill", 3.2, 3.6),
            ("bikin", 3.6, 4.0),
            ("workflow", 4.0, 4.6),
            ("AI", 4.6, 5.0),
            ("jauh", 5.0, 5.5),
            ("lebih", 5.5, 6.0),
            ("rapi.", 6.0, 6.8),
        ]
        for cta_line in (
            [("Simpan", 7.3, 7.8), ("dulu", 7.8, 8.2), ("dan", 8.2, 8.5), ("follow", 8.5, 9.0), ("@zamallrock!", 9.0, 9.8)],
            [("Menurut", 7.3, 7.8), ("kamu", 7.8, 8.2), ("cocok", 8.2, 8.7), ("nggak?", 8.7, 9.2), ("Komen!", 9.3, 9.8)],
            [("Bagikan", 7.3, 7.8), ("ke", 7.8, 8.1), ("teman", 8.1, 8.6), ("developer", 8.6, 9.3), ("kamu.", 9.3, 9.8)],
            [("Follow", 7.3, 7.8), ("buat", 7.8, 8.2), ("trik", 8.2, 8.6), ("berikutnya.", 8.6, 9.8)],
        ):
            timings = base + cta_line
            plan = build_voiceover.detect_voice_synced_outro(timings, 10.0, {"enabled": True})
            self.assertEqual(plan["mode"], "voice_synced")
            self.assertAlmostEqual(plan["cta_start_sec"], 7.3, places=2)
            self.assertAlmostEqual(plan["tail_sec"], 0.85, places=2)

        # Short 2-sentence CTA merge ("Pakai ini? Simpan sekarang.")
        short_merge = base + [
            ("Mau", 7.2, 7.6),
            ("coba?", 7.6, 8.1),
            ("Simpan", 8.6, 9.1),
            ("sekarang!", 9.1, 9.8),
        ]
        merged_plan = build_voiceover.detect_voice_synced_outro(short_merge, 10.0, {"enabled": True})
        self.assertEqual(merged_plan["mode"], "voice_synced")
        self.assertAlmostEqual(merged_plan["cta_start_sec"], 7.2, places=2)

        # Non-CTA closing sentence falls back to trailing outro in auto mode
        non_cta = base + [
            ("Semua", 7.3, 7.8),
            ("proses", 7.8, 8.4),
            ("berjalan", 8.4, 9.0),
            ("otomatis.", 9.0, 9.8),
        ]
        self.assertEqual(build_voiceover.detect_voice_synced_outro(non_cta, 10.0, {"enabled": True})["mode"], "trailing")

        # Explicit voice_synced=True accepts short non-keyword closing sentence
        self.assertEqual(
            build_voiceover.detect_voice_synced_outro(non_cta, 10.0, {"enabled": True, "voice_synced": True})["mode"],
            "voice_synced",
        )

        # Explicit voice_synced=False forces trailing; enabled=False disables
        self.assertEqual(
            build_voiceover.detect_voice_synced_outro(base + [("Simpan", 7.3, 7.8), ("sekarang!", 7.8, 9.8)], 10.0, {"enabled": True, "voice_synced": False})["mode"],
            "trailing",
        )
        self.assertEqual(
            build_voiceover.detect_voice_synced_outro(base, 10.0, {"enabled": False})["mode"],
            "disabled",
        )

        # Short CTA tail_sec clamped cleanly to >= 0.5
        clamped = build_voiceover.detect_voice_synced_outro(
            base + [("Simpan", 7.5, 8.0), ("sekarang!", 8.0, 9.5)],
            10.0,
            {"enabled": True, "tail_sec": 0.1},
        )
        self.assertEqual(clamped["mode"], "voice_synced")
        self.assertEqual(clamped["tail_sec"], 0.5)


class PortabilityTests(unittest.TestCase):
    def test_no_hardcoded_old_android_package_path(self):
        for rel in (
            ".agents/skills/zr-animation/scripts/_cdp_bridge.mjs",
            ".agents/skills/zr-animation/scripts/render_video.py",
        ):
            text = (ROOT / rel).read_text(encoding="utf-8")
            self.assertNotIn("/data/user/0/com.agy/", text, f"hardcoded old path in {rel}")

    def test_find_chrome_bin_respects_env(self):
        with tempfile.NamedTemporaryFile() as tf:
            with mock.patch.dict(os.environ, {"CHROME_PATH": tf.name}):
                self.assertEqual(render_video._find_chrome_bin(), tf.name)

    def test_env_example_documents_staging_and_vo_model(self):
        env_ex = (ROOT / ".env.example").read_text(encoding="utf-8")
        self.assertIn('GH_STAGING_REPO="zamallrock/zr-reels-staging"', env_ex)
        self.assertIn("GH_STAGING_TOKEN=", env_ex)
        self.assertIn("VO_MODEL=", env_ex)

    def test_render_video_shared_assets_single_source_of_truth(self):
        pub_root = (ROOT / "zr_engine" / "public").resolve()
        expected = {
            "fonts/PlusJakartaSans-600.woff2": pub_root / "fonts" / "PlusJakartaSans-600.woff2",
            "fonts/PlusJakartaSans-700.woff2": pub_root / "fonts" / "PlusJakartaSans-700.woff2",
            "fonts/BricolageGrotesque-800.woff2": pub_root / "fonts" / "BricolageGrotesque-800.woff2",
            "badge-zamallrock-glass.png": pub_root / "credit" / "badge-zamallrock-glass.png",
            "credit/badge-zamallrock-glass.png": pub_root / "credit" / "badge-zamallrock-glass.png",
        }
        for rel, target in expected.items():
            resolved = render_video.resolve_shared_asset(rel)
            self.assertTrue(resolved.is_file(), f"missing asset for {rel}: {resolved}")
            self.assertEqual(resolved, target)

        blocked = render_video.resolve_shared_asset("../../.env")
        self.assertEqual(blocked.name, "__blocked__")
        self.assertFalse(blocked.exists())

        with tempfile.TemporaryDirectory() as td:
            httpd, port = render_video.start_server(Path(td))
            try:
                for url_rel, disk_path in (
                    ("badge-zamallrock-glass.png", pub_root / "credit" / "badge-zamallrock-glass.png"),
                    ("fonts/BricolageGrotesque-800.woff2", pub_root / "fonts" / "BricolageGrotesque-800.woff2"),
                ):
                    with urllib.request.urlopen(f"http://127.0.0.1:{port}/shared-assets/{url_rel}", timeout=10) as resp:
                        self.assertEqual(resp.status, 200)
                        body = resp.read()
                        self.assertGreater(len(body), 0)
                        self.assertEqual(body, disk_path.read_bytes())
            finally:
                httpd.shutdown()
                httpd.server_close()


@unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "ffmpeg/ffprobe required")
class MediaIntegrationTests(unittest.TestCase):
    @staticmethod
    def _gen_mp4(path: Path, video_filter: str, duration: float, audio_amp: float = 0.25) -> None:
        cmd = [
            "ffmpeg", "-y", "-loglevel", "error",
            "-f", "lavfi", "-i", f"{video_filter},scale=1080:1920,fps=30,format=yuv420p",
            "-f", "lavfi", "-i", f"sine=frequency=440:duration={duration}",
            "-t", str(duration),
            "-af", f"volume={audio_amp}",
            "-c:v", "libx264", "-preset", "ultrafast", "-crf", "32",
            "-c:a", "aac", "-b:a", "96k",
            str(path),
        ]
        subprocess.run(cmd, check=True)

    def test_quality_gate_valid_black_freeze_short_and_corrupt(self):
        with tempfile.TemporaryDirectory() as td:
            td_p = Path(td)
            report = td_p / "qc.json"

            # Valid moving 16s video
            ok_mp4 = td_p / "ok.mp4"
            self._gen_mp4(ok_mp4, "testsrc2=size=270x480:rate=30:duration=16", 16.0)
            rep = quality_gate.verify_video(ok_mp4, report, max_freeze_sec=2.5)
            self.assertTrue(rep["ok"])
            self.assertEqual(rep["black_frame_events"], 0)
            self.assertEqual(rep["freeze_frame_events"], 0)
            self.assertIn("video_bitrate_mbps", rep)
            self.assertIn("audio_bitrate_kbps", rep)
            self.assertIn("pix_fmt", rep)
            self.assertIn("color_space", rep)

            # Black flash (0.3s black then moving)
            black_mp4 = td_p / "black.mp4"
            subprocess.run(
                [
                    "ffmpeg", "-y", "-loglevel", "error",
                    "-f", "lavfi", "-i", "color=c=black:s=270x480:r=30:d=0.4",
                    "-f", "lavfi", "-i", "testsrc2=size=270x480:rate=30:duration=15.6",
                    "-f", "lavfi", "-i", "sine=frequency=440:duration=16",
                    "-filter_complex", "[0:v][1:v]concat=n=2:v=1:a=0,scale=1080:1920,format=yuv420p[v]",
                    "-map", "[v]", "-map", "2:a",
                    "-c:v", "libx264", "-preset", "ultrafast", "-crf", "32",
                    "-c:a", "aac", "-b:a", "96k", "-t", "16",
                    str(black_mp4),
                ],
                check=True,
            )
            with self.assertRaisesRegex(RuntimeError, "black flash"):
                quality_gate.verify_video(black_mp4, report, max_freeze_sec=2.5)

            # Frozen solid color for 16s
            freeze_mp4 = td_p / "freeze.mp4"
            self._gen_mp4(freeze_mp4, "color=c=0x1e1b4b:s=270x480:r=30:d=16", 16.0)
            with self.assertRaisesRegex(RuntimeError, "frame beku"):
                quality_gate.verify_video(freeze_mp4, report, max_freeze_sec=2.5)

            # Short video (14.5s)
            short_mp4 = td_p / "short.mp4"
            self._gen_mp4(short_mp4, "testsrc2=size=270x480:rate=30:duration=14.5", 14.5)
            with self.assertRaisesRegex(RuntimeError, "Durasi"):
                quality_gate.verify_video(short_mp4, report, max_freeze_sec=2.5)

            # Corrupt file
            corrupt = td_p / "bad.mp4"
            corrupt.write_bytes(b"not-a-video")
            with self.assertRaises(Exception):
                quality_gate.verify_video(corrupt, report, max_freeze_sec=2.5)

    def test_build_voiceover_duration_gates_and_cover_offset(self):
        with tempfile.TemporaryDirectory() as td:
            td_p = Path(td)
            wav_short = td_p / "short.wav"
            wav_ok = td_p / "ok.wav"
            for wav, dur in ((wav_short, 14.5), (wav_ok, 16.0)):
                subprocess.run(
                    [
                        "ffmpeg", "-y", "-loglevel", "error",
                        "-f", "lavfi", "-i", f"sine=frequency=440:duration={dur}",
                        "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(wav),
                    ],
                    check=True,
                )

            # Animation mode: 14.5s fails, 16.0s passes
            proj = td_p / "anim"
            proj.mkdir()
            (proj / "beats.json").write_text(
                json.dumps({"beats": [{"id": "B1", "narration": "Halo ini tes animasi."}]}),
                encoding="utf-8",
            )
            shutil.copy2(wav_short, proj / "voice.wav")
            res_short = subprocess.run(
                [sys.executable, str(ROOT / "tools" / "build_voiceover.py"), "--mode", "animation", "--project-dir", str(proj), "--episode", str(td_p / "none.json"), "--align-only"],
                capture_output=True, text=True, check=True,
            )
            self.assertFalse(json.loads(res_short.stdout)["within_15s_to_58s_limit"])

            shutil.copy2(wav_ok, proj / "voice.wav")
            res_ok = subprocess.run(
                [sys.executable, str(ROOT / "tools" / "build_voiceover.py"), "--mode", "animation", "--project-dir", str(proj), "--episode", str(td_p / "none.json"), "--align-only"],
                capture_output=True, text=True, check=True,
            )
            data_ok = json.loads(res_ok.stdout)
            self.assertTrue(data_ok["within_15s_to_58s_limit"])
            self.assertTrue((proj / "words.json").is_file())

            # Motion mode: total_frames accounts for cover_intro_frames + outro_frames
            ep_path = td_p / "motion_ep.json"
            ep_path.write_text(
                json.dumps({"voiceover_script": "Halo ini tes motion video otomatis.", "cover_intro_frames": 10}),
                encoding="utf-8",
            )
            res_motion = subprocess.run(
                [sys.executable, str(ROOT / "tools" / "build_voiceover.py"), "--mode", "motion", "--episode", str(ep_path), "--output", str(wav_ok), "--align-only"],
                capture_output=True, text=True, check=True,
            )
            data_m = json.loads(res_motion.stdout)
            self.assertTrue(data_m["within_15s_to_58s_limit"])
            self.assertEqual(data_m["cover_intro_frames"], 10)
            self.assertEqual(data_m["outro_frames"], 75)
            self.assertGreaterEqual(data_m["total_frames"], 10 + 16 * 30 + 6 + 75)
            self.assertGreater(data_m["caption_lines_count"], 0)

            # Motion defaults: cover_intro_frames=15, outro_frames=75; disabled outro -> 0
            ep_def = td_p / "motion_def.json"
            ep_def.write_text(json.dumps({"voiceover_script": "Tes default intro dan outro."}), encoding="utf-8")
            res_def = subprocess.run(
                [sys.executable, str(ROOT / "tools" / "build_voiceover.py"), "--mode", "motion", "--episode", str(ep_def), "--output", str(wav_ok), "--align-only"],
                capture_output=True, text=True, check=True,
            )
            data_def = json.loads(res_def.stdout)
            self.assertEqual(data_def["cover_intro_frames"], 15)
            self.assertEqual(data_def["outro_frames"], 75)

            ep_no_outro = td_p / "motion_no_outro.json"
            ep_no_outro.write_text(
                json.dumps({"voiceover_script": "Tes tanpa outro.", "outro": {"enabled": False}}),
                encoding="utf-8",
            )
            res_no = subprocess.run(
                [sys.executable, str(ROOT / "tools" / "build_voiceover.py"), "--mode", "motion", "--episode", str(ep_no_outro), "--output", str(wav_ok), "--align-only"],
                capture_output=True, text=True, check=True,
            )
            self.assertEqual(json.loads(res_no.stdout)["outro_frames"], 0)

            # Long 55s audio auto-clamps outro so total_frames <= 1755 (58.5s)
            wav_long = td_p / "long.wav"
            subprocess.run(
                [
                    "ffmpeg", "-y", "-loglevel", "error",
                    "-f", "lavfi", "-i", "sine=frequency=440:duration=55.0",
                    "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(wav_long),
                ],
                check=True,
            )
            ep_long = td_p / "motion_long.json"
            ep_long.write_text(json.dumps({"voiceover_script": "Tes audio panjang sekali."}), encoding="utf-8")
            res_long = subprocess.run(
                [sys.executable, str(ROOT / "tools" / "build_voiceover.py"), "--mode", "motion", "--episode", str(ep_long), "--output", str(wav_long), "--align-only"],
                capture_output=True, text=True, check=True,
            )
            data_long = json.loads(res_long.stdout)
            self.assertLessEqual(data_long["total_frames"], 1755)
            self.assertTrue(data_long["within_15s_to_58s_limit"])
            self.assertIn("zr-motion/scripts/.env", "\n".join(str(p) for p in [ROOT / ".agents" / "skills" / "zr-motion" / "scripts" / ".env"]))
            self.assertIn("zr-motion", (ROOT / "tools" / "build_voiceover.py").read_text(encoding="utf-8"))

    def test_studio_audio_assets_hd_robots_and_engine_wiring(self):
        import re as _re
        from PIL import Image

        pub = ROOT / "zr_engine" / "public"
        audio_files = [
            pub / "audio" / "bgm.mp3",
            pub / "sfx" / "hook-impact.mp3",
            pub / "sfx" / "whoosh.mp3",
            pub / "sfx" / "focus.mp3",
            pub / "sfx" / "outro-stinger.mp3",
        ]
        for af in audio_files:
            self.assertTrue(af.is_file(), f"missing audio asset: {af}")
            proc = subprocess.run(
                ["ffmpeg", "-i", str(af), "-af", "volumedetect", "-f", "null", "-"],
                capture_output=True, text=True, check=True,
            )
            m = _re.search(r"max_volume:\s*(-?\d+(?:\.\d+)?)\s*dB", proc.stderr)
            self.assertIsNotNone(m, f"no max_volume for {af}")
            assert m is not None
            self.assertGreaterEqual(float(m.group(1)), -18.0, f"{af.name} too quiet: {m.group(1)} dB")

        for rname in ("robot-smirk.webp", "robot-desk-work.webp", "robot-desk-think.webp"):
            rp = pub / "robot" / rname
            self.assertTrue(rp.is_file(), f"missing robot asset: {rp}")
            with Image.open(rp) as im:
                self.assertEqual(im.mode, "RGBA", f"{rname} must be RGBA")
                self.assertGreaterEqual(im.width, 1000, f"{rname} width {im.width} < 1000px")

        cam_src = (ROOT / "zr_engine" / "src" / "motion" / "CameraRig.tsx").read_text(encoding="utf-8")
        self.assertIn("maxBlurPx", cam_src)
        av_src = (ROOT / "zr_engine" / "src" / "motion" / "AutoVideo.tsx").read_text(encoding="utf-8")
        self.assertIn("hook-impact.mp3", av_src)
        self.assertIn("outro-stinger.mp3", av_src)
        self.assertIn("OutroScene", av_src)
        self.assertIn("outro_start_frame", av_src)
        self.assertIn("isVoiceSyncedOutro", av_src)
        self.assertIn("pickOutroPillIcon", av_src)
        self.assertIn("resolveOutroHighlights", av_src)

    def test_build_voiceover_motion_voice_synced_outro_integration(self):
        with tempfile.TemporaryDirectory() as td:
            td_p = Path(td)
            wav_ok = td_p / "ok.wav"
            subprocess.run(
                [
                    "ffmpeg", "-y", "-loglevel", "error",
                    "-f", "lavfi", "-i", "sine=frequency=440:duration=16.0",
                    "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(wav_ok),
                ],
                check=True,
            )

            # Multi-sentence script with natural CTA triggers voice_synced outro
            ep_vs = td_p / "motion_vs.json"
            ep_vs.write_text(
                json.dumps({
                    "voiceover_script": (
                        "Capek nulis prompt panjang terus? "
                        "Agent Skills menyimpan aturan kerja modular dalam satu folder rapi. "
                        "AI Agent cukup membaca skill yang relevan saja. "
                        "Simpan dulu biar nggak lupa, dan follow buat trik AI berikutnya!"
                    ),
                    "outro": {"enabled": True, "voice_synced": True, "tail_sec": 0.85},
                }),
                encoding="utf-8",
            )
            env = dict(os.environ)
            env["VO_ALIGN_OFFLINE"] = "1"
            res_vs = subprocess.run(
                [
                    sys.executable, str(ROOT / "tools" / "build_voiceover.py"),
                    "--mode", "motion", "--episode", str(ep_vs),
                    "--output", str(wav_ok), "--align-only",
                ],
                env=env,
                capture_output=True, text=True, check=True,
            )
            data_vs = json.loads(res_vs.stdout)
            self.assertEqual(data_vs["outro_mode"], "voice_synced")
            self.assertIsInstance(data_vs["outro_start_frame"], int)
            self.assertGreaterEqual(data_vs["outro_frames"], 54)
            self.assertLessEqual(data_vs["total_frames"], 1755)
            self.assertLess(data_vs["outro_start_frame"], data_vs["cover_intro_frames"] + 16 * 30)

            # Single non-CTA sentence falls back to trailing outro (75 frames)
            ep_tr = td_p / "motion_tr.json"
            ep_tr.write_text(
                json.dumps({"voiceover_script": "Satu kalimat tanpa ajakan sama sekali."}),
                encoding="utf-8",
            )
            res_tr = subprocess.run(
                [
                    sys.executable, str(ROOT / "tools" / "build_voiceover.py"),
                    "--mode", "motion", "--episode", str(ep_tr),
                    "--output", str(wav_ok), "--align-only",
                ],
                env=env,
                capture_output=True, text=True, check=True,
            )
            data_tr = json.loads(res_tr.stdout)
            self.assertEqual(data_tr["outro_mode"], "trailing")
            self.assertEqual(data_tr["outro_frames"], 75)

    def test_animation_plan_sfx_studio_and_outro_overlay_wiring(self):
        plan_path = ROOT / ".agents" / "skills" / "zr-animation" / "scripts" / "plan_and_audit.py"
        spec_pl = importlib.util.spec_from_file_location("zr_plan_audit", plan_path)
        assert spec_pl and spec_pl.loader
        plan_mod = importlib.util.module_from_spec(spec_pl)
        spec_pl.loader.exec_module(plan_mod)

        beats_cfg = {
            "fps": 30,
            "aspect_ratio": "9:16",
            "outro_tail_sec": 0.85,
            "beats": [
                {"id": "B1", "style": "character-acting", "comprehension_goal": "g", "visual_metaphor": "m", "narration": "Halo."},
                {
                    "id": "B2",
                    "style": "editorial-motion",
                    "comprehension_goal": "g2",
                    "visual_metaphor": "m2",
                    "narration": "Simpan dan komen!",
                    "is_outro": True,
                    "outro": {"cta_style": "comment_trigger", "kicker": "CEK", "headline": "Komen Yuk"},
                },
            ],
        }
        words = [
            {"word": "Halo.", "start": 0.0, "end": 1.0, "beat_id": "B1"},
            {"word": "Simpan", "start": 12.0, "end": 12.5, "beat_id": "B2"},
            {"word": "dan", "start": 12.6, "end": 12.9, "beat_id": "B2"},
            {"word": "komen!", "start": 13.0, "end": 15.8, "beat_id": "B2"},
        ]
        tl = plan_mod.build_timeline(beats_cfg, words, 16.0)
        self.assertAlmostEqual(tl["voice_duration_sec"], 16.0, places=2)
        self.assertAlmostEqual(tl["outro_tail_sec"], 0.85, places=2)
        self.assertAlmostEqual(tl["duration_sec"], 16.85, places=2)
        kinds = [ev["kind"] for ev in tl["sfx_events"]]
        self.assertIn("hook_impact", kinds)
        self.assertIn("outro_stinger", kinds)

        # Verify styles.js exports drawOutroOverlay and studio.html invokes it
        styles_src = (ROOT / ".agents" / "skills" / "zr-animation" / "engine" / "core" / "styles.js").read_text(encoding="utf-8")
        self.assertIn("export function drawOutroOverlay", styles_src)
        self.assertNotIn("EASING.easeOutCubic", styles_src)
        studio_src = (ROOT / ".agents" / "skills" / "zr-animation" / "engine" / "studio.html").read_text(encoding="utf-8")
        self.assertIn("drawOutroOverlay", studio_src)

        # Verify sfx_studio.py uses studio MP3s and pads master_audio.wav to timeline duration_sec
        with tempfile.TemporaryDirectory() as td:
            proj = Path(td)
            (proj / "timeline.json").write_text(json.dumps(tl, indent=2), encoding="utf-8")
            (proj / "words.json").write_text(json.dumps(words, indent=2), encoding="utf-8")
            subprocess.run(
                [
                    "ffmpeg", "-y", "-loglevel", "error",
                    "-f", "lavfi", "-i", "sine=frequency=280:duration=16.0",
                    "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le",
                    str(proj / "voice.wav"),
                ],
                check=True,
            )
            sfx_script = ROOT / ".agents" / "skills" / "zr-animation" / "scripts" / "sfx_studio.py"
            subprocess.run(
                [sys.executable, str(sfx_script), str(proj), "--no-yt"],
                check=True,
                capture_output=True,
                text=True,
            )
            sfx_rep = json.loads((proj / "out" / "sfx_report.json").read_text(encoding="utf-8"))
            sources = {ev["kind"]: ev["source"] for ev in sfx_rep["events"]}
            self.assertEqual(sources.get("hook_impact"), "studio:hook-impact.mp3")
            self.assertEqual(sources.get("outro_stinger"), "studio:outro-stinger.mp3")
            master_dur = build_voiceover.get_audio_duration(proj / "master_audio.wav")
            self.assertAlmostEqual(master_dur, 16.85, delta=0.15)


if __name__ == "__main__":
    unittest.main()
