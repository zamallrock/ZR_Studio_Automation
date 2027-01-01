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
from tools import build_voiceover, eval_retention, notify_telegram, publish_all, quality_gate, research_outliers  # noqa: E402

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

            def fake_get(url, headers=None, params=None, timeout=30):
                gets.append((url, dict(params or {}), dict(headers or {})))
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
                mock.patch.object(publish_all.Path, "home", return_value=fake_root),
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
                tok_file = fake_root / ".config" / "zr-studio" / "tiktok_refresh_token"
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
            out_rep = td_p / "publish_report.json"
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
                    "--publish-report", str(out_rep),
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
            self.assertNotIn("threads", rep["publish"])
            self.assertTrue(out_rep.is_file())
            self.assertFalse(hist.exists())

    def test_zernio_resolve_upload_and_publish_tiktok_only(self):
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

        def fake_get(url, headers=None, timeout=30):
            if url.endswith("/accounts"):
                return _Resp({
                    "accounts": [
                        {"_id": "tt_acc_1", "platform": "tiktok", "isActive": True},
                        {"_id": "th_acc_2", "platform": "threads", "isActive": True},
                        {"_id": "inactive_tt", "platform": "tiktok", "isActive": False},
                    ]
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
            raise AssertionError(f"Unexpected POST: {url}")

        def fake_put(url, headers=None, data=None, timeout=300):
            puts_sent.append((url, dict(headers or {})))
            return _Resp({}, status_code=200)

        with tempfile.TemporaryDirectory() as td:
            vid = Path(td) / "final.mp4"
            vid.write_bytes(b"mp4-binary-test")
            with (
                mock.patch.dict(os.environ, {"ZERNIO_TIKTOK_ACCOUNT_ID": ""}, clear=False),
                mock.patch.object(publish_all.requests, "get", side_effect=fake_get),
                mock.patch.object(publish_all.requests, "post", side_effect=fake_post),
                mock.patch.object(publish_all.requests, "put", side_effect=fake_put),
                mock.patch.object(publish_all.time, "sleep", return_value=None),
            ):
                accs = publish_all.resolve_zernio_accounts("sk_test_key")
                self.assertEqual(accs, {"tiktok": "tt_acc_1"})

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

                with self.assertRaises(ValueError):
                    publish_all.publish_zernio_platform("threads", "th_acc_2", pub_url, "nope", "sk_test_key")

    def test_format_report_and_env_example_has_zernio(self):
        rep_txt = notify_telegram.format_report({
            "mode": "motion",
            "dry_run": False,
            "topic": "Topik Zernio",
            "publish": {
                "youtube": {"ok": True, "detail": "https://youtube.com/shorts/1"},
                "instagram": {"ok": True, "detail": "https://www.instagram.com/reel/1/"},
                "facebook": {"ok": True, "skipped": True, "detail": "skip"},
                "tiktok": {"ok": True, "detail": "https://www.tiktok.com/@zamallrock/video/1"},
            },
        })
        self.assertIn("<b>TIKTOK:</b>", rep_txt)
        self.assertNotIn("<b>THREADS:</b>", rep_txt)
        env_ex = (ROOT / ".env.example").read_text(encoding="utf-8")
        self.assertIn("ZERNIO_API_KEY=", env_ex)

    def test_security_audit_regressions(self):
        # AUD-02 & AUD-06: secret redaction and upload URL validation
        raw_err = "GET https://graph.facebook.com/v21.0/me?access_token=EAA1234567890123456789012345&key=AIza1234567890123456789012345"
        clean_err = publish_all._redact_secrets(raw_err)
        self.assertNotIn("EAA1234567890123456789012345", clean_err)
        self.assertNotIn("AIza1234567890123456789012345", clean_err)
        self.assertIn("[REDACTED]", clean_err)
        self.assertEqual(
            publish_all._validate_https_url("https://rupload.facebook.com/ig-api-upload/v21.0/1", (".facebook.com",)),
            "https://rupload.facebook.com/ig-api-upload/v21.0/1",
        )
        for bad_url in (
            "http://rupload.facebook.com/x",
            "https://127.0.0.1/x",
            "https://169.254.169.254/latest/meta-data",
            "https://evil.example.com/x",
        ):
            with self.assertRaises(RuntimeError):
                publish_all._validate_https_url(bad_url, (".facebook.com",))

        # AUD-04: yt-dlp URL validation rejects CLI flags and non-YouTube hosts
        from tools import research_outliers
        self.assertEqual(
            research_outliers._validate_youtube_url("https://www.youtube.com/@zamallrock/shorts"),
            "https://www.youtube.com/@zamallrock/shorts",
        )
        for bad_yt in ("--exec=id", "http://youtube.com/@x", "https://127.0.0.1/v"):
            with self.assertRaises(ValueError):
                research_outliers._validate_youtube_url(bad_yt)

        # AUD-01 & AUD-05: _safe_join and sfx cache key sanitization
        rv_spec = importlib.util.spec_from_file_location(
            "_zr_rv_audit", ROOT / ".agents" / "skills" / "zr-animation" / "scripts" / "render_video.py"
        )
        rv_mod = importlib.util.module_from_spec(rv_spec)
        rv_spec.loader.exec_module(rv_mod)
        with tempfile.TemporaryDirectory() as td:
            td_p = Path(td)
            blocked = rv_mod._safe_join(td_p, "../../.env")
            self.assertEqual(blocked.name, "__blocked_traversal__")
            blocked_abs = rv_mod._safe_join(td_p, "/etc/passwd")
            self.assertEqual(blocked_abs.name, "__blocked_traversal__")

        # AUD-10: Telegram get_latest_update_id uses offset=-1&limit=1
        seen_urls = []
        class _FakeUrlResp:
            def __enter__(self): return self
            def __exit__(self, *a): return False
            def read(self): return b'{"ok":true,"result":[{"update_id":42}]}'
        def fake_urlopen(url, timeout=15):
            seen_urls.append(str(url))
            return _FakeUrlResp()
        with (
            mock.patch.dict(os.environ, {"TELEGRAM_BOT_TOKEN": "123:tok"}, clear=False),
            mock.patch.object(urllib.request, "urlopen", side_effect=fake_urlopen),
        ):
            self.assertEqual(notify_telegram.get_latest_update_id(), 42)
        self.assertIn("offset=-1&limit=1", seen_urls[0])

        # AUD-12: eval_retention distinguishes seconds-axis Shorts CSVs from percent-axis
        from tools import eval_retention
        rows = [(0, 100), (5, 82), (10, 74), (20, 60), (30, 52), (40, 48)]
        rep = eval_retention.analyze_retention(rows, duration_sec=40.0, hook_seconds=5.0)
        self.assertEqual(rep["axis"], "seconds")
        self.assertEqual(rep["hook_leak_pct"], 18.0)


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
            self.assertIn("integrated_lufs", rep)
            self.assertIn("true_peak_dbtp", rep)
            self.assertIsNotNone(rep["true_peak_dbtp"])
            self.assertLessEqual(rep["true_peak_dbtp"], -1.0)

            # Hot clipping sine (ffmpeg sine defaults to 0.125 amplitude, so volume=8.0 hits ~0 dBTP)
            loud_mp4 = td_p / "loud.mp4"
            self._gen_mp4(loud_mp4, "testsrc2=size=270x480:rate=30:duration=16", 16.0, audio_amp=8.0)
            with self.assertRaisesRegex(RuntimeError, "True peak audio"):
                quality_gate.verify_video(loud_mp4, report, max_freeze_sec=2.5, max_true_peak_dbtp=-1.0)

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

        # Verify ZR Animation bug fixes (no ElevenLabs legacy, CDP fail-fast/PNG, output_format, caption clamp)
        starter_beats = (ROOT / ".agents" / "skills" / "zr-animation" / "templates" / "starter-project" / "beats.json").read_text(encoding="utf-8")
        self.assertNotIn("eleven_multilingual_v2", starter_beats)
        self.assertIn('"outro_tail_sec"', starter_beats)
        cdp_src = (ROOT / ".agents" / "skills" / "zr-animation" / "scripts" / "_cdp_bridge.mjs").read_text(encoding="utf-8")
        self.assertIn("Runtime.exceptionThrown", cdp_src)
        self.assertIn("image/png", cdp_src)
        rv_src = (ROOT / ".agents" / "skills" / "zr-animation" / "scripts" / "render_video.py").read_text(encoding="utf-8")
        self.assertNotIn("export_format", rv_src)
        self.assertIn("output_format", rv_src)
        sync_src = (ROOT / ".agents" / "skills" / "zr-animation" / "engine" / "core" / "sync.js").read_text(encoding="utf-8")
        self.assertIn("nextChunk[0].start - 0.02", sync_src)

        # Verify ZR Cartoon Storytelling v2 upgrades (rig2d, comic props, and audit gate)
        rig_src = (ROOT / ".agents" / "skills" / "zr-animation" / "engine" / "core" / "rig2d.js").read_text(encoding="utf-8")
        for needle in (
            "export function blendPose",
            "zr_hoodie",
            "torsoAngle",
            "kangaroo pocket",
            "Ribbed bottom waistband hem",
            "zoned_out",
            "relieved",
            "panicked",
            "talkAmp",
        ):
            self.assertIn(needle, rig_src)
        self.assertNotIn("ctx.roundRect(bx - bw * 0.5", rig_src)
        self.assertIn("shoulder cap patch", rig_src)
        self.assertIn("Ribbed hoodie sleeve cuff", rig_src)
        thumb_src = (ROOT / "zr_engine" / "src" / "animation" / "AutoAnimationThumbnail.tsx").read_text(encoding="utf-8")
        self.assertNotIn('<rect x="196" y="242" width="108" height="122" rx="34"', thumb_src)
        self.assertIn("Seamless shoulder blend caps", thumb_src)
        self.assertIn("Ribbed wrist cuffs", thumb_src)
        props_src = (ROOT / ".agents" / "skills" / "zr-animation" / "engine" / "core" / "props.js").read_text(encoding="utf-8")
        for needle in (
            "export function drawComicBurst",
            "export function drawSweatDrop",
            "export function drawSpeedLines",
            "export function drawNotifFlood",
            "export function drawCartoonBrain",
            "export function drawWallClockProp",
            "export function drawComicPanelCutaway",
        ):
            self.assertIn(needle, props_src)

        cartoon_tl = {
            "template_id": "zr-cartoon",
            "duration_sec": 20.0,
            "beats": [
                {"id": "B1", "style": "character-acting", "shot_size": "medium", "camera": {"move": "push_in"}, "start_sec": 0.0, "end_sec": 3.4, "comprehension_goal": "g1", "visual_metaphor": "m1", "sub_events": [1]},
                {"id": "B2", "style": "character-acting", "shot_size": "close_up", "camera": {"move": "pan_right"}, "start_sec": 3.4, "end_sec": 9.6, "comprehension_goal": "g2", "visual_metaphor": "m2", "sub_events": [1, 2, 3]},
                {"id": "B3", "style": "character-acting", "shot_size": "wide", "camera": {"move": "pull_out"}, "start_sec": 9.6, "end_sec": 15.8, "comprehension_goal": "g3", "visual_metaphor": "m3", "sub_events": [1, 2, 3]},
                {"id": "B4", "style": "character-acting", "shot_size": "medium", "camera": {"move": "pan_left"}, "start_sec": 15.8, "end_sec": 20.0, "comprehension_goal": "g4", "visual_metaphor": "m4", "sub_events": [1, 2]},
            ],
        }
        self.assertEqual(plan_mod.audit_timeline(cartoon_tl), [])

        stale_tl = json.loads(json.dumps(cartoon_tl))
        stale_tl["beats"][1]["sub_events"] = [1]  # 6.2s beat with only 1 sub_event must fail
        stale_errs = plan_mod.audit_timeline(stale_tl)
        self.assertTrue(any("sub_events" in e and "B2" in e for e in stale_errs), stale_errs)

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

    def test_animation_v3_js_runtime_single_look_and_failure_log(self):
        # 1) Failure log reference doc
        flog = ROOT / ".agents" / "skills" / "zr-animation" / "references" / "failure-log.md"
        self.assertTrue(flog.is_file())
        self.assertIn("true peak", flog.read_text(encoding="utf-8").lower())

        # 2) JS ESM runtime check: camera safe-zone, mouthTrack, WordClock, samplePoseTrack, clampCharacterPosition, drawHostCorner, exports
        core_dir = ROOT / ".agents" / "skills" / "zr-animation" / "engine" / "core"
        node_script = f"""
import assert from 'node:assert/strict';
import {{ pathToFileURL }} from 'node:url';
const base = {json.dumps(str(core_dir))};
const cameraMod = await import(pathToFileURL(base + '/camera.js').href);
const syncMod = await import(pathToFileURL(base + '/sync.js').href);
const rigMod = await import(pathToFileURL(base + '/rig2d.js').href);
const propsMod = await import(pathToFileURL(base + '/props.js').href);
const stylesMod = await import(pathToFileURL(base + '/styles.js').href);

assert.deepEqual(cameraMod.ZR_PORTRAIT_SAFE_ZONE, {{
  top: 215,
  bottomPad: 540,
  left: 64,
  rightPad: 88,
  captionsBottomPx: 396,
  watermarkBottomPx: 330,
  outroClearBottomY: 1090,
}});
const sz = new cameraMod.CameraRig(1080, 1920).getSafeZone();
assert.equal(sz.left, 64);
assert.equal(sz.right, 992);
assert.equal(sz.top, 215);
assert.equal(sz.bottom, 1380);
assert.equal(sz.width, 928);
assert.equal(sz.height, 1165);
assert.equal(sz.cx, 528);
assert.equal(sz.cy, 797.5);
assert.equal(sz.outroBottom, 1090);
assert.equal(sz.scale, 1);

const words = [
  {{ word: 'A', start: 0.0, end: 0.03, beat_id: 'B1' }},
  {{ word: 'Snooze', start: 0.12, end: 0.55, beat_id: 'B1' }},
  {{ word: 'lima', start: 0.56, end: 0.85, beat_id: 'B1' }},
  {{ word: 'menit', start: 0.87, end: 1.15, beat_id: 'B1' }},
  {{ word: 'bikin', start: 1.35, end: 1.65, beat_id: 'B1' }},
];
const track = syncMod.buildMouthTrack(words, 30, 2.0, 2);
assert.equal(track.length, 60);
assert.deepEqual(syncMod.validateMouthTrack(track, 2), []);

const wc = new syncMod.WordClock({{ fps: 30, duration_sec: 2.0, beats: [] }}, words);
for (let f = 0; f < 60; f++) {{
  const ws = wc.getActiveWordState(f);
  assert.ok([0, 1, 2].includes(ws.mouthLevel), 'bad mouthLevel at ' + f);
}}
assert.equal(wc.getMouthLevel(58), 0);

const keys = [
  {{ t: 0.0, pose: 'phone_scroll' }},
  {{ t: 0.5, pose: 'shocked_recoil', ease: 'snappy' }},
  {{ t: 1.0, pose: {{ lean: -5, headTilt: -3, armR: {{ a: -112, b: -24 }} }}, ease: 'pop' }},
];
const p0 = rigMod.samplePoseTrack(keys, -0.2);
const pm = rigMod.samplePoseTrack(keys, 0.25);
const p1 = rigMod.samplePoseTrack(keys, 2.0);
assert.ok(Number.isFinite(p0.lean) && Number.isFinite(pm.lean) && Number.isFinite(p1.lean));
assert.equal(p0.handR, 'hold_phone');
assert.equal(p1.lean, -5);

const cl1 = rigMod.clampCharacterPosition(-200, 1800, 90, 260, 1080, 1920);
assert.equal(cl1.x, 154);
assert.equal(cl1.y, 1380);
const cl2 = rigMod.clampCharacterPosition(1500, 50, 90, 260, 1080, 1920);
assert.equal(cl2.x, 902);
assert.equal(cl2.y, 345);
const cl3 = rigMod.clampCharacterPosition(500, 1500, 90, 260, 1080, 1920, {{ bottomMaxY: 1090 }});
assert.equal(cl3.x, 500);
assert.equal(cl3.y, 1090);

const grad = {{ addColorStop() {{}} }};
const mockCtx = new Proxy({{}}, {{
  get(target, prop) {{
    if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => grad;
    if (prop === 'measureText') return (t) => ({{ width: String(t || '').length * 10 }});
    if (prop in target) return target[prop];
    return () => {{}};
  }},
  set(target, prop, value) {{
    target[prop] = value;
    return true;
  }},
}});

const hostR = rigMod.drawHostCorner(mockCtx, 1080, 1920, 1.0, {{ side: 'right', reactionChip: 'CEK!' }});
assert.equal(hostR.x + hostR.w, 992);
assert.equal(hostR.y + hostR.h, 1380);
const hostL = rigMod.drawHostCorner(mockCtx, 1080, 1920, 1.0, {{ side: 'left', reactionChip: 'NAH!' }});
assert.equal(hostL.x, 64);
assert.equal(hostL.y + hostL.h, 1380);
const hostClamp = rigMod.drawHostCorner(mockCtx, 1080, 1920, 1.0, {{ side: 'right', bottomY: 1650 }});
assert.equal(hostClamp.y + hostClamp.h, 1380);

// 2b) Two-arm regression check: rotated shoulders, opposite overwhelmed signs, and BOTH arms visited across yaw
assert.ok(rigMod.ACTED_POSES.overwhelmed.armL.a > 0 && rigMod.ACTED_POSES.overwhelmed.armR.a < 0);
const gLean = rigMod.computeRigGeometry({{ ...rigMod.ACTED_POSES.desk_slump, x: 540, y: 1200, scale: 1.5, yaw: 0.35 }});
assert.ok('hipL' in gLean && 'hipR' in gLean && 'torsoAngle' in gLean);
assert.ok(Math.abs(gLean.shL.y - gLean.shR.y) > 2, 'shoulders must rotate with lean');

for (const [pName, pVal] of Object.entries(rigMod.ACTED_POSES)) {{
  const base = typeof pVal === 'function' ? pVal(0.6) : pVal;
  const gp = rigMod.computeRigGeometry({{ ...base, x: 540, y: 1200, scale: 1.4, yaw: 0.35 }});
  for (const pt of [gp.armL.end, gp.armR.end, gp.legL.end, gp.legR.end]) {{
    assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.y), 'non-finite joint in ' + pName);
  }}
  assert.ok(Math.hypot(gp.armL.end.x - gp.armR.end.x, gp.armL.end.y - gp.armR.end.y) > 10, 'collapsed arms in ' + pName);
}}

for (const yawVal of [0.35, 0, -0.35]) {{
  const poseCheck = {{ ...rigMod.ACTED_POSES.thumbs_up_proud, x: 540, y: 1200, scale: 1.5, yaw: yawVal }};
  const expected = rigMod.computeRigGeometry(poseCheck);
  const visitedPts = [];
  const trackCtx = new Proxy({{}}, {{
    get(target, prop) {{
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => grad;
      if (prop === 'measureText') return (t) => ({{ width: String(t || '').length * 10 }});
      if (prop === 'lineTo' || prop === 'moveTo') return (x, y) => {{ visitedPts.push({{ x, y }}); }};
      if (prop in target) return target[prop];
      return () => {{}};
    }},
    set(target, prop, value) {{
      target[prop] = value;
      return true;
    }},
  }});
  rigMod.drawCharacter(trackCtx, poseCheck, rigMod.CHARACTER_LOOKS.zr_hoodie, {{ staticPose: true }});
  const hitL = visitedPts.some((pt) => Math.hypot(pt.x - expected.armL.end.x, pt.y - expected.armL.end.y) < 1.5);
  const hitR = visitedPts.some((pt) => Math.hypot(pt.x - expected.armR.end.x, pt.y - expected.armR.end.y) < 1.5);
  assert.ok(hitL, 'armL missing at yaw=' + yawVal);
  assert.ok(hitR, 'armR missing at yaw=' + yawVal);
}}

stylesMod.drawToolReelStage(mockCtx, 1080, 1920, 1.0, {{ stepIndex: 1, totalSteps: 4, label: 'STEP 2' }});
stylesMod.drawDocumentaryLowerThird(mockCtx, 1080, 1920, 'TITLE', 'SUB', 1.0);

for (const fn of ['drawHostCorner', 'samplePoseTrack', 'clampCharacterPosition']) {{
  assert.equal(typeof rigMod[fn], 'function', 'missing rig2d.' + fn);
}}
for (const fn of ['drawExclamationPop', 'drawConfettiBurst', 'drawImpactSparks']) {{
  assert.equal(typeof propsMod[fn], 'function', 'missing props.' + fn);
}}
for (const fn of [
  'drawBoilLineBackdrop', 'drawBoilShape', 'drawCutPaperBackdrop',
  'drawCutPaperCard', 'drawToolReelStage', 'drawNumberedToolCard'
]) {{
  assert.equal(typeof stylesMod[fn], 'function', 'missing styles.' + fn);
}}
console.log('ESM_OK');
"""
        proc = subprocess.run(
            ["node", "--input-type=module", "-e", node_script],
            capture_output=True, text=True, check=True,
        )
        self.assertIn("ESM_OK", proc.stdout)

        # 2b) zr-motion / zr-animation 9:16 Safe-Zone doc & default parity
        vo_profile = json.loads(
            (ROOT / ".agents" / "skills" / "zr-motion" / "references" / "voiceover-profile.json").read_text(encoding="utf-8")
        )
        self.assertEqual(
            vo_profile["default_video_format"],
            {
                "aspect_ratio": "9:16",
                "width": 1080,
                "height": 1920,
                "orientation": "vertical",
                "safe_zone": {
                    "top": 215,
                    "bottom": 540,
                    "left": 64,
                    "right": 88,
                },
            },
        )
        zr_motion_skill = (ROOT / ".agents" / "skills" / "zr-motion" / "SKILL.md").read_text(encoding="utf-8")
        self.assertIn("9:16", zr_motion_skill)
        self.assertIn("1080x1920", zr_motion_skill)
        self.assertIn("paddingTop: 215px", zr_motion_skill)
        self.assertIn("paddingBottom: 540px", zr_motion_skill)
        scene_caps_src = (ROOT / "zr_engine" / "src" / "shared" / "SceneCaptions.tsx").read_text(encoding="utf-8")
        self.assertIn("bottomPx = 396", scene_caps_src)

        # 3) Single-look templates pass audit_timeline with varied shots & sub_events
        plan_path = ROOT / ".agents" / "skills" / "zr-animation" / "scripts" / "plan_and_audit.py"
        spec_pl = importlib.util.spec_from_file_location("zr_plan_audit_sl", plan_path)
        assert spec_pl and spec_pl.loader
        plan_mod = importlib.util.module_from_spec(spec_pl)
        spec_pl.loader.exec_module(plan_mod)

        for tpl_id, st in (
            ("boil-line", "sketch-notebook"),
            ("cut-paper", "collage-25d"),
            ("tool-reel-host", "editorial-motion"),
        ):
            tl = {
                "template_id": tpl_id,
                "single_look": True,
                "duration_sec": 20.0,
                "beats": [
                    {"id": "B1", "style": st, "shot_size": "medium", "camera": {"move": "push_in"}, "start_sec": 0.0, "end_sec": 3.4, "comprehension_goal": "g1", "visual_metaphor": "m1", "sub_events": [1]},
                    {"id": "B2", "style": st, "shot_size": "close_up", "camera": {"move": "pan_right"}, "start_sec": 3.4, "end_sec": 9.4, "comprehension_goal": "g2", "visual_metaphor": "m2", "sub_events": [1, 2, 3]},
                    {"id": "B3", "style": st, "shot_size": "wide", "camera": {"move": "pull_out"}, "start_sec": 9.4, "end_sec": 15.4, "comprehension_goal": "g3", "visual_metaphor": "m3", "sub_events": [1, 2, 3]},
                    {"id": "B4", "style": st, "shot_size": "medium", "camera": {"move": "pan_left"}, "start_sec": 15.4, "end_sec": 20.0, "comprehension_goal": "g4", "visual_metaphor": "m4", "sub_events": [1, 2]},
                ],
            }
            self.assertEqual(plan_mod.audit_timeline(tl), [], f"{tpl_id} should pass single-look audit")

            dup_cam = json.loads(json.dumps(tl))
            dup_cam["beats"][1]["shot_size"] = "medium"
            dup_cam["beats"][1]["camera"]["move"] = "push_in"
            self.assertTrue(any("shot_size and camera.move" in e for e in plan_mod.audit_timeline(dup_cam)))

        # 4) Failure log redacts secret-like strings
        with tempfile.TemporaryDirectory() as td:
            fl = Path(td) / "failure_log.jsonl"
            fake_key = "AIza" + "AbCdEfGhIjKlMnOpQrStUvWxYz01234567"
            quality_gate.record_failure_event("animation", "unit_test", f"bad key {fake_key}", log_path=fl)
            entry = json.loads(fl.read_text(encoding="utf-8").strip())
            self.assertEqual(entry["mode"], "animation")
            self.assertEqual(entry["stage"], "unit_test")
            self.assertNotIn(fake_key, entry["error"])
            self.assertIn("[REDACTED]", entry["error"])


class CopyLintAndAnalyticsTests(unittest.TestCase):
    def test_lint_title_and_cover_rules_and_acronyms(self):
        # Ideal mobile title + complementary cover with tech acronyms
        ok_res = quality_gate.lint_title_and_cover(
            "AI Agent MCP Hemat 3 Jam #Shorts #AI",
            cover_headline="Setup Tanpa Ribet",
        )
        self.assertTrue(ok_res["ok"])
        self.assertEqual(ok_res["errors"], [])
        self.assertLessEqual(ok_res["core_chars"], 40)

        # Mobile cut warning (41..60 core chars)
        mob_res = quality_gate.lint_title_and_cover(
            "Cara AI Agent Menulis Dokumentasi Rapi Setiap Pagi #Shorts",
            cover_headline="Otomatis Penuh",
        )
        self.assertTrue(mob_res["ok"])
        self.assertIn("title-mobile-cut", [w["code"] for w in mob_res["warnings"]])

        # Desktop cut error (>60 core chars) & duplicate cover
        bad_res = quality_gate.lint_title_and_cover(
            "Cara Membuat Sistem Otomasi AI Agent Lengkap Untuk Pemula Dari Nol Sampai Jalan",
            cover_headline="Sistem Otomasi AI",
        )
        self.assertFalse(bad_res["ok"])
        err_codes = {e["code"] for e in bad_res["errors"]}
        self.assertIn("title-desktop-cut", err_codes)
        self.assertIn("cover-duplicate", err_codes)

        # Shouting >2 non-acronym ALL CAPS words fails; <=2 passes
        shout_bad = quality_gate.lint_title_and_cover("TRIK RAHASIA SUPER CEPAT AI MCP API")
        self.assertFalse(shout_bad["ok"])
        self.assertIn("title-shouting", {e["code"] for e in shout_bad["errors"]})

        # Hard limit >98 chars fails
        long_bad = quality_gate.lint_title_and_cover("Judul pendek #Shorts " + ("#tagpanjang" * 10))
        self.assertFalse(long_bad["ok"])
        self.assertIn("title-hard-limit", {e["code"] for e in long_bad["errors"]})

        # Cover >5 words fails; 5 words warns; 1 shared word with low ratio warns
        cov_long = quality_gate.lint_title_and_cover("Trik Harga Kopi #Shorts", cover_headline="Satu Dua Tiga Empat Lima Enam")
        self.assertFalse(cov_long["ok"])
        self.assertIn("cover-too-long", {e["code"] for e in cov_long["errors"]})

        cov_five = quality_gate.lint_title_and_cover("Trik Harga Kopi #Shorts", cover_headline="Satu Dua Tiga Empat Lima")
        self.assertTrue(cov_five["ok"])
        self.assertIn("cover-word-limit", {w["code"] for w in cov_five["warnings"]})

        cov_partial = quality_gate.lint_title_and_cover(
            "Kenapa Harga Kopi Naik? #Shorts",
            cover_headline="Trik Psikologi Kopi",
        )
        self.assertTrue(cov_partial["ok"])
        self.assertIn("cover-partial-repeat", {w["code"] for w in cov_partial["warnings"]})

        # Vague phrase warning
        vague_res = quality_gate.lint_title_and_cover("Trik wajib tahu banget", cover_headline="Coba Sekarang")
        self.assertIn("title-vague", {w["code"] for w in vague_res["warnings"]})

    def test_lint_hook_id_and_ranking(self):
        strong = "Prompt AI kamu masih boros 3x kuota? Padahal cuma ganti 1 setting ini."
        cliche_1 = "Halo guys, di video kali ini kita akan membahas tentang AI."
        cliche_2 = "Tahukah kamu bahwa AI bisa membantu pekerjaan harian?"
        short = "Halo AI baru."
        too_long = " ".join(["kata"] * 26)
        mismatch = "Kenapa kamu rugi besar tiap bulan kalau salah pilih alat kerja?"

        r_strong = quality_gate.lint_hook_id(strong, title="AI Hemat 3x Kuota #Shorts")
        self.assertTrue(r_strong["ok"])
        self.assertGreaterEqual(r_strong["verdict"], 70)
        self.assertEqual(r_strong["band"], "STRONG")

        for bad in (cliche_1, cliche_2):
            rb = quality_gate.lint_hook_id(bad)
            self.assertFalse(rb["ok"], bad)
            self.assertIn("hook-cliche", {e["code"] for e in rb["errors"]})

        self.assertIn("hook-too-short", {e["code"] for e in quality_gate.lint_hook_id(short)["errors"]})
        self.assertIn("hook-too-long", {e["code"] for e in quality_gate.lint_hook_id(too_long)["errors"]})
        self.assertIn(
            "hook-title-mismatch",
            {w["code"] for w in quality_gate.lint_hook_id(mismatch, title="MCP Server Google #Shorts")["warnings"]},
        )

        ranked = quality_gate.rank_hooks_id([cliche_1, strong, short], title="AI Hemat 3x Kuota #Shorts")
        self.assertEqual(ranked[0]["hook"], strong)
        self.assertFalse(ranked[-1]["ok"])

    def test_quality_gate_copy_only_and_hooks_file_cli(self):
        with tempfile.TemporaryDirectory() as td:
            td_p = Path(td)
            # Passing motion episode
            ep_ok = td_p / "motion_ok.json"
            ep_ok.write_text(
                json.dumps({
                    "topic": "MCP Hemat Kuota",
                    "voiceover_script": "Prompt AI kamu masih boros 3x kuota? Ini cara bikin skill rapi.",
                    "thumbnail": {"headline": "Hemat Tanpa Ribet"},
                    "captions": {"youtube_title": "AI Agent MCP Hemat 3x Kuota #Shorts #AI"},
                }),
                encoding="utf-8",
            )
            p_ok = subprocess.run(
                [sys.executable, str(ROOT / "tools" / "quality_gate.py"), "--mode", "motion", "--episode", str(ep_ok), "--copy-only"],
                capture_output=True, text=True,
            )
            self.assertEqual(p_ok.returncode, 0, p_ok.stdout + p_ok.stderr)
            self.assertTrue(json.loads(p_ok.stdout)["ok"])

            # Animation episode reading B1 hook from beats.json (cliche -> exit 1)
            ep_anim = td_p / "anim.json"
            ep_anim.write_text(
                json.dumps({
                    "topic": "Decoy Effect",
                    "thumbnail": {"headline": "Jebakan Harga"},
                    "captions": {"youtube_title": "Kenapa Kopi Ukuran Besar Laris? #Shorts"},
                }),
                encoding="utf-8",
            )
            beats_bad = td_p / "beats.json"
            beats_bad.write_text(
                json.dumps({"beats": [{"id": "B1", "narration": "Halo guys, di video kali ini kita bahas kopi."}]}),
                encoding="utf-8",
            )
            p_bad = subprocess.run(
                [
                    sys.executable, str(ROOT / "tools" / "quality_gate.py"),
                    "--mode", "animation", "--episode", str(ep_anim), "--beats", str(beats_bad), "--copy-only",
                ],
                capture_output=True, text=True,
            )
            self.assertEqual(p_bad.returncode, 1)
            rep_bad = json.loads(p_bad.stdout)
            self.assertFalse(rep_bad["ok"])
            self.assertIn("hook-cliche", {e["code"] for e in rep_bad["hook"]["errors"]})

            # Ad-hoc --hooks-file ranking
            hooks_txt = td_p / "hooks.txt"
            hooks_txt.write_text(
                "Halo guys selamat datang di channel ini.\n"
                "Prompt AI kamu masih boros 3x kuota? Ini solusinya.\n",
                encoding="utf-8",
            )
            p_rank = subprocess.run(
                [
                    sys.executable, str(ROOT / "tools" / "quality_gate.py"),
                    "--hooks-file", str(hooks_txt), "--title", "AI Hemat Kuota #Shorts",
                ],
                capture_output=True, text=True,
            )
            self.assertEqual(p_rank.returncode, 0, p_rank.stdout + p_rank.stderr)
            ranked = json.loads(p_rank.stdout)["ranked_hooks"]
            self.assertIn("boros 3x kuota", ranked[0]["hook"])

    def test_eval_retention_bom_comma_and_three_transcript_formats(self):
        with tempfile.TemporaryDirectory() as td:
            td_p = Path(td)
            csv_path = td_p / "retention.csv"
            # UTF-8 BOM + semicolon/comma decimal style Indonesian export
            csv_path.write_text(
                "\ufeffPosisi video (%);Retensi penonton (%)\n"
                "0;100,0%\n"
                "5;88,5%\n"
                "10;76,0%\n"
                "20;72,0%\n"
                "25;50,0%\n"
                "40;48,0%\n"
                "50;46,0%\n"
                "60;44,0%\n"
                "80;42,0%\n"
                "100;40,0%\n",
                encoding="utf-8",
            )
            # 1) SRT transcript
            srt_path = td_p / "sample.srt"
            srt_path.write_text(
                "1\n00:00:00,000 --> 00:00:04,500\nHook pembuka cepat.\n\n"
                "2\n00:00:07,000 --> 00:00:12,000\nBagian penjelasan terlalu panjang.\n\n"
                "3\n00:00:35,000 --> 00:00:40,000\nPenutup CTA.\n",
                encoding="utf-8",
            )
            proc = subprocess.run(
                [
                    sys.executable, str(ROOT / "tools" / "eval_retention.py"),
                    str(csv_path), "--hook-seconds", "5", "--transcript", str(srt_path), "--json",
                ],
                capture_output=True, text=True, check=True,
            )
            rep = json.loads(proc.stdout)
            self.assertEqual(rep["duration_sec"], 40.0)
            self.assertEqual(rep["hook_leak_pct"], 24.0)
            self.assertEqual(rep["hook_verdict"], "BOCOR")
            self.assertTrue(rep["cliffs"])
            self.assertIn("penjelasan", rep["cliffs"][0]["said"])

            # 2) animation words.json transcript
            words_path = td_p / "words.json"
            words_path.write_text(
                json.dumps([
                    {"word": "Hook", "start": 0.0, "end": 1.0, "beat_id": "B1"},
                    {"word": "panjang", "start": 7.8, "end": 9.0, "beat_id": "B2"},
                    {"word": "akhir", "start": 38.0, "end": 40.0, "beat_id": "B4"},
                ]),
                encoding="utf-8",
            )
            cues_w = eval_retention.load_transcript_cues(words_path)
            rep_w = eval_retention.analyze_retention(
                eval_retention.load_retention_csv(csv_path), cues=cues_w, hook_seconds=5.0
            )
            self.assertEqual(rep_w["cliffs"][0].get("beat_id"), "B2")

            # 3) motion_episode.json transcript with caption_lines
            ep_path = td_p / "motion_episode.json"
            ep_path.write_text(
                json.dumps({
                    "fps": 30,
                    "caption_lines": [
                        {"startFrame": 210, "endFrame": 300, "tokens": [{"text": "Kalimat", "startFrame": 210, "endFrame": 240}, {"text": "drop", "startFrame": 241, "endFrame": 300}]},
                        {"startFrame": 1140, "endFrame": 1200, "tokens": [{"text": "Akhir", "startFrame": 1140, "endFrame": 1200}]},
                    ],
                }),
                encoding="utf-8",
            )
            cues_m = eval_retention.load_transcript_cues(ep_path)
            rep_m = eval_retention.analyze_retention(
                eval_retention.load_retention_csv(csv_path), cues=cues_m, hook_seconds=5.0
            )
            self.assertIn("Kalimat drop", rep_m["cliffs"][0]["said"])

    def test_research_outliers_ranking_thin_channels_and_ytdlp_dump(self):
        with tempfile.TemporaryDirectory() as td:
            td_p = Path(td)
            # Single yt-dlp --flat-playlist -J dump + thin channel in list
            collected = [
                {
                    "channel": "ChannelA",
                    "entries": [
                        {"id": "vid00000001", "title": "Normal 1", "view_count": 1000, "duration": 45},
                        {"id": "vid00000002", "title": "Normal 2", "view_count": 1000, "duration": 50},
                        {"id": "vid00000003", "title": "Normal 3", "view_count": 1000, "duration": 40},
                        {"id": "vid00000004", "title": "Jangan Pakai Cara Lama Ini", "view_count": 4000, "duration": 55},
                        {"id": "vid00000005", "title": "Video Panjang Outlier", "view_count": 9000, "duration": 600},
                    ],
                },
                {"channel": "ChannelKecil", "title": "Cuma 1", "views": 99999, "duration": 30},
                {"channel": "ChannelKecil", "title": "Cuma 2", "views": 100, "duration": 30},
            ]
            in_path = td_p / "collected.json"
            in_path.write_text(json.dumps(collected), encoding="utf-8")

            proc = subprocess.run(
                [
                    sys.executable, str(ROOT / "tools" / "research_outliers.py"),
                    str(in_path), "--min", "2.0", "--max-duration", "65", "--json",
                ],
                capture_output=True, text=True, check=True,
            )
            rep = json.loads(proc.stdout)
            self.assertEqual(len(rep["outliers"]), 1)
            self.assertEqual(rep["outliers"][0]["title"], "Jangan Pakai Cara Lama Ini")
            self.assertEqual(rep["outliers"][0]["multiple"], 4.0)
            self.assertEqual(rep["outliers"][0]["formula"], "Kesalahan / Larangan")
            self.assertEqual(rep["outliers"][0]["url"], "https://www.youtube.com/watch?v=vid00000004")
            self.assertEqual(rep["skipped_thin_channels"][0]["channel"], "ChannelKecil")

            # .jsonl support
            jsonl_p = td_p / "items.jsonl"
            jsonl_p.write_text(
                "\n".join(
                    json.dumps({"channel": "ChJ", "title": f"V{i}", "views": v, "duration": 30})
                    for i, v in enumerate([100, 100, 100, 300])
                ),
                encoding="utf-8",
            )
            vids = research_outliers.load_collected_videos(jsonl_p)
            self.assertEqual(len(vids), 4)
            self.assertEqual(research_outliers.analyze_outliers(vids, min_multiple=2.0)["outliers"][0]["multiple"], 3.0)


if __name__ == "__main__":
    unittest.main()
