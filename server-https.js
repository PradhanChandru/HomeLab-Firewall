const { createServer } = require('https');
const { parse } = require('url');
const next = require('next');
const fs = require('fs');
const path = require('path');

const dev = process.env.NODE_ENV !== 'production';
const hostname = '0.0.0.0';
const port = parseInt(process.env.PORT || '3000', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

const certPath = path.join(__dirname, 'certificates', 'dev.pem');
const keyPath = path.join(__dirname, 'certificates', 'dev-key.pem');

if (!fs.existsSync(certPath) || !fs.existsSync(keyPath)) {
  console.error('\n[HTTPS Server Warning] Certificate files not found at:');
  console.error(`  Key:  ${keyPath}`);
  console.error(`  Cert: ${certPath}\n`);
  console.error('Generate them using mkcert:');
  console.error('  mkdir certificates');
  console.error('  mkcert -key-file certificates/dev-key.pem -cert-file certificates/dev.pem localhost 127.0.0.1 ::1 192.168.56.1 homelab-firewall.local\n');
  process.exit(1);
}

const httpsOptions = {
  key: fs.readFileSync(keyPath),
  cert: fs.readFileSync(certPath),
};

app.prepare().then(() => {
  createServer(httpsOptions, async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('Error handling request:', req.url, err);
      res.statusCode = 500;
      res.end('Internal Server Error');
    }
  }).listen(port, hostname, (err) => {
    if (err) throw err;
    console.log(`\n======================================================`);
    console.log(`🛡️  HomeLab SOC Dashboard running with TLS/HTTPS:`);
    console.log(`   - Local:   https://localhost:${port}`);
    console.log(`   - LAN IP:  https://192.168.56.1:${port}`);
    console.log(`   - Host:    https://homelab-firewall.local:${port}`);
    console.log(`======================================================\n`);
  });
});
