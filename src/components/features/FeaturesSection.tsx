import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FeatureTab } from "./FeatureTab";
import { FeatureContent } from "./FeatureContent";
import { features } from "@/config/features";

export const FeaturesSection = () => {
  return (
    <section className="container px-4 py-24">
      {/* Header Section */}
      <div className="max-w-2xl mb-20">
        <h2 className="text-5xl md:text-6xl font-normal mb-6 tracking-tight text-left">
          <span className="text-primary font-medium">Everything You Need</span>
        </h2>
        <p className="text-lg md:text-xl text-gray-400 text-left">
          Verified recycling events & NFT-based credits with EPR compliance
        </p>
      </div>

      <Tabs defaultValue={features[0].title} className="w-full">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12">
          {/* Left side - Tab triggers */}
          <div className="md:col-span-5 space-y-3">
            <TabsList className="flex flex-col w-full bg-transparent h-auto p-0 space-y-3">
              {features.map((feature) => (
                <TabsTrigger
                  key={feature.title}
                  value={feature.title}
                  className="w-full data-[state=active]:shadow-none data-[state=active]:bg-transparent"
                >
                  {/* 
                    We need to ensure that the description inside FeatureTab never gets truncated or line-clamped.
                    Assuming FeatureTab puts the description text inside an element with class "feature-tab-description",
                    we override any clamping/truncation styles by applying a global <style> per tab.
                    If this doesn't help because of strong specificity, pass an override class via props as a last resort.
                  */}
                  <FeatureTab
                    title={feature.title}
                    description={
                      <span
                        className="feature-tab-description"
                        style={{
                          display: "block",
                          overflow: "visible",
                          textOverflow: "initial",
                          whiteSpace: "normal",
                          WebkitLineClamp: "unset",
                        }}
                      >
                        {feature.description}
                      </span>
                    }
                    icon={feature.icon}
                    isActive={false}
                  />
                  <style>{`
                    .feature-tab-description {
                      display: block !important;
                      overflow: visible !important;
                      text-overflow: initial !important;
                      white-space: normal !important;
                      -webkit-line-clamp: unset !important;
                      line-clamp: unset !important;
                      max-height: none !important;
                    }
                  `}</style>
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          {/* Right side - Tab content with images */}
          <div className="md:col-span-7">
            {features.map((feature) => (
              <TabsContent
                key={feature.title}
                value={feature.title}
                className="mt-0 h-full"
              >
                <FeatureContent
                  image={feature.image}
                  title={feature.title}
                />
              </TabsContent>
            ))}
          </div>
        </div>
      </Tabs>
    </section>
  );
};
