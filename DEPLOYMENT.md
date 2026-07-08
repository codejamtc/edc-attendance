# Deployment Guide

## Quick Comparison

| Platform | Cost | Setup | Persistence | Best For |
|---|---|---|---|---|
| Docker (VPS) | ~$5/mo | Medium | ✅ Full | Production |
| Render + Vercel | Free tier | Easy | ✅ Disk add-on | Staging |
| Railway | ~$5/mo | Easy | ✅ Volume | Production |

---

## Option 1: Docker on a VPS (Recommended)

Works on any Ubuntu/Debian server (DigitalOcean, Hetzner, Linode, etc.)

### Install Docker
```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
```

### Deploy
```bash
git clone https://github.com/your-org/edc-attendance.git
cd edc-attendance

# Configure
cp backend/.env.example backend/.env
nano backend/.env  # Set JWT_SECRET, ADMIN_PASSWORD, CORS_ORIGIN

# Generate JWT secret
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# Build and start
docker-compose up -d --build

# Verify
docker-compose ps
curl http://localhost:5000/health
```

### HTTPS with Nginx + Certbot
```bash
# Install
sudo apt install -y nginx certbot python3-certbot-nginx

# Configure nginx
cat > /etc/nginx/sites-available/edc << 'NGINX'
server {
    server_name your-domain.com;
    location /api/ { proxy_pass http://localhost:5000; proxy_set_header Host $host; }
    location /faces/ { proxy_pass http://localhost:5000; }
    location / { proxy_pass http://localhost:80; }
}
NGINX

sudo ln -s /etc/nginx/sites-available/edc /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

# SSL
sudo certbot --nginx -d your-domain.com
```

---

## Option 2: Render (Backend) + Vercel (Frontend)

### Backend → Render

1. Push repo to GitHub
2. Go to [dashboard.render.com](https://dashboard.render.com) → New → Web Service
3. Connect your GitHub repo
4. Render detects `render.yaml` automatically
5. Click **Apply** — it sets everything up
6. In Render dashboard → Environment, add:
   - `JWT_SECRET` → run `openssl rand -hex 64` locally
   - `ADMIN_PASSWORD` → your chosen password
   - `CORS_ORIGIN` → your Vercel URL (add after deploying frontend)
7. In Render dashboard → Disks → Add disk:
   - Mount path: `/opt/render/project/src/backend/data`
   - Size: 1 GB

### Frontend → Vercel

1. Go to [vercel.com](https://vercel.com) → New Project
2. Import your GitHub repo
3. Configure:
   - **Framework**: Vite
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Environment Variables:
   - `VITE_API_URL` = `https://your-render-service.onrender.com/api`
5. Deploy

---

## Option 3: Railway

```bash
# Install CLI
npm install -g @railway/cli
railway login

# Deploy backend
cd edc-attendance
railway init
railway up

# Set secrets
railway variables set JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))")
railway variables set ADMIN_PASSWORD=your-secure-password
railway variables set NODE_ENV=production
railway variables set DB_PATH=/data/attendance.db
railway variables set FACES_PATH=/data/faces

# Add persistent volume in Railway dashboard
# Mount at /data
```

Then deploy frontend to Vercel (same as Option 2 above).

---

## Environment Variables Reference

### Required for Production

| Variable | How to generate |
|---|---|
| `JWT_SECRET` | `openssl rand -hex 64` or `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"` |
| `ADMIN_PASSWORD` | Choose a strong password (min 12 chars) |
| `CORS_ORIGIN` | Your frontend URL, e.g. `https://edc.vercel.app` |

### Optional Tuning

| Variable | Default | Notes |
|---|---|---|
| `JWT_EXPIRES_IN` | `8h` | Increase for kiosk use (e.g. `24h`) |
| `RATE_LIMIT_MAX` | `200` | Increase if QR scans spike |
| `MAX_FACE_SIZE` | `5242880` (5 MB) | Max face image upload size |

---

## GitHub Actions Secrets

For automated CI/CD, add these in **GitHub → Settings → Secrets → Actions**:

| Secret | Value |
|---|---|
| `VITE_API_URL` | Your backend URL + `/api` |
| `VERCEL_TOKEN` | From vercel.com/account/tokens |
| `VERCEL_ORG_ID` | From `.vercel/project.json` after `vercel link` |
| `VERCEL_PROJECT_ID` | From `.vercel/project.json` |
| `RAILWAY_TOKEN` | From railway.app/account/tokens |

---

## First-Time Setup Checklist

- [ ] Set `JWT_SECRET` (random 64-char hex)
- [ ] Set `ADMIN_PASSWORD` (strong password)
- [ ] Set `CORS_ORIGIN` to frontend URL
- [ ] Attach persistent disk/volume for `/data`
- [ ] Verify `/health` endpoint returns `{"status":"ok"}`
- [ ] Log in to admin panel and change password
- [ ] Add your programs
- [ ] Test QR code registration flow
- [ ] Test kiosk face recognition

---

## Troubleshooting

**Backend won't start**
```bash
docker-compose logs backend
# Check JWT_SECRET is set and at least 32 chars
```

**Face recognition not working**
- Check browser has camera permission
- Must be served over HTTPS (or localhost) for camera API
- Verify `/models/*.json` files are served correctly

**QR code form opens wrong URL**
- In production, QR codes use `window.location.origin` — ensure your domain is correct

**SQLite locked errors**
- Ensure only one backend instance runs at a time
- WAL mode is enabled automatically (handles concurrent reads)

**"Cannot delete program" error**
- Programs with attendance records can't be deleted
- Set the program to Inactive instead
