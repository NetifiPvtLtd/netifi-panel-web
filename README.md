# Netifi Panel Web

Open source web UI for the Netifi Cloud platform. Built with Next.js 14, Tailwind CSS, and TypeScript.

Provides two portals:
- **Admin Portal** (`/admin`) — server and domain management for platform administrators
- **Domain Panel** (`/panel`) — hosting management for domain users

## Features

- Server and domain lifecycle management
- MySQL and PostgreSQL database provisioning
- SSL certificate issuance (Let's Encrypt HTTP-01 and DNS-01 wildcard)
- File manager, DNS, cron, subdomains, backups, SSH access
- Mail hosting management (accounts, aliases, queue, journaling)
- App installer (WordPress and more)
- Staging environments, CDN integration, container apps
- Real-time server metrics and audit log
- Cloud provider integration (Hetzner, DigitalOcean, AWS, GCP, Azure)
- Reseller management, pending approvals
- Two-factor authentication (TOTP)
- Dark and light theme, multi-language support

## Requirements

- Node.js 18 LTS or later
- A running [Netifi Core](https://github.com/NetifiPvtLtd/netifi-cloud) instance

## Getting Started

```bash
git clone https://github.com/NetifiPvtLtd/netifi-panel-web.git
cd netifi-panel-web
npm install

# Create .env.local
cp .env.example .env.local
# Set NEXT_PUBLIC_API_URL to your Netifi Core URL

npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Building for Production

```bash
npm run build
npm start
```

Or deploy to any Node.js-compatible host.

## Environment Variables

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_API_URL` | URL of your Netifi Core instance (e.g. `https://api.yourpanel.com`) |

## Contributing

Contributions are welcome. Please open an issue first to discuss what you'd like to change.

## License

MIT — see [LICENSE](LICENSE)
