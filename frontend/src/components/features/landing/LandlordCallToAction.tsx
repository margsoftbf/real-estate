import Link from 'next/link';

const LandlordCallToAction = () => (
  <section className="py-16 bg-gradient-to-t from-purple-50 via-purple-50 via-80% lg:via-90% to-white to-95% lg:to-100%">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center flex flex-col items-center gap-4">
      <h2 className="text-primary-black text-h3">Are you a landlord?</h2>
      <p className="text-body-md text-primary-black/70">
        List your property and answer applications in one place.
      </p>
      <Link
        href="/landlord/add-listing"
        className="mt-2 bg-primary-violet-dark text-white font-semibold px-8 py-3 rounded-lg transition hover:bg-primary-violet"
      >
        Add your property
      </Link>
    </div>
  </section>
);

export default LandlordCallToAction;
