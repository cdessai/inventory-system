# Setup Guide

Step-by-step setup for the Grocery Store Inventory Management System (Next.js + NestJS + PostgreSQL + Redis) on **Ubuntu**, **macOS**, and **Windows**.

Pick the section for your OS, then jump to [Common Setup](#common-setup-all-platforms) — steps 1–4 (prerequisites, Docker) differ per OS, everything after is identical everywhere.

---

## Ubuntu

### 1. Install Node.js 20+

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
node --version   # should print v20.x or higher
```

### 2. Install Docker Engine + Docker Compose

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
```

Let your user run Docker without `sudo` (log out/in afterward for it to take effect):

```bash
sudo usermod -aG docker $USER
```

### 3. Install Git (if not already present)

```bash
sudo apt-get install -y git
```

### 4. Get the project

If you're setting this up from a fresh clone:

```bash
git clone <your-repo-url> inventory-system
cd inventory-system
```

If you already have the project directory (e.g. `~/Projects/inventory-system`), just `cd` into it.

Continue at [Common Setup](#common-setup-all-platforms).

**Ubuntu-specific note**: this project's dev servers watch the filesystem for changes. If Ubuntu's default `inotify` limits are low, you may see harmless `ENOSPC` warnings in the Next.js dev log. Fix (optional, requires sudo):

```bash
sudo sysctl fs.inotify.max_user_watches=524288
sudo sysctl fs.inotify.max_user_instances=512
```

---

## macOS

### 1. Install Homebrew (if not already installed)

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

### 2. Install Node.js 20+

```bash
brew install node@20
echo 'export PATH="/opt/homebrew/opt/node@20/bin:$PATH"' >> ~/.zshrc   # Apple Silicon
# echo 'export PATH="/usr/local/opt/node@20/bin:$PATH"' >> ~/.zshrc   # Intel Mac
source ~/.zshrc
node --version   # should print v20.x or higher
```

### 3. Install Docker Desktop

Download and install Docker Desktop for Mac from https://www.docker.com/products/docker-desktop/, then launch it once so its background daemon starts. Verify:

```bash
docker --version
docker compose version
```

### 4. Install Git (usually preinstalled; if not)

```bash
brew install git
```

### 5. Get the project

```bash
git clone <your-repo-url> inventory-system
cd inventory-system
```

Continue at [Common Setup](#common-setup-all-platforms).

---

## Windows

Two supported paths. **WSL2 is strongly recommended** — this stack (Prisma, native npm modules, Unix-style shell scripts) behaves far more predictably there than on native Windows/PowerShell.

### Option A: WSL2 (recommended)

1. Open PowerShell **as Administrator** and install WSL2 with Ubuntu:
   ```powershell
   wsl --install -d Ubuntu
   ```
   Restart when prompted, then finish the Ubuntu first-run setup (create a Unix username/password).

2. Install Docker Desktop for Windows from https://www.docker.com/products/docker-desktop/. During setup, ensure **"Use WSL 2 based engine"** is enabled, and under Docker Desktop → Settings → Resources → WSL Integration, enable integration with your Ubuntu distro.

3. Open the **Ubuntu** app (from the Start menu) — you're now in a Linux shell — and follow the **[Ubuntu](#ubuntu)** steps above verbatim (Node install, Docker verification, `git clone`, etc.), running everything from inside this WSL shell, not PowerShell.

4. Continue at [Common Setup](#common-setup-all-platforms), still inside the WSL Ubuntu shell.

### Option B: Native Windows

1. Install Node.js 20+ from https://nodejs.org/ (LTS installer, `.msi`). Verify in PowerShell:
   ```powershell
   node --version
   ```

2. Install Docker Desktop for Windows from https://www.docker.com/products/docker-desktop/ and launch it once.

3. Install Git for Windows from https://git-scm.com/download/win (use its bundled **Git Bash** for a Unix-like shell — recommended for running the commands below).

4. Clone the project (in Git Bash or PowerShell):
   ```bash
   git clone <your-repo-url> inventory-system
   cd inventory-system
   ```

5. **Native module note**: `bcrypt` (used by the API) installs a prebuilt binary on most systems, but if `npm install` fails while compiling it, install the Windows build tools and retry:
   ```powershell
   npm install --global windows-build-tools
   ```
   (or install the "Desktop development with C++" workload via Visual Studio Installer), then re-run `npm install`.

Continue at [Common Setup](#common-setup-all-platforms), using Git Bash for the shell commands (PowerShell also works for the `npm`/`docker` commands, but the `&&`-chained one-liners assume a POSIX-ish shell).

---

## Common Setup (all platforms)

Run these from the project root (`inventory-system/`).

### 1. Install dependencies

```bash
npm install
```

### 2. Set up environment files

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

Defaults work as-is for local development. If you want a working UPI QR code on the POS checkout screen, edit `apps/web/.env.local` and set `NEXT_PUBLIC_UPI_VPA` to a real UPI ID.

### 3. Start PostgreSQL and Redis

```bash
docker compose up -d
```

Verify both are healthy:

```bash
docker compose ps
```

### 4. Build the shared types package

The API's build doesn't transpile workspace packages, so `shared-types` needs a real compile step once:

```bash
npm run build -w packages/shared-types
```

### 5. Run database migrations

```bash
npm run db:migrate
```

### 6. Seed sample data

```bash
npm run db:seed
```

This creates an Admin, Manager, and Cashier user plus a small sample product catalog (including two intentionally low-stock items).

| Role    | Email                 | Password    |
|---------|------------------------|-------------|
| Admin   | admin@grocery.test     | Admin123!   |
| Manager | manager@grocery.test   | Manager123! |
| Cashier | cashier@grocery.test   | Cashier123! |

### 7. Start the app

```bash
npm run dev
```

This starts both apps via Turborepo:
- API → http://localhost:3001
- Web → http://localhost:3000

Open **http://localhost:3000** and log in with one of the seeded accounts above. Admin/Manager land on the Admin dashboard; Cashier lands on the POS checkout screen.

### 8. Stopping everything

```bash
# Stop the dev servers: Ctrl+C in the terminal running `npm run dev`

# Stop Postgres/Redis:
docker compose down
# ...or, to also wipe the database volumes:
docker compose down -v
```

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| API crashes with `Cannot find module '@inventory/shared-types'` | `packages/shared-types` wasn't built | Run `npm run build -w packages/shared-types` |
| `prisma migrate dev` fails to connect | Postgres container isn't up yet | `docker compose ps` — wait for `healthy`, or `docker compose up -d` again |
| Next.js dev log is full of `ENOSPC: System limit for number of file watchers` | Low OS inotify limits (Linux/WSL2 only) | See the Ubuntu-specific note above; cosmetic — the app still serves correctly |
| `npm install` fails compiling `bcrypt` (Windows native) | Missing C++ build tools | See the Windows native-setup note above, or switch to WSL2 |
| Port 3000 or 3001 already in use | Another process is bound to it | Stop the other process, or change the port in `apps/web/package.json` (`dev`/`start` scripts) and `apps/api/.env` (`PORT`) |
| Login succeeds but pages redirect back to `/login` | Stale/expired cookies from an earlier run | Clear cookies for `localhost:3000` and log in again |

For a deeper architectural overview (module boundaries, stock-mutation flow, Redis usage), see [README.md](README.md).


Everything is already up and running:

Service	URL	Status
Web (Next.js)	http://localhost:3000	✅ running
API (NestJS)	http://localhost:3001	✅ running
PostgreSQL	localhost:5432	✅ healthy
Redis	localhost:6379	✅ healthy
Open http://localhost:3000 and sign in with one of the seeded accounts:

Role	Email	Password
Admin	admin@grocery.test	Admin123!
Manager	manager@grocery.test	Manager123!
Cashier	cashier@grocery.test	Cashier123!
