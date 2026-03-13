"use client";

import { motion } from "framer-motion";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Card } from "./ui/card";

const testimonials = [
  {
    name: "Ahmed Al-Mansoori",
    role: "Recycling Plant Manager",
    image: "https://avatars.githubusercontent.com/u/1234567?v=4",
    content: "Our plant improved efficiency by 40 and NFT credits made our operations verifiable and profitable This platform is a game changer for us"
  },
  {
    name: "Sarah Al-Zahra",
    role: "Sustainability Director",
    image: "https://avatars.githubusercontent.com/u/2345678?v=4",
    content: "EPR compliance is seamless now We can easily track output purchase credits and generate required reports automatically"
  },
  {
    name: "Mohammed Hassan",
    role: "NGO Coordinator",
    image: "https://avatars.githubusercontent.com/u/3456789?v=4",
    content: "Operations are now streamlined and we can connect with recycling plants instantly making it easy to measure real impact"
  },
  {
    name: "Fatima Al-Rashid",
    role: "Compliance Officer",
    image: "https://avatars.githubusercontent.com/u/4567890?v=4",
    content: "Every credit we issue is backed by verified proof which makes the process trustworthy transparent and reliable"
  },
  {
    name: "Khalid Al-Suwaidi",
    role: "Plant Owner",
    image: "https://avatars.githubusercontent.com/u/5678901?v=4",
    content: "We discovered new revenue streams as companies are actively buying our credits with seamless transactions"
  },
  {
    name: "Layla Al-Mazrouei",
    role: "Sustainability Manager",
    image: "https://avatars.githubusercontent.com/u/6789012?v=4",
    content: "I now have complete visibility over our recycling efforts with automated tracking which saves us hours of manual work every week"
  }
];

const TestimonialsSection = () => {
  return (
    <section id="testimonials" className="py-20 overflow-hidden bg-black">
      <div className="container px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="text-center mb-16"
        >
          <h2 className="text-5xl font-normal mb-4">Trusted by UAE Leaders</h2>
          <p className="text-muted-foreground text-lg">
            Real results from recycling plants, companies, and NGOs
          </p>
        </motion.div>

        <div className="relative flex flex-col antialiased">
          <div className="relative flex overflow-hidden py-4">
            <div className="animate-marquee flex min-w-full shrink-0 items-stretch gap-8">
              {testimonials.map((testimonial, index) => (
                <Card key={`${index}-1`} className="w-[400px] shrink-0 bg-black/40 backdrop-blur-xl border-white/5 hover:border-white/10 transition-all duration-300 p-8">
                  <div className="flex items-center gap-4 mb-6">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={testimonial.image} />
                      <AvatarFallback>{testimonial.name[0]}</AvatarFallback>
                    </Avatar>
                    <div>
                      <h4 className="font-medium text-white/90">{testimonial.name}</h4>
                      <p className="text-sm text-white/60">{testimonial.role}</p>
                    </div>
                  </div>
                  <p className="text-white/70 leading-relaxed">
                    {testimonial.content}
                  </p>
                </Card>
              ))}
            </div>
            <div className="animate-marquee flex min-w-full shrink-0 items-stretch gap-8">
              {testimonials.map((testimonial, index) => (
                <Card key={`${index}-2`} className="w-[400px] shrink-0 bg-black/40 backdrop-blur-xl border-white/5 hover:border-white/10 transition-all duration-300 p-8">
                  <div className="flex items-center gap-4 mb-6">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={testimonial.image} />
                      <AvatarFallback>{testimonial.name[0]}</AvatarFallback>
                    </Avatar>
                    <div>
                      <h4 className="font-medium text-white/90">{testimonial.name}</h4>
                      <p className="text-sm text-white/60">{testimonial.role}</p>
                    </div>
                  </div>
                  <p className="text-white/70 leading-relaxed">
                    {testimonial.content}
                  </p>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default TestimonialsSection;
