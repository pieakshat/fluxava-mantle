Fluxava MVP Blueprint — UAE EPR
Infrastructure Prototype
Purpose
This MVP will serve as the first demonstration of Fluxava’s end-to-end system — a central
digital repository for EPR compliance and Plastic Credit issuance in the UAE, where no
centralized system currently exists.
The goal is to show:
1. How different participants (recycling plants, companies, NGOs, and admin) interact in a
single verified workflow.
2. How photo-based proof of recycling is stored on-chain as NFTs, representing
immutable, verifiable “Plastic Credits.”
3. How these credits can later power offset transactions and financial instruments.
Everything in this MVP is functional enough to demonstrate — i.e., file uploads, user
onboarding, verification workflows, and NFT minting on Polygon — but non-financial (no
payment or trading layer yet).
1. Platform Overview
The MVP has four active user types:
1. Recycling Plants (PROs)
2. Companies / Producers (plastic manufacturers, FMCG, logistics, etc.)
3. NGOs / Collection Partners
4. Fluxava Admin (central verification & governance)
Each user type has a dedicated signup, onboarding, and dashboard.
All interactions route through a central verification and minting system managed by Fluxava
Admin.
2. Landing Page
Tagline (Header):
“Making Plastic Recycling Profitable, Verifiable, and Investable.”
Subtext:
Fluxava builds the UAE’s digital EPR and recycling finance infrastructure —
connecting recycling plants, companies, and NGOs under one verified system to
track, mint, and trade Plastic Credits.
Buttons:
● “Get Started” → opens user type selection page
● “Invest” → redirects to PlasticFi placeholder page:
“Sustainable Yields and Plastic Credit Trading — Coming Soon.”
● Footer: About, Contact, Legal, Privacy.
Layout:
● Simple hero section with tagline.
● 4-column explainer banner below:
○ Recycle → Verify → Mint → Offset.
3. User Onboarding & Authentication
3.1 Role Selection Page
When “Get Started” is clicked, user chooses between:
● Recycling Plant
● Company / Producer
● NGO / Collector
● (Admin has no public signup — internal only.)
After selection → proceed to a role-specific signup form.
3.2 Role-Based Signup Forms
A. Recycling Plant Signup
Fields:
● Organization Name
● PRO License / Registration No.
● Contact Person Name
● Contact Email
● Contact Phone
● Facility Address
● Annual Recycling Capacity (numeric)
● Upload: Trade License / Government Authorization (PDF/JPG)
● Password setup
After submission:
● Status = Pending Verification by Fluxava Admin
● Email confirmation sent (“Your registration is under review.”)
B. Company / Producer Signup
Fields:
● Company Name
● Registration No.
● Industry Type (dropdown: FMCG, Logistics, Packaging, etc.)
● Contact Person Name
● Email / Phone
● Approx. Plastic Output / Quarter (optional for demo)
● Upload Business License (PDF/JPG)
● Password setup
Same pending approval flow.
C. NGO / Collector Signup
Fields:
● Organization Name
● Registered ID (if any)
● Primary Contact
● Email / Phone
● Operational Areas (free text)
● Average Monthly Collection Volume (kg)
● Upload Registration Proof (if available)
● Password setup
Same pending approval and confirmation flow.
3.3 Admin Approval Workflow
Fluxava Admin Dashboard → “User Approvals” tab
● Displays all new signups in pending state.
● Columns: Name, Type, Region, Submission Date, Docs Uploaded, Approve / Reject
button.
On Approve, email triggers →
“Your Fluxava account is now active. You can log in and start using your
dashboard.”
If Rejected, include reason.
3.4 Login
Once approved:
● Each user logs in via their role-based subdomain (for MVP, tabs suffice):
○ fluxava.io/recycler
○ fluxava.io/company
○ fluxava.io/ngo
After login, redirected to their dashboard.
4. Dashboards
4.1 Recycling Plant Dashboard
Purpose:
Enable authorized plants to record recycling events and mint verified credits represented as
NFTs.
Dashboard Structure:
1. Overview
2. New Recycling Event
3. Credit History
4. Offset Requests
5. NGO Marketplace
(1) Overview Section
Summary cards:
● Total plastic processed (kg)
● Plastic Credits minted (NFTs count)
● Credits sold / reserved
● Pending verifications
Progress bar visual: “Monthly Recycling Target Achieved X%.”
(2) New Recycling Event Flow
Button: “Create New Recycling Record”
Form:
● Input weight (kg)
● Output weight (kg)
● Plastic type (dropdown: PET, HDPE, LDPE, Mixed, Other)
● Location (auto-suggest / GPS optional for future)
● Upload:
○ Photo 1: Incoming load (timestamp, weight visible).
○ Photo 2: Recycled output (pellets, flakes, bales).
● Optional: Note or batch ID.
When submitted:
● Files and metadata uploaded → stored on decentralized storage (IPFS or equivalent).
● A temporary on-chain NFT is minted automatically on Polygon testnet, containing
metadata:
○ File hashes
○ Weight info
○ Plant ID
○ Timestamp
○ Status: “Pending Verification”
NFT ID stored internally but not displayed publicly yet.
Dashboard entry updates → “Awaiting Admin Approval.”
(3) Credit History
Displays every event:
Date Plastic
Type
Input Output Credit Count NFT ID Status
03/12/25 PET 5,000 4,850 48 0xA1F... Pendin
g
Statuses:
● Pending Verification
● Verified
● Minted
● Transferred
(4) Offset Requests
Shows requests posted by Companies:
● Company Name
● Offset Volume Needed (kg)
● Location / Date
● Action: Allocate Credits → select number of credits → confirm.
Credits reserved under that company’s name (awaiting purchase).
(5) NGO Marketplace
Shows available waste offers:
NGO Name Plastic
Type
Quantity Region Status
GreenStep
UAE
LDPE 1,200 Sharja
h
Available
Action: Request Pickup → form generates a notification to NGO.
4.2 Company Dashboard
Purpose: help companies declare plastic output and offset their footprint.
Sections:
1. Overview
2. Declare Plastic Output
3. Request Offsets
4. Purchased Credits & Compliance
(1) Overview
● Plastic generated this quarter
● Required offset (auto-calculated)
● Credits purchased (kg equivalent)
● Compliance status: Not Started / Partial / Complete
(2) Declare Plastic Output
Form:
● Reporting Period (Q1 / Q2 / Q3 / Q4)
● Plastic Output (kg)
● Optional supporting doc upload
● Save Record
(3) Request Offsets
● Enter quantity to offset (kg).
● Select plastic category (e.g., PET only / Mixed).
● Post request → visible to verified recycling plants.
● Once a plant allocates credits, company receives notification.
● Option: Accept Allocation → triggers NFT transfer once payment simulated.
(4) Purchased Credits
Credit ID Plant Volume (kg) Purchase
Date
Proof
0xA1F... GreenCycle UAE 1,000 04/02/25 View NFT
Download Certificate (auto-generated PDF summarizing NFT ID, weight, plant name, date).
4.3 NGO Dashboard
Purpose: facilitate waste collection → recycling linkage.
Sections:
1. Available Plastic for Sale
2. Requests from Recycling Plants
3. Delivery Tracker
(1) Available Plastic for Sale
Form:
● Type of Plastic
● Quantity (kg)
● Location (Emirate / Zone)
● Availability Date
● Upload optional proof photo
(2) Requests from Plants
View all pickup requests:
Plant Plastic
Type
Quantity Pickup Date Action
FluxCycle Dubai PET 500 04/10/25 Accept
(3) Delivery Tracker
Show deliveries and completed exchanges.
4.4 Admin Dashboard
Core control center.
Tabs:
1. User Management
2. Verification Queue
3. Credit Minting
4. System Overview
5. Reports
(1) User Management
● Approve or reject pending user signups.
● Filter by role / region.
(2) Verification Queue
View all new recycling submissions:
Plant Type Weight Date NFT ID Status Action
RecycUAE PET 4,850 03/12/25 0xA1F... Pendin
g
Verify
Action → “View Proof”
● Opens both uploaded photos + metadata.
If valid, click Approve.
On approval:
● Status changes to “Verified.”
● Temporary NFT updated on-chain → official Plastic Credit NFT minted.
● Smart contract mints one NFT per 100 kg (rounded down).
● Metadata auto-updated with verification timestamp + verifier ID.
(3) Credit Minting
Dashboard showing:
● Total NFTs minted
● Volume represented (kg)
● Top verified plants
● Rejected submissions log
(4) System Overview
KPIs:
● Total registered entities
● Credits pending verification
● Credits sold
● Total plastic recycled
(5) Reports
One-click PDF generator (for investor or government viewing).
5. NFT Logic (Simplified)
Each recycling event = 1 NFT batch.
Metadata fields:
{
"plant_id": "RCP123",
"plastic_type": "PET",
"input_weight": "4850",
"credits_generated": "48",
"timestamp": "2025-04-10",
"status": "verified",
"proof_links": ["ipfs://Qm123..", "ipfs://Qm456.."]
}
When Admin approves →
● NFT status changes to “verified.”
● Unique token IDs created for each credit.
● NFT remains transferrable only to verified companies (for offset).
6. Storage & Privacy
● Photos stored on IPFS (or a private IPFS gateway controlled by Fluxava).
● On-chain NFT stores only content hashes, never the raw file.
● Users never see blockchain UI — interactions handled by backend.
● Access controlled by role-based dashboards.
7. Post-MVP Scope
1. Marketplace Layer: Open trading between verified buyers and plants.
2. Financial Layer:
○ Vaults (P-Vaults), Bonds (P-Bonds), and Perpetuals (P-PERPs).
○ Fund aggregation from institutional investors.
3. Government Integration: Real-time EPR dashboards for regulators.
8. Demonstration Script
When demoed:
1. Admin shows user onboarding flow.
2. A plant logs in → submits recycling proof → photos uploaded → NFT minted.
3. Admin approves → NFT visible as verified credit.
4. A company logs in → declares plastic output → requests offset → NFT allocated.
5. All verification visible in dashboards.
That’s the full life cycle.