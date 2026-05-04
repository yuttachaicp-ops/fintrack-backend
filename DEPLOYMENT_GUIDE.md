# FinTrack - คู่มือ Deployment สมบูรณ์
## Google Cloud VM + LINE Bot + React Native APK

---

## 📁 โครงสร้างโปรเจกต์

```
fintrack/
├── backend/
│   ├── src/
│   │   ├── index.js              # Express server
│   │   ├── routes/
│   │   │   ├── webhook.js        # LINE webhook
│   │   │   ├── transaction.js    # CRUD transactions
│   │   │   ├── goal.js           # Goal management
│   │   │   └── dashboard.js      # Dashboard data
│   │   └── services/
│   │       ├── messageParser.js  # Parse LINE messages
│   │       └── dashboard.js      # Calculation logic
│   ├── prisma/
│   │   └── schema.prisma
│   ├── package.json
│   └── .env
├── mobile/
│   ├── src/screens/
│   │   ├── DashboardScreen.js
│   │   └── AddTransactionScreen.js
│   ├── App.js
│   ├── app.json
│   ├── eas.json
│   └── package.json
├── nginx/
│   └── fintrack.conf
└── ecosystem.config.js
```

---

## 🌐 PART 1: ตั้งค่า Neon PostgreSQL

### 1. สร้าง Neon Database
1. ไปที่ https://neon.tech และสมัครบัญชี
2. สร้าง Project ใหม่ชื่อ "fintrack"
3. คัดลอก Connection String (postgresql://user:pass@ep-xxx.neon.tech/neondb?sslmode=require)
4. วางใน `.env` ของ backend เป็น `DATABASE_URL=...`

---

## 🤖 PART 2: ตั้งค่า LINE Messaging API

### 1. สร้าง LINE Provider และ Channel
1. ไปที่ https://developers.line.biz/console/
2. คลิก "Create a Provider"
3. สร้าง "Messaging API" channel
4. ตั้งค่า:
   - Channel name: FinTrack Bot
   - Category: Finance
5. คัดลอก:
   - **Channel Access Token** (ใน Messaging API tab > Issue token)
   - **Channel Secret** (ใน Basic Settings)

### 2. ตั้งค่า Webhook (ทำหลัง deploy server แล้ว)
1. ใน LINE Developers Console → Messaging API
2. Webhook URL: `https://your-domain.com/webhook`
3. เปิด "Use webhook"
4. กด "Verify" เพื่อทดสอบ

---

## ☁️ PART 3: Google Cloud VM Setup

### 1. สร้าง VM Instance
```bash
# ใน Google Cloud Console → Compute Engine → VM Instances
# หรือใช้ gcloud CLI:
gcloud compute instances create fintrack-vm \
  --zone=asia-southeast1-a \
  --machine-type=e2-micro \
  --image-family=ubuntu-2204-lts \
  --image-project=ubuntu-os-cloud \
  --boot-disk-size=20GB \
  --tags=http-server,https-server
```

### 2. เปิด Firewall Ports
```bash
gcloud compute firewall-rules create allow-http \
  --allow tcp:80 --tags http-server

gcloud compute firewall-rules create allow-https \
  --allow tcp:443 --tags https-server
```

### 3. จอง Static IP
```bash
gcloud compute addresses create fintrack-ip --region=asia-southeast1
gcloud compute instances add-access-config fintrack-vm \
  --access-config-name="External NAT" \
  --address=YOUR_STATIC_IP
```

---

## 🛠️ PART 4: ติดตั้ง Dependencies บน VM

### SSH เข้า VM
```bash
gcloud compute ssh ubuntu@fintrack-vm --zone=asia-southeast1-a
```

### ติดตั้ง Node.js 20
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
node -v   # ควรเป็น v20.x.x
npm -v
```

### ติดตั้ง PM2
```bash
sudo npm install -g pm2
```

### ติดตั้ง Nginx
```bash
sudo apt update
sudo apt install -y nginx
sudo systemctl enable nginx
sudo systemctl start nginx
```

### ติดตั้ง Git
```bash
sudo apt install -y git
```

---

## 🚀 PART 5: Deploy Backend

### 1. Clone หรืออัปโหลดโปรเจกต์
```bash
cd /home/ubuntu
# ถ้ามี GitHub repo:
git clone https://github.com/yourusername/fintrack.git
cd fintrack/backend

# หรืออัปโหลดด้วย scp:
# scp -r ./backend ubuntu@YOUR_VM_IP:/home/ubuntu/fintrack/
```

### 2. ติดตั้ง Dependencies และตั้งค่า .env
```bash
cd /home/ubuntu/fintrack/backend
npm install

# สร้าง .env
cp .env.example .env
nano .env
```

ใส่ค่าใน `.env`:
```
DATABASE_URL=postgresql://user:password@ep-xxx.neon.tech/fintrack?sslmode=require
LINE_CHANNEL_ACCESS_TOKEN=your_token_here
LINE_CHANNEL_SECRET=your_secret_here
PORT=3000
NODE_ENV=production
```

### 3. Setup Prisma Database
```bash
npx prisma generate
npx prisma db push
```

### 4. สร้าง Log Directory
```bash
mkdir -p /home/ubuntu/logs
```

### 5. Start ด้วย PM2
```bash
# Copy ecosystem config
cp /home/ubuntu/fintrack/ecosystem.config.js /home/ubuntu/fintrack/backend/

cd /home/ubuntu/fintrack/backend
pm2 start ecosystem.config.js
pm2 save
pm2 startup   # คัดลอกคำสั่งที่ได้และรัน
```

### ตรวจสอบสถานะ
```bash
pm2 status
pm2 logs fintrack-api
curl http://localhost:3000/health
```

---

## 🌐 PART 6: ตั้งค่า Domain

### ซื้อ Domain (ถ้ายังไม่มี)
- ซื้อจาก Namecheap, GoDaddy, หรือ Google Domains
- ตั้งค่า DNS A Record ชี้ไปที่ Static IP ของ VM

### ตรวจสอบ DNS propagation
```bash
nslookup your-domain.com
# ควรแสดง IP ของ VM
```

---

## 🔧 PART 7: ตั้งค่า Nginx

### 1. Copy config
```bash
sudo cp /home/ubuntu/fintrack/nginx/fintrack.conf /etc/nginx/sites-available/fintrack
sudo ln -s /etc/nginx/sites-available/fintrack /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default   # ลบ default config
```

### 2. แก้ไข domain name ใน config
```bash
sudo nano /etc/nginx/sites-available/fintrack
# แทนที่ your-domain.com ด้วย domain จริง
```

### 3. ทดสอบ config
```bash
sudo nginx -t
sudo systemctl reload nginx
```

---

## 🔒 PART 8: SSL Certificate (Let's Encrypt)

### ติดตั้ง Certbot
```bash
sudo apt install -y certbot python3-certbot-nginx
```

### ออก Certificate
```bash
sudo certbot --nginx -d your-domain.com -d www.your-domain.com
# ทำตามขั้นตอน: ใส่ email, ยอมรับ terms
```

### ตั้งค่า Auto Renewal
```bash
sudo systemctl enable certbot.timer
sudo systemctl start certbot.timer

# ทดสอบ renewal
sudo certbot renew --dry-run
```

### ทดสอบ HTTPS
```bash
curl https://your-domain.com/health
```

---

## 📱 PART 9: Mobile App Setup

### ติดตั้ง Expo CLI
```bash
npm install -g @expo/cli eas-cli
```

### Setup โปรเจกต์
```bash
cd fintrack/mobile
npm install
```

### ตั้งค่า API URL
สร้างไฟล์ `.env` ใน mobile folder:
```bash
echo "EXPO_PUBLIC_API_URL=https://your-domain.com" > .env
```

### รันแบบ Development
```bash
npx expo start
# สแกน QR code ด้วยแอป Expo Go บนมือถือ
```

---

## 📦 PART 10: Build APK

### Login EAS
```bash
eas login  # ใส่ Expo account
```

### ตั้งค่า EAS Project
```bash
eas build:configure
# ใส่ project ID จาก expo.dev
```

### Build APK (Preview)
```bash
eas build --platform android --profile preview
```

### Build APK (Release)
```bash
eas build --platform android --profile apk
```

หลัง build เสร็จ:
1. ไปที่ https://expo.dev/accounts/[username]/projects/fintrack/builds
2. Download APK
3. ติดตั้งบน Android (เปิด "Install from unknown sources" ก่อน)

---

## 🔗 PART 11: เชื่อม LINE Webhook

### 1. ตั้ง Webhook URL ใน LINE Console
1. ไปที่ LINE Developers Console
2. เลือก Channel → Messaging API
3. Webhook URL: `https://your-domain.com/webhook`
4. เปิด "Use webhook": ON
5. กด "Verify" → ควรขึ้น "Success"

### 2. ทดสอบ Bot
- เพิ่ม Bot เป็นเพื่อนด้วย QR Code ใน LINE Console
- ส่งข้อความ: `รับ 500 ค่าขนส่ง`
- Bot ควรตอบกลับด้วยสรุปรายการ

---

## 🧮 PART 12: ตั้งค่าเป้าหมาย (Goal)

### ตั้งเป้าหมายผ่าน API
```bash
curl -X POST https://your-domain.com/goal \
  -H "Content-Type: application/json" \
  -d '{
    "totalTarget": 30000,
    "dailyCost": 500,
    "deadline": "2024-12-31"
  }'
```

---

## 🔄 สรุป System Flow

```
[ผู้ใช้พิมพ์ใน LINE]
        ↓
[LINE Server]
        ↓ POST webhook
[Nginx (HTTPS:443)]
        ↓ proxy
[Express Backend (:3000)]
        ↓ parse & save
[Neon PostgreSQL]
        ↑ fetch data
[Mobile App Dashboard]
        ↑ GET /dashboard (ทุก 30 วินาที)
[Express Backend]
```

---

## 🔧 คำสั่งที่ใช้บ่อย

```bash
# ดูสถานะ PM2
pm2 status
pm2 logs fintrack-api --lines 50

# Restart หลังอัปเดตโค้ด
cd /home/ubuntu/fintrack/backend
git pull
npm install
pm2 restart fintrack-api

# ดู Nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log

# ดูการใช้ resources
htop
df -h
```

---

## ✅ Checklist

- [ ] Neon PostgreSQL database สร้างแล้ว
- [ ] LINE Messaging API channel สร้างแล้ว
- [ ] Google Cloud VM สร้างแล้ว (Static IP)
- [ ] Node.js, PM2, Nginx ติดตั้งแล้ว
- [ ] Backend deploy และรันด้วย PM2
- [ ] Prisma db push สำเร็จ
- [ ] Domain ชี้มาที่ VM IP
- [ ] SSL Certificate ออกแล้ว
- [ ] LINE Webhook Verify สำเร็จ
- [ ] Mobile App build APK แล้ว
- [ ] ทดสอบส่งข้อความใน LINE → Bot ตอบกลับ
- [ ] ทดสอบ Dashboard แสดงข้อมูล real-time
