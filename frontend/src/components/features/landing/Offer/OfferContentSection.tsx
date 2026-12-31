import { motion } from 'framer-motion';
import TabSelector from './OfferContent/TabSelector';
import TabContent from './OfferContent/TabContent';

type TabKey = 'tenants' | 'landlords';

const tabs: { key: TabKey; label: string }[] = [
  { key: 'tenants', label: 'For tenants' },
  { key: 'landlords', label: 'For landlords' },
];

const tabContent: Record<
  TabKey,
  { title: string; description: string; button: string; href: string }
> = {
  tenants: {
    title: 'We make it easy for tenants and landlords.',
    description:
      'Compare homes on one list, check the location on a map and contact the owner without an agent.',
    button: 'See more',
    href: '/rent',
  },
  landlords: {
    title: 'Landlords: List your property with ease',
    description:
      'Add photos, price and location, generate a description with AI and accept applications from your dashboard.',
    button: 'Add your property',
    href: '/landlord/add-listing',
  },
};

interface OfferContentSectionProps {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
}

const OfferContentSection = ({
  activeTab,
  onTabChange,
}: OfferContentSectionProps) => {
  return (
    <motion.div
      className="w-full max-w-lg lg:max-w-lg mx-auto mt-8 lg:mt-0"
      initial={{ opacity: 0, x: 0 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.7, delay: 0.3, ease: 'easeOut' }}
    >
      <TabSelector
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={onTabChange}
      />
      <TabContent content={tabContent[activeTab]} />
    </motion.div>
  );
};

export default OfferContentSection;
