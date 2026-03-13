import { Recycle, CheckCircle2, Coins, TrendingUp, ShieldCheck, FileText } from "lucide-react";

export const features = [
  {
    title: "Verified Recycling Events",
    description: "Submit photo proof and earn credits",
    icon: <Recycle className="w-6 h-6" />,
    image: "/features/1.png"
  },
  {
    title: "NFT Plastic Credits",
    description: "Earn traceable NFT plastic credits",
    icon: <Coins className="w-6 h-6" />,
    image: "/features/2.png"
  },
  {
    title: "EPR Compliance",
    description: "Easily generate EPR compliance reports",
    icon: <FileText className="w-6 h-6" />,
    image: "/features/3.png"
  },
  {
    title: "Full Verification",
    description: "Every credit is fully verified",
    icon: <ShieldCheck className="w-6 h-6" />,
    image: "/features/4.png"
  }
];
