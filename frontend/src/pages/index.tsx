import CustomerOffer from '@/components/features/landing/CustomerOffer';
import Footer from '@/components/features/landing/Footer';
import Header from '@/components/features/landing/Header';
import Hero from '@/components/features/landing/Hero';
import LandlordCallToAction from '@/components/features/landing/LandlordCallToAction';
import NewWay from '@/components/features/landing/NewWay';
import Offer from '@/components/features/landing/Offer';
import PopularProperties from '@/components/features/landing/PopularProperties';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">
      <Header />
      <main>
        <Hero />
        <Offer />
        <NewWay />
        <PopularProperties />
        <CustomerOffer />
        <LandlordCallToAction />
      </main>
      <Footer />
    </div>
  );
}
