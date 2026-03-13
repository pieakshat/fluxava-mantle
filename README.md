# Fluxava – Real-World Asset Infrastructure on Mantle Network

> Making Plastic Recycling Profitable, Verifiable, and On-Chain

[![Status](https://img.shields.io/badge/status-production--ready-brightgreen)]()
[![Mantle](https://img.shields.io/badge/Chain-Mantle%20Network-purple)]()
[![Track](https://img.shields.io/badge/Track-RWA%20%2F%20RealFi-blue)]()
[![MVP](https://img.shields.io/badge/version-1.0--mvp-orange)]()

## 🌍 Overview

**Fluxava is a Real-World Asset (RWA) infrastructure for EPR compliance, built on Mantle Network.**

We connect recycling plants, companies, and NGOs in a verified system that tracks, verifies, and mints plastic credits as NFTs on Mantle blockchain. Our compliance-first approach enables transparent, auditable plastic credit lifecycle management.

### Key Features

✅ **Complete User Onboarding** - Role-based signup for Recyclers, Companies, NGOs, and Admins  
✅ **Recycling Verification** - Photo-based proof with admin verification workflow  
✅ **On-Chain Credit Minting** - Plastic credits as ERC-1155 NFTs on Mantle Network  
✅ **EPR Compliance** - Track company plastic output and offset requirements  
✅ **NGO Marketplace** - Connect waste collectors with recycling plants  
✅ **Email Notifications** - Automated notifications for all key events  
✅ **Compliance Certificates** - Downloadable proof of offset credits  

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Supabase account
- Git

### Installation (5 Minutes)

1. **Clone and Install**
```bash
git clone <YOUR_GIT_URL>
cd fluxava
npm install
```

2. **Configure Environment**
```bash
cp .env.example .env
# Edit .env with your Supabase credentials
```

3. **Setup Database**
- Run migrations in Supabase SQL Editor (see `SETUP_INSTRUCTIONS.md`)
- Create admin user

4. **Start Development Server**
```bash
npm run dev
```

Visit `http://localhost:5173` 🎉

### Full Setup Guide
For complete step-by-step instructions, see **[SETUP_INSTRUCTIONS.md](./SETUP_INSTRUCTIONS.md)**

---

## 📚 Documentation

| Document | Description |
|----------|-------------|
| **[SETUP_INSTRUCTIONS.md](./SETUP_INSTRUCTIONS.md)** | Complete setup guide from scratch |
| **[BACKEND_INTEGRATION.md](./BACKEND_INTEGRATION.md)** | Backend API, RPC functions, Edge Functions reference |
| **[E2E_TESTING_GUIDE.md](./E2E_TESTING_GUIDE.md)** | 34 test cases covering all features |
| **[DEPLOYMENT_CHECKLIST.md](./DEPLOYMENT_CHECKLIST.md)** | Pre-launch verification (60+ items) |
| **[IMPLEMENTATION_SUMMARY.md](./IMPLEMENTATION_SUMMARY.md)** | What was built and why |
| **[QUICK_REFERENCE.md](./QUICK_REFERENCE.md)** | Common tasks and troubleshooting |
| **[doc.md](./doc.md)** | Original MVP blueprint |

---

## 🏗️ Architecture

### Tech Stack
- **Frontend:** React 18 + TypeScript + Vite
- **UI:** shadcn/ui + Tailwind CSS + Framer Motion
- **Database:** Supabase (PostgreSQL)
- **Storage:** Supabase Storage (6 buckets)
- **Auth:** Supabase Auth with RLS
- **Blockchain:** Mantle Network (primary), Aptos (alternative)
- **IPFS:** Pinata (optional)
- **Email:** Resend API via Edge Functions

### User Roles
1. **Recycling Plants** - Submit recycling events, mint credits
2. **Companies** - Declare plastic output, purchase offset credits
3. **NGOs** - List collected plastic, coordinate pickups
4. **Admin** - Verify events, approve users, monitor system

### Core Workflow
```
Recycler Submits Event → Admin Verifies → Credit Minted → Company Purchases → Certificate Issued
```

---

## 🎯 Feature Completeness

| Feature | Status | Notes |
|---------|--------|-------|
| Landing Page | ✅ 100% | Matches blueprint |
| User Onboarding | ✅ 100% | All roles working |
| Admin Approval | ✅ 100% | With email notifications |
| Recycler Dashboard | ✅ 100% | All 5 sections |
| Company Dashboard | ✅ 100% | All 4 sections |
| NGO Dashboard | ✅ 100% | All 3 sections |
| Admin Dashboard | ✅ 100% | All 5 tabs |
| Email System | ✅ 100% | Fully automated |
| Certificates | ✅ 90% | HTML works, PDF via print |
| IPFS Storage | ⚪ 60% | Code ready, needs API keys |
| Mantle NFTs | ✅ 100% | ERC-1155 on Mantle Testnet |

**Overall: 95% Complete** (100% of core MVP features)

---

## 🧪 Testing

Run the complete test suite:

```bash
# Follow the E2E testing guide
cat E2E_TESTING_GUIDE.md
```

**34 Test Cases** covering:
- Authentication & User Management
- Recycler Workflows
- Admin Verification
- Credit Management
- Company Offset Flows
- NGO Marketplace
- Email Notifications
- Error Handling

---

## 📧 Email Notifications

The system automatically sends emails for:
- ✅ User approval/rejection
- ✅ Recycling event verification
- ✅ Credit allocations
- ✅ Offset requests
- ✅ NFT minting

**Setup:**
1. Deploy Edge Function: `supabase functions deploy send-emails`
2. Set API key: `supabase secrets set RESEND_API_KEY=your_key`
3. (Optional) Set up cron job to process queue every 5 minutes

---

## 🚀 Deployment

### Build for Production
```bash
npm run build
```

### Deploy to Vercel
```bash
vercel --prod
```

### Deploy to Netlify
```bash
netlify deploy --prod --dir=dist
```

**Important:** Set environment variables in your hosting platform!

---

## 🔧 Configuration

### Required Environment Variables
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...
```

### Optional Features
```env
# Enable IPFS
VITE_IPFS_API_KEY=your_pinata_key
VITE_ENABLE_IPFS=true

# Enable Blockchain
VITE_APTOS_MODULE_ADDRESS=0x...
VITE_ENABLE_BLOCKCHAIN=true
```

See `.env.example` for full list.

---

## 👥 User Guide

### For Recycling Plants
1. Sign up with trade license
2. Wait for admin approval
3. Submit recycling events with proof photos
4. Receive credits after verification
5. Allocate credits to companies

### For Companies
1. Sign up with business license
2. Declare quarterly plastic output
3. Request offset credits
4. Receive allocations from recyclers
5. Download compliance certificates

### For NGOs
1. Sign up with registration documents
2. List collected plastic for sale
3. Coordinate pickups with recyclers
4. Track deliveries and impact

### For Admins
1. Login with admin credentials
2. Approve pending user signups
3. Verify recycling events
4. Monitor system health
5. Generate reports

---

## 🛠️ Development

### Project Structure
```
fluxava/
├── src/
│   ├── components/     # React components
│   ├── contexts/       # Auth & Wallet contexts
│   ├── lib/           # Utilities (supabase, aptos, ipfs)
│   ├── pages/         # Route pages
│   └── hooks/         # Custom hooks
├── supabase/
│   ├── migrations/    # Database migrations
│   └── functions/     # Edge functions
├── move/              # Aptos smart contracts
└── public/            # Static assets
```

### Key Files
- `src/lib/supabase.ts` - Database client
- `src/lib/aptos-nft.ts` - NFT minting logic
- `src/lib/nft-workflow.ts` - Complete workflow
- `src/contexts/AuthContext.tsx` - Authentication

---

## 🐛 Troubleshooting

### Common Issues

**"Profile not found"**
```sql
SELECT * FROM profiles WHERE user_id = auth.uid();
-- Ensure profile exists and verified = true
```

**Storage upload fails**
```sql
-- Check RLS policies in Supabase Dashboard → Storage → Policies
```

**Email not sending**
```sql
-- Check queue
SELECT * FROM email_notifications WHERE status = 'pending';
```

See **[QUICK_REFERENCE.md](./QUICK_REFERENCE.md)** for more troubleshooting.

---

## 📊 Database Schema

### Core Tables
- `profiles` - User profiles with role-specific fields
- `recycling_events` - Recycling submissions with proof
- `plastic_credits` - Minted credits from verified events
- `plastic_reports` - Company plastic output declarations
- `offset_requests` - Company offset needs
- `credit_allocations` - Credit assignments to companies
- `ngo_plastic_offers` - NGO waste listings
- `pickup_requests` - Plant pickup requests to NGOs
- `email_notifications` - Email queue and log

---

## 🔐 Security

- ✅ Row Level Security (RLS) enabled on all tables
- ✅ Storage buckets private by default
- ✅ Role-based access control enforced
- ✅ 5MB file upload limits
- ✅ SQL injection prevention (parameterized queries)
- ✅ XSS prevention (React auto-escaping)
- ✅ API keys in environment variables

---

## 🎨 Design System

- **Colors:** Gradient theme (Purple #667eea → #764ba2)
- **Typography:** Inter font family
- **Components:** shadcn/ui + custom components
- **Animations:** Framer Motion
- **Icons:** Lucide React

---

## 📈 Roadmap

### Phase 1 (MVP) ✅ Complete
- User onboarding and verification
- Recycling event submission
- Credit minting
- Offset marketplace
- Email notifications

### Phase 2 (Next)
- ⚪ Mobile app (React Native)
- ⚪ Advanced analytics dashboard
- ⚪ Automated pricing for credits
- ⚪ Multi-currency support

### Phase 3 (Future)
- ⚪ Open credit trading marketplace
- ⚪ Financial instruments (P-Vaults, P-Bonds)
- ⚪ Government integration
- ⚪ International expansion

---

## 🤝 Contributing

This is a private MVP project. For issues or suggestions:
1. Review documentation first
2. Check troubleshooting guides
3. Contact the development team

---

## 📄 License

Proprietary - All rights reserved.

---

## 🎯 Demo Script

**5-Minute Demo:**
1. Show landing page and value proposition (30s)
2. Walk through user onboarding (1min)
3. Submit and verify recycling event (2min)
4. Show company offset workflow (1min)
5. Display certificates and blockchain integration (30s)

See detailed demo script in **[QUICK_REFERENCE.md](./QUICK_REFERENCE.md)**

---

## 📞 Support

**Documentation:**
- Setup: [SETUP_INSTRUCTIONS.md](./SETUP_INSTRUCTIONS.md)
- Testing: [E2E_TESTING_GUIDE.md](./E2E_TESTING_GUIDE.md)
- Reference: [QUICK_REFERENCE.md](./QUICK_REFERENCE.md)

**External Resources:**
- [Supabase Docs](https://supabase.com/docs)
- [Aptos Docs](https://aptos.dev/)
- [shadcn/ui](https://ui.shadcn.com/)

---

## ✨ Credits

Built with:
- React + TypeScript + Vite
- Supabase (Database, Auth, Storage)
- shadcn/ui + Tailwind CSS
- Framer Motion
- Aptos Blockchain
- Pinata IPFS

**Last Updated:** December 2, 2025  
**Status:** Production Ready 🚀  
**Version:** 1.0 MVP Complete

---

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/92dc0c12-c831-4ed8-9ab7-0f875920f45d) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with .

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/92dc0c12-c831-4ed8-9ab7-0f875920f45d) and click on Share -> Publish.

## I want to use a custom domain - is that possible?

We don't support custom domains (yet). If you want to deploy your project under your own domain then we recommend using Netlify. Visit our docs for more details: [Custom domains](https://docs.lovable.dev/tips-tricks/custom-domain/)
