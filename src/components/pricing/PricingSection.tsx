import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CardSpotlight } from "./CardSpotlight";
import { useNavigate } from "react-router-dom";

const PricingTier = ({
  name,
  price,
  description,
  features,
  onGetStarted,
}: {
  name: string;
  price: string;
  description: string;
  features: string[];
  onGetStarted: () => void;
}) => (
  <CardSpotlight className="h-full border-white/10 border-2">
    <div className="relative h-full p-6 flex flex-col">
      {/* Remove Most Popular highlight */}
      <h3 className="text-xl font-medium mb-2">{name}</h3>
      <p className="text-gray-400 mb-6">{description}</p>
      <ul className="space-y-3 mb-8 flex-grow">
        {features.map((feature, index) => (
          <li key={index} className="flex items-center gap-2">
            <Check className="w-5 h-5 text-primary" />
            <span className="text-sm text-gray-300">{feature}</span>
          </li>
        ))}
      </ul>
      <Button className="button-gradient w-full" onClick={onGetStarted}>
        Join Us
      </Button>
    </div>
  </CardSpotlight>
);

export const PricingSection = () => {
  const navigate = useNavigate();

  return (
    <section className="container px-4 py-24">
      <div className="max-w-2xl mx-auto text-center mb-12">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-5xl md:text-6xl font-normal mb-6"
        >
          <span className="text-primary font-medium">Make an Impact</span>
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.5 }}
          className="text-lg text-gray-400"
        >
          Free to join. Start earning or offsetting today
        </motion.p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
        <PricingTier
          name="Recycling Plant"
          price="Free"
          description="Mint credits from verified recycling"
          features={[
            "Submit proof & get verified",
            "Mint Plastic Credit NFTs",
            "Sell to companies",
            "NGO marketplace access",
            "Real-time dashboard"
          ]}
          onGetStarted={() => navigate('/role-selection')}
        />
        <PricingTier
          name="Company"
          price="Free"
          description="EPR compliance made simple"
          features={[
            "Declare plastic output",
            "Buy verified credits",
            "Track compliance",
            "Auto-generate reports",
            "Download certificates"
          ]}
          onGetStarted={() => navigate('/role-selection')}
        />
        <PricingTier
          name="NGO"
          price="Free"
          description="Connect waste to recyclers"
          features={[
            "List available plastic",
            "Match with plants",
            "Track deliveries",
            "Measure impact",
            "Streamlined operations"
          ]}
          onGetStarted={() => navigate('/role-selection')}
        />
      </div>
    </section>
  );
};
