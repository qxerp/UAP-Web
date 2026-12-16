"""Isolated real Nginx regression. Requires Docker and Go, no business services."""
from pathlib import Path
import os
import shutil
import subprocess
import tempfile
import time
import unittest
import uuid

DOCKER = Path(__file__).resolve().parents[1]


class BuilderProxyTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory(prefix='qxerp-builder-proxy-')
        cls.fixture = Path(cls.tmp.name)
        cls.name = 'qxerp-builder-proxy-test-' + uuid.uuid4().hex[:10]
        image = os.environ.get('QXERP_NGINX_TEST_IMAGE', 'nginx:alpine3.18')
        arch = subprocess.check_output(['docker', 'image', 'inspect', image, '--format', '{{.Architecture}}'], text=True).strip()
        subprocess.run(['go', 'build', '-o', str(cls.fixture / 'upstream'), str(DOCKER / 'tests/slow_builder_fixture.go')],
                       env={**os.environ, 'CGO_ENABLED': '0', 'GOOS': 'linux', 'GOARCH': arch}, check=True)
        source = (DOCKER / 'nginx.conf').read_text()
        source = source.replace('server toolkit-nocode-admin:8880 max_fails=6 fail_timeout=60s;', 'server 127.0.0.1:18080;')
        source = source.replace('toolkit-nocode-fileview', '127.0.0.1')
        source = source.replace('include conf.d/', 'include /fixture/')
        source = source.replace('root /usr/share/nginx/html/;', 'root /fixture/html/;')
        for path in ('dist/pack/probe.js', 'staticfiles/js/static-page-i18n.js'):
            asset = cls.fixture / 'html' / path
            asset.parent.mkdir(parents=True, exist_ok=True)
            asset.write_text('/* asset probe */')
        source = source.replace('/etc/nginx/builder.locations.inc', '/fixture/builder.locations.inc')
        source = source.replace('/etc/nginx/upload.locations.inc', '/fixture/upload.locations.inc')
        source = '\n'.join(line for line in source.splitlines()
                           if 'ssl_certificate' not in line and not ('listen ' in line and 'ssl' in line))
        for p in DOCKER.glob('*.setting'):
            shutil.copy2(p, cls.fixture / p.name)
        include = DOCKER / 'builder.locations.conf'
        if include.exists():
            shutil.copy2(include, cls.fixture / 'builder.locations.inc')
        include = DOCKER / 'upload.locations.conf'
        if include.exists():
            shutil.copy2(include, cls.fixture / 'upload.locations.inc')
        for name in ('qxerp-supos.locations.conf', 'qxerp-supos-legacy-assets.locations.conf'):
            gateway = (DOCKER / name).read_text().replace('http://nginx2:30002', 'http://127.0.0.1:80')
            (cls.fixture / name).write_text(gateway)
        (cls.fixture / 'html/index.html').write_text('desktop approval shell')
        (cls.fixture / 'html/mobile.html').write_text('mobile approval shell')
        (cls.fixture / 'html/staticfiles/host-only.txt').write_text('upstream only')
        (cls.fixture / 'host').mkdir()
        (cls.fixture / 'host/staticfiles').mkdir()
        (cls.fixture / 'host/staticfiles/host-only.txt').write_text('supOS asset')
        gateway = '''
server {
    listen 18082;
    root /fixture/host;
    include /fixture/qxerp-supos.locations.conf;
    include /fixture/qxerp-supos-legacy-assets.locations.conf;
}
'''
        # Scale the ordinary 60s idle timeout to 100ms. Real upstream takes
        # 300ms. Builder-specific production overrides must still protect it.
        (cls.fixture / 'nginx.conf').write_text('events {}\nhttp { proxy_read_timeout 100ms;\n' + source + gateway + '\n}\n')
        subprocess.run(['docker', 'run', '-d', '--rm', '--name', cls.name, '--network', 'none', '--memory', '128m', '--cpus', '1',
                        '-v', str(cls.fixture) + ':/fixture:ro', '--entrypoint', '/bin/sh', image,
                        '-c', '/fixture/upstream & exec nginx -c /fixture/nginx.conf -g "daemon off;"'], check=True, stdout=subprocess.DEVNULL)
        for _ in range(40):
            ready = cls.request('/health', port=18080)
            if ready.returncode == 0:
                return
            time.sleep(.1)
        logs = subprocess.run(['docker', 'logs', cls.name], capture_output=True, text=True)
        cls.tearDownClass()
        raise RuntimeError(logs.stdout + logs.stderr)

    @classmethod
    def request(cls, path, port=80):
        return subprocess.run(['docker', 'exec', cls.name, 'wget', '-q', '-O-', 'http://127.0.0.1:' + str(port) + path], capture_output=True, text=True)

    @classmethod
    def tearDownClass(cls):
        subprocess.run(['docker', 'rm', '-f', cls.name], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        cls.tmp.cleanup()

    def test_builder_slow_response_and_uri_rewrite(self):
        suffix = 'Mingo/Builder/Sessions/s/Clarifications/Complete?probe=1'
        for prefix, upstream in [('/nocode/wwwapi/', '/wwwapi/'), ('/nocode/api/', '/api/'), ('/x-nocode/wwwapi/', '/wwwapi/'), ('/x-nocode/api/', '/api/'), ('/wwwapi/', '/wwwapi/'), ('/api/', '/api/')]:
            with self.subTest(prefix=prefix):
                response = self.request(prefix + suffix)
                self.assertEqual(response.returncode, 0, response.stderr)
                self.assertEqual(response.stdout, upstream + suffix)

    def test_integration_alias_serves_static_assets(self):
        for prefix in ('', '/nocode', '/x-nocode'):
            for asset in ('/dist/pack/probe.js', '/staticfiles/js/static-page-i18n.js'):
                with self.subTest(prefix=prefix, asset=asset):
                    response = self.request(prefix + asset)
                    self.assertEqual(response.returncode, 0, response.stderr)
                    self.assertEqual(response.stdout, '/* asset probe */')

    def test_supos_gateway_preserves_module_post_paths_and_bodies(self):
        endpoints = (
            '/wwwapi/integration/v1/package/getList',
            '/wwwapi/dataPipeline/datasource/getTypes',
            '/wwwapi/workflow/flowNode/getStartEventDeploy',
            '/wwwapi/report/report/getReportSingleCacheId',
            '/wwwapi/package/appFile/export/status',
            '/api/exportExcel/getPreviewExcel',
            '/api/FileDrive/HandlePreview?fileId=probe',
            '/api/inbox/unread-counts?projectId=probe',
            '/api/chat/peer',
        )
        request_body = '{"probe":true}'
        for path in endpoints:
            with self.subTest(path=path):
                response = subprocess.run(
                    ['docker', 'exec', self.name, 'wget', '-q', '-O-', '--header=Content-Type: application/json',
                     '--post-data=' + request_body, 'http://127.0.0.1:18082/x-nocode' + path],
                    capture_output=True, text=True,
                )
                self.assertEqual(response.returncode, 0, response.stderr)
                self.assertEqual(response.stdout, path + '|' + request_body)

    def test_supos_gateway_routes_chat_and_notice_paths(self):
        for path in ('/chat-ws?ticket=probe', '/notice-ws', '/notice-ws/info?t=1'):
            with self.subTest(path=path):
                response = self.request('/x-nocode' + path, port=18082)
                self.assertEqual(response.returncode, 0, response.stderr)
                self.assertEqual(response.stdout, path)

    def test_supos_gateway_routes_approval_and_assets_with_external_prefix(self):
        for path, expected in (
            ('/x-nocode/app/app-1/workflowdetail/record/instance-1/work-1', 'desktop approval shell'),
            ('/x-nocode/mobile/processRecord/instance-1/work-1', 'desktop approval shell'),
            ('/x-nocode/dist/pack/probe.js', '/* asset probe */'),
            ('/x-nocode/staticfiles/js/static-page-i18n.js', '/* asset probe */'),
            ('/staticfiles/js/static-page-i18n.js', '/* asset probe */'),
            ('/dist/pack/probe.js', '/* asset probe */'),
            ('/staticfiles/host-only.txt', 'supOS asset'),
        ):
            with self.subTest(path=path):
                response = self.request(path, port=18082)
                self.assertEqual(response.returncode, 0, response.stderr)
                self.assertEqual(response.stdout, expected)
        # Desktop user agents follow the mobile link back to the PC route.
        response = subprocess.run(
            ['docker', 'exec', self.name, 'wget', '-S', '-O-', 'http://127.0.0.1:18082/x-nocode/mobile/processRecord/instance-1/work-1'],
            capture_output=True, text=True, check=True,
        )
        self.assertIn('Location: http://127.0.0.1:18082/x-nocode/app/id/workflowdetail/record/instance-1/work-1', response.stderr)
        mobile = subprocess.run(
            ['docker', 'exec', self.name, 'wget', '-S', '-O-', '-U', 'Mozilla/5.0 (iPhone; Mobile)',
             'http://127.0.0.1:18082/x-nocode/app/app-1/workflowdetail/record/instance-1/work-1'],
            capture_output=True, text=True, check=True,
        )
        self.assertIn('Location: http://127.0.0.1:18082/x-nocode/mobile/processRecord/instance-1/work-1', mobile.stderr)
        self.assertEqual(mobile.stdout, 'mobile approval shell')

    def test_ordinary_api_keeps_its_short_timeout(self):
        response = self.request('/api/ordinary-slow-operation')
        self.assertNotEqual(response.returncode, 0)
        self.assertIn('504', response.stderr)

    def test_upload_aliases_preserve_body_and_path_across_slow_upstream(self):
        for prefix, upstream in [('/nocode/wwwapi/', '/wwwapi/'), ('/nocode/api/', '/api/'), ('/wwwapi/', '/wwwapi/'), ('/api/', '/api/'), ('/file/', '/file/'), ('/nocode/file/', '/file/')]:
            suffix = 'upload/' if prefix.endswith('file/') else 'file/upload/'
            with self.subTest(prefix=prefix):
                response = subprocess.run(['docker', 'exec', self.name, 'wget', '-q', '-O-', '--post-data=probe-upload-body',
                                           'http://127.0.0.1' + prefix + suffix], capture_output=True, text=True)
                self.assertEqual(response.returncode, 0, response.stderr)
                self.assertEqual(response.stdout, upstream + suffix + '|probe-upload-body')


if __name__ == '__main__':
    unittest.main()
